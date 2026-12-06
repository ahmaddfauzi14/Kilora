import pg from 'pg';

// NUMERIC (1700) default-nya string; ubah ke angka agar JSON berisi number
pg.types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v)));
// TIMESTAMP tanpa zona (1114) dibiarkan string agar tidak bergeser zona waktu
pg.types.setTypeParser(1114, (v) => v);

const globalForPg = globalThis;

export const pool =
  globalForPg.__pgPool ??
  new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    options: '-c timezone=Asia/Makassar', // seluruh sistem satu zona (WITA)
  });

if (process.env.NODE_ENV !== 'production') globalForPg.__pgPool = pool;

function assertDatabaseUrl() {
  if (!process.env.DATABASE_URL) {
    const err = new Error(
      'Database belum dikonfigurasi. Buat file .env dengan DATABASE_URL lalu jalankan npm run db:migrate.'
    );
    err.status = 503;
    throw err;
  }
}

export const query = (text, params) => {
  try {
    assertDatabaseUrl();
  } catch (err) {
    return Promise.reject(err);
  }
  return pool.query(text, params);
};

/**
 * Menjalankan callback di dalam transaksi PostgreSQL (BEGIN / COMMIT / ROLLBACK otomatis).
 */
export async function withTransaction(fn) {
  assertDatabaseUrl();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const hasil = await fn(client);
    await client.query('COMMIT');
    return hasil;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
