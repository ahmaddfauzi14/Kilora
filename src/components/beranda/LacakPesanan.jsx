'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { formatRupiah, formatTanggalWaktu } from '@/lib/format';
import { LoadingStatus, Skeleton } from '@/components/Skeleton';
import { Timeline } from '@/components/Timeline';
import { LiquidButton } from '@/components/ui/liquid-glass-button';

const KELAS_INPUT = 'field-input glass-input mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100';

export function LacakPesanan() {
  const [kode, setKode] = useState('');
  const [akhir, setAkhir] = useState('');
  const [mencari, setMencari] = useState(false);
  const [error, setError] = useState('');
  const [hasil, setHasil] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setMencari(true);
    setError('');
    setHasil(null);
    try {
      setHasil(await apiClient.post('/api/publik/lacak', { kode, telepon_akhir: akhir }));
    } catch (err) {
      setError(err.message);
    } finally {
      setMencari(false);
    }
  }

  return (
    <div id="lacak" className="min-w-0">
      <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
        Lacak Pesanan
      </h2>
      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 sm:text-base">
        Masukkan kode pesanan dari petugas dan 4 digit terakhir nomor telepon Anda.
      </p>

      <form onSubmit={handleSubmit} className="glass-panel mt-4 grid gap-3.5 rounded-3xl p-5 sm:grid-cols-12 sm:p-6">
        <label className="min-w-0 text-sm font-semibold text-slate-800 dark:text-slate-200 sm:col-span-6">
          Kode pesanan
          <input required maxLength={30} placeholder="ORD-..." autoCapitalize="characters" spellCheck={false} value={kode} onChange={(e) => setKode(e.target.value)} className={KELAS_INPUT} />
        </label>
        <label className="min-w-0 text-sm font-semibold text-slate-800 dark:text-slate-200 sm:col-span-4">
          4 digit telepon
          <input required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} placeholder="0001" value={akhir} onChange={(e) => setAkhir(e.target.value)} className={KELAS_INPUT} />
        </label>
        <div className="flex items-end sm:col-span-2">
          <LiquidButton type="submit" variant="primary" size="lg" disabled={mencari} className="min-h-11 w-full font-bold">
            {mencari ? 'Mencari...' : 'Lacak'}
          </LiquidButton>
        </div>
      </form>

      {error ? (
        <p role="alert" className="mt-4 rounded-xl border border-red-400/50 bg-red-100/80 px-4 py-3 text-sm text-red-800 backdrop-blur-sm dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200">
          {error}
        </p>
      ) : null}

      {mencari ? (
        <div className="glass-panel mt-4 space-y-4 rounded-3xl p-5">
          <LoadingStatus label="Mencari status pesanan..." />
          <div className="space-y-3" aria-hidden="true">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-10 w-full rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {hasil ? (
        <div className="glass-panel mt-4 rounded-3xl p-5" aria-live="polite">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-lg font-extrabold text-slate-900 dark:text-white">{hasil.kode_pesanan}</p>
            <p className="text-sm font-bold text-cyan-700 dark:text-cyan-300">{hasil.status_pengerjaan}</p>
          </div>
          <dl className="mt-3 grid gap-3 rounded-2xl border border-slate-900/10 bg-white/55 p-4 text-sm dark:border-white/15 dark:bg-white/10 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-600 dark:text-slate-400">Perkiraan selesai</dt>
              <dd className="font-bold text-slate-900 dark:text-white">{formatTanggalWaktu(hasil.estimasi_selesai)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-600 dark:text-slate-400">Pembayaran</dt>
              <dd className="font-bold text-slate-900 dark:text-white">
                {hasil.status_pembayaran}
                {hasil.sisa_tagihan > 0 ? `, sisa ${formatRupiah(hasil.sisa_tagihan)}` : ''}
              </dd>
            </div>
          </dl>
          <div className="mt-4">
            <Timeline alur={hasil.alur_status} riwayat={hasil.riwayat} statusSekarang={hasil.status_pengerjaan} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
