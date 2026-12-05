import { httpError } from '@/lib/http';

const METODE_PEMBAYARAN = ['Tunai', 'Transfer', 'QRIS'];
const SATUAN_TAMBAHAN = ['pcs', 'stel', 'pasang', 'buah'];
const ROLE_PENGGUNA = ['admin', 'petugas'];

export function validatePelangganInput(body) {
  if (!body || typeof body !== 'object') {
    throw httpError(400, 'Data pelanggan wajib dikirim');
  }
  const nama = typeof body.nama === 'string' ? body.nama.trim() : '';
  if (!nama) {
    throw httpError(400, 'Nama pelanggan wajib diisi');
  }
  const no_telepon = typeof body.no_telepon === 'string' ? body.no_telepon.trim() : '';
  if (!no_telepon) {
    throw httpError(400, 'Nomor telepon wajib diisi');
  }
  if (!/^[0-9+]{8,20}$/.test(no_telepon)) {
    throw httpError(422, 'Format nomor telepon harus 8-20 karakter angka atau tanda +');
  }
  const alamat =
    body.alamat === undefined || body.alamat === null
      ? null
      : String(body.alamat).trim() || null;

  return { nama, no_telepon, alamat };
}

export function validateLayananInput(body) {
  if (!body || typeof body !== 'object') {
    throw httpError(400, 'Data layanan wajib dikirim');
  }
  const nama_layanan = typeof body.nama_layanan === 'string' ? body.nama_layanan.trim() : '';
  if (!nama_layanan) {
    throw httpError(400, 'Nama layanan wajib diisi');
  }

  const jenis_layanan = body.jenis_layanan ?? 'kiloan';
  if (!['kiloan', 'satuan'].includes(jenis_layanan)) {
    throw httpError(422, 'Jenis layanan harus kiloan atau satuan');
  }

  const satuan = body.satuan ?? (jenis_layanan === 'kiloan' ? 'kg' : 'pcs');
  if (jenis_layanan === 'kiloan' && satuan !== 'kg') {
    throw httpError(422, 'Layanan kiloan harus memakai satuan kg');
  }
  if (jenis_layanan === 'satuan' && !SATUAN_TAMBAHAN.includes(satuan)) {
    throw httpError(422, `Satuan layanan harus salah satu dari: ${SATUAN_TAMBAHAN.join(', ')}`);
  }

  const harga_per_kg = Number(body.harga_per_kg);
  if (!Number.isFinite(harga_per_kg) || harga_per_kg < 0) {
    throw httpError(422, 'Harga layanan harus berupa angka minimal 0');
  }

  const estimasi_hari = body.estimasi_hari === undefined ? 2 : Number(body.estimasi_hari);
  if (!Number.isInteger(estimasi_hari) || estimasi_hari <= 0) {
    throw httpError(422, 'Estimasi hari harus bilangan bulat lebih dari 0');
  }

  const perlu_cuci = body.perlu_cuci === undefined ? true : Boolean(body.perlu_cuci);
  const perlu_kering = body.perlu_kering === undefined ? true : Boolean(body.perlu_kering);
  const perlu_setrika = body.perlu_setrika === undefined ? true : Boolean(body.perlu_setrika);
  if (!perlu_cuci && !perlu_kering && !perlu_setrika) {
    throw httpError(422, 'Pilih minimal satu tahapan proses (cuci, kering, atau setrika)');
  }

  const deskripsi =
    body.deskripsi === undefined || body.deskripsi === null
      ? null
      : String(body.deskripsi).trim() || null;

  return {
    nama_layanan,
    jenis_layanan,
    satuan,
    harga_per_kg,
    estimasi_hari,
    perlu_cuci,
    perlu_kering,
    perlu_setrika,
    deskripsi,
  };
}

export function validatePesananInput(body) {
  if (!body || typeof body !== 'object') {
    throw httpError(400, 'Data pesanan wajib dikirim');
  }

  let id_pelanggan = null;
  let pelanggan = null;

  if (body.id_pelanggan !== undefined && body.id_pelanggan !== null && body.id_pelanggan !== '') {
    const parsedId = Number(body.id_pelanggan);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      throw httpError(400, 'Pelanggan wajib dipilih');
    }
    id_pelanggan = parsedId;
  } else {
    const sumberPelanggan =
      body.pelanggan && typeof body.pelanggan === 'object' ? body.pelanggan : body;
    pelanggan = validatePelangganInput(sumberPelanggan);
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw httpError(400, 'Minimal 1 item layanan harus dipilih');
  }

  const items = body.items.map((it) => {
    const id_layanan = Number(it?.id_layanan);
    const berat_kg = Number(it?.berat_kg ?? it?.jumlah);
    if (!Number.isInteger(id_layanan) || id_layanan <= 0) {
      throw httpError(400, 'ID layanan pada item tidak valid');
    }
    if (!Number.isFinite(berat_kg) || berat_kg <= 0) {
      throw httpError(422, 'Berat atau jumlah item harus lebih dari 0');
    }
    return { id_layanan, berat_kg };
  });

  const estimasi_selesai = body.estimasi_selesai ? String(body.estimasi_selesai).trim() : null;
  if (estimasi_selesai && Number.isNaN(Date.parse(estimasi_selesai))) {
    throw httpError(400, 'Format estimasi selesai tidak valid');
  }

  const catatan =
    body.catatan === undefined || body.catatan === null
      ? null
      : String(body.catatan).trim() || null;

  let pembayaran_awal = null;
  if (body.pembayaran_awal && Number(body.pembayaran_awal.jumlah_bayar) > 0) {
    const jumlah_bayar = Number(body.pembayaran_awal.jumlah_bayar);
    const metode = body.pembayaran_awal.metode ?? 'Tunai';
    if (!Number.isFinite(jumlah_bayar) || jumlah_bayar <= 0) {
      throw httpError(422, 'Jumlah pembayaran awal harus lebih dari 0');
    }
    if (!METODE_PEMBAYARAN.includes(metode)) {
      throw httpError(422, 'Metode pembayaran harus Tunai, Transfer, atau QRIS');
    }
    pembayaran_awal = { jumlah_bayar, metode };
  } else if (
    body.pembayaran_awal &&
    body.pembayaran_awal.jumlah_bayar !== undefined &&
    body.pembayaran_awal.jumlah_bayar !== '' &&
    Number(body.pembayaran_awal.jumlah_bayar) <= 0
  ) {
    throw httpError(422, 'Jumlah pembayaran awal harus lebih dari 0');
  }

  return { id_pelanggan, pelanggan, estimasi_selesai, catatan, items, pembayaran_awal };
}

export function validatePembayaranInput(body) {
  if (!body || typeof body !== 'object') {
    throw httpError(400, 'Data pembayaran wajib dikirim');
  }
  const id_pesanan = Number(body.id_pesanan);
  if (!Number.isInteger(id_pesanan) || id_pesanan <= 0) {
    throw httpError(400, 'Pesanan wajib dipilih');
  }
  const jumlah_bayar = Number(body.jumlah_bayar);
  if (!Number.isFinite(jumlah_bayar) || jumlah_bayar <= 0) {
    throw httpError(422, 'Jumlah pembayaran harus lebih dari 0');
  }
  const metode = body.metode ?? 'Tunai';
  if (!METODE_PEMBAYARAN.includes(metode)) {
    throw httpError(422, 'Metode pembayaran harus Tunai, Transfer, atau QRIS');
  }
  return { id_pesanan, jumlah_bayar, metode };
}

function isValidYmd(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function validateLaporanRange({ dari, sampai }) {
  if (!dari || !sampai) {
    throw httpError(400, 'Parameter tanggal dari dan sampai wajib diisi (YYYY-MM-DD)');
  }
  if (!isValidYmd(dari) || !isValidYmd(sampai)) {
    throw httpError(400, 'Format tanggal harus YYYY-MM-DD dan valid');
  }
  if (dari >= sampai) {
    throw httpError(400, 'Rentang tanggal tidak valid: tanggal dari harus lebih kecil dari sampai');
  }
  return { dari, sampai };
}

export function validateLoginInput(body) {
  if (!body || typeof body !== 'object') {
    throw httpError(400, 'Data login wajib diisi');
  }
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!username || !password) {
    throw httpError(400, 'Username dan kata sandi wajib diisi');
  }
  return { username, password };
}

export function validatePenggunaInput(body) {
  if (!body || typeof body !== 'object') {
    throw httpError(400, 'Data pengguna wajib diisi');
  }
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const nama_lengkap = typeof body.nama_lengkap === 'string' ? body.nama_lengkap.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const role = body.role ?? 'petugas';

  if (!username || !/^[a-zA-Z0-9_.-]{3,50}$/.test(username)) {
    throw httpError(422, 'Username minimal 3 karakter (huruf, angka, titik, garis bawah, atau hubung)');
  }
  if (!nama_lengkap) {
    throw httpError(400, 'Nama lengkap wajib diisi');
  }
  if (password.length < 6) {
    throw httpError(422, 'Kata sandi minimal 6 karakter');
  }
  if (!ROLE_PENGGUNA.includes(role)) {
    throw httpError(422, 'Role harus admin atau petugas');
  }
  return { username, nama_lengkap, password, role };
}
