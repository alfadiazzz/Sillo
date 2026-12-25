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

## Beranda 3D (25 Desember 2026)

Mengikuti `PROMPT-BERANDA new.md`. Keenam langkah adegan, versi gambar diamnya, dan bagian toko di bawahnya sudah dibangun.

| Keputusan | Alasan |
|---|---|
| Paket baru: `three`, `@react-three/fiber`, `@react-three/drei`, `gsap` | Diminta prompt. Semuanya hanya dimuat di beranda, setelah headline dan tombol tampil. |
| Material bawaan `cairan` dan `kaca` diganti di kode | Cairan bawaan memakai transmission, jadi tidak terlihat dari balik kaca. |
| Botol berdiri di tepi huruf "o" | Kedua huruf "l" berbentuk botol di logo harus tetap terlihat. |
| Kata SILLO memudar saat botol terurai | Kalau tetap ada, nama bagian menimpa hurufnya. |
| Cairan tetap penuh di langkah 2 | Botol yang tiba-tiba kosong terasa janggal. Dikosongkan di awal langkah 3. |
| Parfum di langkah 6 dipilih lewat kolom `scene_color` di formulir admin | Parfum tanpa warna adegan, tersembunyi, atau habis tidak ikut. Paling banyak tiga, urut id. |
| Bahan yang belum punya model dilewati | Supaya bahan yang tampil selalu sesuai notes parfumnya. |
| Kualitas turun bertahap saat di bawah 30 fps, lalu berganti ke gambar diam di langkah yang sama | Di bawah 10 fps langsung ke gambar diam, karena resolusi lebih rendah tidak akan cukup. |
| Koleksi pilihan berisi enam parfum terbaru yang bisa dibeli | Belum ada pilihan manual dari admin. |
| Bagian kesan pemilik parfum memakai parfum pertama yang sudah punya kesan | Hilang sendiri kalau belum ada parfum yang bisa dibeli. |
| Gambar diam langkah 6 memakai botol berlabel polos | Gambarnya tetap, sedangkan parfumnya bisa diganti dari admin. |

Yang belum ada:

- Perkiraan pemakaian per ukuran. Dibaca dari pengaturan `usage_estimates`, tetapi halaman admin untuk mengisinya belum dibuat. Selama kosong, barisnya tidak tampil.
- Kuis dan paket coba. Pintu masuknya tampil dengan tulisan "Segera dibuka". Isi `href` di `components/home/shop/entrances.tsx` saat halamannya jadi.
- Foto dan stok botol parfum asli.
- Angka fps di perangkat nyata. Di HP pemilik adegannya sudah lancar.

Gambar diam di `public/images/beranda` diambil dari adegannya dalam empat bentuk layar, jadi perlu diambil ulang jika kamera, cahaya, atau botol berubah. Untuk mengambilnya di komputer tanpa GPU, build dengan `VITE_SCENE_LOCKED=1` supaya penurunan kualitas otomatis mati.

Gambar `paket-*.webp` memakai botol, material, dan cahaya yang sama, tetapi disusun di halaman terpisah di luar repo.

### Hasil uji (25 Desember 2026)

Selain kelancaran di HP, semuanya simulasi di komputer tanpa GPU.

| Syarat | Hasil |
|---|---|
| Fps desktop dan HP | Lancar di HP menurut pemilik, tipe HP belum dicatat. Angka fps belum diukur. |
| Headline dan tombol di HP 4G (1,6 Mbps, CPU diperlambat 4 kali) | 2,3 detik, sebelum 3D siap |
| Lebar 360, 768, 1440 | Tidak ada gulir horizontal, botol tidak terpotong |
| Gulir cepat, gulir mundur, Tab, "Lewati ke koleksi", kembali dari halaman lain | Berjalan |
| `prefers-reduced-motion` dan WebGL mati | Enam bagian bergambar diam, tanpa mengunduh 3D |
| Lighthouse mobile, Accessibility | 100 |
| Lighthouse mobile, Performance | 92 sampai 93 dengan gambar diam, 64 sampai 65 dengan 3D. Target 80 belum tercapai untuk 3D. Tanpa beban gambar GPU, perkiraannya 71 sampai 76. |
| Error console | Tidak ada |
| Memori setelah 5 kali keluar-masuk | Tetap 13,4 MB |

## Halaman parfum dan katalog (25 Desember 2026)

Alamatnya `/parfum/{slug}` dan `/koleksi`. Desainnya ada di Figma "Sillo", salinannya di `docs/desain/parfum-katalog`.

| Keputusan | Alasan |
|---|---|
| Bagian atas halaman parfum memakai botol decant Sillo, bukan foto botol asli seperti di PRD 6.4 | Disetujui pemilik. Foto botol asli dan foto kode batch tampil di sebelah penunjuk isi. |
| Cairan di `public/images/botol` tembus pandang, warnanya dari `scene_color` | Satu gambar cukup untuk semua parfum. Parfum tanpa warna memakai warna emas. |
| Bagian yang datanya kosong tidak ditampilkan | Tidak ada isian pengganti yang bisa dikira data asli. |
| Judul "Kesan pemilik parfum" selalu disertai sumbernya | Isinya rangkuman ulasan Shopee dan Tokopedia, bukan ulasan pelanggan Sillo. Baris sumbernya tetap di kode (`components/impression-source.tsx`), jadi jangan mengisi kolom ini dengan pendapat lain. |
| Sumber notes ditulis dengan nama situsnya | Sebagian notes tidak berasal dari situs resmi merek. |
| Pemutar TikTok atau YouTube baru dimuat setelah ditekan | Pembeli tidak dilacak sebelum memilih memutar. |
| "Wanginya berdekatan" dihitung dari jumlah tag aroma yang sama | Hanya parfum yang bisa dibeli, paling banyak empat. |
| Filter tersimpan di alamat, isian yang tidak dikenal diabaikan | Hasil filter bisa dibagikan, dan tautan lama tetap terbuka. |
| Di dalam satu kelompok filter cukup cocok salah satu, antar kelompok harus cocok semua | Buah atau Manis, dan untuk Malam. |
| Kalau ukuran dipilih, harga dan urutan ikut ukuran itu | Hanya parfum yang bisa dibeli dalam ukuran itu yang tampil. |
| Parfum habis tetap tampil di urutan paling belakang | Bisa disembunyikan lewat filter. |
| Filter dihitung di PHP tanpa pembagian halaman | Stok dihitung per botol, dan isi rak hanya puluhan parfum. |
| Kelompok tag `kegunaan` belum jadi filter | Tidak ada di desain. |

Yang belum ada:

- Tombol beli. Tempatnya berisi "Pemesanan belum dibuka" sampai tahap 3.
- Ulasan pembeli dan wishlist, di tahap 6.
- Data terstruktur dan sitemap untuk mesin pencari, di tahap 7.

Dicoba di Chromium pada lebar 360, 768, 1024, 1440, dan 1920: tidak ada gulir horizontal atau error console, selain status 404 di halaman 404. Pemutar TikTok belum dicoba sampai videonya berjalan, karena jaringan tempat mencobanya tidak bisa membuka TikTok.
