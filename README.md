# Discord Auto Builder Bot

Bot Discord yang membangun server otomatis dari template: role, kategori, channel text/voice, permission, dan pesan pembuka dibuat dalam satu perintah.

## Fitur lengkap

- `/setup` - bangun server dari template, bisa pilih pakai tombol atau ketik nama template (ada autocomplete, termasuk template custom)
- `/panel` - buka panel berisi tombol semua template
- `/templates` - lihat daftar template bawaan dan custom
- `/backup nama:...` - simpan struktur server saat ini (role, kategori, channel, permission) jadi template custom
- `/deletetemplate nama:...` - hapus template custom
- `/reset` - hapus semua channel dan role untuk bangun ulang dari bersih, dengan tombol konfirmasi dulu. Backup dulu sebelum reset
- `/setwelcome channel:... pesan:...` - welcome message untuk member baru. Placeholder: `{user}` `{server}` `{memberCount}`
- `/setautorole role:...` - member baru otomatis dapat role tersebut
- `/ping` - cek bot online
- Kategori STAFF private di semua template bawaan, hanya Admin/Moderator (atau Owner/Admin di Store) yang bisa melihat
- Pesan otomatis terisi di channel peraturan, cara-order, dan katalog
- Role, kategori, dan channel yang sudah ada dilewati, tidak dibuat dobel
- Semua perintah builder khusus Administrator

Template custom dan pengaturan welcome/autorole tersimpan di folder `data/` dan tetap ada setelah bot restart.

## Template bawaan

| Template | Isi |
|---|---|
| Community | Informasi, Obrolan, Voice, Staff - role Admin, Moderator, Member |
| Gaming | Informasi, Community, Voice Mabar, Staff - role Admin, Moderator, Player |
| Store / Jualan | Informasi Toko, Transaksi, Support, Staff - role Owner, Admin, Customer |

Template bawaan bisa diubah di `templates.js`. Template custom hasil `/backup` tersimpan di `data/custom-templates.json`.

## Cara buat bot

1. Buka https://discord.com/developers/applications lalu klik New Application, beri nama bot
2. Menu Bot > Reset Token > salin token, simpan untuk `.env`
3. Menu Bot > Privileged Gateway Intents > aktifkan **Server Members Intent** (wajib untuk welcome dan auto role)
4. Menu OAuth2 > URL Generator > centang scope `bot` dan `applications.commands`, centang permission `Administrator`, lalu buka link yang dihasilkan untuk invite bot ke server kamu
5. Di menu General Information, salin Application ID untuk `CLIENT_ID`

## Cara jalanin

```bash
cp .env.example .env
# isi DISCORD_TOKEN dan CLIENT_ID di .env
npm install
npm run deploy
npm start
```

Isi `GUILD_ID` di `.env` kalau mau command muncul langsung di satu server saja. Kosongkan untuk global (bisa tunggu sampai 1 jam). Setiap habis update bot, jalankan `npm run deploy` lagi.

Setelah bot online: ketik `/panel` atau `/setup` di Discord.

## Catatan

- Role bot harus di posisi paling atas: Server Settings > Roles > drag role bot ke atas
- `/reset` menghapus pesan di semua channel secara permanen dan tidak bisa dikembalikan. Selalu `/backup` dulu
- Template hasil backup berlaku untuk bot dan folder `data/` yang sama. Pindah server tetap bisa selama botnya sama
- Jalan di Termux juga bisa: `npm install` lalu `npm start`
