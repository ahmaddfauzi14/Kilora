import { query } from '@/lib/db';
import { httpError } from '@/lib/http';

const PESAN_TIDAK_COCOK = 'Kode pesanan atau nomor telepon tidak cocok';

/**
 * Lacak pesanan untuk pelanggan. Hanya mengembalikan status, waktu, dan ringkasan
 * pembayaran: tanpa nama, alamat, telepon, catatan, atau nama petugas.
 */
export async function lacakPesanan(body) {
  const kode = typeof body?.kode === 'string' ? body.kode.trim().toUpperCase() : '';
  const akhir = typeof body?.telepon_akhir === 'string' ? body.telepon_akhir.trim() : '';
  if (!kode || kode.length > 30) throw httpError(400, 'Isi kode pesanan');
  if (!/^[0-9]{4}$/.test(akhir)) throw httpError(400, 'Isi 4 digit terakhir nomor telepon');

  const { rows: [p] } = await query(
    `SELECT p.id_pesanan, p.kode_pesanan, p.tanggal_masuk, p.estimasi_selesai,
            t.status_pembayaran, t.total_tagihan, t.sisa_tagihan,
            s.status_pengerjaan, s.alur_status
     FROM pesanan p
     JOIN pelanggan pl ON pl.id_pelanggan = p.id_pelanggan
     JOIN v_tagihan_pesanan t ON t.id_pesanan = p.id_pesanan
     JOIN v_status_terakhir s ON s.id_pesanan = p.id_pesanan
     WHERE upper(p.kode_pesanan) = $1 AND right(pl.no_telepon, 4) = $2`,
    [kode, akhir]
  );
  if (!p) throw httpError(404, PESAN_TIDAK_COCOK);

  const { rows: riwayat } = await query(
    `SELECT status, waktu_perubahan FROM riwayat_status
     WHERE id_pesanan = $1 ORDER BY waktu_perubahan, id_riwayat`,
    [p.id_pesanan]
  );

  const { id_pesanan, ...aman } = p;
  return { ...aman, riwayat };
}
