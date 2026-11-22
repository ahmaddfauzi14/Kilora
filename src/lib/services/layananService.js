import { query } from '@/lib/db';
import { httpError } from '@/lib/http';
import { validateLayananInput } from '@/lib/validators';

export async function daftarLayanan({ aktif, jenis } = {}) {
  const conditions = [];
  const params = [];

  if (aktif === 'true' || aktif === true) {
    params.push(true);
    conditions.push(`is_active = $${params.length}`);
  } else if (aktif === 'false' || aktif === false) {
    params.push(false);
    conditions.push(`is_active = $${params.length}`);
  }

  if (jenis === 'kiloan' || jenis === 'satuan') {
    params.push(jenis);
    conditions.push(`jenis_layanan = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await query(
    `SELECT
       id_layanan,
       nama_layanan,
       jenis_layanan,
       satuan,
       harga_per_kg,
       estimasi_hari,
       perlu_cuci,
       perlu_kering,
       perlu_setrika,
       deskripsi,
       is_active
     FROM layanan
     ${whereClause}
     ORDER BY CASE WHEN jenis_layanan = 'kiloan' THEN 0 ELSE 1 END, id_layanan ASC`,
    params
  );
  return rows;
}

export async function buatLayanan(body) {
  const data = validateLayananInput(body);
  const { rows } = await query(
    `INSERT INTO layanan (
       nama_layanan, jenis_layanan, satuan, harga_per_kg,
       estimasi_hari, perlu_cuci, perlu_kering, perlu_setrika, deskripsi
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING
       id_layanan, nama_layanan, jenis_layanan, satuan, harga_per_kg,
       estimasi_hari, perlu_cuci, perlu_kering, perlu_setrika, deskripsi, is_active`,
    [
      data.nama_layanan,
      data.jenis_layanan,
      data.satuan,
      data.harga_per_kg,
      data.estimasi_hari,
      data.perlu_cuci,
      data.perlu_kering,
      data.perlu_setrika,
      data.deskripsi,
    ]
  );
  return rows[0];
}

export async function ubahLayanan(id_layanan, body) {
  const data = validateLayananInput(body);
  const { rows } = await query(
    `UPDATE layanan
     SET nama_layanan = $2,
         jenis_layanan = $3,
         satuan = $4,
         harga_per_kg = $5,
         estimasi_hari = $6,
         perlu_cuci = $7,
         perlu_kering = $8,
         perlu_setrika = $9,
         deskripsi = $10
     WHERE id_layanan = $1
     RETURNING
       id_layanan, nama_layanan, jenis_layanan, satuan, harga_per_kg,
       estimasi_hari, perlu_cuci, perlu_kering, perlu_setrika, deskripsi, is_active`,
    [
      id_layanan,
      data.nama_layanan,
      data.jenis_layanan,
      data.satuan,
      data.harga_per_kg,
      data.estimasi_hari,
      data.perlu_cuci,
      data.perlu_kering,
      data.perlu_setrika,
      data.deskripsi,
    ]
  );
  if (rows.length === 0) {
    throw httpError(404, 'Layanan tidak ditemukan');
  }
  return rows[0];
}

export async function ubahStatusLayanan(id_layanan, is_active) {
  if (typeof is_active !== 'boolean') {
    throw httpError(400, 'Field is_active harus berupa boolean');
  }
  const { rows } = await query(
    `UPDATE layanan
     SET is_active = $2
     WHERE id_layanan = $1
     RETURNING
       id_layanan, nama_layanan, jenis_layanan, satuan, harga_per_kg,
       estimasi_hari, perlu_cuci, perlu_kering, perlu_setrika, deskripsi, is_active`,
    [id_layanan, is_active]
  );
  if (rows.length === 0) {
    throw httpError(404, 'Layanan tidak ditemukan');
  }
  return rows[0];
}
