# Sillo

Toko online decant parfum 2, 5, dan 10 ml. Laravel 13, Inertia, React, dan MySQL atau MariaDB.

- [docs/PRD.md](docs/PRD.md): kebutuhan dan aturan, sumber kebenaran proyek
- [docs/rencana.md](docs/rencana.md): tahapan pengerjaan
- [docs/catatan.md](docs/catatan.md): keputusan dan hal yang belum selesai
- [docs/TAYANG.md](docs/TAYANG.md): memasang di server

## Menjalankan di komputer sendiri

Butuh PHP 8.3 (dengan ekstensi GD yang mendukung WebP), Composer, Node.js 22, dan MySQL 8 atau MariaDB.

1. Buat dua database kosong: `sillo` dan `sillo_test`.
2. Salin `.env.example` menjadi `.env`, lalu isi `DB_USERNAME` dan `DB_PASSWORD`.
3. Pasang semuanya:

    ```bash
    composer setup
    php artisan storage:link
    php artisan sillo:make-admin email-kamu@contoh.com
    php artisan db:seed   # opsional, data bertanda [CONTOH]
    ```

4. Jalankan dengan `composer dev`, lalu buka http://localhost:8000/admin. Perintah ini juga menjalankan queue untuk email dan foto, serta penjadwal yang menutup pesanan kedaluwarsa.

Saat pertama masuk, admin diminta mengaktifkan verifikasi dua langkah. Simpan kode pemulihannya.

Selama kunci Midtrans dan RajaOngkir kosong, pembayaran dan ongkirnya tiruan. Semua alur tetap bisa dicoba tanpa uang sungguhan.

Di komputer sendiri, email tidak dikirim. Isinya ditulis ke `storage/logs/laravel.log`.

## Akun tes

Hanya untuk komputer sendiri. Repo ini terbuka untuk umum, jadi jangan memakai akun ini di server, dan jangan memakai kata sandinya di tempat lain. Seeder-nya menolak jalan kalau `APP_ENV` bukan `local`.

```bash
php artisan db:seed --class=TestAccountSeeder
```

| Akun    | Email                | Kata sandi         |
| ------- | -------------------- | ------------------ |
| Pembeli | `pembeli@sillo.test` | `sillo-lokal-2026` |
| Admin   | `admin@sillo.test`   | `sillo-lokal-2026` |

Admin wajib memakai verifikasi dua langkah. Setelah mengisi email dan kata sandi, pilih salah satu cara:

- **Kode dari HP.** Buka Google Authenticator atau aplikasi sejenis, pilih "Masukkan kunci penyiapan", lalu isi kunci `SILLOKOMPUTERLOK` dengan jenis "Berdasarkan waktu". Ketik enam angka yang muncul.
- **Kode pemulihan.** Tekan "Masuk dengan kode pemulihan", lalu isi `lokal-satu`. Tiap kode hanya bisa dipakai sekali. Kode berikutnya: `lokal-dua`, `lokal-tiga`, `lokal-empat`, `lokal-lima`, `lokal-enam`, `lokal-tujuh`, `lokal-delapan`.

Kalau kodenya habis atau kata sandinya terlanjur diganti, jalankan lagi perintah di atas. Akun lain tidak ikut berubah.

## Tes

```bash
php artisan test      # memakai database sillo_test
composer ci:check     # format, lint, tipe, dan semua tes
```

Tes tidak bisa memakai SQLite karena menguji penguncian baris.
