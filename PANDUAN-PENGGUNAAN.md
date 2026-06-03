# 📘 Panduan Penggunaan — ERP Distribusi (SIM-Distribusi)

Dokumen ini menjelaskan cara menggunakan aplikasi ERP Distribusi secara **bertahap**, dari persiapan data awal hingga operasional harian (pembelian, penjualan, gudang, keuangan, dan laporan).

> **Versi:** 1.0 · **Bahasa:** Indonesia · **Basis data wilayah:** Indonesia 2026

---

## Daftar Isi
1. [Gambaran Umum](#1-gambaran-umum)
2. [Memulai (Login & Peran/Role)](#2-memulai-login--peranrole)
3. [Tahap 1 — Persiapan Data Master](#3-tahap-1--persiapan-data-master)
4. [Tahap 2 — Siklus Pembelian (Procure-to-Pay)](#4-tahap-2--siklus-pembelian-procure-to-pay)
5. [Tahap 3 — Manajemen Gudang (WMS)](#5-tahap-3--manajemen-gudang-wms)
6. [Tahap 4 — Siklus Penjualan (Order-to-Cash)](#6-tahap-4--siklus-penjualan-order-to-cash)
7. [Tahap 5 — Inventori & Perencanaan](#7-tahap-5--inventori--perencanaan)
8. [Tahap 6 — Keuangan & Akuntansi](#8-tahap-6--keuangan--akuntansi)
9. [Tahap 7 — Retur (Pelanggan & Vendor)](#9-tahap-7--retur-pelanggan--vendor)
10. [Tahap 8 — CRM, Loyalty, Portal, Armada](#10-tahap-8--crm-loyalty-portal-armada)
11. [Tahap 9 — Laporan, BI, Audit](#11-tahap-9--laporan-bi--audit)
12. [Alur Kerja Harian Ringkas](#12-alur-kerja-harian-ringkas)
13. [FAQ & Tips](#13-faq--tips)

---

## 1. Gambaran Umum

Aplikasi ini adalah ERP untuk **perusahaan distribusi** yang mencakup seluruh siklus:

> **Beli → Terima (QC) → Simpan (Gudang) → Jual → Kirim → Tagih → Akuntansi → Pajak**

Karakteristik utama:
- **Stok ↔ Akuntansi konsisten** — setiap pergerakan barang otomatis membuat jurnal (Persediaan, HPP).
- **Multi-satuan jual** (PCS / DUS / KARTON) dengan konversi otomatis.
- **Kepatuhan Indonesia** — Akuntansi PSAK, PPN & e-Faktur, data wilayah Indonesia.
- **Hak akses per peran (RBAC)** — menu & tombol berbeda sesuai jabatan.

**Teknologi:** Backend Node.js (port 5001) + PostgreSQL · Frontend React/Vite (port 5173).

---

## 2. Memulai (Login & Peran/Role)

### Menjalankan aplikasi (lokal)
```bash
# Backend
cd backend && npm run dev        # http://localhost:5001

# Frontend
cd frontend && npm run dev       # http://localhost:5173
```
Buka **http://localhost:5173** di browser.

### Akun Demo (password semua: `admin123`)
Di halaman Login tersedia kartu akun demo — **klik untuk mengisi otomatis**, lalu klik **Masuk**.

| Username | Peran | Akses |
|---|---|---|
| `superadmin` | Super Admin | Semua modul (penuh) |
| `manager.jkt` | Branch Manager | Operasional penuh (tanpa Master & Pengaturan) |
| `sales.jkt` | Sales Staff | Hanya Penjualan, Produk (lihat), Retur, Laporan |
| `warehouse.bdg` | Warehouse Staff | Hanya Inventori, Gudang, Penerimaan, Logistik |

> **Penting:** Menu sidebar **dan tombol aksi** menyesuaikan peran. Mis. Sales Staff tidak melihat menu Keuangan; Warehouse Staff tidak bisa membuat invoice. Inilah cara kerja RBAC — wajar bila tampilan tiap akun berbeda.

### Navigasi
- **Sidebar kiri** = daftar modul (dikelompokkan: Inventori, Penjualan, Pembelian, Logistik, Keuangan, Master, dll.).
- Tombol **Tambah/Buat** ada di kanan atas tiap halaman (muncul hanya bila peran Anda berizin).

---

## 3. Tahap 1 — Persiapan Data Master

> Dilakukan **sekali di awal** oleh Admin/Manager sebelum transaksi. Urutan disarankan:

### 3.1 Perusahaan & Gudang
- **Master → Cabang & Entitas** — pastikan perusahaan terdaftar.
- **Master → Gudang** — buat gudang (mis. `GD-JKT` Gudang Pusat Jakarta).

### 3.2 Lokasi Gudang (opsional, untuk WMS)
- **Inventori → Gudang (Putaway/QC) → tab Lokasi** — buat **Zona → Rak → Bin** berjenjang.

### 3.3 Bagan Akun (COA)
- **Keuangan → Bagan Akun (CoA)** — sudah terisi sesuai PSAK. Tambah/ubah bila perlu.

### 3.4 Produk & Satuan Jual
1. **Penjualan/Produk → Master Produk → Tambah Produk** — isi kode, nama, kategori, harga jual, HPP, PPN, pelacakan (batch/expiry).
2. Klik ikon **kotak (Satuan Jual)** di baris produk → tambah satuan: mis. **DUS = 24**, **KARTON = 144** (jumlah satuan dasar per 1 satuan jual).
   - *Efek:* saat beli/jual pakai DUS, stok otomatis dikonversi ke satuan dasar (PCS).

### 3.5 Pelanggan & Vendor (dengan Alamat Wilayah)
- **Penjualan → Pelanggan → Tambah Pelanggan** — isi data, lalu **Alamat (Wilayah Indonesia)**: pilih **Provinsi → Kabupaten/Kota → Kecamatan → Desa/Kelurahan**, isi detail jalan & kode pos. Set **Limit Kredit** & **Termin**.
- **Pembelian → Vendor → Tambah Vendor** — sama, lengkap dengan rekening bank.

### 3.6 Harga, Promo & Salesman (opsional)
- **Penjualan → Harga & Promosi** — buat **Matriks Harga** (harga per tipe pelanggan), **Kontrak Harga** (harga khusus pelanggan), **Promosi** (diskon %/nominal).
- **Penjualan → SFA/Salesman** — daftarkan salesman, set **target** bulanan & **komisi**.

### 3.7 Pengguna & Hak Akses
- **Master → Role & Hak Akses** — atur izin per modul (view/create/edit/delete/approve/export).
- **Master → Pengguna** — buat user, tetapkan role.

---

## 4. Tahap 2 — Siklus Pembelian (Procure-to-Pay)

> Peran: Purchasing / Warehouse / Finance.

**Alur:** Permintaan → Pesanan → Terima → QC → Tagihan → Bayar

### 4.1 Purchase Requisition (PR)
- **Pembelian → Purchase Requisition → Buat** — pilih item & jumlah yang diminta → **Setujui (approve)**.
- *Otomatis:* bisa juga dibuat dari **Pembelian → Perencanaan & Replenish** (lihat §7.3).

### 4.2 Purchase Order (PO)
- **Pembelian → Purchase Order → Buat** — pilih vendor & item (qty, satuan, harga) → **Setujui**. Status menjadi `SENT`.

### 4.3 Penerimaan Barang (Goods Receipt / GR)
- **Pembelian → Penerimaan Barang** — pada PO status SENT klik **Terima**.
- Isi **gudang**, lalu tiap item: **qty + satuan (mis. DUS) + biaya + No. Batch + kadaluarsa**.
- *Efek otomatis:*
  - **Stok bertambah** (konversi satuan otomatis ke satuan dasar).
  - **Harga rata-rata (moving average)** diperbarui.
  - **Jurnal:** Dr Persediaan / Cr Utang Usaha.

### 4.4 QC Penerimaan
- **Inventori → Gudang (Putaway/QC) → tab QC Penerimaan** — tiap item: **Lulus** atau **Tolak**.
- *Tolak:* stok yang gagal QC otomatis dikeluarkan kembali (penyesuaian stok).

### 4.5 Tagihan Vendor (Hutang/AP)
- **Keuangan → Hutang Usaha (AP) → Buat Tagihan** — pilih vendor, jatuh tempo, subtotal (nilai barang) + PPN.
- *Efek:* komponen **PPN Masukan** ditambahkan ke Utang (nilai barang sudah masuk saat GR). Menjadi dasar **umur hutang** & pembayaran.

### 4.6 Pembayaran ke Vendor
- Di daftar tagihan klik ikon **Bayar** — isi jumlah & metode.
- *Efek:* **Jurnal** Dr Utang Usaha / Cr Kas/Bank.

---

## 5. Tahap 3 — Manajemen Gudang (WMS)

> Peran: Warehouse. Menu: **Inventori → Gudang (Putaway/QC)**.

- **tab Putaway** — stok baru (belum punya lokasi) → pilih **Bin** → **Tempatkan**.
- **tab Lokasi** — kelola struktur Zona/Rak/Bin & lihat isi tiap bin.
- **tab QC Penerimaan** — lihat §4.4.
- **Picking** — daftar pengambilan per Delivery Order (lokasi bin disarankan) tersedia saat proses pengiriman.

---

## 6. Tahap 4 — Siklus Penjualan (Order-to-Cash)

> Peran: Sales / Logistik / Finance.

**Alur:** (Prospek) → SO → Kirim (DO) → POD → Invoice → Pajak → Bayar → Tagih

### 6.1 (Opsional) Prospek & Kunjungan
- **Penjualan → CRM/Leads** — kelola pipeline prospek; **konversi** lead jadi pelanggan.
- **Penjualan → SFA/Salesman → Kunjungan** — catat kunjungan/canvassing.

### 6.2 Sales Order (SO)
- **Penjualan → Sales Order → Buat SO Baru** — pilih pelanggan, gudang, item.
  - **Harga otomatis** terisi dari Kontrak/Matriks Harga (boleh override manual).
  - Masukkan **kode promo** bila ada → diskon otomatis.
  - Sistem cek **limit kredit** pelanggan (bisa diblokir bila over-limit, lihat §8.6).
- Klik **Konfirmasi**.

### 6.3 Delivery Order (DO) & POD
- **Logistik → Delivery Order** — buat DO dari SO, assign ke Trip/armada.
- Saat barang sampai, klik ikon **Kamera (POD)** — isi penerima.
- *Efek otomatis saat POD:*
  - **Stok keluar** (ISSUE).
  - **Jurnal HPP:** Dr HPP / Cr Persediaan (harga rata-rata).

### 6.4 Invoice / Faktur
- **Keuangan → Invoice & Piutang → Buat Invoice** — pilih pelanggan, subtotal, PPN.
- *Efek:* **Jurnal Penjualan** Dr Piutang / Cr Penjualan / Cr PPN Keluaran.

### 6.5 Faktur Pajak / e-Faktur
- **Keuangan → Pajak (PPN & e-Faktur)** — pada faktur keluaran klik **Terbitkan NSFP** (Nomor Seri Faktur Pajak, format `010.000-YY.XXXXXXXX`).
- Lihat **laporan PPN Keluaran vs Masukan** + status kurang/lebih bayar.
- **Ekspor e-Faktur (CSV)** untuk diunggah ke aplikasi pajak.

### 6.6 Pembayaran Pelanggan
- Di Invoice klik ikon **Bayar** — isi jumlah & metode.
- *Efek:* **Jurnal** Dr Kas/Bank / Cr Piutang.

---

## 7. Tahap 5 — Inventori & Perencanaan

> Menu: **Inventori**.

### 7.1 Stok & Mutasi
- **Stok Barang** — saldo per produk/gudang.
- **Mutasi Stok** — kartu pergerakan (masuk/keluar) lengkap dengan referensi.

### 7.2 Transfer & Penyesuaian
- **Transfer Antar Cabang** — pindah stok antar gudang.
- **Penyesuaian Stok** — koreksi selisih (qty + untuk lebih, − untuk kurang).
  - *Efek:* jurnal selisih (Dr/Cr Persediaan vs HPP).

### 7.3 Perencanaan & Replenishment
- **Pembelian → Perencanaan & Replenish** — sistem menghitung **rata-rata permintaan harian** dari histori, status **Aman / Perlu Pesan / Habis**, dan **qty saran**.
- Klik **Buat PR dari Saran** → PR otomatis terbentuk.

### 7.4 Expiry & Cycle Count
- **Expiry Alert** — pantau barang mendekati kadaluarsa.
- **Cycle Count / Opname** — stock opname berkala.

---

## 8. Tahap 6 — Keuangan & Akuntansi

> Peran: Finance. Menu: **Keuangan**.

### 8.1 Jurnal Umum
- **Jurnal Umum → Buat Jurnal** — jurnal manual (debit = kredit) lalu **posting**.
- Mayoritas jurnal terbentuk **otomatis** dari transaksi (GR, POD, invoice, pembayaran, retur, penyesuaian).

### 8.2 Laporan Keuangan (PSAK)
- **Buku Besar (GL)**, **Neraca Saldo**, **Neraca (PSAK 1)**, **Laba Rugi**, **Arus Kas (PSAK 2)**.

### 8.3 Piutang & Hutang
- **Invoice & Piutang** + **Umur Piutang (AR)**.
- **Hutang Usaha (AP)** + umur hutang (lihat §4.5–4.6).

### 8.4 Tutup Buku (Periode)
- **Tutup Buku (Periode) → Tutup Periode** (pilih bulan/tahun).
- *Efek:* semua posting jurnal di periode itu **dikunci**. Untuk koreksi faktur periode tertutup, gunakan **Nota Kredit** (lihat §9).
- Bisa **Buka Kembali** bila perlu.

### 8.5 Rekonsiliasi Bank
- **Rekonsiliasi Bank → Rekonsiliasi** — pilih akun bank, masukkan **saldo rekening koran**; sistem membandingkan dengan **saldo buku** & menampilkan **selisih**.

### 8.6 Penagihan & Kontrol Kredit
- **Penagihan & Kredit → tab Daftar Penagihan** — faktur jatuh tempo + tombol **Ingatkan**.
- **tab Kontrol Kredit** — limit/terpakai/tersedia pelanggan; **Blokir/Buka** kredit.
  - *Efek blokir:* SO baru pelanggan tersebut ditahan otomatis.

---

## 9. Tahap 7 — Retur (Pelanggan & Vendor)

> Menu: **Retur (RMA)**.

- **Buat RMA** → pilih tipe:
  - **Retur Pelanggan** — barang masuk kembali. *Efek saat "Terima":* stok masuk + **balik HPP** + **nota kredit** (Dr Retur Penjualan/PPN / Cr Piutang).
  - **Retur ke Vendor** — barang dikembalikan. *Efek:* stok keluar + jurnal Dr Utang Usaha / Cr Persediaan.
- Alur status: **Draft → Setujui → Terima/Proses → Selesai**.

### Pembatalan / Nota Kredit Faktur
- **Keuangan → Invoice & Piutang**:
  - Ikon **Batal** (faktur belum dibayar, periode masih terbuka) → jurnal balik penjualan.
  - Ikon **Nota Kredit** (faktur sudah dibayar / periode tertutup) → jurnal pembalik di **periode berjalan**.

---

## 10. Tahap 8 — CRM, Loyalty, Portal, Armada

- **Penjualan → CRM/Leads** — pipeline prospek → konversi pelanggan.
- **Penjualan → Loyalty** — buat program poin, akun pelanggan, **tambah/tukar poin**.
- **Master → Portal Mitra** — buat akun login self-service untuk pelanggan/supplier.
- **Logistik → Pemeliharaan Armada** — jadwal servis kendaraan, biaya, selesaikan servis.

---

## 11. Tahap 9 — Laporan, BI & Audit

- **Laporan → Dashboard BI** — KPI (penjualan bulan ini, piutang, hutang, nilai stok) + grafik tren 6 bulan + top pelanggan.
- **Laporan → Valuasi Inventori / Slow Moving / Stock Turnover**.
- **Master → Audit Log** — jejak otomatis semua perubahan data (siapa, aksi, modul, waktu, IP).

---

## 12. Alur Kerja Harian Ringkas

**Tim Pembelian/Gudang:**
1. Cek **Perencanaan & Replenish** → Buat PR untuk stok menipis.
2. Proses **PR → PO → Setujui**.
3. Barang datang → **Penerimaan Barang (GR)** → **QC** → **Putaway**.
4. Terbitkan **Tagihan Vendor** → jadwalkan pembayaran.

**Tim Penjualan:**
1. Buat **Sales Order** (harga & promo otomatis).
2. Konfirmasi → buat **Delivery Order** → kirim → **POD**.
3. Terbitkan **Invoice** → **Faktur Pajak (NSFP)**.
4. Catat **pembayaran**; pantau **Penagihan** untuk yang jatuh tempo.

**Tim Keuangan:**
1. Pantau jurnal otomatis di **Buku Besar**.
2. **Rekonsiliasi Bank** harian/mingguan.
3. Akhir bulan: cek laporan → **Tutup Buku** → lapor **PPN/e-Faktur**.

---

## 13. FAQ & Tips

**T: Kenapa stok tidak berubah setelah buat SO?**
J: Stok berkurang saat **POD** (barang benar-benar keluar), bukan saat SO dibuat.

**T: Kenapa menu/tombol saya lebih sedikit dari rekan lain?**
J: Itu sesuai **hak akses peran** Anda. Hubungi Admin bila butuh akses tambahan.

**T: Harga jual otomatis dari mana?**
J: Prioritas: **Kontrak Harga → Matriks Harga → Harga Daftar produk**. Bisa diketik manual untuk override.

**T: Faktur periode lalu salah, sudah ditutup buku — bagaimana?**
J: Jangan hapus. Gunakan **Nota Kredit** (otomatis dicatat di periode berjalan).

**T: Dropdown wilayah (provinsi/kota) tidak muncul?**
J: Butuh koneksi internet (data wilayah diambil dari CDN). Untuk mode offline, minta admin menyiapkan data wilayah lokal.

**Tips umum:**
- Selalu **Setujui (approve)** dokumen pada tiap tahap agar alur berlanjut.
- Gunakan **No. Batch & kadaluarsa** saat GR untuk produk yang dilacak.
- Lakukan **Tutup Buku** tepat waktu agar laporan terkunci & akurat.
- Manfaatkan **Audit Log** untuk menelusuri perubahan.

---

*Dokumen ini dapat diperbarui seiring penambahan fitur. Untuk pelatihan tim, jalankan skenario di atas memakai akun demo.*
