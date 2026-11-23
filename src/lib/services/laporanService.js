import { query } from '@/lib/db';
import { validateLaporanRange } from '@/lib/validators';

export async function ringkasanDashboard(role = 'admin') {
  const [countsRes, terbaruRes] = await Promise.all([
    query(`
      SELECT
        (SELECT COUNT(*)::int FROM pelanggan) AS jumlah_pelanggan,
        (SELECT COUNT(*)::int FROM pesanan) AS jumlah_pesanan,
        (SELECT COUNT(*)::int FROM v_status_terakhir
          WHERE status_pengerjaan IN ('Diterima','Dicuci','Dikeringkan','Disetrika')) AS jumlah_diproses,
        (SELECT COUNT(*)::int FROM v_status_terakhir
          WHERE status_pengerjaan = 'Selesai') AS jumlah_selesai,
        (SELECT COUNT(*)::int FROM v_status_terakhir
          WHERE status_pengerjaan = 'Diambil') AS jumlah_diambil,
        (SELECT COALESCE(SUM(jumlah_bayar), 0) FROM pembayaran) AS total_uang_masuk,
        (SELECT COALESCE(SUM(sisa_tagihan), 0) FROM v_tagihan_pesanan) AS total_piutang
    `),
    query(`
      SELECT
        p.id_pesanan,
        p.kode_pesanan,
        pl.nama AS nama_pelanggan,
        s.status_pengerjaan,
        t.status_pembayaran,
        t.total_tagihan,
        t.sisa_tagihan,
        p.tanggal_masuk
      FROM pesanan p
      JOIN pelanggan pl ON pl.id_pelanggan = p.id_pelanggan
      JOIN v_tagihan_pesanan t ON t.id_pesanan = p.id_pesanan
      LEFT JOIN v_status_terakhir s ON s.id_pesanan = p.id_pesanan
      ORDER BY p.tanggal_masuk DESC, p.id_pesanan DESC
      LIMIT 5
    `),
  ]);

  const ringkasan = countsRes.rows[0];
  return {
    jumlah_pelanggan: ringkasan.jumlah_pelanggan,
    jumlah_pesanan: ringkasan.jumlah_pesanan,
    jumlah_diproses: ringkasan.jumlah_diproses,
    jumlah_selesai: ringkasan.jumlah_selesai,
    jumlah_diambil: ringkasan.jumlah_diambil,
    total_uang_masuk: role === 'admin' ? ringkasan.total_uang_masuk : null,
    total_piutang: role === 'admin' ? ringkasan.total_piutang : null,
    pesanan_terbaru: terbaruRes.rows,
  };
}

export async function laporanPendapatan(params) {
  const { dari, sampai } = validateLaporanRange(params);

  const [harianRes, ringkasanRes] = await Promise.all([
    query(
      `SELECT
         to_char(DATE(tanggal_bayar), 'YYYY-MM-DD') AS tanggal,
         COUNT(*)::int AS jumlah_transaksi,
         COALESCE(SUM(jumlah_bayar), 0) AS pendapatan
       FROM pembayaran
       WHERE tanggal_bayar >= $1::date
         AND tanggal_bayar < $2::date
       GROUP BY DATE(tanggal_bayar)
       ORDER BY DATE(tanggal_bayar) ASC`,
      [dari, sampai]
    ),
    query(
      `WITH pesanan_rentang AS (
         SELECT p.id_pesanan, t.total_tagihan
         FROM pesanan p
         JOIN v_tagihan_pesanan t ON t.id_pesanan = p.id_pesanan
         WHERE p.tanggal_masuk >= $1::date
           AND p.tanggal_masuk < $2::date
       ), bayar_rentang AS (
         SELECT COALESCE(SUM(jumlah_bayar), 0) AS pendapatan_diterima
         FROM pembayaran
         WHERE tanggal_bayar >= $1::date
           AND tanggal_bayar < $2::date
       )
       SELECT
         (SELECT COUNT(*)::int FROM pesanan_rentang) AS total_pesanan,
         (SELECT COALESCE(SUM(total_tagihan), 0) FROM pesanan_rentang) AS total_tagihan,
         (SELECT pendapatan_diterima FROM bayar_rentang) AS pendapatan_diterima`,
      [dari, sampai]
    ),
  ]);

  return {
    dari,
    sampai,
    harian: harianRes.rows,
    ringkasan: ringkasanRes.rows[0],
  };
}
