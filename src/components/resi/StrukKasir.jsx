import { formatKuantitas, formatRupiah, formatTanggalWaktu } from '@/lib/format';

function Baris({ label, nilai, tebal = false }) {
  return (
    <div className={`flex justify-between gap-3 ${tebal ? 'font-bold' : ''}`}>
      <span className="shrink-0">{label}</span>
      <span className="text-right">{nilai}</span>
    </div>
  );
}

const Garis = () => <hr className="my-2 border-t border-dashed border-black" />;

/** Struk kasir lebar 80mm, hitam putih agar jelas di printer thermal. */
export function StrukKasir({ order }) {
  return (
    <article className="lembar-cetak w-[80mm] bg-white px-[4mm] py-[5mm] font-mono text-[11px] leading-snug text-black shadow-xl print:shadow-none">
      <header className="text-center">
        <h1 className="text-base font-bold">KILORA LAUNDRY</h1>
        <p>Smart Laundry System</p>
      </header>
      <Garis />
      <p className="text-center text-sm font-bold">{order.kode_pesanan}</p>
      <div className="mt-1">
        <Baris label="Masuk" nilai={formatTanggalWaktu(order.tanggal_masuk)} />
        <Baris label="Estimasi" nilai={formatTanggalWaktu(order.estimasi_selesai)} />
        <Baris label="Pelanggan" nilai={order.nama_pelanggan} />
        <Baris label="Telepon" nilai={order.no_telepon} />
        <Baris label="Kasir" nilai={order.nama_pencatat || '-'} />
      </div>
      <Garis />
      <ul className="space-y-1">
        {(order.items || []).map((item) => (
          <li key={item.id_detail} className="break-inside-avoid">
            <p className="font-bold">{item.nama_layanan}</p>
            <Baris
              label={`${formatKuantitas(item.berat_kg, item.satuan)} x ${formatRupiah(item.harga_per_kg)}`}
              nilai={formatRupiah(item.subtotal)}
            />
          </li>
        ))}
      </ul>
      <Garis />
      <Baris label="TOTAL" nilai={formatRupiah(order.total_tagihan)} tebal />
      {(order.pembayaran || []).map((bayar) => (
        <Baris key={bayar.id_pembayaran} label={`Bayar (${bayar.metode})`} nilai={formatRupiah(bayar.jumlah_bayar)} />
      ))}
      <Baris label="Sisa" nilai={formatRupiah(order.sisa_tagihan)} tebal />
      <p className="mt-2 border border-black py-1 text-center font-bold uppercase">{order.status_pembayaran}</p>
      {order.catatan ? <p className="mt-2">Catatan: {order.catatan}</p> : null}
      <Garis />
      <footer className="text-center">
        <p>Lacak cucian di beranda Kilora dengan kode pesanan dan 4 digit terakhir nomor telepon.</p>
        <p className="mt-2 font-bold">Terima kasih</p>
      </footer>
    </article>
  );
}
