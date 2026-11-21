import { NextResponse } from 'next/server';

const CONSTRAINT_MESSAGES = {
  pelanggan_no_telepon_key: 'Nomor telepon sudah terdaftar pada pelanggan lain',
  layanan_nama_layanan_key: 'Nama layanan sudah digunakan',
  pengguna_username_key: 'Username sudah terdaftar',
  pesanan_kode_pesanan_key: 'Kode pesanan bentrok, silakan ulangi',
  ck_pelanggan_nama: 'Nama pelanggan tidak boleh kosong',
  ck_pelanggan_telepon: 'Nomor telepon harus 8-20 karakter angka atau tanda +',
  ck_layanan_jenis: 'Jenis layanan harus kiloan atau satuan',
  ck_layanan_satuan: 'Satuan layanan tidak sesuai jenis layanan',
  ck_layanan_harga: 'Harga layanan tidak boleh negatif',
  ck_layanan_estimasi: 'Estimasi hari harus lebih dari 0',
  ck_layanan_proses: 'Layanan harus memilih minimal satu proses (cuci, kering, atau setrika)',
  ck_pesanan_estimasi: 'Estimasi selesai tidak boleh lebih awal dari tanggal masuk',
  ck_detail_berat: 'Berat atau jumlah harus lebih dari 0',
  ck_detail_jumlah_satuan: 'Jumlah layanan satuan harus berupa bilangan bulat minimal 1',
  ck_detail_harga: 'Harga layanan tidak boleh negatif',
  ck_bayar_jumlah: 'Jumlah pembayaran harus lebih dari 0',
  ck_bayar_metode: 'Metode pembayaran harus Tunai, Transfer, atau QRIS',
  ck_status_nilai: 'Nilai status pengerjaan tidak valid',
  ck_pengguna_username: 'Username minimal 3 karakter (huruf, angka, _, ., -)',
  ck_pengguna_nama: 'Nama lengkap tidak boleh kosong',
  ck_pengguna_role: 'Role pengguna harus admin atau petugas',
};

/**
 * Membuat Error aplikasi dengan properti HTTP status.
 */
export function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

/**
 * Memastikan parameter ID berupa bilangan bulat positif.
 */
export function parsePositiveId(rawId, label = 'ID') {
  const num = Number(rawId);
  if (!Number.isInteger(num) || num <= 0) {
    throw httpError(400, `${label} tidak valid`);
  }
  return num;
}

/**
 * Memetakan error aplikasi dan SQLSTATE PostgreSQL menjadi respons JSON seragam.
 */
export function handleError(err, context = {}) {
  if (err && typeof err.status === 'number') {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }

  if (err instanceof SyntaxError) {
    return NextResponse.json({ error: 'Format JSON permintaan tidak valid' }, { status: 400 });
  }

  const code = err?.code;
  const constraint = err?.constraint;

  if (code === '23502') {
    return NextResponse.json(
      { error: 'Data wajib belum lengkap, periksa kembali isian Anda' },
      { status: 400 }
    );
  }

  if (code === '23505') {
    const pesan =
      (constraint && CONSTRAINT_MESSAGES[constraint]) ||
      'Data sudah terdaftar (duplikat)';
    return NextResponse.json({ error: pesan }, { status: 409 });
  }

  // 23001 = pelanggaran ON DELETE/UPDATE RESTRICT (PostgreSQL 18); versi lama memberi 23503
  if (code === '23503' || code === '23001') {
    if (context.method === 'DELETE') {
      return NextResponse.json(
        { error: 'Data tidak dapat dihapus karena masih digunakan pada transaksi atau pesanan' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Data referensi yang dipilih tidak ditemukan' },
      { status: 422 }
    );
  }

  if (code === '23514') {
    const pesan =
      (constraint && CONSTRAINT_MESSAGES[constraint]) ||
      err.message ||
      'Data melanggar aturan validasi';
    return NextResponse.json({ error: pesan }, { status: 422 });
  }

  if (code === '22P02' || code === '22007' || code === '22008') {
    return NextResponse.json(
      { error: 'Format angka, ID, atau tanggal tidak valid' },
      { status: 400 }
    );
  }

  console.error('[API Error]', err);
  return NextResponse.json(
    { error: 'Terjadi kesalahan pada server, silakan coba lagi' },
    { status: 500 }
  );
}
