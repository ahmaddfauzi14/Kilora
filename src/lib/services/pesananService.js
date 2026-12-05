import { pool, query } from '@/lib/db';
import { httpError } from '@/lib/http';
import { validatePelangganInput, validatePesananInput } from '@/lib/validators';

export async function daftarPesanan({ status, statusPembayaran, dari, sampai, q, limit = 50, offset = 0 } = {}) {
  const conditions = [];
  const params = [];

  if (status && status.trim()) {
    params.push(status.trim());
    conditions.push(`s.status_pengerjaan = $${params.length}`);
  }

  if (statusPembayaran && statusPembayaran.trim()) {
    params.push(statusPembayaran.trim());
    conditions.push(`t.status_pembayaran = $${params.length}`);
  }

  if (dari && dari.trim()) {
    params.push(dari.trim());
    conditions.push(`p.tanggal_masuk >= $${params.length}::date`);
  }

  if (sampai && sampai.trim()) {
    params.push(sampai.trim());
    conditions.push(`p.tanggal_masuk < ($${params.length}::date + INTERVAL '1 day')`);
  }

  if (q && q.trim()) {
    params.push(`%${q.trim()}%`);
    conditions.push(
      `(p.kode_pesanan ILIKE $${params.length} OR pl.nama ILIKE $${params.length} OR pl.no_telepon ILIKE $${params.length})`
    );
  }

  const parsedLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const parsedOffset = Math.max(Number(offset) || 0, 0);
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await query(
    `SELECT COUNT(*)::int AS total
     FROM pesanan p
     JOIN pelanggan pl ON pl.id_pelanggan = p.id_pelanggan
     JOIN v_tagihan_pesanan t ON t.id_pesanan = p.id_pesanan
     LEFT JOIN v_status_terakhir s ON s.id_pesanan = p.id_pesanan
     ${whereClause}`,
    params
  );

  const listParams = [...params, parsedLimit, parsedOffset];
  const { rows } = await query(
    `SELECT
       p.id_pesanan,
       p.kode_pesanan,
       p.id_pelanggan,
       pl.nama AS nama_pelanggan,
       pl.no_telepon,
       p.tanggal_masuk,
       p.estimasi_selesai,
       p.catatan,
       u.nama_lengkap AS nama_pencatat,
       t.total_berat,
       t.total_satuan,
       t.total_tagihan,
       t.total_bayar,
       t.sisa_tagihan,
       t.status_pembayaran,
       s.status_pengerjaan,
       s.status_berikutnya,
       s.alur_status,
       s.waktu_perubahan
     FROM pesanan p
     JOIN pelanggan pl ON pl.id_pelanggan = p.id_pelanggan
     JOIN v_tagihan_pesanan t ON t.id_pesanan = p.id_pesanan
     LEFT JOIN v_status_terakhir s ON s.id_pesanan = p.id_pesanan
     LEFT JOIN pengguna u ON u.id_pengguna = p.dicatat_oleh
     ${whereClause}
     ORDER BY p.tanggal_masuk DESC, p.id_pesanan DESC
     LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
    listParams
  );

  return {
    items: rows,
    total: countRes.rows[0]?.total ?? 0,
    limit: parsedLimit,
    offset: parsedOffset,
  };
}

export async function detailPesanan(id_pesanan) {
  const { rows } = await query(
    `SELECT
       p.id_pesanan,
       p.kode_pesanan,
       p.id_pelanggan,
       pl.nama AS nama_pelanggan,
       pl.no_telepon,
       pl.alamat AS alamat_pelanggan,
       p.tanggal_masuk,
       p.estimasi_selesai,
       p.catatan,
       u.nama_lengkap AS nama_pencatat,
       t.total_berat,
       t.total_satuan,
       t.total_tagihan,
       t.total_bayar,
       t.sisa_tagihan,
       t.status_pembayaran,
       s.status_pengerjaan,
       s.status_berikutnya,
       s.alur_status,
       s.waktu_perubahan
     FROM pesanan p
     JOIN pelanggan pl ON pl.id_pelanggan = p.id_pelanggan
     JOIN v_tagihan_pesanan t ON t.id_pesanan = p.id_pesanan
     LEFT JOIN v_status_terakhir s ON s.id_pesanan = p.id_pesanan
     LEFT JOIN pengguna u ON u.id_pengguna = p.dicatat_oleh
     WHERE p.id_pesanan = $1`,
    [id_pesanan]
  );

  const header = rows[0];
  if (!header) {
    throw httpError(404, 'Pesanan tidak ditemukan');
  }

  const [itemsRes, pembayaranRes, riwayatRes] = await Promise.all([
    query(
      `SELECT
         dp.id_detail,
         dp.id_layanan,
         l.nama_layanan,
         dp.jenis_layanan,
         dp.satuan,
         dp.berat_kg,
         dp.harga_per_kg,
         dp.subtotal,
         l.estimasi_hari
       FROM detail_pesanan dp
       JOIN layanan l ON l.id_layanan = dp.id_layanan
       WHERE dp.id_pesanan = $1
       ORDER BY dp.id_detail ASC`,
      [id_pesanan]
    ),
    query(
      `SELECT
         pb.id_pembayaran,
         pb.id_pesanan,
         pb.tanggal_bayar,
         pb.jumlah_bayar,
         pb.metode,
         u.nama_lengkap AS nama_pencatat
       FROM pembayaran pb
       LEFT JOIN pengguna u ON u.id_pengguna = pb.dicatat_oleh
       WHERE pb.id_pesanan = $1
       ORDER BY pb.tanggal_bayar ASC, pb.id_pembayaran ASC`,
      [id_pesanan]
    ),
    query(
      `SELECT
         rs.id_riwayat,
         rs.id_pesanan,
         rs.status,
         rs.waktu_perubahan,
         rs.catatan,
         u.nama_lengkap AS nama_pencatat
       FROM riwayat_status rs
       LEFT JOIN pengguna u ON u.id_pengguna = rs.dicatat_oleh
       WHERE rs.id_pesanan = $1
       ORDER BY rs.waktu_perubahan ASC, rs.id_riwayat ASC`,
      [id_pesanan]
    ),
  ]);

  return {
    ...header,
    items: itemsRes.rows,
    pembayaran: pembayaranRes.rows,
    riwayat_status: riwayatRes.rows,
  };
}

/**
 * Menyisipkan pesanan, detail, status awal, dan pembayaran awal memakai koneksi
 * yang transaksinya dikelola pemanggil.
 */
export async function sisipPesanan(
  client,
  { id_pelanggan, estimasi_selesai, catatan, items, pembayaran_awal },
  dicatat_oleh = null
) {
  const { rows: [p] } = await client.query(
    `INSERT INTO pesanan (id_pelanggan, dicatat_oleh, estimasi_selesai, catatan)
     VALUES ($1, $2, $3, $4)
     RETURNING id_pesanan, kode_pesanan, tanggal_masuk`,
    [id_pelanggan, dicatat_oleh, estimasi_selesai ?? null, catatan ?? null]
  );

  let maxEstimasiHari = 1;
  for (const it of items) {
    const r = await client.query(
      `INSERT INTO detail_pesanan (id_pesanan, id_layanan, jenis_layanan, satuan, berat_kg, harga_per_kg)
       SELECT $1, id_layanan, jenis_layanan, satuan, $3, harga_per_kg
       FROM layanan
       WHERE id_layanan = $2 AND is_active = TRUE
       RETURNING id_detail`,
      [p.id_pesanan, it.id_layanan, it.berat_kg]
    );
    if (r.rowCount !== 1) {
      throw httpError(422, 'Layanan tidak ditemukan atau sedang nonaktif');
    }
    const { rows: [lay] } = await client.query(
      `SELECT estimasi_hari FROM layanan WHERE id_layanan = $1`,
      [it.id_layanan]
    );
    if (lay && lay.estimasi_hari > maxEstimasiHari) {
      maxEstimasiHari = lay.estimasi_hari;
    }
  }

  if (!estimasi_selesai) {
    await client.query(
      `UPDATE pesanan
       SET estimasi_selesai = tanggal_masuk + make_interval(days => $2)
       WHERE id_pesanan = $1`,
      [p.id_pesanan, maxEstimasiHari]
    );
  }

  await client.query(
    `INSERT INTO riwayat_status (id_pesanan, dicatat_oleh, status, catatan)
     VALUES ($1, $2, 'Diterima', 'Pesanan dibuat')`,
    [p.id_pesanan, dicatat_oleh]
  );

  if (pembayaran_awal) {
    await client.query(
      `INSERT INTO pembayaran (id_pesanan, dicatat_oleh, jumlah_bayar, metode)
       VALUES ($1, $2, $3, $4)`,
      [
        p.id_pesanan,
        dicatat_oleh,
        pembayaran_awal.jumlah_bayar,
        pembayaran_awal.metode ?? 'Tunai',
      ]
    );
  }

  return p;
}

export async function buatPesanan(body, dicatat_oleh = null) {
  const { id_pelanggan, pelanggan, estimasi_selesai, catatan, items, pembayaran_awal } =
    validatePesananInput(body);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let targetPelangganId = id_pelanggan;
    if (targetPelangganId) {
      const pelCek = await client.query(
        `SELECT id_pelanggan FROM pelanggan WHERE id_pelanggan = $1`,
        [targetPelangganId]
      );
      if (pelCek.rowCount === 0) {
        throw httpError(422, 'Pelanggan tidak ditemukan');
      }
    } else {
      const { rows: [pel] } = await client.query(
        `INSERT INTO pelanggan (nama, no_telepon, alamat)
         VALUES ($1, $2, $3)
         ON CONFLICT (no_telepon) DO UPDATE
           SET nama = EXCLUDED.nama,
               alamat = COALESCE(EXCLUDED.alamat, pelanggan.alamat)
         RETURNING id_pelanggan`,
        [pelanggan.nama, pelanggan.no_telepon, pelanggan.alamat]
      );
      targetPelangganId = pel.id_pelanggan;
    }

    const p = await sisipPesanan(
      client,
      { id_pelanggan: targetPelangganId, estimasi_selesai, catatan, items, pembayaran_awal },
      dicatat_oleh
    );

    const { rows: [hasil] } = await client.query(
      `SELECT
         t.id_pesanan,
         t.kode_pesanan,
         ps.tanggal_masuk,
         ps.estimasi_selesai,
         t.total_berat,
         t.total_satuan,
         t.total_tagihan,
         t.total_bayar,
         t.sisa_tagihan,
         t.status_pembayaran,
         s.status_pengerjaan,
         s.status_berikutnya,
         s.alur_status
       FROM v_tagihan_pesanan t
       JOIN pesanan ps ON ps.id_pesanan = t.id_pesanan
       JOIN v_status_terakhir s ON s.id_pesanan = t.id_pesanan
       WHERE t.id_pesanan = $1`,
      [p.id_pesanan]
    );

    await client.query('COMMIT');
    return hasil;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function ubahPelangganPesanan(id_pesanan, body) {
  const { nama, no_telepon, alamat } = validatePelangganInput(body);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: [order] } = await client.query(
      `SELECT id_pesanan, id_pelanggan FROM pesanan WHERE id_pesanan = $1 FOR UPDATE`,
      [id_pesanan]
    );
    if (!order) {
      throw httpError(404, 'Pesanan tidak ditemukan');
    }

    const { rows: [existing] } = await client.query(
      `SELECT id_pelanggan FROM pelanggan WHERE no_telepon = $1`,
      [no_telepon]
    );

    if (existing && existing.id_pelanggan === order.id_pelanggan) {
      await client.query(
        `UPDATE pelanggan SET nama = $2, alamat = $3 WHERE id_pelanggan = $1`,
        [order.id_pelanggan, nama, alamat]
      );
    } else if (existing) {
      await client.query(
        `UPDATE pelanggan SET nama = $2, alamat = COALESCE($3, alamat) WHERE id_pelanggan = $1`,
        [existing.id_pelanggan, nama, alamat]
      );
      await client.query(
        `UPDATE pesanan SET id_pelanggan = $2 WHERE id_pesanan = $1`,
        [id_pesanan, existing.id_pelanggan]
      );
    } else {
      const { rows: [usage] } = await client.query(
        `SELECT COUNT(*)::int AS jumlah FROM pesanan WHERE id_pelanggan = $1`,
        [order.id_pelanggan]
      );
      if ((usage?.jumlah ?? 0) <= 1) {
        await client.query(
          `UPDATE pelanggan SET nama = $2, no_telepon = $3, alamat = $4 WHERE id_pelanggan = $1`,
          [order.id_pelanggan, nama, no_telepon, alamat]
        );
      } else {
        const { rows: [baru] } = await client.query(
          `INSERT INTO pelanggan (nama, no_telepon, alamat)
           VALUES ($1, $2, $3)
           RETURNING id_pelanggan`,
          [nama, no_telepon, alamat]
        );
        await client.query(
          `UPDATE pesanan SET id_pelanggan = $2 WHERE id_pesanan = $1`,
          [id_pesanan, baru.id_pelanggan]
        );
      }
    }

    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }

  return detailPesanan(id_pesanan);
}

export async function naikkanStatusPesanan(id_pesanan, { catatan, status_tujuan } = {}, dicatat_oleh = null) {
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

    const { rows: [cur] } = await client.query(
      `SELECT status_pengerjaan, status_berikutnya, alur_status
       FROM v_status_terakhir
       WHERE id_pesanan = $1`,
      [id_pesanan]
    );

    if (!cur) {
      throw httpError(422, 'Pesanan belum memiliki status awal');
    }
    if (cur.status_pengerjaan === 'Diambil') {
      throw httpError(422, 'Pesanan sudah diambil, status tidak dapat diubah lagi');
    }

    const nextStatus = status_tujuan ? String(status_tujuan).trim() : cur.status_berikutnya;
    if (!nextStatus) {
      throw httpError(422, 'Tidak ada tahap status berikutnya');
    }

    await client.query(
      `INSERT INTO riwayat_status (id_pesanan, dicatat_oleh, status, catatan)
       VALUES ($1, $2, $3, $4)`,
      [id_pesanan, dicatat_oleh, nextStatus, catatan ? String(catatan).trim() || null : null]
    );

    const { rows: [updated] } = await client.query(
      `SELECT
         t.id_pesanan,
         t.kode_pesanan,
         t.status_pembayaran,
         t.sisa_tagihan,
         s.status_pengerjaan,
         s.status_berikutnya,
         s.alur_status,
         s.waktu_perubahan
       FROM v_tagihan_pesanan t
       JOIN v_status_terakhir s ON s.id_pesanan = t.id_pesanan
       WHERE t.id_pesanan = $1`,
      [id_pesanan]
    );

    await client.query('COMMIT');
    return updated;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
