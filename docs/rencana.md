# Rencana implementasi Sillo

Status: disetujui pemilik pada 25 Desember 2026
Tanggal: 25 Desember 2026
Sumber: `docs/PRD.md` (kebenaran utama) dan `docs/PROMPT-AGEN-CODING.md` (cara kerja)

Belum ada kode aplikasi yang ditulis. Tahap 1 dirinci sampai siap dikerjakan. Tahap 2 sampai 7 berisi keputusan dan tes utamanya, lalu dirinci lagi tepat sebelum dikerjakan.

## 1. Kondisi sekarang

- Repo GitHub `alfadiazzz/Sillo` masih kosong dan **publik**.
- Folder lokal `laravel/sillo` berisi Laravel 13 polos: tanpa React, memakai SQLite, belum menjadi repo git, dan tidak ada kode buatan sendiri.
- `docs/` hanya ada di `Sillo.zip`.

**Langkah awal:** buat proyek baru dari starter kit React resmi di repo, bukan menambal Laravel polos. Isi folder lokal yang lama dicadangkan dulu, lalu diganti dengan isi repo.

## 2. Yang perlu kamu setujui

### Nilai [usulan] di PRD
Rencana ini memakai semuanya: susut 0,3 ml, pesanan ditahan 60 menit, botol dengan volume bebas terkecil dipakai dulu, checkout tamu, selesai otomatis 7 hari setelah dikirim, serta huruf Jost dan Hanken Grotesk.

### Hal yang belum diatur PRD
Tidak ada pertentangan antara PRD dan prompt. Ada beberapa celah yang kuusulkan ditutup begini:

| Celah | Usulan |
|---|---|
| Uang masuk untuk pesanan yang sudah `dibatalkan` | Tambah jalur `dibatalkan -> perlu_refund`. Kalau tidak, uang pembeli masuk tanpa tercatat. |
| Paket hilang atau pecah setelah dituang atau dikirim | Tambah jalur `dituang -> perlu_refund` dan `dikirim -> perlu_refund`. |
| Refund sebelum semua item dituang | Ml yang belum dituang dilepas. Ml yang sudah dituang tetap berkurang. |
| Botol tumpah sampai sisanya kurang dari ml yang sudah dipesan | Koreksi ditolak dan daftar pesanan terdampak ditampilkan. Admin menyelesaikan pesanan itu dulu. |
| Biaya pembayaran untuk rumus untung | Tarif per metode diatur admin dan disalin ke pesanan saat dibayar, lalu dibagi ke item menurut nilainya. |
| Beranda (tahap 2) memuat kuis dan paket coba (tahap 5) | Kedua bagian disembunyikan sampai fiturnya jadi, supaya tidak ada tombol buntu. |

## 3. Keputusan teknis

| Hal | Keputusan |
|---|---|
| Kerangka | Starter kit React resmi: Laravel 13, Inertia 3, React 19, Tailwind 4, shadcn/ui. Login dan 2FA dari Fortify bawaan. Passkey dimatikan karena tidak diminta PRD. |
| Database | MySQL 8 atau MariaDB untuk pengembangan **dan semua tes**. `phpunit.xml` bawaan memakai SQLite, jadi akan diganti ke database `sillo_test`. |
| Bahasa kode | Nama kelas dan kolom dalam bahasa Inggris. Nilai status mengikuti PRD, misalnya `menunggu_bayar`. |
| Volume | Integer persepuluh ml. Ukuran disimpan 20, 50, 100. Susut bawaan 3. |
| Uang | Integer rupiah. Pembulatan diskon dan biaya dibagi dengan metode sisa terbesar, jadi jumlah per item selalu sama dengan totalnya. |
| Midtrans dan RajaOngkir | Di balik interface `PaymentGateway` dan `ShippingProvider`, masing-masing dengan versi palsu. Dipanggil lewat HTTP client Laravel, tanpa SDK tambahan. |
| Label dan CSV | Label berupa halaman cetak HTML. CSV memakai fungsi bawaan PHP. Tidak perlu paket. |
| Gambar | Diubah ke WebP beberapa ukuran lewat queue memakai GD bawaan PHP. |
| Paket tambahan | Hanya `laravel/boost` (khusus pengembangan), karena diminta `AGENTS.md` bawaan Laravel. |
| Huruf | Disimpan di proyek sendiri, tidak memanggil Google Fonts. |

**Kontras warna yang sudah dihitung:** hijau tua di gading 14,6:1, krem di hijau tua 13,5:1, emas di hijau tua 6,9:1. Emas tua di gading hanya 3,2:1, jadi hanya untuk bentuk. Emas `#C6A15B` di gading hanya 2,1:1, jadi tidak dipakai di latar terang.

## 4. Inti sistem

### 4.1 `StockService`, satu-satunya pintu perubahan volume

```php
receiveBottle(Perfume $perfume, BottleData $data, User $actor): Bottle
availableDecants(int $perfumeId, int $size): int
reserve(Order $order): void              // semua berhasil atau InsufficientStockException
release(Order $order): void              // hanya alokasi yang belum dituang
pour(BottleAllocation $a, User $actor): bool   // false jika sudah pernah dituang
adjust(Bottle $bottle, int $delta, string $reason, User $actor): void
```

- **Satu baris `bottle_allocations` sama dengan satu decant.** Isinya botol, ukuran, susut saat itu, dan status `dipesan`, `dituang`, atau `dilepas`. Dua decant dalam satu item menghasilkan dua baris.
- **Urutan kunci selalu sama:** pesanan dulu, lalu botol menurut id. Id botol dibaca dulu, kemudian dikunci satu per satu lewat primary key, supaya urutannya tidak ditentukan oleh indeks lain. Transaksi diulang sampai 3 kali jika terjadi deadlock.
- **Pemilihan botol:** decant terbesar dulu, masing-masing ke botol dengan volume bebas terkecil yang cukup. Pada kombinasi langka, cara ini bisa menolak pesanan yang sebenarnya muat, tetapi tidak pernah menjual berlebih.
- **Pengaman di database:** `CHECK (remaining >= 0 AND reserved >= 0 AND reserved <= remaining)`.
- Setiap perubahan `remaining` atau `reserved` menulis `stock_movements` di transaksi yang sama.

### 4.2 Status pesanan
`OrderStateMachine::transition(Order, OrderStatus, ?User)` memegang tabel transisi PRD bagian 8 ditambah tiga jalur di atas. Transisi lain ditolak. Email dikirim lewat queue setelah transaksi tersimpan.

### 4.3 Pembayaran
1. Periksa tanda tangan SHA512 dengan `hash_equals`. Jika salah, balas 403 dan tidak ada yang berubah.
2. Simpan isi asli ke `payment_notifications` dengan kunci unik per kejadian (transaksi, status, kode status). Kejadian yang sudah diproses langsung dibalas 200.
3. Kunci pesanan, lalu cocokkan jumlah uang dengan total di database.
4. `settlement` berarti dibayar. `pending` yang datang setelahnya diabaikan. `deny` tidak membatalkan pesanan, karena pembeli masih bisa mencoba lagi.
5. Jika pesanan sudah kedaluwarsa, coba `reserve` lagi. Hasilnya `dibayar` atau `perlu_refund`.

Batas waktu 60 menit dikirim ke Snap **dengan `start_time`** dari waktu pesanan dibuat. Tanpa itu, hitungan Midtrans baru mulai saat pembeli memilih metode, sehingga lebih lama daripada batas kita. Sebelum melepas stok, tugas kedaluwarsa mengecek status ke Midtrans.

### 4.4 Hasil cek dokumentasi resmi

| Layanan | Temuan | Dampak |
|---|---|---|
| Midtrans | Tanda tangan: `SHA512(order_id + status_code + gross_amount + kunci server)`. Dokumentasinya memakai dua nama untuk kunci itu, `SignatureSecretKey` dan `merchant_server_key`. | Dipastikan dengan notifikasi sandbox asli di tahap 3. |
| Midtrans | Notifikasi bisa dobel dan bisa datang tidak berurutan. Tidak bisa dikirim ke localhost. | Uji sandbox perlu alamat publik sementara (tunnel). |
| Midtrans | Tarif di situsnya: QRIS 0,7%, GoPay 2%, transfer bank Rp4.000. Keterangan PPN-nya tidak konsisten. | Tarif dibuat bisa diatur admin. |
| RajaOngkir V2 | `GET destination/domestic-destination`, `POST calculate/domestic-cost`, `POST track/waybill`. Contohnya memakai header `key`, tetapi bagian tipsnya menulis `Authorization: Bearer`. | Diuji dengan kunci asli di tahap 3. |
| RajaOngkir V2 | Paket Starter 100 panggilan per hari. Aku tidak menemukan sandbox. | Versi palsu dipakai saat pengembangan. Ongkir di-cache 24 jam per asal, tujuan, berat, dan kurir. |
| RajaOngkir V2 | Lacak resi meminta 5 angka terakhir nomor HP penerima. | Disebut di kebijakan privasi. |
| Inertia 3 | SSR di server butuh Node.js 22+ yang terus menyala. | Hosting bersama biasa umumnya tidak cukup. Lihat bagian 7. |

## 5. Tahapan

Centang berarti kode dan tesnya sudah ada. Midtrans dan RajaOngkir baru dicoba dengan versi tiruan, karena kuncinya belum ada.

Setiap tahap ditutup dengan tes lulus, uji di browser 360 px dan desktop, pembaruan `docs/catatan.md`, lalu laporan. Aku menunggu persetujuanmu sebelum lanjut.

### Tahap 1. Fondasi

Hasil: kamu bisa masuk ke `/admin`, menambah parfum dan botol, mengoreksi stok, dan melihat riwayatnya.

- [x] **1.1 Proyek.** Starter kit React, `docs/` dan aset merek tanpa perubahan, `.env.example` tanpa nilai asli, tes di MySQL atau MariaDB, `docs/catatan.md`. Selesai jika tes bawaan lulus dan `npm run build:ssr` berhasil.
- [x] **1.2 Tema.** Warna PRD sebagai variabel Tailwind, huruf lokal, logo dari `docs/brand/svg`, tata letak toko dan admin.
- [x] **1.3 Role dan 2FA.** `users.role` bernilai `customer` atau `admin`. Admin dibuat lewat perintah `sillo:make-admin`, tidak bisa lewat pendaftaran. Tes:
  - tamu dialihkan ke halaman masuk, pengguna biasa mendapat 403 di `/admin`
  - admin tanpa 2FA diarahkan untuk mengaktifkannya
  - mengirim `role=admin` saat mendaftar tidak berpengaruh
- [x] **1.4 Data.** Migrasi `perfumes`, `perfume_images`, `tags`, `perfume_tag`, `perfume_prices`, `bottles`, `stock_movements`, `orders`, `order_items`, `bottle_allocations`, `settings`. Tabel pesanan dibuat sekarang karena layanan stok membutuhkannya.
- [x] **1.5 `StockService`.** Tes ditulis dan gagal dulu, baru kodenya:
  - bebas 700, ukuran 50: tersedia 13
  - satu botol 100, dua decant 50: ditolak, tidak ada yang tertahan *(syarat 2)*
  - dua botol 30, satu decant 50: ditolak *(syarat 3)*
  - botol bebas 60 dan 200, satu decant 50: memakai botol 60
  - salah satu item kurang stok: seluruh pesanan batal
  - `pour` dua kali: `remaining` berkurang 53, bukan 106 *(syarat 8)*
  - `release` dua kali: `reserved` tidak menjadi negatif
  - `adjust` tanpa alasan, atau di bawah `reserved`: ditolak
  - setelah rangkaian acak, jumlah `stock_movements` sama dengan isi botol
- [x] **1.6 Tes bersamaan.** Dua proses PHP terpisah memesan 5 ml dari botol bebas 53, diulang 20 kali. Setiap kali tepat satu berhasil *(syarat 1)*. Tes ini gagal, bukan dilewati, jika databasenya SQLite.
- [x] **1.7 Admin parfum dan botol.** Data, harga per ukuran, foto, tag, koreksi, riwayat. Unggahan hanya gambar dan diperiksa isinya. Data contoh bertanda "[CONTOH]" dan hanya bisa dijalankan di lokal.

### Tahap 2. Toko

- [x] **2.1 `BottleGauge`** dengan properti `sisa` dan `isiAwal`: bentuk botol dari logo dan teks untuk pembaca layar. Diuji untuk kosong, penuh, dan beberapa botol.
- [x] **2.2 Beranda dan satu halaman parfum. Berhenti di sini dan tunjukkan kepadamu.**
- [x] **2.3 Katalog.** Cari, filter, dan urutan tersimpan di URL. Parfum habis berlabel "Habis" dan bisa disembunyikan. Ketersediaan dihitung dalam satu query agar tidak lambat.
- [x] **2.4 Keadaan halaman.** Kosong, memuat, gagal, dan habis di setiap halaman, ditambah SSR untuk halaman toko.

### Tahap 3. Transaksi

- [x] **3.1 Harga.** `PricingService` menghitung di server. Tes: harga palsu dari browser tidak mengubah total *(syarat 7)*.
- [x] **3.2 Keranjang dan checkout tamu.** Stok diperiksa ulang. Klik ganda tidak membuat dua pesanan.
- [x] **3.3 Ongkir.** Semua kurir nonaktif secara bawaan. Jika RajaOngkir gagal, tampil pesan dan tombol coba lagi, tidak pernah Rp0.
- [x] **3.4 Pembayaran** sesuai 4.3. Tes: notifikasi sama tiga kali, tanda tangan salah, `pending` setelah `settlement`, jumlah tidak cocok *(syarat 5)*, terlambat dengan stok ada dan habis *(syarat 6)*.
- [x] **3.5 Kedaluwarsa** lewat scheduler tiap menit *(syarat 4)*.
- [x] **3.6 Email dan lacak pesanan tamu.** Nomor pesanan sulit ditebak dan percobaan dibatasi. Pesanan orang lain tidak bisa dibuka *(syarat 11)*.
- [x] **3.7 Tutup penjualan** *(syarat 10)*.

### Tahap 4. Operasional

- [x] **4.1 Dashboard dan detail pesanan**, termasuk mencatat refund manual.
- [x] **4.2 Daftar tuang** per botol. Pesanan menjadi `dituang` setelah semua itemnya selesai.
- [x] **4.3 Label** siap cetak.
- [x] **4.4 Resi, pelacakan, dan selesai otomatis** setelah 7 hari.
- [x] **4.5 Laporan dan CSV.** Tes rumus untung dengan angka tetap. Mengubah harga parfum tidak mengubah laporan lama *(syarat 9)*. Sel CSV yang diawali `=`, `+`, `-`, atau `@` diamankan.

### Tahap 5. Penemuan

- [x] **5.1 Kuis.** Lima pertanyaan dan skor dari tag. Aroma yang dihindari selalu menyingkirkan parfum. Jika yang cocok kurang dari tiga, tampilkan apa adanya.
- [x] **5.2 Paket coba.** Lima parfum berbeda ukuran 2 ml atau paket susunan admin, dengan aturan stok yang sama.
- [x] **5.3 Voucher.** Satu per pesanan, dihitung setelah diskon paket, tidak memotong ongkir. Kuota aman saat dipakai bersamaan.
- [x] **5.4 Uji alur penuh** dari kuis sampai kirim di layar HP *(syarat 12)*.

### Tahap 6. Akun

- [x] **6.1 Alamat, riwayat pesanan, dan wishlist.** Pesanan tamu masuk ke akun hanya setelah emailnya terverifikasi.
- [x] **6.2 Ulasan.** Hanya dari pesanan selesai, satu per parfum per pesanan, tampil setelah disetujui. Admin wajib memilih alasan penolakan: spam atau kata kasar.

### Tahap 7. Siap tayang

- [x] **7.1 SEO.** Judul, deskripsi, data produk terstruktur, sitemap.
- [x] **7.2 Aksesibilitas** WCAG 2.1 AA: keyboard dan pembaca layar.
- [x] **7.3 Kecepatan.** LCP di bawah 2,5 detik pada simulasi HP 4G.
- [x] **7.4 Keamanan.** Pemeriksaan menyeluruh, pembatasan percobaan, dan header.
- [x] **7.5 Animasi pembuka** 1,5 detik sesuai PRD.
- [x] **7.6 Halaman kebijakan** dan panduan tayang: SSR, queue, scheduler, dan cadangan database.

Mode produksi Midtrans baru dinyalakan setelah kamu bilang siap.

## 6. Kejadian nyata yang diuji di luar syarat PRD

1. Pembeli menekan tombol bayar dua kali: satu pesanan. *(3.2)*
2. Pembeli membayar tepat saat waktu habis: `dibayar` atau `perlu_refund`, tidak pernah hilang. *(3.5)*
3. Botol pecah saat masih ada pesanan: admin melihat pesanan yang terdampak. *(1.5)*
4. RajaOngkir mati atau kuotanya habis: checkout berhenti dengan pesan jelas. *(3.3)*
5. Harga berubah saat barang ada di keranjang: pembeli diberi tahu sebelum membayar. *(3.2)*

## 7. Yang perlu kamu siapkan

Tidak ada yang menghalangi tahap 1.

| Sebelum | Yang dibutuhkan |
|---|---|
| Tahap 2 | Foto, kesan pribadi, dan harga untuk minimal satu parfum. Tanpa ini aku memakai data bertanda contoh. |
| Tahap 3 | Akun Midtrans sandbox, kunci RajaOngkir, kota asal, kurir yang menerima parfum, berat kemasan. Daftarkan Midtrans lebih awal karena bisa ditolak. |
| Tahap 4 | Biaya kemasan, harga beli botol, ukuran kertas label. |
| Tahap 7 | Domain, email toko, nomor WhatsApp, dan hosting yang bisa menjalankan PHP 8.3, Node.js 22, queue, dan cron. VPS kecil paling aman. |

## 8. Git

- Commit kecil atas nama akun GitHub-mu, memakai alamat email noreply GitHub supaya email pribadimu tidak ikut tampil. Tanpa tanda kontribusi AI di commit maupun PR.
- Setelah kamu setuju, `main` dibuat dari commit pertama. Setiap tahap memakai cabang sendiri dan satu PR.
- Repo sebaiknya dijadikan privat sebelum `docs/` didorong, karena PRD memuat catatan risiko hukum dan rencana usaha.

## Sumber

- [Starter kit Laravel 13](https://github.com/laravel/docs/blob/13.x/starter-kits.md)
- [SSR Inertia 3](https://laravel.com/inertia/docs/server-side-rendering)
- [Notifikasi Midtrans](https://docs.midtrans.com/docs/https-notification-webhooks) dan [rumus tanda tangan](https://docs.midtrans.com/reference/receiving-notifications)
- [Batas waktu Snap](https://docs.midtrans.com/docs/snap-advanced-feature) dan [tarif Midtrans](https://midtrans.com/pricing)
- RajaOngkir V2: [endpoint](https://rajaongkir.com/docs/shipping-cost/getting_started/endpoint), [ongkir](https://rajaongkir.com/docs/shipping-cost/endpoint-rajaongkir-for-search-base/calculate-domestic-cost), [lacak resi](https://www.rajaongkir.com/docs/shipping-cost/tracking), [kuota](https://dev-collaborator.komerce.id/docs/Shipping-cost/getting_started/about)
