# Catatan kerja

Baca berkas ini di awal setiap sesi.

## Tahap 1, fondasi (25 Desember 2026)

### Keputusan

| Keputusan | Alasan |
|---|---|
| Hanya satu tema, tanpa mode gelap | PRD hanya menetapkan satu susunan warna. |
| Passkey dari starter kit dibuang | Tidak diminta PRD. |
| `laravel/boost` tidak dipasang | Starter kit yang sekarang tidak lagi memintanya. |
| Foto botol memakai tabel `perfume_images` dengan `bottle_id` | Satu alur unggah untuk foto parfum dan foto kode batch. |
| Foto asli disimpan di folder privat, yang tampil hanya hasil WebP | Metadata foto, termasuk lokasi, tidak ikut terbuka. |
| Kolom `official_video_url` dan `notes_source_url` | Usulan di `REFERENSI-PARFUM.md`. Tautan video hanya dari TikTok atau YouTube. |
| Parfum tidak bisa dihapus, hanya disembunyikan | Riwayat stok dan pesanan harus tetap utuh. |
| Isi awal botol tidak bisa diubah | Modal per ml dan riwayat bergantung padanya. Jika salah isi, nonaktifkan botol lalu buat baru. |
| Parfum hanya bisa ditampilkan jika punya minimal satu harga | Mencegah halaman tanpa tombol beli. |
| `sillo:make-admin` menolak akun yang emailnya belum terverifikasi | Orang lain bisa mendaftar lebih dulu memakai email pemilik. |
| `reserve` untuk pesanan yang masih tertahan tidak melakukan apa pun | Aman jika terpanggil dua kali. |

### Pengamanan stok

- Semua perubahan volume lewat `App\Services\Stock\StockService`. Kolom volume tidak fillable.
- Di dalam transaksi, kunci diambil dulu, baru data dibaca. MariaDB 11.6 ke atas menolak kunci atas data yang sudah berubah sejak snapshot dibuat.
- Tes bersamaan memakai dua proses PHP. Saat `lockForUpdate` dihapus, tes ini gagal, jadi tesnya memang menguji kuncinya.

### Belum ada

- Halaman pengaturan. Susut masih memakai nilai bawaan 3 (0,3 ml) dari `Setting::shrinkage()`.
- Kolom pembeli, alamat, dan uang di `orders`. Ditambahkan di tahap 3.
- `StockService::pour` belum memeriksa status pesanan. Pemeriksaannya masuk ke alur tuang di tahap 4.
- Beranda masih halaman sementara. Rancangannya ada di `docs/desain`.

## Beranda 3D (25 Desember 2026)

Mengikuti `PROMPT-BERANDA new.md`. Baru langkah 1 (pembuka) dan 2 (terurai) yang dibangun, menunggu persetujuan sebelum langkah 3 sampai 6.

| Keputusan | Alasan |
|---|---|
| Paket baru: `three`, `@react-three/fiber`, `@react-three/drei`, `gsap` | Diminta prompt. Semuanya hanya dimuat di beranda, setelah headline dan tombol tampil. |
| Material bawaan `cairan` dan `kaca` diganti di kode | Cairan bawaan memakai transmission, jadi tidak terlihat dari balik kaca. |
| Botol berdiri di tepi huruf "o" | Kedua huruf "l" berbentuk botol di logo harus tetap terlihat. |
| Kata SILLO memudar saat botol terurai | Kalau tetap ada, nama bagian menimpa hurufnya. |
| Cairan tetap penuh di langkah 2 | Botol yang tiba-tiba kosong terasa janggal. Dikosongkan di awal langkah 3. |

Belum ada: langkah 3 sampai 6, versi gambar diam untuk langkah 2 dan seterusnya, penurunan kualitas otomatis saat fps rendah, dan bagian toko. Gambar diam pembuka di `public/images/beranda` diambil dari adegannya, jadi perlu diambil ulang jika kamera, cahaya, atau botol berubah.
