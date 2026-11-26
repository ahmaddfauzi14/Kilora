import Image from 'next/image';
import { formatKuantitas, formatRupiah, formatTanggalWaktu } from '@/lib/format';

const SEL = 'border-b border-slate-300 px-2 py-2';

/** Invoice satu halaman A4 untuk printer biasa atau disimpan sebagai PDF. */
export function InvoiceA4({ order }) {
  const pembayaran = order.pembayaran || [];

  return (
    <article className="lembar-cetak w-[182mm] bg-white p-[10mm] text-[13px] text-slate-900 shadow-xl print:p-0 print:shadow-none">
      <header className="flex items-start justify-between gap-6 border-b-2 border-[#235DDF] pb-4">
        <div className="flex items-center gap-3">
          <Image src="/kilora-icon.png" alt="" width={48} height={48} loading="eager" className="rounded-xl" />
          <div>
            <p className="text-lg font-bold">Kilora Laundry</p>
            <p className="text-xs text-slate-600">Smart Laundry System</p>
          </div>
        </div>
        <div className="text-right">
          <h1 className="text-2xl font-extrabold tracking-wide text-[#235DDF]">INVOICE</h1>
          <p className="font-mono font-bold">{order.kode_pesanan}</p>
          <p className="mt-1 inline-block rounded border border-slate-900 px-2 py-0.5 text-xs font-bold uppercase">
            {order.status_pembayaran}
          </p>
        </div>
      </header>

      <div className="mt-4 grid grid-cols-2 gap-6">
        <div>
          <p className="text-xs font-bold uppercase text-slate-500">Ditagihkan kepada</p>
          <p className="mt-1 font-bold">{order.nama_pelanggan}</p>
          <p>{order.no_telepon}</p>
          {order.alamat_pelanggan ? <p>{order.alamat_pelanggan}</p> : null}
        </div>
        <dl className="grid grid-cols-[auto_1fr] content-start gap-x-4 gap-y-0.5">
          <dt className="text-slate-500">Tanggal masuk</dt>
          <dd className="text-right">{formatTanggalWaktu(order.tanggal_masuk)}</dd>
          <dt className="text-slate-500">Estimasi selesai</dt>
          <dd className="text-right">{formatTanggalWaktu(order.estimasi_selesai)}</dd>
          <dt className="text-slate-500">Dicatat oleh</dt>
          <dd className="text-right">{order.nama_pencatat || '-'}</dd>
        </dl>
      </div>

      <table className="mt-5 w-full border-collapse">
        <thead>
          <tr className="bg-slate-100 text-left">
            <th scope="col" className={SEL}>Layanan</th>
            <th scope="col" className={`${SEL} text-right`}>Kuantitas</th>
            <th scope="col" className={`${SEL} text-right`}>Harga</th>
            <th scope="col" className={`${SEL} text-right`}>Subtotal</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {(order.items || []).map((item) => (
            <tr key={item.id_detail} className="break-inside-avoid">
              <td className={SEL}>{item.nama_layanan}</td>
              <td className={`${SEL} text-right`}>{formatKuantitas(item.berat_kg, item.satuan)}</td>
              <td className={`${SEL} text-right`}>{formatRupiah(item.harga_per_kg)}</td>
              <td className={`${SEL} text-right`}>{formatRupiah(item.subtotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="ml-auto mt-3 grid w-72 break-inside-avoid grid-cols-[auto_1fr] gap-y-1 tabular-nums">
        <dt>Total tagihan</dt>
        <dd className="text-right font-bold">{formatRupiah(order.total_tagihan)}</dd>
        <dt>Sudah dibayar</dt>
        <dd className="text-right">{formatRupiah(order.total_bayar)}</dd>
        <dt className="border-t border-slate-900 pr-4 pt-1 font-bold">Sisa tagihan</dt>
        <dd className="border-t border-slate-900 pt-1 text-right text-base font-extrabold">
          {formatRupiah(order.sisa_tagihan)}
        </dd>
      </dl>

      {pembayaran.length > 0 ? (
        <section className="mt-5 break-inside-avoid">
          <h2 className="text-xs font-bold uppercase text-slate-500">Riwayat pembayaran</h2>
          <ul className="mt-1">
            {pembayaran.map((bayar) => (
              <li key={bayar.id_pembayaran} className="flex justify-between gap-4 border-b border-slate-200 py-1">
                <span>
                  {formatTanggalWaktu(bayar.tanggal_bayar)} · {bayar.metode}
                </span>
                <span className="tabular-nums">{formatRupiah(bayar.jumlah_bayar)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {order.catatan ? (
        <p className="mt-4">
          <span className="font-bold">Catatan:</span> {order.catatan}
        </p>
      ) : null}

      <footer className="mt-8 break-inside-avoid border-t border-slate-300 pt-3 text-xs text-slate-600">
        <p>Lacak cucian di beranda Kilora dengan kode pesanan dan 4 digit terakhir nomor telepon.</p>
        <p className="mt-1 font-bold text-slate-900">Terima kasih telah menggunakan Kilora Laundry.</p>
      </footer>
    </article>
  );
}
