-- Kumpulan Query Transaksi & Laporan Acuan (untuk verifikasi dan dokumentasi SQL)

-- 1. Daftar seluruh pesanan dengan status terakhir dan tagihan (tanpa agregasi berlipat)
SELECT
  p.id_pesanan,
  p.kode_pesanan,
  pl.nama AS nama_pelanggan,
  pl.no_telepon,
  p.tanggal_masuk,
  p.estimasi_selesai,
  t.total_berat,
  t.total_satuan,
  t.total_tagihan,
  t.total_bayar,
  t.sisa_tagihan,
  t.status_pembayaran,
  s.status_pengerjaan,
  s.status_berikutnya
FROM pesanan p
JOIN pelanggan pl ON pl.id_pelanggan = p.id_pelanggan
JOIN v_tagihan_pesanan t ON t.id_pesanan = p.id_pesanan
LEFT JOIN v_status_terakhir s ON s.id_pesanan = p.id_pesanan
ORDER BY p.tanggal_masuk DESC, p.id_pesanan DESC;

-- 2. Rekap status pengerjaan pesanan
SELECT
  s.status_pengerjaan,
  COUNT(*)::INTEGER AS jumlah_pesanan
FROM v_status_terakhir s
GROUP BY s.status_pengerjaan
ORDER BY array_position(
  ARRAY['Diterima','Dicuci','Dikeringkan','Disetrika','Selesai','Diambil'],
  s.status_pengerjaan
);

-- 3. Pesanan yang belum lunas
SELECT
  t.kode_pesanan,
  pl.nama AS nama_pelanggan,
  t.total_tagihan,
  t.total_bayar,
  t.sisa_tagihan,
  t.status_pembayaran
FROM v_tagihan_pesanan t
JOIN pesanan p ON p.id_pesanan = t.id_pesanan
JOIN pelanggan pl ON pl.id_pelanggan = p.id_pelanggan
WHERE t.status_pembayaran <> 'Lunas'
ORDER BY p.id_pesanan;

-- 4. Laporan pendapatan harian berdasarkan uang yang diterima
SELECT
  DATE(tanggal_bayar) AS tanggal,
  COUNT(*)::INTEGER AS jumlah_transaksi,
  SUM(jumlah_bayar) AS pendapatan
FROM pembayaran
WHERE tanggal_bayar >= '2026-11-20'::date
  AND tanggal_bayar < '2026-11-26'::date
GROUP BY DATE(tanggal_bayar)
ORDER BY tanggal;

-- 5. Demonstrasi bahaya JOIN langsung detail_pesanan + pembayaran (QT-08)
-- Query salah (nilai berlipat untuk ORD-005):
SELECT
  p.kode_pesanan,
  SUM(dp.subtotal) AS total_salah_join_langsung,
  SUM(pb.jumlah_bayar) AS bayar_salah_join_langsung
FROM pesanan p
JOIN detail_pesanan dp ON dp.id_pesanan = p.id_pesanan
JOIN pembayaran pb ON pb.id_pesanan = p.id_pesanan
WHERE p.kode_pesanan = 'ORD-005'
GROUP BY p.kode_pesanan;

-- Query benar (memakai view CTE terpisah):
SELECT kode_pesanan, total_tagihan, total_bayar, sisa_tagihan, status_pembayaran
FROM v_tagihan_pesanan
WHERE kode_pesanan = 'ORD-005';
