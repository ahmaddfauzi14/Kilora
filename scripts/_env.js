import fs from 'node:fs';
import path from 'node:path';

/**
 * Memuat variabel dari file .env di root proyek bila belum tersedia di process.env.
 * Menghindari dependensi pihak ketiga sesuai aturan PRD.
 */
export function loadEnv() {
  if (process.env.DATABASE_URL) return;
  const envPath = ['.env.local', '.env']
    .map((nama) => path.resolve(process.cwd(), nama))
    .find((file) => fs.existsSync(file));
  if (!envPath) return;

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}
