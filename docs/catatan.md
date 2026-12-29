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

- Perkiraan pemakaian per ukuran. Diisi pemilik di `/admin/pengaturan`. Selama kosong, barisnya tidak tampil.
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
| Bagian atas halaman parfum setinggi layar, sisi kirinya digelapkan | Diminta pemilik. Bagian krem tidak mengintip, dan tulisan di area beli mudah dibaca. |
| Bayangan botol di dinding pada `lebar-*.webp` dan `kosong-lebar-*.webp` digambar ulang | Bayangan hasil render mirip lampu. Kalau gambarnya dirender ulang, perbaikan ini ikut hilang. |
| "Notes utama" di bagian atas adalah notes pertama dari top, middle, dan base | Tulis notes yang paling terasa di urutan pertama saat mengisi data parfum. |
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

Dicoba di Chromium pada lebar 360, 768, 1024, 1440, dan 1920: tidak ada gulir horizontal atau error console, selain status 404 di halaman 404. Pemutar TikTok belum dicoba sampai videonya berjalan, karena jaringan tempat mencobanya tidak bisa membuka TikTok.

## Transaksi sampai siap tayang, tahap 3 sampai 7 (26 Desember 2026)

| Keputusan | Alasan |
|---|---|
| Pembayaran dan ongkir memakai versi tiruan selama kuncinya kosong, dan hanya di `local` atau `testing` | Di server, kunci yang kosong harus terlihat sebagai kesalahan. |
| Pesanan tanpa akun masuk ke akun saat halaman Pesanan dibuka, setelah emailnya terverifikasi | Orang lain tidak bisa mengambil pesanan dengan mendaftar memakai email pembeli. |
| Ulasan memakai nama depan penerima, dan pembeli diberi tahu di formulirnya | Nama lengkap tidak ikut terbuka di toko. |
| Pembeli tanpa akun juga bisa menulis ulasan dari halaman pesanannya | Yang dibuktikan adalah pesanannya, bukan akunnya. |
| Halaman "Tulis ulasan" mengikuti hasil edit pemilik di Figma | Layar 39. |
| Kata sandi baru ditulis sekali, dengan tombol "Lihat" | Sesuai desain. Server tetap menerima konfirmasinya dari formulir. |
| Bagian "Kapan dikirim" di halaman Pengiriman diisi dari `/admin/pengaturan` | Pemilik belum menentukan waktunya, jadi bagiannya tidak tampil selama kosong. |
| Data produk tidak memuat nilai kalau belum ada ulasan | Tidak ada nilai buatan. |
| `robots.txt` dan sitemap dibuat oleh aplikasi | Alamatnya mengikuti `APP_URL`. |
| Header `Link` untuk preload dibuang | Ukurannya sekitar 8 KB dan bisa ditolak nginx. HTML sudah memuat preload yang sama. |
| CSP hanya berlaku pada hasil build | Server Vite memakai port lain dan skrip sisipan. |
| Animasi pembuka hanya di beranda, memakai berkas logo asli | Pengunjung yang datang dari Google ke halaman parfum tidak perlu menunggu. |
| Warna, kata, dan ukuran label 50 x 30 mm masih contoh | Kertas label belum ditentukan pemilik. |

### Hasil uji (26 Desember 2026)

Alur kuis, paket coba, checkout tanpa akun, pembayaran tiruan, daftar tuang, resi, selesai, dan ulasan berjalan penuh di lebar 360 px.

Kecepatan pada simulasi HP (1,6 Mbps, jeda 150 ms, CPU diperlambat 4 kali, dengan gzip dan SSR):

| Halaman | LCP |
|---|---|
| Beranda | 1,2 detik |
| Koleksi | 2,4 detik |
| Parfum | 2,1 detik |
| Kuis | 0,8 detik |
| Paket coba | 2,2 detik |

Tidak ada pergeseran tata letak atau gulir horizontal. Nama tombol, label isian, urutan judul, dan kontras teks di latar polos diperiksa dengan skrip. Pembaca layar sungguhan belum dicoba.

### Belum terbukti

- Midtrans asli. RajaOngkir sudah dicoba, kecuali lacak resi dan tarif J&T di situsnya (lihat bagian uji 28 Desember).
- Email lewat SMTP sungguhan.
- Cetak label di printer.
- Server produksi. Panduannya ada di [TAYANG.md](TAYANG.md).

## Uji Midtrans dan RajaOngkir asli (28 Desember 2026)

Dicocokkan dengan dokumentasi resmi. RajaOngkir sudah diuji dengan kunci asli, Midtrans belum.

| Keputusan | Alasan |
|---|---|
| Tanda tangan notifikasi diperiksa dengan `MIDTRANS_SIGNATURE_KEY`, bukan Server Key | Midtrans memisahkan kedua kunci ini. Di akun baru nilainya berbeda, jadi semua kabar pembayaran akan ditolak. |
| Kunci tanda tangan yang kosong langsung menjadi kesalahan | Kalau diam-diam memakai Server Key, pesanan yang sudah dibayar tidak berubah status dan sebabnya sulit dilihat. |
| Balasan 404 dari pencarian alamat RajaOngkir berarti tidak ada hasil | Pembeli yang salah ketik sebelumnya melihat pesan gangguan. |
| Kota asal contoh memakai nomor Menteng yang asli (17620) | Nomor karangan 2 adalah tempat lain di RajaOngkir, jadi ongkirnya salah begitu kunci diisi. |

### Hasil RajaOngkir (29 Desember 2026)

Dari Menteng, Jakarta, 1 kg, dalam rupiah:

| Tujuan | JNE | SiCepat REG | AnterAja REG | J&T EZ |
|---|---|---|---|---|
| Menteng | 10.000 (CTC) | 8.000 | 9.000 | 10.000 |
| Coblong, Bandung | 12.000 | 11.000 | 11.300 | 15.000 |
| Gubeng, Surabaya | 20.000 | 18.000 | 19.300 | 18.000 |
| Denpasar Selatan | 30.000 | 27.000 | 28.600 | 27.000 |
| Abepura, Jayapura | 137.000 | 120.200 | 135.700 | 100.000 |

- JNE sama dengan jne.co.id di kelima tujuan. Di situs JNE, asalnya Jakarta dan sebagian tujuannya dipilih per kota, bukan per kecamatan.
- SiCepat dan AnterAja sama dengan situsnya di empat tujuan luar kota. Menteng ke Menteng belum dibandingkan. Asal di situs SiCepat hanya bisa "Jakarta".
- J&T belum dibandingkan karena situsnya meminta captcha.
- 200 gram ke Bandung ditagih sama dengan 1 kg.
- Nomor tujuan yang tidak ada dan kunci yang salah menjadi kesalahan, bukan ongkir Rp0.
- Paket gratis RajaOngkir dibatasi 100 permintaan per hari.
- Lacak resi belum dicoba.

## Penutup beranda dan gulir magnet (26 Desember 2026)

| Keputusan | Alasan |
|---|---|
| Penutup beranda sekaligus menjadi footer-nya | Diminta: hijau memenuhi layar tanpa sisa bagian lain. Halaman lain tetap memakai footer biasa. |
| Lima foto di lantai adalah render dari model 3D Sillo | Foto asli belum ada. Ganti `public/images/beranda/foto-*.webp` (800 x 600) dengan nama yang sama. |
| Adegan 3D penutup hanya di komputer, HP memakai gambar diam | Aturan yang sama dengan adegan pembuka. |
| Gulir ditarik oleh kode sendiri, bukan `scroll-snap` CSS | Bagian yang lebih tinggi dari layar, seperti rak parfum, tetap harus bisa digulir bebas. |
| Latar bagian yang masuk tumbuh ke atas, bukan membesar dari ukuran kecil | Diminta pemilik: sisi kiri dan kanan harus selalu penuh. |
| "Botol besarnya bisa nanti." menjadi bagian sendiri sebelum adegan penutup, dan penutupnya memakai kalimat lain | Diminta pemilik. |
| Tarikan, latar membesar, dan tinta mati jika perangkat meminta gerak dikurangi | Aksesibilitas. |
| Garis kata Sillo raksasa di pembuka ditebalkan dari 2,2 ke 5 satuan | Diminta pemilik. Hanya saat ditampilkan (`components/home/brand.ts`), berkas di `docs/brand` tidak diubah. |
| Kata Sillo raksasa di penutup memakai huruf S, I, O dari font Inter Display Bold, dan dua "l" tetap tabung | Dipilih pemilik dari beberapa contoh, khusus penutup. Pembuka tetap memakai bentuk logo. Bentuknya disimpan di `components/home/kata-sillo.svg`, jadi fontnya tidak perlu diunduh pengunjung (lisensi SIL OFL). Logo di `docs/brand` tidak diubah. |
| Header beranda memakai ikon dua botol selama kata raksasa terlihat | Diminta pemilik, supaya nama Sillo tidak tampil dua kali. |
| Versi pamer di Vercel memakai Supabase (PostgreSQL), komputer lokal tetap MySQL | Diminta pemilik. Semua tes dijalankan di keduanya. |

Gambar `pembuka-*.webp` perlu diambil ulang jika kata raksasanya berubah. Gambar `penutup-*.webp` diambil dari adegannya, jadi perlu diambil ulang jika kamera, cahaya, botol, atau foto lantainya berubah.

Tes header keamanan gagal selama `composer dev` menyala, karena CSP memang dilonggarkan untuk server Vite. Matikan dulu sebelum menjalankan tes.

Diperiksa di Chrome dengan roda gulir, sentuhan, dan tombol Tab. Uji WebKit ada di bagian berikutnya.

## Tampilan di Safari dan HP (28 Desember 2026)

| Keputusan | Alasan |
|---|---|
| Latar beranda setinggi `lvh`, teks dan tombolnya tetap di dalam `svh` | Saat bilah browser HP mengecil, bagian bawah layar tidak boleh kosong. Saat bilahnya penuh, tombol tidak boleh tertutup. |
| Kanvas adegan pembuka lebih tinggi dari layar, tetapi komposisinya tetap dihitung dari `svh` | Letak botol dan teks tidak berubah. Tambahannya hanya lanjutan lantai. |
| Pemberitahuan "Sudah masuk keranjang" menempel di layar | Di HP tombolnya jauh di bawah, jadi pemberitahuannya muncul di luar layar. |
| Tepi atas kata Sillo raksasa dibatasi di layar tegak (`WORD_TOP` di `layout.ts`) | Di tablet katanya menabrak menu. `pembuka-sedang.webp` diambil ulang. |
| Paket coba di tablet memakai gambar persegi dari beranda | Judulnya menimpa botol. |
| Tombol kuis menempel di bawah layar HP | Di layar pendek tombolnya terpotong. |

Diperiksa di WebKitGTK 2.52 pada lebar 360, 390, 768, dan 1440 dengan data contoh: tidak ada gulir horizontal, dan gulir magnet berhenti di tepi bagian. Bilah browser HP ditiru dengan membedakan nilai `svh` dan `lvh`. iPhone sungguhan, sentuhan jari, keyboard layar, dan kelancarannya belum diuji.

## Daftar tunggu pembukaan (28 Desember 2026)

Alamatnya `/kabari`, hanya di versi pamer.

| Keputusan | Alasan |
|---|---|
| Isian email, bukan tautan Instagram atau WhatsApp | Dipilih pemilik. Daftarnya bisa dihubungi saat toko buka. |
| Hanya email dan waktu setuju yang disimpan | Nama, nomor HP, dan alamat IP tidak dibutuhkan untuk satu kabar. |
| Halaman dan tautannya baru tampil setelah `contact.email` di tabel `settings` diisi | Pengunjung harus punya alamat untuk minta datanya dihapus. |
| Email yang sudah terdaftar mendapat jawaban yang sama | Orang lain tidak bisa mengecek siapa yang mendaftar. |
| Batas 5 kiriman per menit dihitung di controller | Pesannya tampil di formulir. Hitungannya terpisah di tiap salinan server Vercel. |
| Batas 200 pendaftar baru dalam 24 jam dihitung di database | Berlaku untuk semua salinan server. |
| Row Level Security aktif di PostgreSQL tanpa aturan izin | Kunci kedua kalau skema `sillo` suatu saat terbuka lewat API Supabase. |
| Tidak ada email konfirmasi | Diminta pemilik: tidak ada pesan ke pendaftar. Akibatnya orang bisa memasukkan email milik orang lain. |
