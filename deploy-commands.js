require('dotenv').config();
const { REST, Routes, SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');

const admin = PermissionFlagsBits.Administrator;

const commands = [
  new SlashCommandBuilder().setName('setup').setDescription('Bangun server otomatis dari template')
    .setDefaultMemberPermissions(admin)
    .addStringOption((o) => o.setName('template').setDescription('Nama template (kosongkan untuk pilih pakai tombol)').setRequired(false).setAutocomplete(true)),
  new SlashCommandBuilder().setName('panel').setDescription('Buka panel auto builder dengan tombol pilihan template')
    .setDefaultMemberPermissions(admin),
  new SlashCommandBuilder().setName('templates').setDescription('Lihat daftar template bawaan dan custom'),
  new SlashCommandBuilder().setName('backup').setDescription('Simpan struktur server ini jadi template custom')
    .setDefaultMemberPermissions(admin)
    .addStringOption((o) => o.setName('nama').setDescription('Nama template baru').setRequired(true)),
  new SlashCommandBuilder().setName('deletetemplate').setDescription('Hapus template custom')
    .setDefaultMemberPermissions(admin)
    .addStringOption((o) => o.setName('nama').setDescription('Nama template custom').setRequired(true)),
  new SlashCommandBuilder().setName('reset').setDescription('Hapus semua channel dan role untuk bangun ulang dari bersih')
    .setDefaultMemberPermissions(admin),
  new SlashCommandBuilder().setName('setwelcome').setDescription('Atur channel dan pesan welcome member baru')
    .setDefaultMemberPermissions(admin)
    .addChannelOption((o) => o.setName('channel').setDescription('Channel welcome').setRequired(true).addChannelTypes(ChannelType.GuildText))
    .addStringOption((o) => o.setName('pesan').setDescription('Pesan custom, pakai {user} {server} {memberCount}').setRequired(false)),
  new SlashCommandBuilder().setName('setautorole').setDescription('Atur role otomatis untuk member baru')
    .setDefaultMemberPermissions(admin)
    .addRoleOption((o) => o.setName('role').setDescription('Role untuk member baru').setRequired(true)),
  new SlashCommandBuilder().setName('ping').setDescription('Cek bot online'),
].map((c) => c.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    if (!process.env.CLIENT_ID) throw new Error('CLIENT_ID belum diisi di file .env');
    const route = process.env.GUILD_ID
      ? Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID)
      : Routes.applicationCommands(process.env.CLIENT_ID);
    await rest.put(route, { body: commands });
    console.log(`Command terdaftar: ${commands.map((c) => '/' + c.name).join(', ')}${process.env.GUILD_ID ? ' (guild ini saja)' : ' (global)'}`);
  } catch (err) {
    console.error('Gagal daftar command:', err.message);
    process.exit(1);
  }
})();
