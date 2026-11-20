-- Data Seed Sistem Manajemen Laundry Kiloan & Satuan
-- Urutan insert wajib: pengguna -> pelanggan -> layanan -> pesanan -> detail_pesanan -> pembayaran -> riwayat_status
-- Kredensial bawaan:
--   admin   / admin123   (role: admin)
--   petugas / petugas123 (role: petugas)

SET timezone = 'Asia/Makassar';

BEGIN;

-- 1. Pengguna (Admin & Petugas)
INSERT INTO pengguna (id_pengguna, username, nama_lengkap, password_hash, role, is_active) VALUES
  (1, 'admin',   'Admin Utama',     'scrypt$7c2b598d88ecbfc644eba41cda491fd1$39c455405ceaa24a40ce4e6f7a85bcef667208be511af209b300cf87b0e4d08e932111f62a432871ec083d378deb02c9a5fdde06e59986598362cbe1e8b13a1c', 'admin',   TRUE),
  (2, 'petugas', 'Petugas Kasir 1', 'scrypt$2d9109d8b9c6b2111c54348de7430fe9$bc6cde69abb03ede45d9cedf9799763e6b649718a01437781574f6646737b0f371d689e45dca9f32e31aff1aa266f9b5cbf931d778ca6710507333ff281b95a5', 'petugas', TRUE);

-- 2. Pelanggan (8 pelanggan: Andi s.d. Hadi)
INSERT INTO pelanggan (id_pelanggan, nama, no_telepon, alamat) VALUES
  (1, 'Andi',  '081200000001', 'Jl. Merdeka No. 10'),
  (2, 'Budi',  '081200000002', 'Jl. Sudirman No. 22'),
  (3, 'Citra', '081200000003', 'Jl. Ahmad Yani No. 5'),
  (4, 'Dewi',  '081200000004', 'Jl. Diponegoro No. 18'),
  (5, 'Eko',   '081200000005', 'Jl. Gajah Mada No. 31'),
  (6, 'Fitri', '081200000006', 'Jl. Kartini No. 7'),
  (7, 'Gina',  '081200000007', 'Jl. Pahlawan No. 14'),
  (8, 'Hadi',  '081200000008', 'Jl. Veteran No. 9');

-- 3. Layanan: 4 kiloan utama + 3 satuan tambahan
INSERT INTO layanan (
  id_layanan, nama_layanan, jenis_layanan, satuan, harga_per_kg,
  estimasi_hari, perlu_cuci, perlu_kering, perlu_setrika, deskripsi, is_active
) VALUES
  (1, 'Cuci Kering',     'kiloan', 'kg',  5000.00, 2, TRUE,  TRUE,  FALSE, 'Cuci dan keringkan tanpa setrika', TRUE),
  (2, 'Cuci Setrika',    'kiloan', 'kg',  8000.00, 2, TRUE,  TRUE,  TRUE,  'Cuci, keringkan, dan setrika rapi', TRUE),
  (3, 'Setrika Saja',    'kiloan', 'kg',  6000.00, 1, FALSE, FALSE, TRUE,  'Setrika uap rapi tanpa proses cuci', TRUE),
  (4, 'Express',         'kiloan', 'kg', 12000.00, 1, TRUE,  TRUE,  TRUE,  'Layanan kilat 1 hari cuci dan setrika', TRUE),
  (5, 'Cuci Bed Cover',  'satuan', 'pcs', 25000.00, 3, TRUE,  TRUE,  FALSE, 'Perawatan bed cover per buah', TRUE),
  (6, 'Cuci Jas/Kebaya', 'satuan', 'stel',20000.00, 2, TRUE,  TRUE,  TRUE,  'Perawatan jas atau kebaya per stel', TRUE),
  (7, 'Cuci Boneka',     'satuan', 'pcs', 15000.00, 2, TRUE,  TRUE,  FALSE, 'Cuci bersih dan keringkan boneka per buah', TRUE);

-- 4. Pesanan (10 pesanan acuan ORD-001 s.d. ORD-010, total tagihan Rp367.000)
INSERT INTO pesanan (id_pesanan, id_pelanggan, dicatat_oleh, kode_pesanan, tanggal_masuk, estimasi_selesai, catatan) VALUES
  (1,  1, 2, 'ORD-001', '2026-11-20 08:30:00', '2026-11-22 08:30:00', 'Pakaian kerja dipisah'),
  (2,  2, 2, 'ORD-002', '2026-11-20 09:15:00', '2026-11-21 09:15:00', 'Ambil pagi hari'),
  (3,  3, 2, 'ORD-003', '2026-11-25 09:00:00', '2026-11-27 09:00:00', 'Gabungan cuci kering dan setrika'),
  (4,  4, 1, 'ORD-004', '2026-11-22 08:00:00', '2026-11-24 08:00:00', 'Pelembut standar'),
  (5,  1, 2, 'ORD-005', '2026-11-22 10:00:00', '2026-11-23 10:00:00', 'Kemeja lipat gantung'),
  (6,  5, 2, 'ORD-006', '2026-11-24 09:00:00', '2026-11-26 09:00:00', NULL),
  (7,  6, 2, 'ORD-007', '2026-11-25 10:30:00', '2026-11-26 10:30:00', 'Urgent besok pagi'),
  (8,  7, 1, 'ORD-008', '2026-11-22 11:00:00', '2026-11-24 11:00:00', 'Tanpa setrika'),
  (9,  8, 2, 'ORD-009', '2026-11-24 08:45:00', '2026-11-25 08:45:00', 'Setrika rapi'),
  (10, 3, 2, 'ORD-010', '2026-11-26 08:00:00', '2026-11-28 08:00:00', 'Pakaian harian');

-- 5. Detail Pesanan (harga_per_kg di-snapshot dari layanan saat order)
-- Total: 40k + 36k + (20k+15k) + 48k + 24k + 32k + 48k + 30k + 42k + 32k = Rp367.000
INSERT INTO detail_pesanan (id_pesanan, id_layanan, jenis_layanan, satuan, berat_kg, harga_per_kg) VALUES
  (1,  2, 'kiloan', 'kg', 5.00,  8000.00), -- ORD-001: 40.000
  (2,  4, 'kiloan', 'kg', 3.00, 12000.00), -- ORD-002: 36.000
  (3,  1, 'kiloan', 'kg', 4.00,  5000.00), -- ORD-003 item 1: 20.000
  (3,  3, 'kiloan', 'kg', 2.50,  6000.00), -- ORD-003 item 2: 15.000 (total ORD-003 = 35.000)
  (4,  2, 'kiloan', 'kg', 6.00,  8000.00), -- ORD-004: 48.000
  (5,  3, 'kiloan', 'kg', 4.00,  6000.00), -- ORD-005: 24.000
  (6,  2, 'kiloan', 'kg', 4.00,  8000.00), -- ORD-006: 32.000
  (7,  4, 'kiloan', 'kg', 4.00, 12000.00), -- ORD-007: 48.000
  (8,  1, 'kiloan', 'kg', 6.00,  5000.00), -- ORD-008: 30.000
  (9,  3, 'kiloan', 'kg', 7.00,  6000.00), -- ORD-009: 42.000
  (10, 2, 'kiloan', 'kg', 4.00,  8000.00); -- ORD-010: 32.000

-- 6. Pembayaran (harus sebelum status Diambil karena Diambil wajib lunas)
-- Harian: 20 Nov=56k, 22 Nov=88k, 23 Nov=14k, 24 Nov=42k, 25 Nov=10k -> Total Rp210.000
INSERT INTO pembayaran (id_pesanan, dicatat_oleh, tanggal_bayar, jumlah_bayar, metode) VALUES
  (1, 2, '2026-11-20 08:35:00', 20000.00, 'Tunai'),    -- ORD-001 DP (sisa 20k)
  (2, 2, '2026-11-20 09:20:00', 36000.00, 'QRIS'),     -- ORD-002 Lunas
  (4, 1, '2026-11-22 08:10:00', 48000.00, 'Transfer'), -- ORD-004 Lunas
  (8, 1, '2026-11-22 11:15:00', 30000.00, 'Transfer'), -- ORD-008 Lunas
  (5, 2, '2026-11-22 10:05:00', 10000.00, 'Tunai'),    -- ORD-005 bayar 1
  (5, 2, '2026-11-23 15:00:00', 14000.00, 'QRIS'),     -- ORD-005 bayar 2 (Lunas 24k)
  (9, 2, '2026-11-24 09:00:00', 42000.00, 'Tunai'),    -- ORD-009 Lunas
  (3, 2, '2026-11-25 09:05:00', 10000.00, 'Tunai');    -- ORD-003 DP (sisa 25k)

-- 7. Riwayat Status berurutan sesuai logika masing-masing layanan
-- Rekap status akhir: Diterima=1, Dicuci=2, Dikeringkan=1, Disetrika=1, Selesai=2, Diambil=3
INSERT INTO riwayat_status (id_pesanan, dicatat_oleh, status, waktu_perubahan, catatan) VALUES
  -- ORD-001 (Cuci Setrika -> Dicuci)
  (1, 2, 'Diterima',    '2026-11-20 08:30:00', 'Pesanan dibuat'),
  (1, 2, 'Dicuci',      '2026-11-20 10:00:00', 'Masuk mesin cuci 1'),

  -- ORD-002 (Express -> Diambil, Lunas)
  (2, 2, 'Diterima',    '2026-11-20 09:15:00', 'Pesanan dibuat'),
  (2, 2, 'Dicuci',      '2026-11-20 10:00:00', 'Proses cuci ekspres'),
  (2, 2, 'Dikeringkan', '2026-11-20 13:00:00', 'Pengeringan selesai'),
  (2, 2, 'Disetrika',   '2026-11-20 15:00:00', 'Sedang disetrika'),
  (2, 2, 'Selesai',     '2026-11-20 17:00:00', 'Siap diambil'),
  (2, 2, 'Diambil',     '2026-11-21 09:00:00', 'Diambil langsung oleh pelanggan'),

  -- ORD-003 (Cuci Kering + Setrika Saja -> Disetrika)
  (3, 2, 'Diterima',    '2026-11-25 09:00:00', 'Pesanan dibuat'),
  (3, 2, 'Dicuci',      '2026-11-25 11:00:00', 'Cuci item kiloan'),
  (3, 2, 'Dikeringkan', '2026-11-25 14:00:00', 'Pengeringan'),
  (3, 2, 'Disetrika',   '2026-11-25 16:30:00', 'Setrika item setrika saja'),

  -- ORD-004 (Cuci Setrika -> Selesai, 5 tahap berurutan)
  (4, 1, 'Diterima',    '2026-11-22 08:00:00', 'Pesanan dibuat'),
  (4, 1, 'Dicuci',      '2026-11-22 09:30:00', 'Mulai dicuci'),
  (4, 1, 'Dikeringkan', '2026-11-22 13:00:00', 'Masuk pengering'),
  (4, 1, 'Disetrika',   '2026-11-22 16:00:00', 'Disetrika dan dilipat'),
  (4, 1, 'Selesai',     '2026-11-23 10:00:00', 'Selesai dikemas'),

  -- ORD-005 (Setrika Saja -> Selesai, melewati Dicuci & Dikeringkan)
  (5, 2, 'Diterima',    '2026-11-22 10:00:00', 'Pesanan dibuat'),
  (5, 2, 'Disetrika',   '2026-11-22 14:00:00', 'Langsung masuk meja setrika'),
  (5, 2, 'Selesai',     '2026-11-23 11:00:00', 'Siap diambil'),

  -- ORD-006 (Cuci Setrika -> Dikeringkan)
  (6, 2, 'Diterima',    '2026-11-24 09:00:00', 'Pesanan dibuat'),
  (6, 2, 'Dicuci',      '2026-11-24 11:00:00', 'Sedang dicuci'),
  (6, 2, 'Dikeringkan', '2026-11-24 15:00:00', 'Masuk pengering'),

  -- ORD-007 (Express -> Dicuci)
  (7, 2, 'Diterima',    '2026-11-25 10:30:00', 'Pesanan dibuat'),
  (7, 2, 'Dicuci',      '2026-11-25 13:00:00', 'Diprioritaskan di mesin cuci'),

  -- ORD-008 (Cuci Kering -> Diambil, melewati Disetrika, Lunas)
  (8, 1, 'Diterima',    '2026-11-22 11:00:00', 'Pesanan dibuat'),
  (8, 1, 'Dicuci',      '2026-11-22 13:00:00', 'Proses cuci'),
  (8, 1, 'Dikeringkan', '2026-11-22 16:00:00', 'Proses pengeringan'),
  (8, 1, 'Selesai',     '2026-11-23 09:00:00', 'Selesai tanpa setrika'),
  (8, 1, 'Diambil',     '2026-11-23 14:00:00', 'Sudah diambil pelanggan'),

  -- ORD-009 (Setrika Saja -> Diambil, melewati Dicuci & Dikeringkan, Lunas)
  (9, 2, 'Diterima',    '2026-11-24 08:45:00', 'Pesanan dibuat'),
  (9, 2, 'Disetrika',   '2026-11-24 11:30:00', 'Langsung disetrika'),
  (9, 2, 'Selesai',     '2026-11-24 15:00:00', 'Selesai dikemas'),
  (9, 2, 'Diambil',     '2026-11-25 09:00:00', 'Diambil pelanggan'),

  -- ORD-010 (Cuci Setrika -> Diterima)
  (10, 2, 'Diterima',   '2026-11-26 08:00:00', 'Pesanan dibuat');

-- Sinkronisasi sequence agar insert berikutnya tidak bentrok PK atau kode_pesanan
SELECT setval('pengguna_id_pengguna_seq', (SELECT COALESCE(MAX(id_pengguna), 1) FROM pengguna));
SELECT setval('pelanggan_id_pelanggan_seq', (SELECT COALESCE(MAX(id_pelanggan), 1) FROM pelanggan));
SELECT setval('layanan_id_layanan_seq', (SELECT COALESCE(MAX(id_layanan), 1) FROM layanan));
SELECT setval('pesanan_id_pesanan_seq', (SELECT COALESCE(MAX(id_pesanan), 1) FROM pesanan));
SELECT setval('seq_kode_pesanan', 10);

COMMIT;
