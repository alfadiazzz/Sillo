# Panduan tayang

Untuk satu VPS kecil dengan Ubuntu. Hosting bersama biasa umumnya tidak cukup, karena toko ini butuh Node.js dan queue yang terus menyala.

Jangan menayangkan toko sebelum bagian "Sebelum menerima uang" di bawah selesai.

## Versi pamer di Vercel

Hanya untuk melihat-lihat, tanpa biaya. Akun, pesanan, pembayaran, dan admin tidak dibuka. Yang disimpan hanya email di daftar tunggu, dan Google diminta tidak memasukkannya ke pencarian.

1. Di Supabase, buka proyek `sillo`, lalu Connect. Salin alamat **Session pooler** (port 5432) dan ganti tulisan kata sandinya dengan kata sandi database. Kalau belum tahu, buat yang baru di Database Settings.
2. Buka https://vercel.com/new, masuk dengan akun GitHub pemilik repo, dan impor repo Sillo.
3. Tambahkan satu Environment Variable bernama `DB_URL` berisi alamat tadi, lalu tekan Deploy. Variabel lain yang ditawarkan Vercel dari `.env.example` tidak diperlukan, dan nilai pentingnya dikunci di `pamer.sh`. Jangan simpan alamat itu di repo atau chat.

Tabelnya ada di skema `sillo`, bukan `public`, supaya tidak terbuka lewat API Supabase. Parfum di komputer lokal dan di Supabase tidak tersambung. Paket gratis Supabase menjeda proyek yang sepi selama tujuh hari, dan membukanya lagi lewat tombol Resume project.

Vercel membangun `Dockerfile.vercel` setiap kali `main` berubah. Migrasi baru tidak ikut jalan sendiri. Pemeriksaan `pamer` di pull request membangun image-nya dan membuka halamannya dengan PostgreSQL.

### Daftar tunggu

Pengunjung meninggalkan email di `/kabari`. Untuk melihatnya, buka proyek `sillo` di Supabase, lalu Table Editor, skema `sillo`, tabel `waitlist_entries`. Daftarnya bisa diunduh sebagai CSV. Untuk menghapus satu orang, hapus barisnya di sana.

Formulirnya hanya tampil kalau baris `contact` di tabel `settings` berisi email, misalnya `{"email": "toko@contoh.com", "whatsapp": null}`. Email itu tampil di halaman Privasi. Kosongkan emailnya untuk menutup pendaftaran.

Hapus semua isi `waitlist_entries` paling lambat 30 hari setelah toko buka, sesuai janji di halaman Privasi.

Bagian lain di panduan ini untuk toko yang sungguhan.

## Yang dibutuhkan di server

- PHP 8.3 atau lebih baru dengan ekstensi `gd` (mendukung WebP), `mysql`, `mbstring`, `intl`, `curl`, dan `zip`
- MySQL 8 atau MariaDB, Node.js 22, Composer, nginx, dan Supervisor
- Domain dengan HTTPS

## Isi `.env`

Salin `.env.example`, jalankan `php artisan key:generate`, lalu ubah baris berikut. Kunci hanya ditulis di berkas ini, tidak pernah di repo.

| Baris | Isi |
|---|---|
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `APP_URL` | Alamat toko dengan `https://`. Dipakai di email, sitemap, dan data produk. |
| `LOG_LEVEL` | `warning` |
| `SESSION_SECURE_COOKIE` | `true` |
| `DB_*` | Database dan pengguna khusus Sillo, bukan `root` |
| `MAIL_*` | SMTP sungguhan. Tanpa ini pembeli tidak menerima email apa pun. |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_SIGNATURE_KEY` | Kunci sandbox dulu, dari Settings > Access Keys. Yang ketiga bernama Signature Secret Key dan dipakai memeriksa kabar pembayaran. |
| `MIDTRANS_PRODUCTION` | `false` sampai pemilik memutuskan menerima uang sungguhan |
| `RAJAONGKIR_API_KEY` | Kunci RajaOngkir V2 |

Pembayaran dan ongkir tiruan tidak jalan di luar komputer lokal. Kalau kuncinya kosong, checkout gagal dengan jelas dan tidak diam-diam memakai angka palsu.

## Memasang dan memperbarui

```bash
composer install --no-dev --optimize-autoloader
npm ci
npm run build:ssr
php artisan migrate --force
php artisan storage:link
php artisan optimize
php artisan queue:restart
php artisan inertia:stop-ssr
```

Perintah terakhir membuat Supervisor menyalakan SSR lagi dengan kode baru. Cadangkan database sebelum setiap `migrate`.

Admin pertama dibuat dengan `php artisan sillo:make-admin email-kamu@contoh.com`. Jangan menjalankan `db:seed` di server.

## Proses yang harus terus menyala

`/etc/supervisor/conf.d/sillo.conf`:

```ini
[program:sillo-queue]
command=php /var/www/sillo/artisan queue:work --tries=3 --max-time=3600
user=www-data
autostart=true
autorestart=true

[program:sillo-ssr]
command=php /var/www/sillo/artisan inertia:start-ssr
user=www-data
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
```

- **Queue** mengirim email dan memproses foto.
- **SSR** merender halaman di server untuk Google. Kalau mati, toko tetap jalan tetapi halamannya dirender di browser.

Penjadwal dipasang di cron milik `www-data`. Tanpa baris ini, pesanan yang tidak dibayar tidak melepas stok.

```
* * * * * cd /var/www/sillo && php artisan schedule:run >> /dev/null 2>&1
```

## nginx

Bagian yang penting saja. Versi PHP dan sertifikat disesuaikan dengan server.

```nginx
root /var/www/sillo/public;
index index.php;
client_max_body_size 20m;

gzip on;
gzip_types text/css application/javascript application/json image/svg+xml application/xml;

location /build/ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}

location / {
    try_files $uri $uri/ /index.php?$query_string;
}

location ~ \.php$ {
    include fastcgi_params;
    fastcgi_pass unix:/run/php/php8.3-fpm.sock;
    fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
}
```

Kompresi gzip wajib. Tanpa gzip, halaman utama tampil sekitar 3 detik di jaringan 4G lambat, dan dengan gzip sekitar 1,2 detik.

Kalau memakai Cloudflare atau perantara lain, atur `trustProxies` di `bootstrap/app.php`. Tanpa itu, pembatasan percobaan menganggap semua pembeli berasal dari satu alamat IP.

## Cadangan

Dua hal yang tidak bisa dibuat ulang: database dan foto di `storage/app`. Buat cadangan tiap malam dan simpan salinannya di luar server.

```bash
mysqldump --single-transaction sillo | gzip > /var/backups/sillo-$(date +\%F).sql.gz
tar -czf /var/backups/sillo-foto-$(date +\%F).tar.gz -C /var/www/sillo storage/app
```

Coba pulihkan sekali ke database kosong sebelum toko dibuka. Cadangan yang belum pernah dipulihkan belum tentu bisa dipakai.

## Sebelum menerima uang

1. Isi semua pengaturan di `/admin/pengaturan`: berat kemasan, kota asal, kurir yang sudah memastikan menerima parfum, kontak, dan waktu pengiriman.
2. Di dashboard Midtrans sandbox, isi alamat notifikasi `https://domain-kamu/midtrans/notifikasi`.
3. Bayar satu pesanan sandbox untuk tiap cara bayar. Pastikan jendela Midtrans terbuka dan status pesanan berubah sendiri. Kalau jendelanya kosong, lihat console browser: alamat yang ditolak perlu ditambahkan di `app/Http/Middleware/SecurityHeaders.php`.
4. Cek ongkir ke beberapa kota dan bandingkan dengan situs kurirnya. Ulangi dari kota asal yang sebenarnya: uji pertama memakai Menteng, Jakarta.
5. Lacak satu resi sungguhan.
6. Pastikan email pesanan sampai dan tidak masuk spam.
7. Setelah semuanya benar dan pemilik setuju, ganti ke kunci produksi dan ubah `MIDTRANS_PRODUCTION` menjadi `true`.

Kalau ada masalah setelah dibuka, pakai "Tutup penjualan" di pengaturan. Checkout baru ditolak, tetapi pesanan yang sudah dibayar tetap bisa diproses.
