import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { loadEnv } from './_env.js';

loadEnv();

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('Error: DATABASE_URL belum diset di .env atau environment.');
    console.error('Salin .env.example menjadi .env lalu sesuaikan kredensial PostgreSQL Anda.');
    process.exit(1);
  }

  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    console.log('Terhubung ke PostgreSQL. Menjalankan migrasi...');

    const sqlDir = path.resolve(process.cwd(), 'sql');
    const schemaSql = fs.readFileSync(path.join(sqlDir, '01_schema.sql'), 'utf8');
    const seedSql = fs.readFileSync(path.join(sqlDir, '02_seed.sql'), 'utf8');

    await client.query(schemaSql);
    console.log('✓ sql/01_schema.sql berhasil dijalankan.');

    await client.query(seedSql);
    console.log('✓ sql/02_seed.sql berhasil dijalankan.');

    await client.query(fs.readFileSync(path.join(sqlDir, '04_permintaan.sql'), 'utf8'));
    console.log('✓ sql/04_permintaan.sql berhasil dijalankan.');

    const { rows: [ringkasan] } = await client.query(`
      SELECT
        (SELECT COUNT(*)::int FROM pengguna) AS pengguna,
        (SELECT COUNT(*)::int FROM pelanggan) AS pelanggan,
        (SELECT COUNT(*)::int FROM layanan) AS layanan,
        (SELECT COUNT(*)::int FROM pesanan) AS pesanan,
        (SELECT COALESCE(SUM(total_tagihan), 0)::numeric(14,0) FROM v_tagihan_pesanan) AS total_tagihan,
        (SELECT COALESCE(SUM(jumlah_bayar), 0)::numeric(14,0) FROM pembayaran) AS total_bayar
    `);
    console.log('Ringkasan seed:', ringkasan);
  } catch (err) {
    console.error('Migrasi gagal:', err.message);
    if (err.code) console.error('SQLSTATE:', err.code);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
