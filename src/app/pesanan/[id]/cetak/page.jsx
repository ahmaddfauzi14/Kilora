'use client';

import Link from 'next/link';
import { use, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { InvoiceA4 } from '@/components/resi/InvoiceA4';
import { StrukKasir } from '@/components/resi/StrukKasir';
import { LoadingStatus, Skeleton } from '@/components/Skeleton';
import { apiClient } from '@/lib/api-client';

const FORMAT = [
  { id: 'struk', label: 'Struk 80mm' },
  { id: 'a4', label: 'Invoice A4' },
];

// 1px CSS = 25,4 / 96 mm
const PX_KE_MM = 25.4 / 96;

export default function CetakResiPage({ params }) {
  const { id } = use(params);
  const { user } = useAuth();
  const lembarRef = useRef(null);

  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [format, setFormat] = useState('struk');
  const [tinggiStruk, setTinggiStruk] = useState(200);

  useEffect(() => {
    if (!user || !id) return;
    let batal = false;
    apiClient
      .get(`/api/pesanan/${id}`)
      .then((res) => !batal && setOrder(res))
      .catch((err) => !batal && setError(err.message));
    return () => {
      batal = true;
    };
  }, [user, id]);

  // Judul tab menjadi nama berkas bawaan saat disimpan sebagai PDF
  useEffect(() => {
    if (!order) return undefined;
    const judulLama = document.title;
    document.title = `Resi ${order.kode_pesanan}`;
    return () => {
      document.title = judulLama;
    };
  }, [order]);

  // Panjang kertas struk mengikuti isinya
  useEffect(() => {
    const lembar = lembarRef.current;
    if (!lembar || format !== 'struk') return undefined;
    const pengamat = new ResizeObserver(() => {
      setTinggiStruk(Math.ceil(lembar.offsetHeight * PX_KE_MM) + 2);
    });
    pengamat.observe(lembar);
    return () => pengamat.disconnect();
  }, [order, format]);

  const ukuranHalaman =
    format === 'struk' ? `@page { size: 80mm ${tinggiStruk}mm; margin: 0; }` : '@page { size: A4; margin: 14mm; }';

  return (
    <div className="halaman-cetak min-h-dvh px-3 py-6 text-slate-900 dark:text-slate-100">
      <style>{ukuranHalaman}</style>

      <div className="glass-panel mx-auto mb-6 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl p-3 print:hidden">
        <Link
          href={`/pesanan/${id}`}
          className="tombol tombol-kaca inline-flex min-h-11 items-center px-4 text-sm font-semibold"
        >
          ← Kembali
        </Link>

        <fieldset className="flex gap-1 rounded-full border border-slate-900/15 p-1 dark:border-white/15">
          <legend className="sr-only">Bentuk kertas</legend>
          {FORMAT.map((f) => (
            <label
              key={f.id}
              className="flex min-h-9 cursor-pointer items-center rounded-full px-3 text-sm font-semibold has-[:checked]:bg-cyan-500/20 has-[:checked]:text-cyan-800 has-[:focus-visible]:outline-2 dark:has-[:checked]:text-cyan-200"
            >
              <input
                type="radio"
                name="bentuk-resi"
                value={f.id}
                checked={format === f.id}
                onChange={() => setFormat(f.id)}
                className="sr-only"
              />
              {f.label}
            </label>
          ))}
        </fieldset>

        <button
          type="button"
          disabled={!order}
          onClick={() => window.print()}
          className="tombol tombol-utama min-h-11 px-5 text-sm font-semibold"
        >
          Cetak / Simpan PDF
        </button>
      </div>

      {error ? (
        <p role="alert" className="mx-auto max-w-md text-center text-sm font-semibold text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : !order ? (
        <div className="glass-panel mx-auto max-w-md space-y-4 rounded-2xl p-6">
          <LoadingStatus label="Memuat data resi..." />
          <div className="space-y-2.5" aria-hidden="true">
            <Skeleton className="mx-auto h-5 w-36" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto print:overflow-visible">
          <div ref={lembarRef} className="mx-auto w-fit">
            {format === 'struk' ? <StrukKasir order={order} /> : <InvoiceA4 order={order} />}
          </div>
        </div>
      )}
    </div>
  );
}
