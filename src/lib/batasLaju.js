import { httpError } from '@/lib/http';

const catatan = globalThis.__kiloraBatasLaju ?? new Map();
globalThis.__kiloraBatasLaju = catatan;

/**
 * Pembatas percobaan sederhana di memori server (hilang saat server dimulai ulang).
 * Alamat diambil dari header proxy, jadi bukan pengaman untuk layanan publik sungguhan.
 */
export function batasiLaju(request, nama, maksimal = 5, jendelaMs = 60_000) {
  const alamat = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'lokal';
  const kunci = `${nama}:${alamat}`;
  const sekarang = Date.now();
  const riwayat = (catatan.get(kunci) ?? []).filter((t) => sekarang - t < jendelaMs);
  if (riwayat.length >= maksimal) {
    throw httpError(429, 'Terlalu banyak percobaan, coba lagi sebentar');
  }
  riwayat.push(sekarang);
  catatan.set(kunci, riwayat);
  if (catatan.size > 5000) catatan.clear();
}
