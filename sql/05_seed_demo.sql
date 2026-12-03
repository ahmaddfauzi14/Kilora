-- Data demo bervariasi (tambahan di atas 02_seed.sql, tidak menghapus apa pun).
-- Tanggal dihitung dari hari ini agar dashboard dan laporan selalu terlihat hidup.
-- Dijalankan lewat: npm run db:demo (dalam satu transaksi).
-- Catatan: npm run test:db mengharapkan data acuan saja (jalankan db:migrate dulu).

SET LOCAL timezone = 'Asia/Makassar';

-- Akun petugas nonaktif (tidak bisa dipakai masuk)
INSERT INTO pengguna (username, nama_lengkap, password_hash, role, is_active)
SELECT 'petugas.lama', 'Rahmat Hidayat', password_hash, 'petugas', FALSE
FROM pengguna WHERE username = 'petugas'
ON CONFLICT (username) DO NOTHING;

-- Layanan satuan dengan satuan lain, termasuk satu yang nonaktif
INSERT INTO layanan (nama_layanan, jenis_layanan, satuan, harga_per_kg, estimasi_hari,
                     perlu_cuci, perlu_kering, perlu_setrika, deskripsi, is_active)
VALUES
  ('Cuci Sepatu', 'satuan', 'pasang', 30000, 3, TRUE, TRUE, FALSE, 'Cuci dan keringkan sepatu per pasang', TRUE),
  ('Cuci Karpet', 'satuan', 'buah',   45000, 4, TRUE, TRUE, FALSE, 'Sementara tidak menerima karpet',       FALSE)
ON CONFLICT (nama_layanan) DO NOTHING;

-- Pelanggan: ada yang tanpa alamat, bernama panjang, berawalan +62, dan belum pernah memesan
INSERT INTO pelanggan (nama, no_telepon, alamat, created_at) VALUES
  ('Siti Rahmawati',                        '081355500101', 'Jl. Pettarani No. 45, Panakkukang',            localtimestamp - interval '70 days'),
  ('Muhammad Rizky Pratama',                '081355500102', 'Jl. Perintis Kemerdekaan KM 10, Blok C No. 3', localtimestamp - interval '65 days'),
  ('Ni Luh Ayu Kartika',                    '081355500103', 'Jl. Hertasning Baru No. 8',                    localtimestamp - interval '58 days'),
  ('Yohanes Christian',                     '081355500104', NULL,                                           localtimestamp - interval '40 days'),
  ('Hj. Andi Nurhaliza Daeng Ngai',         '081355500105', 'Perumahan Bumi Tamalanrea Permai Blok M/12',   localtimestamp - interval '35 days'),
  ('Kos Melati (Ibu Ratna)',                '081355500106', 'Jl. Sahabat Raya No. 17',                      localtimestamp - interval '30 days'),
  ('Hotel Losari Indah',                    '+62411555010',  'Jl. Penghibur No. 2',                         localtimestamp - interval '28 days'),
  ('Dimas Anggara',                         '081355500108', 'Jl. Toddopuli X No. 21',                       localtimestamp - interval '12 days'),
  ('Putri Maharani',                        '081355500109', NULL,                                           localtimestamp - interval '5 days'),
  ('Bayu Saputra',                          '081355500110', 'Jl. Abdullah Daeng Sirua No. 99',              localtimestamp);

-- Penolong sementara: satu pesanan lengkap dengan item, pembayaran, dan riwayat status.
--   p_item  : [["Nama Layanan", jumlah], ...]
--   p_bayar : [[persen_dari_total, "Metode"], ...]  (persen kumulatif tidak boleh > 100)
CREATE FUNCTION pg_temp.pesanan_demo(
  p_nomor INTEGER, p_telepon TEXT, p_hari_lalu INTEGER, p_jam TIME,
  p_item JSONB, p_status TEXT, p_bayar JSONB, p_catatan TEXT, p_petugas TEXT DEFAULT 'petugas'
) RETURNS INTEGER AS $$
DECLARE
  v_petugas INTEGER;
  v_masuk TIMESTAMP;
  v_id INTEGER;
  v_hari INTEGER := 0;
  v_total NUMERIC;
  v_sisa NUMERIC;
  v_jumlah NUMERIC;
  v_alur TEXT[];
  v_akhir INTEGER;
  v_jeda INTERVAL;
  v_item JSONB;
  v_layanan layanan%ROWTYPE;
  i INTEGER;
BEGIN
  SELECT id_pengguna INTO v_petugas FROM pengguna WHERE username = p_petugas;
  -- Pesanan hari ini tidak boleh berada di masa depan
  v_masuk := LEAST((current_date - p_hari_lalu) + p_jam, localtimestamp - interval '2 hours');

  INSERT INTO pesanan (id_pelanggan, dicatat_oleh, kode_pesanan, tanggal_masuk, catatan)
  SELECT id_pelanggan, v_petugas,
         'ORD-' || to_char(v_masuk, 'YYMMDD') || '-' || (9000 + p_nomor), v_masuk, p_catatan
  FROM pelanggan WHERE no_telepon = p_telepon
  RETURNING id_pesanan INTO STRICT v_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_item) LOOP
    SELECT * INTO STRICT v_layanan FROM layanan WHERE nama_layanan = v_item->>0;
    INSERT INTO detail_pesanan (id_pesanan, id_layanan, jenis_layanan, satuan, berat_kg, harga_per_kg)
    VALUES (v_id, v_layanan.id_layanan, v_layanan.jenis_layanan, v_layanan.satuan,
            (v_item->>1)::NUMERIC, v_layanan.harga_per_kg);
    v_hari := GREATEST(v_hari, v_layanan.estimasi_hari);
  END LOOP;

  UPDATE pesanan SET estimasi_selesai = v_masuk + make_interval(days => v_hari)
  WHERE id_pesanan = v_id;

  -- Pembayaran dicatat lebih dulu karena status Diambil mensyaratkan lunas
  SELECT SUM(subtotal) INTO v_total FROM detail_pesanan WHERE id_pesanan = v_id;
  v_sisa := v_total;
  i := 0;
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_bayar) LOOP
    v_jumlah := LEAST(v_sisa, round(v_total * (v_item->>0)::NUMERIC / 100, -2));
    INSERT INTO pembayaran (id_pesanan, dicatat_oleh, tanggal_bayar, jumlah_bayar, metode)
    VALUES (v_id, v_petugas, LEAST(v_masuk + interval '5 minutes' + i * interval '1 day', localtimestamp),
            v_jumlah, v_item->>1);
    v_sisa := v_sisa - v_jumlah;
    i := i + 1;
  END LOOP;

  v_alur := fn_alur_status_pesanan(v_id);
  v_akhir := array_position(v_alur, p_status);
  IF v_akhir IS NULL THEN
    RAISE EXCEPTION 'Status % tidak ada di alur pesanan demo %', p_status, p_nomor;
  END IF;
  v_jeda := LEAST(interval '4 hours', (localtimestamp - v_masuk) / (v_akhir + 1));
  FOR i IN 1..v_akhir LOOP
    INSERT INTO riwayat_status (id_pesanan, dicatat_oleh, status, waktu_perubahan, catatan)
    VALUES (v_id, v_petugas, v_alur[i], v_masuk + (i - 1) * v_jeda,
            CASE WHEN i = 1 THEN 'Pesanan dibuat' END);
  END LOOP;

  RETURN v_id;
END $$ LANGUAGE plpgsql;

-- Riwayat lama (untuk laporan pendapatan lintas bulan): sudah diambil dan lunas
SELECT pg_temp.pesanan_demo( 1, '081355500101', 58, '09:10', '[["Cuci Setrika",7.5]]',                    'Diambil', '[[100,"Tunai"]]',    NULL);
SELECT pg_temp.pesanan_demo( 2, '081355500102', 45, '13:25', '[["Cuci Kering",12],["Cuci Bed Cover",2]]', 'Diambil', '[[100,"Transfer"]]', 'Bed cover warna putih', 'admin');
SELECT pg_temp.pesanan_demo( 3, '+62411555010', 27, '08:00', '[["Cuci Setrika",42.5],["Cuci Bed Cover",8]]','Diambil','[[50,"Transfer"],[50,"Transfer"]]', 'Linen hotel, tagihan dua termin', 'admin');
SELECT pg_temp.pesanan_demo( 4, '081355500101', 20, '16:40', '[["Setrika Saja",3]]',                       'Diambil', '[[100,"QRIS"]]',     NULL);
SELECT pg_temp.pesanan_demo( 5, '081355500106', 14, '10:05', '[["Cuci Setrika",18]]',                      'Diambil', '[[30,"Tunai"],[30,"Tunai"],[40,"QRIS"]]', 'Dicicil tiga kali');
SELECT pg_temp.pesanan_demo( 6, '081355500104', 10, '11:30', '[["Cuci Sepatu",3]]',                        'Diambil', '[[100,"QRIS"]]',     'Sepatu kets putih');

-- Menunggu diambil: lunas, belum lunas, dan belum bayar sama sekali
SELECT pg_temp.pesanan_demo( 7, '081355500103',  6, '09:45', '[["Cuci Jas/Kebaya",2]]',                    'Selesai', '[[100,"Transfer"]]', 'Kebaya brokat, hati-hati');
SELECT pg_temp.pesanan_demo( 8, '081355500105',  5, '14:20', '[["Cuci Bed Cover",3],["Cuci Boneka",4]]',   'Selesai', '[[50,"Tunai"]]',     'Boneka jangan dikeringkan terlalu panas');
SELECT pg_temp.pesanan_demo( 9, '081355500102',  8, '17:05', '[["Cuci Setrika",4.25]]',                    'Selesai', '[]',                 'Sudah dihubungi, belum diambil');

-- Terlambat dari estimasi
SELECT pg_temp.pesanan_demo(10, '081355500106',  4, '08:15', '[["Cuci Setrika",22]]',                      'Dicuci',      '[[25,"Tunai"]]', 'Mesin sempat bermasalah');
SELECT pg_temp.pesanan_demo(11, '081355500108',  3, '12:00', '[["Express",2.5]]',                          'Disetrika',   '[]',             'Express terlambat, beri kabar pelanggan');

-- Sedang diproses di berbagai tahap
SELECT pg_temp.pesanan_demo(12, '+62411555010',  1, '07:30', '[["Cuci Setrika",35],["Cuci Bed Cover",5]]', 'Dikeringkan', '[[50,"Transfer"]]', 'Kirim kembali ke lobi hotel', 'admin');
SELECT pg_temp.pesanan_demo(13, '081355500109',  1, '15:10', '[["Cuci Kering",3.5]]',                      'Dikeringkan', '[[100,"QRIS"]]',   NULL);
SELECT pg_temp.pesanan_demo(14, '081355500101',  1, '10:50', '[["Setrika Saja",6.75]]',                    'Disetrika',   '[]',               'Seragam sekolah');
SELECT pg_temp.pesanan_demo(15, '081355500103',  1, '16:00', '[["Cuci Sepatu",1],["Cuci Boneka",2]]',      'Dicuci',      '[[40,"Tunai"]]',   NULL);

-- Masuk hari ini
SELECT pg_temp.pesanan_demo(16, '081355500108',  0, '07:15', '[["Express",4]]',                            'Dicuci',   '[[100,"QRIS"]]',  'Diambil sore ini');
SELECT pg_temp.pesanan_demo(17, '081355500104',  0, '08:05', '[["Cuci Setrika",1]]',                       'Diterima', '[]',              NULL);
SELECT pg_temp.pesanan_demo(18, '081355500105',  0, '08:40', '[["Cuci Jas/Kebaya",5],["Cuci Setrika",9.5],["Setrika Saja",2]]', 'Diterima', '[[20,"Transfer"]]', 'Persiapan acara keluarga: pisahkan jas hitam, kebaya jangan diperas, kembalikan dalam gantungan');
SELECT pg_temp.pesanan_demo(19, '081355500109',  0, '09:20', '[["Cuci Boneka",1]]',                        'Diterima', '[[100,"Tunai"]]', NULL);

-- Permintaan dari beranda: menunggu, ditolak, dan sudah menjadi pesanan
INSERT INTO permintaan_pesanan (nama, no_telepon, id_layanan, perkiraan_jumlah, catatan, created_at)
SELECT v.nama, v.telepon, l.id_layanan, v.jumlah, v.catatan, localtimestamp - v.umur
FROM (VALUES
  ('Fadli Ramadhan',  '081355500201', 'Cuci Setrika',    6.5::NUMERIC, 'Bisa dijemput sore?',            interval '25 minutes'),
  ('Maya Anggraini',  '081355500202', 'Cuci Bed Cover',  2,            NULL,                             interval '3 hours'),
  ('Dimas Anggara',   '081355500108', 'Express',         NULL,         'Belum ditimbang',                interval '5 hours'),
  ('Rina Kusuma',     '081355500203', 'Cuci Sepatu',     2,            'Satu pasang bahan suede',        interval '1 day'),
  ('Arman Maulana',   '081355500204', 'Setrika Saja',    10,           'Alamat di luar jangkauan antar', interval '2 days'),
  ('Tes Iseng',       '081355500205', 'Cuci Boneka',     99,           NULL,                             interval '4 days'),
  ('Putri Maharani',  '081355500109', 'Cuci Kering',     3.5,          NULL,                             interval '2 days')
) AS v(nama, telepon, layanan, jumlah, catatan, umur)
JOIN layanan l ON l.nama_layanan = v.layanan;

UPDATE permintaan_pesanan SET status = 'Ditolak',
       diproses_oleh = (SELECT id_pengguna FROM pengguna WHERE username = 'admin')
WHERE status = 'Baru' AND no_telepon IN ('081355500204', '081355500205');

UPDATE permintaan_pesanan SET status = 'Diproses',
       diproses_oleh = (SELECT id_pengguna FROM pengguna WHERE username = 'petugas'),
       id_pesanan = (SELECT id_pesanan FROM pesanan WHERE kode_pesanan LIKE 'ORD-______-9013')
WHERE status = 'Baru' AND no_telepon = '081355500109';
