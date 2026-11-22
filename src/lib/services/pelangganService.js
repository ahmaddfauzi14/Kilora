import { query } from '@/lib/db';
import { httpError } from '@/lib/http';
import { validatePelangganInput } from '@/lib/validators';

export async function daftarPelanggan({ telepon, q } = {}) {
  const conditions = [];
  const params = [];

  if (telepon && telepon.trim()) {
    params.push(`%${telepon.trim()}%`);
    conditions.push(`p.no_telepon ILIKE $${params.length}`);
  }

  if (q && q.trim()) {
    params.push(`%${q.trim()}%`);
    conditions.push(`(p.nama ILIKE $${params.length} OR p.no_telepon ILIKE $${params.length})`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await query(
    `SELECT
       p.id_pelanggan,
       p.nama,
       p.no_telepon,
       p.alamat,
       p.created_at,
       COALESCE(jp.jumlah_pesanan, 0)::int AS jumlah_pesanan
     FROM pelanggan p
     LEFT JOIN (
       SELECT id_pelanggan, COUNT(*) AS jumlah_pesanan
       FROM pesanan
       GROUP BY id_pelanggan
     ) jp ON jp.id_pelanggan = p.id_pelanggan
     ${whereClause}
     ORDER BY p.id_pelanggan DESC`,
    params
  );
  return rows;
}

export async function buatPelanggan(body) {
  const { nama, no_telepon, alamat } = validatePelangganInput(body);
  const { rows } = await query(
    `INSERT INTO pelanggan (nama, no_telepon, alamat)
     VALUES ($1, $2, $3)
     RETURNING id_pelanggan, nama, no_telepon, alamat, created_at`,
    [nama, no_telepon, alamat]
  );
  return { ...rows[0], jumlah_pesanan: 0 };
}

export async function ubahPelanggan(id_pelanggan, body) {
  const { nama, no_telepon, alamat } = validatePelangganInput(body);
  const { rows } = await query(
    `UPDATE pelanggan
     SET nama = $2, no_telepon = $3, alamat = $4
     WHERE id_pelanggan = $1
     RETURNING id_pelanggan, nama, no_telepon, alamat, created_at`,
    [id_pelanggan, nama, no_telepon, alamat]
  );
  if (rows.length === 0) {
    throw httpError(404, 'Pelanggan tidak ditemukan');
  }
  return rows[0];
}

export async function hapusPelanggan(id_pelanggan) {
  const { rowCount } = await query(
    `DELETE FROM pelanggan WHERE id_pelanggan = $1`,
    [id_pelanggan]
  );
  if (rowCount === 0) {
    throw httpError(404, 'Pelanggan tidak ditemukan');
  }
}
