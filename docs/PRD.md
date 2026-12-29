# PRD: Sillo, toko decant parfum

Status: draf, menunggu persetujuan pemilik
Tanggal: 25 Desember 2026

Tanda **[usulan]** berarti keputusan penulis PRD, bukan permintaan pemilik. Pemilik boleh mengubahnya.

## 1. Ringkasan

Sillo menjual decant parfum ukuran 2, 5, dan 10 ml dari koleksi pribadi pemilik. Nama Sillo berasal dari *sillage*, jejak wangi yang tertinggal saat seseorang lewat.

Kalimat utama: **"Kenali wanginya dulu, baru beli botolnya."**

**Alasan dibuat:** pemilik punya banyak parfum dan melihat peluang menjualnya dalam ukuran kecil. Usaha baru mulai, belum punya pelanggan atau ulasan.

**Yang membedakan [usulan]:** kurasi, kesan pribadi pemilik untuk tiap parfum, paket coba, dan keterbukaan soal botol sumber. Sillo tidak bersaing sebagai yang termurah.

## 2. Pengguna

| Pengguna | Kebutuhan | Pintu masuk di beranda |
|---|---|---|
| Pemula yang takut salah beli | Dibantu memilih dengan bahasa sederhana | **Bantu aku pilih**: kuis dan paket coba |
| Penggemar parfum | Detail aroma, kode batch, sisa ml | **Lihat semua koleksi** |
| Pembeli dengan budget terbatas | Harga jelas dan promo | **Sesuai budget** |
| Admin (pemilik, satu orang) | Mengurus stok, pesanan, dan untung | Halaman `/admin` |

Ketiga pembeli memakai halaman produk yang sama: penjelasan sederhana di atas, detail lengkap di bawah.

## 3. Tujuan dan batasan

**Tujuan**
1. Pembeli bisa menemukan parfum, membayar, dan melacak kiriman tanpa chat manual.
2. Stok ml tidak pernah terjual melebihi isi botol.
3. Pemilik tahu untung per parfum.

**Tidak termasuk versi ini:** aplikasi HP, banyak penjual, langganan bulanan, COD, pengiriman luar negeri, penjualan botol utuh, poin, rekomendasi berbasis AI.

**Yang tidak boleh terjadi**
- Menjual ml yang tidak ada.
- Ulasan, jumlah pembeli, atau hitung mundur palsu.
- Mengklaim decant berizin BPOM, atau mengesankan Sillo sebagai penjual resmi suatu merek.
- Memakai logo merek parfum atau foto resminya tanpa izin. Gunakan foto botol milik sendiri.

## 4. Pendekatan

| Pendekatan | Untung | Rugi |
|---|---|---|
| **Laravel + Inertia + React (dipilih)** | Toko dan admin satu proyek; transaksi stok aman di satu database | Perlu hosting PHP |
| Next.js + Supabase | Mudah tayang | Aturan stok dan pembayaran tersebar |
| Shopify / WooCommerce | Paling cepat jadi | Stok ml bersama antarukuran sulit, desain terbatas |

Dipilih karena satu botol dipakai bersama oleh tiga ukuran, dan dua orang bisa membeli ml terakhir bersamaan.

## 5. Aturan stok (bagian terpenting)

1. Stok dicatat per **botol fisik**, bukan per ukuran. Satu parfum bisa punya beberapa botol.
2. Volume disimpan sebagai bilangan bulat **persepuluh ml** (5 ml = 50). Jangan memakai float.
3. Tiap decant memakai `ukuran + susut`. Susut bawaan 0,3 ml per decant **[usulan]**, bisa diubah di pengaturan.
4. Satu decant harus berasal dari **satu botol**. Isi dua botol tidak dicampur.
5. Volume bebas per botol = `sisa_ml - ml_dipesan`.
6. Jumlah decant tersedia = jumlah dari `floor(volume bebas / (ukuran + susut))` untuk setiap botol aktif. Contoh: botol dengan volume bebas 70 ml cukup untuk 13 decant 5 ml.
7. Saat pesanan dibuat, ml **dipesan** di botol tertentu selama 60 menit **[usulan]**. Pakai transaksi database dan `lockForUpdate`, kunci botol berurutan menurut id.
8. Pilih botol dengan volume bebas paling kecil yang masih cukup, supaya botol lama habis dulu **[usulan]**.
9. Saat pembayaran kedaluwarsa atau pesanan dibatalkan sebelum dituang, pesanan ml dilepas.
10. Saat admin menandai item **sudah dituang**, `sisa_ml` dan `ml_dipesan` sama-sama berkurang.
11. Koreksi manual (tumpah, selisih ukur) wajib punya alasan. Semua perubahan masuk `stock_movements`.
12. Keranjang tidak menahan stok. Ketersediaan diperiksa ulang saat checkout.

## 6. Fitur pembeli

### 6.1 Beranda
- Kalimat utama, tiga pintu masuk, parfum pilihan, penjelasan singkat cara decant dibuat, dan paket coba.

### 6.2 Kuis "Bantu aku pilih"
- 5 pertanyaan: dipakai untuk apa, suasana, aroma yang disukai, aroma yang dihindari, budget.
- Memakai skor dari tag parfum, bukan AI. Aroma yang dihindari menyingkirkan parfum tersebut.
- Hasil: 3 sampai 5 parfum yang stoknya ada, masing-masing dengan alasan satu kalimat, plus tombol "Coba semuanya dalam 2 ml".
- Bisa dipakai tanpa akun.

### 6.3 Katalog
- Cari nama atau merek. Filter: keluarga aroma, suasana, gender, rentang harga, ukuran tersedia. Urutkan: terbaru, harga, nama.
- Filter tersimpan di URL. Parfum habis tetap tampil dengan label "Habis" dan bisa disembunyikan.

### 6.4 Halaman parfum
- Atas: foto botol asli, nama, merek, karakter dalam satu kalimat, pilihan ukuran dan harga, tombol beli.
- **Penunjuk isi botol**: bentuk botol dari logo dengan tinggi cairan sesuai sisa isi botol sumber, disertai teks, misalnya "Sisa sekitar 40 dari 100 ml". Jika ada beberapa botol, tampilkan totalnya.
- Tengah: kesan pribadi pemilik, cocok dipakai kapan, ketahanan menurut pengalaman pemilik (ditandai sebagai pendapat).
- Bawah: top, middle, dan base notes, konsentrasi, tahun rilis, kode batch, foto kode batch.
- Ulasan pembeli dan parfum serupa.

### 6.5 Paket coba
- Pembeli memilih 5 parfum berbeda ukuran 2 ml, atau memilih paket yang disusun admin.
- Diskon paket diatur admin. Tiap isi paket mengikuti aturan stok di bagian 5.

### 6.6 Keranjang dan checkout
- Bisa checkout sebagai tamu **[usulan]**: nama, email, nomor HP, alamat.
- Ongkir dihitung otomatis. Hanya layanan kurir yang diaktifkan admin yang tampil.
- Voucher memotong harga barang, bukan ongkir.
- Ringkasan menampilkan barang, diskon, ongkir, dan total sebelum bayar.
- Server menghitung ulang semua harga. Angka dari browser tidak dipercaya.

### 6.7 Pembayaran
- Midtrans Snap: QRIS, GoPay, dan transfer bank. Metode lain menyusul.
- Status hanya berubah dari notifikasi server yang tanda tangannya valid, bukan dari halaman "berhasil" di browser.
- Notifikasi yang datang dua kali tidak boleh diproses dua kali.
- Pembayaran yang masuk setelah pesanan kedaluwarsa: coba pesan ulang stok. Jika tidak cukup, status menjadi `perlu_refund` dan admin diberi tahu.

### 6.8 Akun
- Daftar, masuk, verifikasi email, lupa kata sandi, alamat tersimpan, riwayat pesanan, wishlist.
- Tamu melacak pesanan dengan nomor pesanan dan email.
- Ulasan hanya dari pembeli yang pesanannya selesai, satu per parfum per pesanan, dan tampil setelah disetujui admin. Admin boleh menolak spam atau kata kasar, bukan ulasan yang sekadar negatif.

### 6.9 Daftar tunggu pembukaan
- Hanya di versi pamer, selama toko belum dibuka. Pengunjung meninggalkan email di `/kabari` untuk dikabari satu kali.
- Yang disimpan hanya email dan waktu setuju. Kotak persetujuan tidak dicentang dari awal.
- Sillo tidak mengirim pesan otomatis. Pemilik menghapus daftarnya paling lambat 30 hari setelah toko buka.

## 7. Fitur admin

| Bagian | Isi |
|---|---|
| Dashboard | Pesanan baru, yang harus dituang, `perlu_refund`, botol hampir habis |
| Parfum | Data, foto, tag, notes, kesan pribadi, harga per ukuran, tampil atau sembunyi |
| Botol | Isi awal, sisa, harga beli, kode batch, foto, koreksi stok, riwayat |
| Pesanan | Detail, ubah status, isi nomor resi, catatan |
| Daftar tuang | Semua decant yang harus dibuat, dikelompokkan per botol, dengan tanda "sudah dituang" |
| Label | Cetak label decant: ikon Sillo, nama parfum, ukuran, tanggal tuang, "di-decant oleh Sillo" |
| Paket, voucher, ulasan | Kelola dan setujui |
| Laporan | Penjualan dan untung per parfum dan per periode, unduh CSV |
| Pengaturan | Susut, biaya kemasan, kota asal, kurir aktif, provinsi yang tidak dilayani, kontak, **tombol tutup penjualan decant** |

**Tombol tutup penjualan decant:** jika aktif, checkout baru ditolak dan situs menampilkan pemberitahuan. Pesanan yang sudah dibayar tetap diproses.

**Rumus untung**
- Modal per ml = harga beli botol / isi awal
- Modal decant = `(ukuran + susut) x modal per ml + biaya kemasan`
- Untung = harga barang setelah diskon - modal decant - biaya pembayaran
- Ongkir tidak dihitung sebagai pendapatan.
- Harga jual dan modal disimpan di pesanan saat dibeli, jadi laporan lama tidak berubah.

## 8. Status pesanan

```
menunggu_bayar -> dibayar -> dituang -> dikirim -> selesai
menunggu_bayar -> kedaluwarsa | dibatalkan
dibayar        -> perlu_refund -> direfund
kedaluwarsa    -> dibayar | perlu_refund   (pembayaran terlambat)
```

- `dituang` tercapai saat semua item sudah dituang.
- `selesai`: pembeli mengonfirmasi, atau otomatis 7 hari setelah dikirim **[usulan]**.
- Refund dilakukan manual di dashboard Midtrans, lalu dicatat di admin.
- Email dikirim saat pesanan dibuat, dibayar, dikirim, dan direfund.

## 9. Pengiriman

- Ongkir dan pelacakan memakai RajaOngkir (Komerce) V2, `https://rajaongkir.komerce.id/api/v1`.
- Parfum termasuk cairan mudah terbakar. Semua layanan kurir **nonaktif** secara bawaan. Admin mengaktifkan satu per satu setelah memastikan ke kurir bahwa parfum diterima.
- Berat paket dihitung dari berat per ukuran ditambah kemasan, keduanya diatur admin.
- Jika RajaOngkir gagal, tampilkan pesan yang jelas dan tombol coba lagi. Jangan memakai ongkir Rp0.
- Hasil cek ongkir disimpan sementara untuk menghemat kuota.

## 10. Data utama

- `users`, `addresses`, `wishlists`
- `perfumes`, `perfume_images`, `tags`, `perfume_tag`, `perfume_prices` (parfum, ukuran, harga)
- `bottles` (parfum, isi_awal, sisa, dipesan, harga_beli, kode_batch, status)
- `stock_movements` (botol, jenis, jumlah, alasan, item pesanan, pelaku)
- `bundles`, `bundle_items`, `vouchers`, `voucher_uses`
- `orders`, `order_items` (salinan nama, ukuran, harga, modal), `bottle_allocations` (item, botol, volume, status)
- `payments`, `payment_notifications` (isi asli, unik per kejadian), `shipments`
- `reviews`, `settings`, `waitlist_entries`

Uang disimpan sebagai bilangan bulat rupiah.

## 11. Desain

**Kesan:** berkelas, modern, tenang. Banyak ruang kosong dan garis tipis seperti logonya.

| Nama | Warna | Pakai untuk |
|---|---|---|
| Hijau tua | `#14201C` | Latar gelap, teks di latar terang |
| Gading | `#F4EFE6` | Latar utama |
| Krem | `#EDE6D6` | Teks dan garis di latar gelap |
| Emas | `#C6A15B` | Cairan dan aksen di latar gelap |
| Emas tua | `#A67F3A` | Aksen bentuk di latar terang, **bukan** untuk teks kecil |

- Huruf **[usulan]**: Jost (300 dan 400) untuk judul, Hanken Grotesk untuk teks isi.
- Ciri khas: penunjuk isi botol. Bentuk ini dipakai hanya untuk menunjukkan volume, bukan hiasan.
- Emas dipakai sedikit. Hindari gradasi, efek kaca, bayangan tebal, dan emoji.
- Foto memakai latar polos dan cahaya yang konsisten.
- Animasi pembuka versi web: SVG sekitar 1,5 detik, sekali per sesi, tidak menghalangi klik, dan dilewati jika pengguna memilih `prefers-reduced-motion`.
- Rancang dari layar HP (360 px) dulu, lalu desktop.
- Bahasa: Indonesia, sapaan "kamu", kalimat pendek. Istilah parfum selalu dijelaskan sekali.

## 12. Kebutuhan teknis

- Laravel 13, PHP 8.3 atau lebih baru, starter kit React (Inertia, TypeScript, Tailwind, shadcn/ui), MySQL 8 atau MariaDB.
- Queue untuk email dan notifikasi. Scheduler untuk pesanan kedaluwarsa dan pesanan selesai otomatis.
- Halaman toko dirender di server (Inertia SSR) dengan judul, deskripsi, dan data produk terstruktur agar mudah ditemukan di Google.
- Target: LCP di bawah 2,5 detik di HP dengan jaringan 4G. Gambar WebP atau AVIF dengan ukuran responsif.
- Aksesibilitas: WCAG 2.1 AA, bisa dipakai dengan keyboard, status stok tidak hanya ditunjukkan lewat warna.
- Keamanan: `/admin` khusus role admin dengan 2FA, pembatasan percobaan login, validasi di server, kunci API hanya di `.env`, unggahan hanya gambar.
- Privasi: simpan hanya data yang dibutuhkan untuk mengirim pesanan, ditambah email daftar tunggu (6.9). Sediakan halaman kebijakan privasi, pengiriman, dan pengembalian.

## 13. Syarat selesai

1. Botol dengan volume bebas 5,3 ml: dua pembeli checkout 5 ml bersamaan, tepat satu yang berhasil.
2. Botol berisi 10 ml tidak bisa menjual dua decant 5 ml, karena butuh 10,6 ml.
3. Dua botol berisi masing-masing 3 ml tidak bisa menjual satu decant 5 ml.
4. Pesanan yang tidak dibayar melepas stok setelah 60 menit.
5. Notifikasi Midtrans yang sama dikirim tiga kali hanya mengubah status satu kali. Notifikasi dengan tanda tangan salah ditolak.
6. Pembayaran terlambat saat stok habis menghasilkan `perlu_refund`.
7. Mengubah harga di browser tidak mengubah total yang dibayar.
8. Menandai item dituang dua kali hanya mengurangi stok satu kali.
9. Mengubah harga parfum tidak mengubah laporan pesanan lama.
10. Tombol tutup penjualan menolak checkout baru, tetapi pesanan yang sudah dibayar tetap bisa diproses.
11. Pengguna biasa tidak bisa membuka `/admin` atau pesanan orang lain.
12. Alur kuis, paket coba, checkout, bayar di sandbox, tuang, dan kirim berjalan penuh di layar HP.

## 14. Tahapan

1. **Fondasi:** proyek, tema, role, data parfum dan botol, layanan stok beserta tesnya
2. **Toko:** beranda, katalog, halaman parfum
3. **Transaksi:** keranjang, ongkir, Midtrans sandbox, status pesanan, email
4. **Operasional:** daftar tuang, label, resi, laporan
5. **Penemuan:** kuis, paket coba, voucher
6. **Akun:** wishlist, riwayat, ulasan
7. **Siap tayang:** SEO, aksesibilitas, kecepatan, keamanan, animasi pembuka

## 15. Risiko

| Risiko | Penanganan |
|---|---|
| **Aturan BPOM.** BPOM menyatakan kosmetik *share in jar* ilegal walaupun produk aslinya berizin. Pemilik memutuskan tetap berjalan tanpa bertanya ke BPOM. | Tombol tutup penjualan, tidak ada klaim izin BPOM. Ini tidak menghilangkan risiko hukumnya. |
| Kurir menolak atau menahan parfum | Kurir aktif hanya yang sudah dipastikan |
| Pembeli meragukan keaslian | Foto botol dan kode batch asli |
| Midtrans menolak jenis usaha ini | Daftar lebih awal, sebelum tahap 3 selesai. Buat lapisan pembayaran yang bisa diganti |

## 16. Yang perlu disiapkan pemilik

- Daftar parfum: nama, isi botol, sisa ml, harga beli, kode batch
- Foto botol dan kesan pribadi tiap parfum
- Harga jual per ukuran dan biaya kemasan
- Kota asal pengiriman dan kurir yang menerima parfum
- Akun Midtrans (untuk perorangan: KTP) dan RajaOngkir
- Domain, hosting, email toko, nomor WhatsApp
- Pengecekan nama Sillo: merek terdaftar, domain, akun Instagram
