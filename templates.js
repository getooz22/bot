const { PermissionFlagsBits } = require('discord.js');

// Template server. Edit file ini untuk buat template sendiri.
// roles: dibuat dari atas ke bawah
// categories.privateRoles: kategori hanya bisa dilihat role ini + Admin/Owner
// channel.type: 'text' | 'voice'
// channel.privateRoles: channel hanya bisa dilihat role ini
// channel.readOnly: @everyone hanya bisa baca
// channel.message: pesan otomatis yang dikirim bot setelah channel dibuat

const ADMIN = [PermissionFlagsBits.Administrator];
const MOD = [PermissionFlagsBits.ManageMessages, PermissionFlagsBits.KickMembers, PermissionFlagsBits.MuteMembers];

const TEMPLATES = {
  community: {
    label: 'Community',
    description: 'Server komunitas umum: info, obrolan, sharing, voice, staff',
    roles: [
      { name: 'Admin', color: 0xe74c3c, permissions: ADMIN, hoist: true, mentionable: true },
      { name: 'Moderator', color: 0xe67e22, permissions: MOD, hoist: true, mentionable: true },
      { name: 'Member', color: 0x3498db, permissions: [], hoist: true, mentionable: false },
    ],
    categories: [
      {
        name: 'INFORMASI',
        channels: [
          { name: 'pengumuman', type: 'text', topic: 'Pengumuman resmi server', readOnly: true },
          {
            name: 'peraturan', type: 'text', topic: 'Peraturan server, wajib dibaca', readOnly: true,
            message: '**Peraturan Server**\n1. Saling menghormati sesama member\n2. Dilarang spam, flood, dan iklan tanpa izin\n3. Dilarang konten NSFW, SARA, dan ujaran kebencian\n4. Gunakan channel sesuai topiknya\n5. Keputusan Admin dan Moderator bersifat final\n\nMelanggar peraturan dapat dikenakan mute, kick, atau ban.',
          },
          { name: 'selamat-datang', type: 'text', topic: 'Sapa member baru di sini', message: 'Selamat datang di server. Baca dulu #peraturan, lalu perkenalkan diri di #general.' },
        ],
      },
      {
        name: 'OBROLAN',
        channels: [
          { name: 'general', type: 'text', topic: 'Obrolan umum' },
          { name: 'sharing', type: 'text', topic: 'Share link, karya, dan info menarik' },
          { name: 'media', type: 'text', topic: 'Khusus foto, video, dan meme' },
          { name: 'bot-command', type: 'text', topic: 'Khusus perintah bot' },
        ],
      },
      {
        name: 'VOICE',
        channels: [
          { name: 'Lobby', type: 'voice' },
          { name: 'Ngobrol 1', type: 'voice' },
          { name: 'Ngobrol 2', type: 'voice' },
        ],
      },
      {
        name: 'STAFF',
        privateRoles: ['Admin', 'Moderator'],
        channels: [
          { name: 'staff-chat', type: 'text', topic: 'Khusus staff, member tidak bisa melihat channel ini' },
          { name: 'staff-log', type: 'text', topic: 'Catatan dan laporan staff', readOnly: false },
          { name: 'Staff Voice', type: 'voice' },
        ],
      },
    ],
  },

  gaming: {
    label: 'Gaming',
    description: 'Server gaming: info, mabar, LFG, voice per tim, staff',
    roles: [
      { name: 'Admin', color: 0xe74c3c, permissions: ADMIN, hoist: true, mentionable: true },
      { name: 'Moderator', color: 0xe67e22, permissions: MOD, hoist: true, mentionable: true },
      { name: 'Player', color: 0x9b59b6, permissions: [], hoist: true, mentionable: true },
    ],
    categories: [
      {
        name: 'INFORMASI',
        channels: [
          { name: 'pengumuman', type: 'text', topic: 'Update game dan event', readOnly: true },
          {
            name: 'peraturan', type: 'text', topic: 'Peraturan server', readOnly: true,
            message: '**Peraturan Server**\n1. No cheat, no toxic berlebihan\n2. Dilarang spam dan iklan tanpa izin\n3. Hormati sesama player\n4. Gunakan channel LFG untuk cari tim, jangan di general',
          },
          { name: 'jadwal-mabar', type: 'text', topic: 'Jadwal mabar dan turnamen', readOnly: true },
        ],
      },
      {
        name: 'COMMUNITY',
        channels: [
          { name: 'general', type: 'text', topic: 'Obrolan umum' },
          { name: 'cari-tim', type: 'text', topic: 'LFG - cari teman mabar' },
          { name: 'clip-dan-media', type: 'text', topic: 'Clip gameplay dan screenshot' },
        ],
      },
      {
        name: 'VOICE MABAR',
        channels: [
          { name: 'Lobby Mabar', type: 'voice' },
          { name: 'Tim 1', type: 'voice' },
          { name: 'Tim 2', type: 'voice' },
          { name: 'AFK', type: 'voice' },
        ],
      },
      {
        name: 'STAFF',
        privateRoles: ['Admin', 'Moderator'],
        channels: [
          { name: 'staff-chat', type: 'text', topic: 'Khusus staff' },
          { name: 'Staff Voice', type: 'voice' },
        ],
      },
    ],
  },

  store: {
    label: 'Store / Jualan',
    description: 'Server toko online: katalog, order, testimoni, support, staff',
    roles: [
      { name: 'Owner', color: 0xf1c40f, permissions: ADMIN, hoist: true, mentionable: true },
      { name: 'Admin', color: 0xe74c3c, permissions: [PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.KickMembers], hoist: true, mentionable: true },
      { name: 'Customer', color: 0x2ecc71, permissions: [], hoist: true, mentionable: false },
    ],
    categories: [
      {
        name: 'INFORMASI TOKO',
        channels: [
          { name: 'pengumuman', type: 'text', topic: 'Promo dan info toko', readOnly: true },
          {
            name: 'cara-order', type: 'text', topic: 'Cara order dan pembayaran', readOnly: true,
            message: '**Cara Order**\n1. Cek produk dan harga di #katalog\n2. Tanya stok di #tanya-admin atau DM Admin\n3. Lakukan pembayaran sesuai instruksi Admin\n4. Produk dikirim setelah pembayaran terkonfirmasi\n5. Setelah menerima produk, mohon isi #testimoni\n\nSimpan bukti pembayaran sampai order selesai.',
          },
          {
            name: 'katalog', type: 'text', topic: 'Daftar produk dan harga', readOnly: true,
            message: '**Katalog Produk**\nDaftar produk dan harga akan diisi Admin di channel ini.\n\nEdit pesan ini atau kirim pesan baru dengan daftar produk terbaru.',
          },
          {
            name: 'peraturan', type: 'text', topic: 'Peraturan toko', readOnly: true,
            message: '**Peraturan**\n1. Dilarang spam dan promosi toko lain\n2. Transaksi di luar Admin bukan tanggung jawab toko\n3. Garansi berlaku sesuai ketentuan produk yang dibeli',
          },
        ],
      },
      {
        name: 'TRANSAKSI',
        channels: [
          { name: 'testimoni', type: 'text', topic: 'Testimoni pembeli' },
          { name: 'tanya-admin', type: 'text', topic: 'Tanya stok dan harga di sini' },
        ],
      },
      {
        name: 'SUPPORT',
        channels: [
          { name: 'bantuan', type: 'text', topic: 'Kendala order dan produk' },
          { name: 'Support Voice', type: 'voice' },
        ],
      },
      {
        name: 'STAFF',
        privateRoles: ['Owner', 'Admin'],
        channels: [
          { name: 'staff-chat', type: 'text', topic: 'Khusus Owner dan Admin toko' },
          { name: 'data-order', type: 'text', topic: 'Catatan order masuk, khusus staff' },
          { name: 'Staff Voice', type: 'voice' },
        ],
      },
    ],
  },
};

module.exports = { TEMPLATES };
