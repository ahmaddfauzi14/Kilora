import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { loadEnv } from './_env.js';

loadEnv();

// Menambahkan data demo bervariasi tanpa menghapus data yang sudah ada.
// Opsi --uji: jalankan lalu batalkan (tidak ada yang tersimpan).
async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('Error: DATABASE_URL belum diset di .env.local atau .env.');
    process.exit(1);
  }
  const uji = process.argv.includes('--uji');
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    const sudahAda = await client.query(`SELECT 1 FROM pelanggan WHERE no_telepon = '081355500101'`);
    if (sudahAda.rowCount > 0) {
      console.log('Data demo sudah pernah dimasukkan. Tidak ada yang diubah.');
      return;
    }

    await client.query('BEGIN');
    await client.query(fs.readFileSync(path.resolve(process.cwd(), 'sql', '05_seed_demo.sql'), 'utf8'));

    const { rows: status } = await client.query(`
      SELECT s.status_pengerjaan AS status, t.status_pembayaran AS bayar, COUNT(*)::int AS jumlah
      FROM v_status_terakhir s JOIN v_tagihan_pesanan t USING (id_pesanan)
      GROUP BY 1, 2 ORDER BY 1, 2`);
    const { rows: [ringkasan] } = await client.query(`
      SELECT
        (SELECT COUNT(*)::int FROM pelanggan) AS pelanggan,
        (SELECT COUNT(*)::int FROM pesanan) AS pesanan,
        (SELECT COUNT(*)::int FROM pembayaran) AS pembayaran,
        (SELECT COUNT(*)::int FROM permintaan_pesanan) AS permintaan,
        (SELECT COUNT(*)::int FROM riwayat_status WHERE waktu_perubahan > localtimestamp + interval '1 minute') AS riwayat_masa_depan`);

    await client.query(uji ? 'ROLLBACK' : 'COMMIT');
    console.table(status);
    console.log('Isi database:', ringkasan);
    console.log(uji ? 'Mode uji: semua perubahan dibatalkan.' : '✓ Data demo tersimpan.');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Gagal memasukkan data demo:', err.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main();
