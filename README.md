<div align="center">
  <img src="public/Kilora%20%E2%80%94%20Logo%20laundry.svg" alt="Logo Kilora Laundry" width="100%" />

  <h1>Kilora Laundry</h1>

  <p>
    <strong>Sistem Manajemen Operasional Laundry Kiloan &amp; Satuan</strong><br />
    Menyatukan pengalaman pelanggan interaktif 3D di beranda publik dengan kendali operasional kasir, pelacakan status dinamis, pembayaran anti-race, dan laporan pendapatan WITA yang ditegakkan langsung di PostgreSQL.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16.4-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16.4" />
    <img src="https://img.shields.io/badge/React-19.3-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19.3" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.3" />
    <img src="https://img.shields.io/badge/Three.js-3D_Interactive-049EF4?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js" />
    <img src="https://img.shields.io/badge/PostgreSQL-16%2B-336791?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL 16+" />
  </p>

  <p>
    <a href="#-fitur-utama">Fitur Utama</a> &bull;
    <a href="#-tangkapan-layar">Tangkapan Layar</a> &bull;
    <a href="#-alur-status--integritas-database">Alur &amp; Database</a> &bull;
    <a href="#-instalasi--menjalankan-aplikasi">Instalasi</a> &bull;
    <a href="#-akun-demo--pelacakan">Akun Demo</a> &bull;
    <a href="#-pengujian">Pengujian</a> &bull;
    <a href="#-struktur-proyek">Struktur Proyek</a>
  </p>
</div>

<br />

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/beranda-hero-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/beranda-hero-light.png" />
    <img src="assets/screenshots/beranda-hero-dark.png" alt="Beranda Publik Kilora Laundry dengan Maskot 3D Kilo" width="100%" />
  </picture>
  <p><em>Beranda publik Kilora dengan antarmuka Clean Glass Minimalis (adaptif Mode Gelap &amp; Terang) serta maskot 3D interaktif Kilo.</em></p>
</div>

---

## ✨ Fitur Utama

Kilora dirancang berbasis **Next.js (JavaScript)**, **Tailwind CSS**, dan **PostgreSQL** (`pg` Pool dengan query SQL berparameter tanpa ORM) untuk menghilangkan selisih hitungan manual, status cucian yang buram, dan celah lebih bayar di meja kasir.

### 🌐 Pengalaman Pelanggan (Publik — Tanpa Login)
- **Beranda Interaktif 3D**: Dilengkapi maskot 3D **Kilo** (Three.js + gelembung aksi interaktif) dan tema **Clean Glass Minimalis** yang dapat dialihkan antara Mode Gelap dan Mode Terang.
- **Kalkulator Estimasi Biaya 3D**: Simulasi tarif instan untuk layanan kiloan (`kg`) maupun satuan (`pcs`, `stel`, `pasang`, `buah`) dengan visual timbangan 3D dinamis.
- **Kirim Permintaan Online**: Pelanggan dapat mengirim permintaan layanan langsung dari beranda; dilindungi kunci transaksi `pg_advisory_xact_lock` (maksimal 3 permintaan aktif per nomor telepon).
- **Lacak Pesanan Real-Time**: Pantau progres pencucian, perkiraan selesai, dan status pembayaran cukup menggunakan **kode pesanan** dan **4 digit terakhir nomor telepon**.

### 🧾 Operasional Kasir & Petugas
- **Dashboard Operasional**: Pantau total pesanan, antrean sedang diproses, siap diambil, sudah diambil, total uang masuk, piutang, beban pengerjaan, dan 5 pesanan terbaru dalam satu layar.
- **Konversi Permintaan ke Pesanan**: Terima permintaan pelanggan dari beranda, masukkan berat/jumlah hasil timbang, lalu ubah menjadi pesanan resmi dalam satu klik.
- **Pesanan Kiloan & Satuan Multi-Item**: Mendukung item kiloan desimal (`kg`) dan item satuan bilangan bulat (`pcs`, `stel`, `pasang`, `buah`) dengan **snapshot harga** saat transaksi dibuat.
- **Cetak Resi Dual-Format**: Cetak atau simpan PDF langsung dari browser dalam format **Struk Thermal 80mm** (tinggi kertas adaptif) maupun **Invoice A4**.

### 🛡️ Kontrol Admin & Keamanan Bisnis
- **Autentikasi & Hak Akses (RBAC)**: Sesi cookie bertanda tangan **HMAC-SHA256** dengan hash kata sandi `scrypt` untuk peran **Admin** dan **Petugas**, lengkap dengan jejak pencatat (`dicatat_oleh`).
- **Alur Status Otomatis**: Tahapan cucian menyesuaikan komposisi layanan pada pesanan (`perlu_cuci`, `perlu_kering`, `perlu_setrika`).
- **Wajib Lunas Sebelum Diambil & Anti-Race Payment**: Trigger PostgreSQL menolak transisi ke `Diambil` sebelum tagihan lunas dan mengunci baris pesanan (`FOR UPDATE`) agar pembayaran bertahap tidak pernah melebihi sisa tagihan.
- **Laporan Pendapatan WITA**: Rekap uang masuk harian berdasarkan zona waktu `Asia/Makassar` dengan preset cepat (*Hari Ini*, *Minggu Ini*, *Bulan Ini*, *Data Seed*) dan rentang tanggal kustom.

---

## 📸 Tangkapan Layar

### 1. Pengalaman Publik — Beranda, Timbangan 3D & Lacak Pesanan

<table>
  <tr>
    <td width="50%" align="center">
      <img src="assets/screenshots/beranda-hero-light.png" alt="Beranda Kilora Mode Terang" width="100%" />
      <br />
      <sub><strong>Beranda Publik (Mode Terang)</strong> — Antarmuka Clean Glass dengan maskot 3D Kilo</sub>
    </td>
    <td width="50%" align="center">
      <img src="assets/screenshots/estimasi-biaya.png" alt="Kalkulator Estimasi Biaya dengan Timbangan 3D" width="100%" />
      <br />
      <sub><strong>Kalkulator Estimasi Biaya 3D</strong> — Geser berat/jumlah untuk hitung tarif instan</sub>
    </td>
  </tr>
</table>

<div align="center">
  <img src="assets/screenshots/lacak-pesanan.png" alt="Pelacakan Pesanan Real-Time" width="100%" />
  <br />
  <sub><strong>Lacak Pesanan Real-Time</strong> — Pelanggan melihat linimasa pengerjaan berstempel waktu WITA dan status pembayaran</sub>
</div>

<br />

### 2. Dashboard Operasional — Mode Gelap & Mode Terang

<table>
  <tr>
    <td width="50%" align="center">
      <img src="assets/screenshots/dashboard-dark.png" alt="Dashboard Operasional Mode Gelap" width="100%" />
      <br />
      <sub><strong>Dashboard (Dark Mode)</strong> — Metrik KPI, beban pengerjaan, dan pesanan terbaru</sub>
    </td>
    <td width="50%" align="center">
      <img src="assets/screenshots/dashboard-light.png" alt="Dashboard Operasional Mode Terang" width="100%" />
      <br />
      <sub><strong>Dashboard (Light Mode)</strong> — Tema terang menyeluruh dengan pengalih tema instan</sub>
    </td>
  </tr>
</table>

<br />

### 3. Detail Pesanan, Pembayaran Bertahap & Linimasa Status

<div align="center">
  <img src="assets/screenshots/detail-pesanan.png" alt="Halaman Detail Pesanan ORD-003" width="100%" />
  <br />
  <sub><strong>Detail Pesanan</strong> — Rincian multi-item, pencatatan DP/pelunasan (Tunai, Transfer, QRIS), dan kenaikan status berurutan</sub>
</div>

<br />

### 4. Antrean Permintaan Online & Cetak Resi (Struk 80mm / Invoice A4)

<table>
  <tr>
    <td width="50%" align="center">
      <img src="assets/screenshots/permintaan-online.png" alt="Antrean Permintaan Pelanggan dari Beranda" width="100%" />
      <br />
      <sub><strong>Permintaan Pelanggan</strong> — Konversi permintaan dari beranda menjadi pesanan setelah ditimbang</sub>
    </td>
    <td width="50%" align="center">
      <img src="assets/screenshots/cetak-invoice.png" alt="Cetak Resi Format Invoice A4 dan Struk 80mm" width="100%" />
      <br />
      <sub><strong>Cetak Resi &amp; Invoice</strong> — Pilih format <code>Struk 80mm</code> atau <code>Invoice A4</code> siap cetak / simpan PDF</sub>
    </td>
  </tr>
</table>

<br />

### 5. Laporan Pendapatan Periodik (Zona Waktu WITA)

<div align="center">
  <img src="assets/screenshots/laporan-pendapatan.png" alt="Laporan Pendapatan Harian Kilora" width="100%" />
  <br />
  <sub><strong>Laporan Pendapatan</strong> — Rekap uang masuk harian, jumlah transaksi, dan grafik batang interaktif</sub>
</div>

---

## 🔄 Alur Status & Integritas Database

Setiap layanan menentukan tahapan yang wajib dilalui melalui kolom `perlu_cuci`, `perlu_kering`, dan `perlu_setrika`. Fungsi PostgreSQL `fn_alur_status_pesanan()` menghitung alur secara otomatis, termasuk ketika satu pesanan menggabungkan beberapa layanan sekaligus.

```mermaid
flowchart LR
    A[Diterima] --> B{Perlu Cuci?}
    B -- Ya --> C[Dicuci]
    C --> D{Perlu Kering?}
    D -- Ya --> E[Dikeringkan]
    D -- Tidak --> F{Perlu Setrika?}
    B -- Tidak --> F
    E --> F
    F -- Ya --> G[Disetrika]
    F -- Tidak --> H[Selesai]
    G --> H
    H --> I{Lunas?}
    I -- Belum Lunas --> J[Ditolak Trigger DB]
    I -- Lunas --> K[Diambil]
```

| Jalur Layanan | Urutan Status Sah |
| :--- | :--- |
| **Cuci Setrika / Express** | `Diterima` → `Dicuci` → `Dikeringkan` → `Disetrika` → `Selesai` → `Diambil` |
| **Cuci Kering / Satuan Non-Setrika** | `Diterima` → `Dicuci` → `Dikeringkan` → `Selesai` → `Diambil` |
| **Setrika Saja** | `Diterima` → `Disetrika` → `Selesai` → `Diambil` |

### Lapisan Penegakan Aturan di PostgreSQL

| Objek Database | Peran & Jaminan Integritas |
| :--- | :--- |
| `detail_pesanan.subtotal` | Kolom `GENERATED ALWAYS AS (berat_kg * harga_per_kg) STORED` dengan snapshot harga transaksi. |
| `trg_cek_pembayaran` | Mengunci pesanan (`FOR UPDATE`) dan menolak pembayaran yang melebihi sisa tagihan (anti-race). |
| `trg_cek_urutan_status` | Memastikan transisi status selalu berurutan dan menolak status `Diambil` bila belum lunas. |
| `trg_cek_permintaan` | Mengunci per nomor telepon (`pg_advisory_xact_lock`), membatasi maks. 3 permintaan berstatus `Baru`, dan memvalidasi jumlah bulat untuk layanan satuan. |
| `v_tagihan_pesanan` & `v_status_terakhir` | View agregasi terpisah (`CTE`) agar total tagihan dan pembayaran tidak pernah berlipat akibat `JOIN`. |

---

## 🛠️ Teknologi yang Digunakan

| Lapisan | Teknologi |
| :--- | :--- |
| **Framework & UI** | Next.js 16 (App Router & Route Handlers, JavaScript), React 19, Tailwind CSS 4 |
| **Visual 3D & Animasi** | Three.js, GSAP, SVG Liquid Glass Filter |
| **Database** | PostgreSQL 16+ (teruji di PostgreSQL 18), `pg` Pool dengan query SQL berparameter |
| **Keamanan & Auth** | Cookie sesi HMAC-SHA256 (`HttpOnly`), hash kata sandi `scrypt`, validasi berlapis |

---

## 🚀 Instalasi & Menjalankan Aplikasi

### Prasyarat
- **Node.js 20+**
- **PostgreSQL 16+** (teruji kompatibel dengan PostgreSQL 18)

### Langkah-Langkah

1. **Kloning repositori dan pasang dependensi**

   ```bash
   git clone https://github.com/ahmaddfauzi14/Kilora.git
   cd Kilora
   npm install
   ```

2. **Buat database PostgreSQL kosong**

   ```sql
   CREATE DATABASE laundry;
   ```

3. **Siapkan berkas konfigurasi `.env` (atau `.env.local`)**

   Salin `.env.example` lalu sesuaikan kredensial PostgreSQL Anda:

   ```bash
   cp .env.example .env
   ```

   ```env
   DATABASE_URL=postgres://postgres:password@localhost:5432/laundry
   SESSION_SECRET=ganti-dengan-string-acak-minimal-32-karakter
   ```

4. **Jalankan migrasi skema dan data seed acuan**

   ```bash
   npm run db:migrate
   ```

   > Menjalankan `sql/01_schema.sql`, `sql/02_seed.sql`, dan `sql/04_permintaan.sql` secara berurutan pada database target.

5. **(Opsional) Tambahkan data demo bervariasi**

   ```bash
   npm run db:demo
   ```

   > Menambahkan pelanggan, pesanan lintas status dan kondisi pembayaran, pesanan terlambat, serta permintaan dari beranda agar dashboard dan laporan langsung terlihat hidup — tanpa menghapus data seed.

6. **Jalankan server pengembangan**

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000) di browser Anda.

<details>
<summary><strong>Daftar Lengkap Skrip NPM</strong></summary>

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan Next.js (`localhost:3000`) |
| `npm run build` | Membangun bundle produksi Next.js |
| `npm run start` | Menjalankan hasil build produksi |
| `npm run lint` | Memeriksa kualitas kode dengan ESLint |
| `npm run db:migrate` | Membangun ulang skema + data seed acuan + tabel permintaan |
| `npm run db:permintaan` | Menambahkan tabel & trigger `permintaan_pesanan` tanpa menghapus data lama |
| `npm run db:demo` | Menambahkan dataset demo bervariasi untuk eksplorasi UI |
| `npm run test:db` | Menjalankan 40 skenario pengujian integritas database |

</details>

---

## 🔑 Akun Demo & Pelacakan

Setelah menjalankan `npm run db:migrate`, gunakan akun bawaan berikut untuk masuk di `/login`:

| Peran | Username | Kata Sandi | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Operasional penuh, kelola layanan & tarif, laporan pendapatan, dan manajemen pengguna |
| **Petugas** | `petugas` | `petugas123` | Dashboard, log pesanan, buat pesanan, konversi permintaan online, dan pembayaran |

> **Coba fitur Lacak Pesanan di Beranda (`/`) tanpa login:**
> Masukkan kode pesanan `ORD-004` dan 4 digit terakhir telepon `0004` (atau `ORD-003` dengan `0003`).

---

## 🧪 Pengujian

Kilora dilengkapi **40 skenario pengujian database otomatis** (34 skenario PRD + 6 aturan integritas tambahan) yang menguji validasi data, `SQLSTATE`, urutan status, pembayaran anti-race, dan query laporan.

```bash
# Pastikan database dalam kondisi seed acuan sebelum menjalankan pengujian
npm run db:migrate
npm run test:db
```

Semua skenario negatif dibungkus dalam transaksi `BEGIN` / `ROLLBACK` sehingga data seed tetap bersih setelah pengujian selesai.

---

## 📂 Struktur Proyek

```text
kilora/
├── assets/
│   └── screenshots/              # Tangkapan layar aplikasi untuk dokumentasi README
├── public/                       # Ikon dan aset branding Kilora
├── scripts/
│   ├── migrate.js                # Skrip migrasi skema, seed, dan tabel permintaan
│   ├── migrate-permintaan.js     # Migrasi khusus tabel permintaan (non-destruktif)
│   ├── seed-demo.js              # Generator data demo bervariasi
│   └── run-tests.js              # Suite pengujian 40 skenario PostgreSQL
├── sql/
│   ├── 01_schema.sql             # 7 tabel inti, indeks, trigger, fungsi alur, & view
│   ├── 02_seed.sql               # Data awal acuan (2 user, 8 pelanggan, 7 layanan, 10 pesanan)
│   ├── 03_transaksi_laporan.sql  # Query acuan transaksi, laporan, & demonstrasi QT-08
│   ├── 04_permintaan.sql         # Tabel & trigger permintaan pelanggan dari beranda
│   └── 05_seed_demo.sql          # Data demo tambahan lintas tanggal & status
└── src/
    ├── app/
    │   ├── api/                  # Route Handlers Next.js (auth, publik, operasional, admin)
    │   ├── dashboard/            # Ringkasan operasional & beban pengerjaan
    │   ├── pesanan/              # Log pesanan, buat pesanan, detail, & cetak resi/invoice
    │   ├── permintaan/           # Antrean permintaan online dari beranda
    │   ├── pembayaran/           # Pencatatan & riwayat pembayaran
    │   ├── layanan/              # Katalog layanan kiloan & satuan (Admin)
    │   ├── laporan/              # Laporan pendapatan harian WITA (Admin)
    │   ├── pengguna/             # Manajemen akun Admin & Petugas (Admin)
    │   ├── tentang/              # Halaman informasi alur & peran sistem
    │   └── login/                # Portal autentikasi staf
    ├── components/               # AppShell, CleanGlass UI, Maskot & Timbangan 3D, Resi/Invoice
    └── lib/                      # Pool PostgreSQL, auth, validator, format WITA/Rupiah, services
```
