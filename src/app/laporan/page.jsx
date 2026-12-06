'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { formatRupiah, formatTanggal, getTodayWitaDate } from '@/lib/format';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { KartuRingkasan } from '@/components/KartuRingkasan';
import { LoadingStatus, Skeleton } from '@/components/Skeleton';
import { Tabel } from '@/components/Tabel';

function addDaysYmd(ymd, deltaDays) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export default function LaporanPage() {
  const { user, isAdmin } = useAuth();
  const today = getTodayWitaDate();

  const [dari, setDari] = useState(`${today.slice(0, 8)}01`);
  const [sampai, setSampai] = useState(addDaysYmd(today, 1));
  const [activeRange, setActiveRange] = useState({
    dari: `${today.slice(0, 8)}01`,
    sampai: addDaysYmd(today, 1),
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState('');

  useEffect(() => {
    if (!user || !isAdmin) return;
    let cancelled = false;
    const sp = new URLSearchParams({
      dari: activeRange.dari,
      sampai: activeRange.sampai,
    });
    apiClient
      .get(`/api/laporan/pendapatan?${sp}`)
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setErrorBanner('');
        }
      })
      .catch((err) => {
        if (!cancelled) setErrorBanner(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, isAdmin, activeRange]);

  function applyPreset(preset) {
    const t = getTodayWitaDate();
    let f = t;
    let s = addDaysYmd(t, 1);

    if (preset === 'minggu') {
      const [y, m, d] = t.split('-').map(Number);
      const dayOfWeek = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      f = addDaysYmd(t, diffToMonday);
      s = addDaysYmd(t, 1);
    } else if (preset === 'bulan') {
      f = `${t.slice(0, 8)}01`;
      s = addDaysYmd(t, 1);
    } else if (preset === 'seed') {
      f = '2026-11-20';
      s = '2026-11-27';
    }

    setDari(f);
    setSampai(s);
    setLoading(true);
    setActiveRange({ dari: f, sampai: s });
  }

  function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setActiveRange({ dari, sampai });
  }

  const harianRows = data?.harian ?? [];
  const maxPendapatan = Math.max(
    1,
    ...harianRows.map((r) => Number(r.pendapatan ?? 0))
  );

  const columns = [
    {
      key: 'tanggal',
      label: 'Tanggal Pembayaran',
      isRowHeader: true,
      render: (r) => formatTanggal(r.tanggal),
    },
    {
      key: 'jumlah_transaksi',
      label: 'Jumlah Transaksi',
      align: 'right',
      render: (r) => `${r.jumlah_transaksi} pembayaran`,
    },
    {
      key: 'pendapatan',
      label: 'Pendapatan Diterima',
      align: 'right',
      render: (r) => <span className="font-bold text-cyan-700 dark:text-cyan-300">{formatRupiah(r.pendapatan)}</span>,
    },
  ];

  return (
    <AppShell
      title="Laporan Pendapatan"
      subtitle="Rekap harian berdasarkan uang masuk (pembayaran diterima) pada rentang tanggal WITA"
    >
      {!isAdmin ? (
        <div role="alert" className="rounded-2xl border border-amber-400/50 bg-amber-100/80 p-5 text-sm font-medium text-amber-900 dark:border-amber-400/40 dark:bg-amber-950/60 dark:text-amber-200">
          Akses ditolak: Laporan keuangan dan pendapatan hanya tersedia untuk Admin.
        </div>
      ) : (
        <>
          <section className="glass-panel mb-5 rounded-2xl p-4">
            <div className="mb-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyPreset('hari')}
                className="tombol tombol-kaca min-h-10 px-3.5 py-1.5 text-xs font-semibold"
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() => applyPreset('minggu')}
                className="tombol tombol-kaca min-h-10 px-3.5 py-1.5 text-xs font-semibold"
              >
                Minggu Ini
              </button>
              <button
                type="button"
                onClick={() => applyPreset('bulan')}
                className="tombol tombol-kaca min-h-10 px-3.5 py-1.5 text-xs font-semibold"
              >
                Bulan Ini
              </button>
              <button
                type="button"
                onClick={() => applyPreset('seed')}
                className="tombol tombol-aksen min-h-10 px-3.5 py-1.5 text-xs font-semibold"
              >
                Data Seed (20–26 Nov 2026)
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid items-end gap-3 @sm:grid-cols-2 @2xl:flex @2xl:flex-wrap">
              <div>
                <label htmlFor="lap-dari" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Dari (Inklusif)
                </label>
                <input
                  id="lap-dari"
                  type="date"
                  required
                  value={dari}
                  onChange={(e) => setDari(e.target.value)}
                  className="field-input glass-input mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="lap-sampai" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Sampai (Eksklusif)
                </label>
                <input
                  id="lap-sampai"
                  type="date"
                  required
                  value={sampai}
                  onChange={(e) => setSampai(e.target.value)}
                  className="field-input glass-input mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
                />
              </div>
              <button
                type="submit"
                className="tombol tombol-utama min-h-11 px-5 py-2 text-sm font-semibold @sm:col-span-2"
              >
                Tampilkan Laporan
              </button>
            </form>
          </section>

          {errorBanner ? (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-400/50 bg-red-100/80 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
            >
              {errorBanner}
            </div>
          ) : null}

          <section className="mb-6 grid gap-4 @xl:grid-cols-3">
            <KartuRingkasan
              title="Pesanan Masuk (Rentang)"
              value={data?.ringkasan?.total_pesanan ?? 0}
              description="Pesanan dibuat dalam rentang"
              accent="blue"
              loading={loading}
            />
            <KartuRingkasan
              title="Nilai Total Tagihan"
              value={formatRupiah(data?.ringkasan?.total_tagihan ?? 0)}
              description="Tagihan pesanan dalam rentang"
              accent="sky"
              loading={loading}
            />
            <KartuRingkasan
              title="Pendapatan Diterima"
              value={formatRupiah(data?.ringkasan?.pendapatan_diterima ?? 0)}
              description="Uang masuk berdasarkan tanggal bayar"
              accent="teal"
              loading={loading}
            />
          </section>

          {/* Grafik batang gradasi violet-cyan dari data harian backend */}
          {loading ? (
            <section className="glass-panel mb-6 rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Grafik Pendapatan Harian</h2>
                <LoadingStatus label="Memuat grafik..." />
              </div>
              <div className="mt-4 space-y-3" aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="grid items-center gap-3 sm:grid-cols-12">
                    <Skeleton className="h-3.5 w-20 sm:col-span-2" />
                    <Skeleton className="h-3.5 w-full rounded-full sm:col-span-7" />
                    <Skeleton className="h-3.5 w-24 sm:col-span-3 sm:ms-auto" />
                  </div>
                ))}
              </div>
            </section>
          ) : harianRows.length > 0 ? (
            <section className="glass-panel mb-6 rounded-2xl p-5">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Grafik Pendapatan Harian</h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Visualisasi uang masuk per hari dalam rentang terpilih
              </p>
              <div className="mt-4 space-y-3">
                {harianRows.map((row) => {
                  const pct = Math.max(6, Math.round((Number(row.pendapatan) / maxPendapatan) * 100));
                  return (
                    <div key={row.tanggal} className="grid items-center gap-3 sm:grid-cols-12">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">
                        {formatTanggal(row.tanggal)}
                      </span>
                      <div className="h-3.5 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10 sm:col-span-7">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#235DDF] via-[#3770EE] to-[#A5F3FC]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-end text-xs font-bold text-slate-900 tabular-nums dark:text-white sm:col-span-3">
                        {formatRupiah(row.pendapatan)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          <Tabel
            key={JSON.stringify(activeRange)}
            caption="Rincian pendapatan harian"
            columns={columns}
            rows={harianRows}
            rowKey="tanggal"
            loading={loading}
            emptyMessage="Tidak ada pembayaran pada rentang tanggal yang dipilih."
          />
        </>
      )}
    </AppShell>
  );
}
