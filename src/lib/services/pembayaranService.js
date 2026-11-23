import { pool, query } from '@/lib/db';
import { httpError } from '@/lib/http';
import { validatePembayaranInput } from '@/lib/validators';

export async function daftarPembayaran({ q, limit = 50, offset = 0 } = {}) {
  const conditions = [];
  const params = [];

  if (q && q.trim()) {
    params.push(`%${q.trim()}%`);
    conditions.push(
      `(p.kode_pesanan ILIKE $${params.length} OR pl.nama ILIKE $${params.length} OR pl.no_telepon ILIKE $${params.length})`
    );
  }

  const parsedLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const parsedOffset = Math.max(Number(offset) || 0, 0);
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const listParams = [...params, parsedLimit, parsedOffset];

  const { rows } = await query(
    `SELECT
       pb.id_pembayaran,
       pb.id_pesanan,
       p.kode_pesanan,
       pl.nama AS nama_pelanggan,
       pl.no_telepon,
       pb.tanggal_bayar,
       pb.jumlah_bayar,
       pb.metode,
       u.nama_lengkap AS nama_pencatat,
       t.total_tagihan,
       t.total_bayar,
       t.sisa_tagihan,
       t.status_pembayaran
     FROM pembayaran pb
     JOIN pesanan p ON p.id_pesanan = pb.id_pesanan
     JOIN pelanggan pl ON pl.id_pelanggan = p.id_pelanggan
     JOIN v_tagihan_pesanan t ON t.id_pesanan = p.id_pesanan
     LEFT JOIN pengguna u ON u.id_pengguna = pb.dicatat_oleh
     ${whereClause}
     ORDER BY pb.tanggal_bayar DESC, pb.id_pembayaran DESC
     LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
    listParams
  );
  return rows;
}

export async function catatPembayaran(body, dicatat_oleh = null) {
  const { id_pesanan, jumlah_bayar, metode } = validatePembayaranInput(body);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const cek = await client.query(
      `SELECT id_pesanan FROM pesanan WHERE id_pesanan = $1 FOR UPDATE`,
      [id_pesanan]
    );
    if (cek.rowCount === 0) {
      throw httpError(404, 'Pesanan tidak ditemukan');
    }

    const { rows: [bayar] } = await client.query(
      `INSERT INTO pembayaran (id_pesanan, dicatat_oleh, jumlah_bayar, metode)
       VALUES ($1, $2, $3, $4)
       RETURNING id_pembayaran, id_pesanan, tanggal_bayar, jumlah_bayar, metode`,
      [id_pesanan, dicatat_oleh, jumlah_bayar, metode]
    );

    const { rows: [tagihan] } = await client.query(
      `SELECT kode_pesanan, total_tagihan, total_bayar, sisa_tagihan, status_pembayaran
       FROM v_tagihan_pesanan
       WHERE id_pesanan = $1`,
      [id_pesanan]
    );

    await client.query('COMMIT');
    return {
      ...bayar,
      ...tagihan,
    };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
