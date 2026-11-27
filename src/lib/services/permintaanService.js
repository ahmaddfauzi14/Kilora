import { pool, query } from '@/lib/db';
import { httpError } from '@/lib/http';
import { sisipPesanan } from '@/lib/services/pesananService';

const STATUS_PERMINTAAN = ['Baru', 'Diproses', 'Ditolak'];

/** Layanan aktif beserta harga, untuk ditampilkan di beranda. */
export async function layananPublik() {
  const { rows } = await query(
    `SELECT id_layanan, nama_layanan, jenis_layanan, satuan, harga_per_kg, estimasi_hari
     FROM layanan WHERE is_active = TRUE ORDER BY jenis_layanan, id_layanan`
  );
  return rows;
}

export async function buatPermintaan(body) {
  const nama = typeof body?.nama === 'string' ? body.nama.trim() : '';
  const no_telepon = typeof body?.no_telepon === 'string' ? body.no_telepon.trim() : '';
  const id_layanan = Number(body?.id_layanan);
  const jumlahKosong = body?.perkiraan_jumlah === undefined || body?.perkiraan_jumlah === null || body?.perkiraan_jumlah === '';
  const jumlah = jumlahKosong ? null : Number(body.perkiraan_jumlah);
  const catatan = typeof body?.catatan === 'string' ? body.catatan.trim() || null : null;

  if (!nama) throw httpError(400, 'Nama wajib diisi');
  if (nama.length > 100) throw httpError(422, 'Nama maksimal 100 karakter');
  if (!/^[0-9+]{8,20}$/.test(no_telepon)) {
    throw httpError(422, 'Nomor telepon harus 8-20 karakter angka atau tanda +');
  }
  if (!Number.isInteger(id_layanan) || id_layanan <= 0) {
    throw httpError(400, 'Layanan wajib dipilih');
  }
  if (jumlah !== null && !(Number.isFinite(jumlah) && jumlah > 0 && jumlah <= 1000)) {
    throw httpError(422, 'Perkiraan berat atau jumlah harus antara 0 dan 1000');
  }
  if (catatan && catatan.length > 500) throw httpError(422, 'Catatan maksimal 500 karakter');

  const { rowCount } = await query(
    `INSERT INTO permintaan_pesanan (nama, no_telepon, id_layanan, perkiraan_jumlah, catatan)
     SELECT $1, $2, id_layanan, $4, $5 FROM layanan WHERE id_layanan = $3 AND is_active = TRUE`,
    [nama, no_telepon, id_layanan, jumlah, catatan]
  );
  if (rowCount !== 1) throw httpError(422, 'Layanan tidak ditemukan atau sedang nonaktif');
  return { pesan: 'Permintaan diterima' };
}

export async function daftarPermintaan(status = 'Baru') {
  const pilihan = STATUS_PERMINTAAN.includes(status) ? status : 'Baru';
  const { rows } = await query(
    `SELECT pm.id_permintaan, pm.nama, pm.no_telepon, pm.id_layanan, l.nama_layanan,
            l.satuan, l.jenis_layanan, pm.perkiraan_jumlah, pm.catatan, pm.status,
            pm.created_at, pm.id_pesanan, ps.kode_pesanan, pl.nama AS nama_terdaftar
     FROM permintaan_pesanan pm
     JOIN layanan l ON l.id_layanan = pm.id_layanan
     LEFT JOIN pesanan ps ON ps.id_pesanan = pm.id_pesanan
     LEFT JOIN pelanggan pl ON pl.no_telepon = pm.no_telepon
     WHERE pm.status = $1
     ORDER BY pm.created_at ASC, pm.id_permintaan ASC
     LIMIT 200`,
    [pilihan]
  );
  return rows;
}

/** Mengunci baris permintaan agar tidak diproses dua kali secara bersamaan. */
async function kunciPermintaanBaru(client, id) {
  const { rows: [pm] } = await client.query(
    `SELECT * FROM permintaan_pesanan WHERE id_permintaan = $1 FOR UPDATE`,
    [id]
  );
  if (!pm) throw httpError(404, 'Permintaan tidak ditemukan');
  if (pm.status !== 'Baru') {
    throw httpError(409, `Permintaan sudah ${pm.status.toLowerCase()}`);
  }
  return pm;
}

async function dalamTransaksi(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const hasil = await fn(client);
    await client.query('COMMIT');
    return hasil;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function prosesPermintaan(id, body, idPengguna) {
  const jumlah = Number(body?.jumlah);
  if (!(Number.isFinite(jumlah) && jumlah > 0)) {
    throw httpError(422, 'Berat atau jumlah hasil timbang harus lebih dari 0');
  }

  return dalamTransaksi(async (client) => {
    const pm = await kunciPermintaanBaru(client, id);

    // Pelanggan lama (telepon sama) dipakai apa adanya; bila belum ada, didaftarkan
    await client.query(
      `INSERT INTO pelanggan (nama, no_telepon) VALUES ($1, $2)
       ON CONFLICT (no_telepon) DO NOTHING`,
      [pm.nama, pm.no_telepon]
    );
    const { rows: [pelanggan] } = await client.query(
      `SELECT id_pelanggan FROM pelanggan WHERE no_telepon = $1`,
      [pm.no_telepon]
    );

    const pesanan = await sisipPesanan(
      client,
      {
        id_pelanggan: pelanggan.id_pelanggan,
        catatan: pm.catatan,
        items: [{ id_layanan: pm.id_layanan, berat_kg: jumlah }],
      },
      idPengguna
    );

    await client.query(
      `UPDATE permintaan_pesanan
       SET status = 'Diproses', id_pesanan = $2, diproses_oleh = $3
       WHERE id_permintaan = $1`,
      [id, pesanan.id_pesanan, idPengguna]
    );

    return { id_pesanan: pesanan.id_pesanan, kode_pesanan: pesanan.kode_pesanan };
  });
}

export async function tolakPermintaan(id, idPengguna) {
  return dalamTransaksi(async (client) => {
    await kunciPermintaanBaru(client, id);
    await client.query(
      `UPDATE permintaan_pesanan SET status = 'Ditolak', diproses_oleh = $2 WHERE id_permintaan = $1`,
      [id, idPengguna]
    );
    return { status: 'Ditolak' };
  });
}
