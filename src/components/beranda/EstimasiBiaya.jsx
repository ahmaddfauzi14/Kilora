'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { formatKuantitas, formatRupiah } from '@/lib/format';
import { LoadingStatus, Skeleton, SkeletonKanvas } from '@/components/Skeleton';
import { LiquidButton } from '@/components/ui/liquid-glass-button';

const TimbanganCanvas = dynamic(() => import('@/components/beranda/TimbanganCanvas'), {
  ssr: false,
  loading: () => <SkeletonKanvas label="Memuat timbangan 3D..." className="h-60 w-full sm:h-76" />,
});

/** Batas slider mengikuti jenis layanan: kiloan 1-20 kg, satuan 1-10 barang. */
export function batasLayanan(layanan) {
  return layanan?.jenis_layanan === 'satuan'
    ? { min: 1, max: 10, step: 1 }
    : { min: 1, max: 20, step: 0.5 };
}

export function EstimasiBiaya({ daftar, memuat, error, pilihan, onUbah, onPakai }) {
  const [kanvasGagal, setKanvasGagal] = useState(false);
  const layanan = daftar.find((l) => l.id_layanan === pilihan.id_layanan);
  const batas = batasLayanan(layanan);

  return (
    <section id="estimasi" className="border-t border-slate-900/10 px-4 py-8 dark:border-white/10 sm:px-6 sm:py-9">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
          Perkirakan Biaya Cucian Anda
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300 sm:text-base">
          Pilih layanan, lalu geser untuk mengisi timbangan.
        </p>

        {error ? (
          <p role="alert" className="mt-4 rounded-xl border border-red-400/50 bg-red-100/80 px-4 py-3 text-sm text-red-800 backdrop-blur-sm dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200">
            Daftar layanan belum bisa dimuat: {error}
          </p>
        ) : null}
        {memuat ? (
          <div className="mt-5 space-y-3">
            <LoadingStatus label="Memuat daftar layanan..." />
            <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12" aria-hidden="true">
              <div className="glass-card flex min-h-60 items-center justify-center rounded-3xl p-4 sm:min-h-76 lg:col-span-6">
                <Skeleton className="h-full min-h-52 w-full rounded-2xl sm:min-h-68" />
              </div>
              <div className="glass-panel flex flex-col justify-between gap-4 rounded-3xl p-5 sm:p-6 lg:col-span-6">
                <div>
                  <Skeleton className="h-4 w-20" />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[0, 1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-10 w-28 rounded-full" />
                    ))}
                  </div>
                </div>
                <div>
                  <div className="flex items-baseline justify-between">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-7 w-16" />
                  </div>
                  <Skeleton className="mt-3 h-4 w-full rounded-full" />
                </div>
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-12 w-full rounded-full" />
              </div>
            </div>
          </div>
        ) : null}

        {layanan ? (
          <div className="mt-5 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
            {!kanvasGagal ? (
              <div className="glass-card flex min-w-0 items-center overflow-hidden rounded-3xl p-2 lg:col-span-6">
                <TimbanganCanvas jumlah={pilihan.jumlah} maksimal={batas.max} onGagal={() => setKanvasGagal(true)} />
              </div>
            ) : null}

            <div className={`glass-panel flex min-w-0 flex-col justify-between rounded-3xl p-5 sm:p-6 ${kanvasGagal ? 'lg:col-span-12' : 'lg:col-span-6'}`}>
              <fieldset className="min-w-0">
                <legend className="text-sm font-bold text-slate-900 dark:text-slate-100">Layanan</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {daftar.map((l) => (
                    <LiquidButton
                      key={l.id_layanan}
                      type="button"
                      size="sm"
                      variant={l.id_layanan === pilihan.id_layanan ? 'primary' : 'default'}
                      aria-pressed={l.id_layanan === pilihan.id_layanan}
                      onClick={() =>
                        onUbah({
                          id_layanan: l.id_layanan,
                          jumlah:
                            l.jenis_layanan === layanan.jenis_layanan
                              ? pilihan.jumlah
                              : l.jenis_layanan === 'satuan' ? 1 : 5,
                        })
                      }
                      className="min-h-10 font-semibold"
                    >
                      {l.nama_layanan}
                    </LiquidButton>
                  ))}
                </div>
              </fieldset>

              <label htmlFor="geser-jumlah" className="mt-5 flex items-baseline justify-between gap-3">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {layanan.jenis_layanan === 'satuan' ? 'Jumlah barang' : 'Berat cucian'}
                </span>
                <span className="text-2xl font-extrabold tabular-nums text-cyan-700 dark:text-cyan-300">
                  {formatKuantitas(pilihan.jumlah, layanan.satuan)}
                </span>
              </label>
              <input
                id="geser-jumlah"
                type="range"
                min={batas.min}
                max={batas.max}
                step={batas.step}
                value={pilihan.jumlah}
                onChange={(e) => onUbah({ ...pilihan, jumlah: Number(e.target.value) })}
                className="mt-2 h-11 w-full cursor-pointer accent-cyan-600 dark:accent-cyan-400"
              />

              <div className="mt-4 rounded-2xl border border-slate-900/10 bg-white/55 p-4 backdrop-blur-sm dark:border-white/15 dark:bg-white/10" aria-live="polite">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {formatRupiah(layanan.harga_per_kg)} per {layanan.satuan}
                </p>
                <p className="mt-1 text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {formatRupiah(layanan.harga_per_kg * pilihan.jumlah)}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Selesai sekitar {layanan.estimasi_hari} hari. Ini perkiraan; angka pasti dihitung
                  setelah cucian ditimbang.
                </p>
              </div>

              <LiquidButton
                type="button"
                variant="primary"
                size="lg"
                onClick={onPakai}
                className="mt-4 min-h-12 w-full font-bold"
              >
                Pakai estimasi ini
              </LiquidButton>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
