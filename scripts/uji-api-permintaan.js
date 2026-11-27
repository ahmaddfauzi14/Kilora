// Uji alur permintaan -> pesanan -> lacak lewat API server yang sedang berjalan.
// Jalankan: node scripts/uji-api-permintaan.js  (data uji dihapus setelahnya)
import pg from 'pg';
import { loadEnv } from './_env.js';

loadEnv();

const BASIS = process.env.BASIS_URL || 'http://localhost:3000';
const TELEPON = '089900001234';
let gagal = 0;

function cek(nama, kondisi, info = '') {
  if (!kondisi) gagal += 1;
  console.log(`[${kondisi ? 'PASS' : 'FAIL'}] ${nama}${info ? ` -> ${info}` : ''}`);
}

async function panggil(path, { method = 'GET', body, cookie, ip } = {}) {
  const res = await fetch(BASIS + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(ip ? { 'x-forwarded-for': ip } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data, cookie: res.headers.get('set-cookie')?.split(';')[0] };
}

async function bersihkan(db) {
  const { rows } = await db.query(
    'SELECT p.id_pesanan FROM pesanan p JOIN pelanggan pl USING (id_pelanggan) WHERE pl.no_telepon = $1',
    [TELEPON]
  );
  await db.query('DELETE FROM permintaan_pesanan WHERE no_telepon = $1', [TELEPON]);
  for (const r of rows) await db.query('DELETE FROM pesanan WHERE id_pesanan = $1', [r.id_pesanan]);
  await db.query('DELETE FROM pelanggan WHERE no_telepon = $1', [TELEPON]);
}

async function main() {
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  const ip = `uji-${Date.now()}`;
  try {
    await bersihkan(db);

    const layanan = await panggil('/api/publik/layanan');
    cek('Daftar layanan publik', layanan.status === 200 && layanan.data.length > 0, `${layanan.data?.length} layanan`);
    const kiloan = layanan.data.find((l) => l.jenis_layanan === 'kiloan');
    const satuan = layanan.data.find((l) => l.jenis_layanan === 'satuan');

    const isian = { nama: 'Uji Beranda', no_telepon: TELEPON, id_layanan: kiloan.id_layanan, perkiraan_jumlah: 3 };
    const kirim = await panggil('/api/publik/permintaan', { method: 'POST', body: isian, ip });
    cek('Kirim permintaan', kirim.status === 201, `status ${kirim.status}`);

    if (satuan) {
      const desimal = await panggil('/api/publik/permintaan', {
        method: 'POST', ip, body: { ...isian, id_layanan: satuan.id_layanan, perkiraan_jumlah: 1.5 },
      });
      cek('Satuan desimal ditolak', desimal.status === 422, desimal.data?.error);
    }

    const tanpaLogin = await panggil('/api/permintaan');
    cek('Daftar permintaan wajib login', tanpaLogin.status === 401, `status ${tanpaLogin.status}`);

    const login = await panggil('/api/auth/login', {
      method: 'POST', body: { username: 'petugas', password: 'petugas123' },
    });
    cek('Login petugas contoh', login.status === 200, `status ${login.status}`);
    const { cookie } = login;

    const daftar = await panggil('/api/permintaan?status=Baru', { cookie });
    const milik = daftar.data?.find((r) => r.no_telepon === TELEPON);
    cek('Permintaan tampil untuk petugas', Boolean(milik));

    const proses = () =>
      panggil(`/api/permintaan/${milik.id_permintaan}/proses`, { method: 'POST', cookie, body: { jumlah: 3.5 } });
    const [a, b] = await Promise.all([proses(), proses()]);
    const status = [a.status, b.status].sort();
    cek('Proses serentak hanya membuat satu pesanan', status[0] === 201 && status[1] === 409, status.join(', '));
    const kode = (a.status === 201 ? a : b).data.kode_pesanan;
    const { rows: [n] } = await db.query(
      'SELECT COUNT(*)::int AS n FROM pesanan p JOIN pelanggan pl USING (id_pelanggan) WHERE pl.no_telepon = $1',
      [TELEPON]
    );
    cek('Jumlah pesanan di database = 1', n.n === 1, kode);

    const lacak = (kodeCari, akhir) =>
      panggil('/api/publik/lacak', { method: 'POST', ip, body: { kode: kodeCari, telepon_akhir: akhir } });
    const benar = await lacak(kode.toLowerCase(), TELEPON.slice(-4));
    cek('Lacak dengan data benar', benar.status === 200 && benar.data.status_pengerjaan === 'Diterima', benar.data?.status_pembayaran);
    const teks = JSON.stringify(benar.data);
    cek('Lacak tidak membocorkan data pribadi', !teks.includes('Uji Beranda') && !teks.includes(TELEPON));
    const salahDigit = await lacak(kode, '0000');
    const salahKode = await lacak('ORD-TIDAKADA', TELEPON.slice(-4));
    cek('Digit salah dan kode salah berpesan sama', salahDigit.status === 404 && salahDigit.data.error === salahKode.data.error, salahDigit.data?.error);
    await lacak(kode, '0000');
    await lacak(kode, '0000');
    const keenam = await lacak(kode, '0000');
    cek('Percobaan lacak ke-6 dibatasi', keenam.status === 429, `status ${keenam.status}`);

    // Telepon yang sudah terdaftar memakai pelanggan lama
    await panggil('/api/publik/permintaan', { method: 'POST', ip, body: { ...isian, nama: 'Nama Lain' } });
    const lagi = (await panggil('/api/permintaan?status=Baru', { cookie })).data.find((r) => r.no_telepon === TELEPON);
    cek('Petugas melihat nama terdaftar', lagi?.nama_terdaftar === 'Uji Beranda', lagi?.nama_terdaftar);
    const tolak = await panggil(`/api/permintaan/${lagi.id_permintaan}/tolak`, { method: 'POST', cookie, body: {} });
    cek('Tolak permintaan', tolak.status === 200);
  } finally {
    await bersihkan(db);
    await db.end();
  }
  console.log(gagal ? `\n${gagal} pemeriksaan gagal` : '\nSemua pemeriksaan lulus');
  if (gagal) process.exitCode = 1;
}

main();
