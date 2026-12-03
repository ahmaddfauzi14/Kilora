# Kilora — Sistem Manajemen Laundry Kiloan & Satuan

Aplikasi manajemen operasional laundry berbasis **Next.js (JavaScript)**, **Tailwind CSS**, dan **PostgreSQL** (`pg` Pool dengan query SQL berparameter tanpa ORM). Integritas bisnis ditegakkan langsung di PostgreSQL melalui `CHECK` constraint, `GENERATED ALWAYS` column, `FOREIGN KEY`, trigger `BEFORE INSERT` dengan penguncian `FOR UPDATE`, dan view agregasi terpisah.

## Fitur Utama

- **Autentikasi & Hak Akses**: Login berbasis sesi cookie HMAC-SHA256 (`scrypt`) untuk role **Admin** dan **Petugas**, serta pencatatan pelaku (`dicatat_oleh`) pada pesanan, status, dan pembayaran.
- **Kiloan (Utama) & Satuan (Tambahan)**: Mendukung item kiloan (`kg`, mendukung desimal) dan item satuan (`pcs`, `stel`, `pasang`, `buah`, wajib bilangan bulat) dengan snapshot harga saat transaksi.
- **Alur Status Sesuai Logika Laundry**: Setiap layanan mengatur tahapan (`perlu_cuci`, `perlu_kering`, `perlu_setrika`), misalnya:
  - `Cuci Setrika` / `Express`: `Diterima → Dicuci → Dikeringkan → Disetrika → Selesai → Diambil`
  - `Cuci Kering`: `Diterima → Dicuci → Dikeringkan → Selesai → Diambil`
  - `Setrika Saja`: `Diterima → Disetrika → Selesai → Diambil`
- **Wajib Lunas Sebelum Diambil**: Trigger `trg_cek_urutan_status` menolak perubahan status ke `Diambil` jika total pembayaran masih kurang dari total tagihan.
- **Pembayaran Bertahap Anti-Race**: Trigger `trg_cek_pembayaran` mengunci baris pesanan (`FOR UPDATE`) dan menolak pembayaran yang melebihi sisa tagihan.

## Prasyarat

- Node.js 20+
- PostgreSQL 16+ (teruji kompatibel dengan PostgreSQL 18)

## Langkah Instalasi & Menjalankan Aplikasi

1. **Pasang dependensi**

   ```bash
   npm install
   ```

2. **Buat database PostgreSQL kosong**

   ```sql
   CREATE DATABASE laundry;
   ```

3. **Siapkan konfigurasi `.env`**

   Salin `.env.example` menjadi `.env` dan isi kredensial PostgreSQL Anda:

   ```bash
   cp .env.example .env
   ```

   Isi contoh `.env`:

   ```env
   DATABASE_URL=postgres://postgres:password@localhost:5432/laundry
   SESSION_SECRET=ganti-dengan-string-acak-minimal-32-karakter
   ```

4. **Jalankan migrasi skema dan data seed**

   ```bash
   npm run db:migrate
   ```

   Perintah ini menjalankan `sql/01_schema.sql` dan `sql/02_seed.sql` secara berurutan pada database kosong.

**Opsional, data demo bervariasi** (dijalankan setelah migrasi):

```bash
npm run db:demo
```

Menambah pelanggan, pesanan di semua status dan kondisi pembayaran, pesanan terlambat, serta permintaan dari beranda, tanpa menghapus data lama. `npm run test:db` mengharapkan data seed acuan saja, jadi jalankan `npm run db:migrate` lagi sebelum menguji (ini menghapus seluruh data).

5. **Jalankan pengujian database (40 skenario: 34 PRD + 6 aturan tambahan)**

   ```bash
   npm run test:db
   ```

   Semua skenario negatif dibungkus `BEGIN` / `ROLLBACK` sehingga data seed tetap bersih.

6. **Jalankan server aplikasi**

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000) dan login menggunakan akun bawaan seed:
   - **Admin**: `admin` / `admin123`
   - **Petugas**: `petugas` / `petugas123`

## Struktur Berkas Penting

- `sql/01_schema.sql` — Definisi 7 tabel (`pengguna`, `pelanggan`, `layanan`, `pesanan`, `detail_pesanan`, `pembayaran`, `riwayat_status`), indeks, trigger, fungsi alur, dan view (`v_tagihan_pesanan`, `v_status_terakhir`).
- `sql/02_seed.sql` — Data awal (2 pengguna, 8 pelanggan, 4 layanan kiloan + 3 layanan satuan, 10 pesanan `ORD-001` s.d. `ORD-010`).
- `sql/03_transaksi_laporan.sql` — Kumpulan query acuan transaksi, laporan, dan demonstrasi `QT-08`.
- `scripts/migrate.js` & `scripts/run-tests.js` — Skrip migrasi dan pengujian database.
- `src/lib/` — Pool PostgreSQL (`db.js`), pemetaan SQLSTATE (`http.js`), autentikasi (`auth.js`), validasi (`validators.js`), pemformatan WITA/Rupiah (`format.js`), dan `services/`.
- `src/app/api/` — Route Handlers Next.js (tanpa Server Actions).
