require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');
const { TEMPLATES } = require('./templates');
const store = require('./storage');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

client.once('ready', () => console.log(`Bot online sebagai ${client.user.tag}`));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isAdmin = (interaction) => interaction.memberPermissions?.has(PermissionFlagsBits.Administrator);

function allTemplates() {
  return { ...TEMPLATES, ...store.loadCustomTemplates() };
}

function templateButtons(userId) {
  const templates = allTemplates();
  const rows = [];
  let row = new ActionRowBuilder();
  Object.entries(templates).forEach(([key, t], i) => {
    if (i > 0 && i % 5 === 0) { rows.push(row); row = new ActionRowBuilder(); }
    row.addComponents(
      new ButtonBuilder().setCustomId(`setup:${key}:${userId}`).setLabel(t.label.slice(0, 80)).setStyle(ButtonStyle.Primary)
    );
  });
  if (row.components.length) rows.push(row);
  return rows.slice(0, 5);
}

// ---------- Builder ----------
function resolveOverwrites(guild, roleMap, def, isCategory) {
  const overwrites = [];
  const privateRoles = def.privateRoles || (def.privateFor ? [def.privateFor] : null);
  if (privateRoles) {
    overwrites.push({ id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] });
    for (const name of privateRoles) {
      const role = roleMap.get(name);
      if (role) overwrites.push({ id: role.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] });
    }
  }
  if (def.readOnly && !isCategory) {
    overwrites.push({
      id: guild.roles.everyone.id,
      deny: [PermissionFlagsBits.SendMessages],
      allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory],
    });
    for (const name of ['Admin', 'Owner']) {
      const role = roleMap.get(name);
      if (role) overwrites.push({ id: role.id, allow: [PermissionFlagsBits.SendMessages] });
    }
  }
  if (Array.isArray(def.overwritesRaw)) {
    for (const ow of def.overwritesRaw) {
      const role = ow.role === '@everyone' ? guild.roles.everyone : roleMap.get(ow.role);
      if (!role) continue;
      overwrites.push({ id: role.id, allow: BigInt(ow.allow || '0'), deny: BigInt(ow.deny || '0') });
    }
  }
  return overwrites;
}

async function buildServer(guild, templateKey, onProgress) {
  const template = allTemplates()[templateKey];
  if (!template) throw new Error(`Template ${templateKey} tidak ditemukan`);
  const created = { roles: 0, categories: 0, channels: 0, messages: 0, skipped: 0 };
  const roleMap = new Map([['@everyone', guild.roles.everyone]]);

  await guild.roles.fetch().catch(() => {});
  await guild.channels.fetch().catch(() => {});

  for (const roleDef of [...template.roles].reverse()) {
    const existing = guild.roles.cache.find((r) => r.name === roleDef.name);
    if (existing) { roleMap.set(roleDef.name, existing); created.skipped++; continue; }
    const role = await guild.roles.create({
      name: roleDef.name,
      color: roleDef.color || 0,
      permissions: roleDef.permissions,
      hoist: !!roleDef.hoist,
      mentionable: !!roleDef.mentionable,
      reason: `Auto builder - ${template.label}`,
    });
    roleMap.set(roleDef.name, role);
    created.roles++;
    await sleep(300);
  }

  for (const catDef of template.categories) {
    let category = guild.channels.cache.find((c) => c.type === ChannelType.GuildCategory && c.name === catDef.name);
    if (!category) {
      const overwrites = resolveOverwrites(guild, roleMap, catDef, true);
      category = await guild.channels.create({
        name: catDef.name,
        type: ChannelType.GuildCategory,
        permissionOverwrites: overwrites.length ? overwrites : undefined,
        reason: `Auto builder - ${template.label}`,
      });
      created.categories++;
      await sleep(300);
    }

    for (const chDef of catDef.channels) {
      const existing = guild.channels.cache.find(
        (c) => c.parentId === category.id && c.name.toLowerCase() === chDef.name.toLowerCase()
      );
      if (existing) { created.skipped++; continue; }

      // Channel di kategori private tidak perlu overwrite sendiri, ikut kategori.
      const ownDef = catDef.privateRoles ? { ...chDef, privateRoles: undefined, privateFor: undefined } : chDef;
      const overwrites = resolveOverwrites(guild, roleMap, ownDef, false);
      const channel = await guild.channels.create({
        name: chDef.name,
        type: chDef.type === 'voice' ? ChannelType.GuildVoice : ChannelType.GuildText,
        parent: category.id,
        topic: chDef.topic || undefined,
        nsfw: !!chDef.nsfw,
        rateLimitPerUser: chDef.slowmode || 0,
        bitrate: chDef.bitrate || undefined,
        userLimit: chDef.userLimit || undefined,
        permissionOverwrites: overwrites.length ? overwrites : undefined,
        reason: `Auto builder - ${template.label}`,
      });
      created.channels++;
      await sleep(300);

      if (chDef.message && channel.type === ChannelType.GuildText) {
        await channel.send(chDef.message).then(() => created.messages++).catch(() => {});
      }
    }
    if (onProgress) await onProgress(created).catch(() => {});
  }
  return { created, template };
}

// ---------- Backup / clone ----------
function backupGuild(guild, name) {
  const roleNameById = new Map(guild.roles.cache.map((r) => [r.id, r.id === guild.id ? '@everyone' : r.name]));
  const roles = [...guild.roles.cache.values()]
    .filter((r) => r.id !== guild.id && !r.managed)
    .sort((a, b) => b.position - a.position)
    .map((r) => ({ name: r.name, color: r.color, permissions: String(r.permissions.bitfield), hoist: r.hoist, mentionable: r.mentionable }));

  const categories = [...guild.channels.cache.values()]
    .filter((c) => c.type === ChannelType.GuildCategory)
    .sort((a, b) => a.position - b.position)
    .map((cat) => ({
      name: cat.name,
      overwritesRaw: [...cat.permissionOverwrites.cache.values()]
        .filter((ow) => ow.type === 0 && roleNameById.has(ow.id))
        .map((ow) => ({ role: roleNameById.get(ow.id), allow: String(ow.allow.bitfield), deny: String(ow.deny.bitfield) })),
      channels: [...guild.channels.cache.values()]
        .filter((c) => c.parentId === cat.id && (c.type === ChannelType.GuildText || c.type === ChannelType.GuildVoice))
        .sort((a, b) => a.position - b.position)
        .map((c) => ({
          name: c.name,
          type: c.type === ChannelType.GuildVoice ? 'voice' : 'text',
          topic: c.topic || undefined,
          nsfw: !!c.nsfw,
          slowmode: c.rateLimitPerUser || 0,
          bitrate: c.bitrate || undefined,
          userLimit: c.userLimit || undefined,
          overwritesRaw: [...c.permissionOverwrites.cache.values()]
            .filter((ow) => ow.type === 0 && roleNameById.has(ow.id))
            .map((ow) => ({ role: roleNameById.get(ow.id), allow: String(ow.allow.bitfield), deny: String(ow.deny.bitfield) })),
        })),
    }));

  // Channel tanpa kategori
  const orphans = [...guild.channels.cache.values()]
    .filter((c) => !c.parentId && (c.type === ChannelType.GuildText || c.type === ChannelType.GuildVoice))
    .sort((a, b) => a.position - b.position)
    .map((c) => ({ name: c.name, type: c.type === ChannelType.GuildVoice ? 'voice' : 'text', topic: c.topic || undefined }));
  if (orphans.length) categories.unshift({ name: 'TANPA KATEGORI', channels: orphans });

  return { label: name, description: `Backup dari server ${guild.name}`, roles, categories, backup: true };
}

// ---------- Reset ----------
async function resetGuild(guild) {
  const result = { channels: 0, roles: 0, failed: 0 };
  await guild.channels.fetch().catch(() => {});
  for (const channel of [...guild.channels.cache.values()].sort((a, b) => a.type - b.type)) {
    // Hapus text/voice dulu, kategori terakhir (type kategori akan kosong setelah isinya terhapus)
    await channel.delete('Auto builder - reset').then(() => result.channels++).catch(() => result.failed++);
    await sleep(250);
  }
  await guild.roles.fetch().catch(() => {});
  const me = guild.members.me;
  const myTop = me ? me.roles.highest.position : Infinity;
  const deletable = [...guild.roles.cache.values()]
    .filter((r) => r.id !== guild.id && !r.managed && r.position < myTop)
    .sort((a, b) => b.position - a.position);
  for (const role of deletable) {
    await role.delete('Auto builder - reset').then(() => result.roles++).catch(() => result.failed++);
    await sleep(250);
  }
  return result;
}

async function runSetup(interaction, templateKey) {
  const templates = allTemplates();
  if (!templates[templateKey]) {
    const msg = `Template tidak ditemukan. Pilihan: ${Object.keys(templates).join(', ')}`;
    if (interaction.replied || interaction.deferred) return interaction.editReply(msg);
    return interaction.reply({ content: msg, ephemeral: true });
  }
  const progress = `Membangun template **${templates[templateKey].label}**...`;
  if (interaction.replied || interaction.deferred) await interaction.editReply(progress);
  else await interaction.reply(progress);
  try {
    const { created, template } = await buildServer(interaction.guild, templateKey, async (c) => {
      await interaction.editReply(`Membangun **${template.label}**...\nRole: ${c.roles} | Kategori: ${c.categories} | Channel: ${c.channels} | Pesan otomatis: ${c.messages} | Dilewati: ${c.skipped}`);
    });
    const embed = new EmbedBuilder().setTitle('Server selesai dibangun').setColor(0x2ecc71)
      .addFields(
        { name: 'Template', value: template.label, inline: true },
        { name: 'Role dibuat', value: String(created.roles), inline: true },
        { name: 'Kategori dibuat', value: String(created.categories), inline: true },
        { name: 'Channel dibuat', value: String(created.channels), inline: true },
        { name: 'Pesan otomatis', value: String(created.messages), inline: true },
        { name: 'Dilewati (sudah ada)', value: String(created.skipped), inline: true }
      );
    await interaction.editReply({ content: '', embeds: [embed], components: [] });
  } catch (err) {
    console.error(err);
    await interaction.editReply({ content: 'Gagal membangun server. Pastikan bot punya permission Administrator dan role bot di posisi paling atas (Server Settings > Roles), lalu coba lagi.', components: [] }).catch(() => {});
  }
}

// ---------- Events ----------
client.on('guildMemberAdd', async (member) => {
  const cfg = store.loadGuildConfig(member.guild.id);
  if (cfg.autoRoleId) {
    await member.roles.add(cfg.autoRoleId).catch(() => {});
  }
  if (cfg.welcomeChannelId) {
    const channel = member.guild.channels.cache.get(cfg.welcomeChannelId);
    if (channel?.isTextBased()) {
      const text = (cfg.welcomeMessage || 'Selamat datang {user} di **{server}**. Kamu member ke-{memberCount}.')
        .replaceAll('{user}', `<@${member.id}>`)
        .replaceAll('{server}', member.guild.name)
        .replaceAll('{memberCount}', String(member.guild.memberCount));
      await channel.send(text).catch(() => {});
    }
  }
});

client.on('interactionCreate', async (interaction) => {
  // Autocomplete template (bawaan + custom)
  if (interaction.isAutocomplete() && interaction.commandName === 'setup') {
    const focused = interaction.options.getFocused().toLowerCase();
    const choices = Object.entries(allTemplates())
      .filter(([key, t]) => key.includes(focused) || t.label.toLowerCase().includes(focused))
      .slice(0, 25)
      .map(([key, t]) => ({ name: t.label, value: key }));
    return interaction.respond(choices).catch(() => {});
  }

  // Tombol
  if (interaction.isButton()) {
    const [action, arg, ownerId] = interaction.customId.split(':');
    if (ownerId && ownerId !== interaction.user.id) {
      return interaction.reply({ content: 'Tombol ini bukan untuk kamu.', ephemeral: true });
    }
    if (!isAdmin(interaction)) return interaction.reply({ content: 'Khusus Administrator.', ephemeral: true });

    if (action === 'setup') return runSetup(interaction, arg);
    if (action === 'reset-confirm') {
      await interaction.update({ content: 'Menghapus semua channel dan role. Mohon tunggu...', components: [] });
      const result = await resetGuild(interaction.guild);
      return interaction.editReply(`Reset selesai. Channel terhapus: ${result.channels} | Role terhapus: ${result.roles} | Gagal: ${result.failed}\nServer sudah bersih, pakai /setup untuk membangun lagi.`);
    }
    if (action === 'reset-cancel' || action === 'setup-cancel') {
      return interaction.update({ content: 'Dibatalkan.', components: [] });
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;
  const { commandName } = interaction;

  if (commandName === 'ping') return interaction.reply(`Pong. Latency: ${client.ws.ping}ms`);

  if (commandName === 'templates') {
    const list = Object.entries(allTemplates())
      .map(([key, t]) => `**${t.label}** (\`${key}\`)${t.backup ? ' - custom/backup' : ''} - ${t.description}`)
      .join('\n');
    return interaction.reply({ content: `Template yang tersedia:\n${list}\n\nPakai /setup untuk membangun server.`, ephemeral: true });
  }

  if (!isAdmin(interaction)) return interaction.reply({ content: 'Perintah ini hanya untuk Administrator server.', ephemeral: true });

  if (commandName === 'panel') {
    return interaction.reply({
      content: 'Panel Auto Builder - pilih template untuk membangun server:',
      components: templateButtons(interaction.user.id),
      ephemeral: true,
    });
  }

  if (commandName === 'setup') {
    const templateKey = interaction.options.getString('template');
    if (!templateKey) {
      return interaction.reply({ content: 'Pilih template:', components: templateButtons(interaction.user.id), ephemeral: true });
    }
    return runSetup(interaction, templateKey);
  }

  if (commandName === 'backup') {
    const name = interaction.options.getString('nama');
    const key = store.slugify(name);
    if (!key) return interaction.reply({ content: 'Nama template tidak valid.', ephemeral: true });
    if (TEMPLATES[key]) return interaction.reply({ content: 'Nama itu dipakai template bawaan, pakai nama lain.', ephemeral: true });
    await interaction.deferReply({ ephemeral: true });
    const template = backupGuild(interaction.guild, name);
    store.saveCustomTemplate(key, template);
    return interaction.editReply(`Backup tersimpan sebagai template custom \`${key}\` (${template.roles.length} role, ${template.categories.length} kategori).\nPakai di server lain dengan /setup lalu pilih template itu, selama bot yang sama dan file data yang sama.`);
  }

  if (commandName === 'deletetemplate') {
    const key = store.slugify(interaction.options.getString('nama'));
    if (TEMPLATES[key]) return interaction.reply({ content: 'Template bawaan tidak bisa dihapus.', ephemeral: true });
    store.deleteCustomTemplate(key);
    return interaction.reply({ content: `Template custom \`${key}\` dihapus.`, ephemeral: true });
  }

  if (commandName === 'reset') {
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`reset-confirm::${interaction.user.id}`).setLabel('Ya, hapus semua').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId(`reset-cancel::${interaction.user.id}`).setLabel('Batalkan').setStyle(ButtonStyle.Secondary)
    );
    return interaction.reply({
      content: '**Peringatan:** semua channel dan role di server ini akan dihapus (kecuali @everyone, role bot, dan role terkelola). Pesan di channel ikut hilang dan tidak bisa dikembalikan.\n\nBackup dulu dengan /backup kalau masih perlu strukturnya.',
      components: [row],
      ephemeral: true,
    });
  }

  if (commandName === 'setwelcome') {
    const channel = interaction.options.getChannel('channel');
    const message = interaction.options.getString('pesan');
    store.saveGuildConfig(interaction.guild.id, {
      welcomeChannelId: channel.id,
      ...(message ? { welcomeMessage: message } : {}),
    });
    return interaction.reply({ content: `Welcome message aktif di <#${channel.id}>.${message ? '' : '\nPesan default: Selamat datang {user} di {server}.'}\nPlaceholder: {user} {server} {memberCount}`, ephemeral: true });
  }

  if (commandName === 'setautorole') {
    const role = interaction.options.getRole('role');
    store.saveGuildConfig(interaction.guild.id, { autoRoleId: role.id });
    return interaction.reply({ content: `Auto role aktif: member baru otomatis dapat role <@&${role.id}>. Pastikan role bot di atas role itu.`, ephemeral: true });
  }
});

if (!process.env.DISCORD_TOKEN) {
  console.error('DISCORD_TOKEN belum diisi di file .env');
  process.exit(1);
}
client.login(process.env.DISCORD_TOKEN);
