import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { loadEnv } from './_env.js';

loadEnv();

// Menambahkan tabel permintaan_pesanan pada database yang sudah berisi data.
async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('Error: DATABASE_URL belum diset di .env.local atau .env.');
    process.exit(1);
  }
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    const sql = fs.readFileSync(path.resolve(process.cwd(), 'sql', '04_permintaan.sql'), 'utf8');
    await client.query(sql);
    console.log('✓ sql/04_permintaan.sql berhasil dijalankan.');
  } catch (err) {
    console.error('Migrasi gagal:', err.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main();
