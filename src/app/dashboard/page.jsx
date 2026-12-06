'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { formatRupiah, formatTanggalWaktu } from '@/lib/format';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { KartuRingkasan } from '@/components/KartuRingkasan';
import { LoadingStatus, Skeleton } from '@/components/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { Tabel } from '@/components/Tabel';

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    apiClient
      .get('/api/dashboard')
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const totalPesanan = Math.max(1, Number(data?.jumlah_pesanan ?? 0));
  const statusBars = [
    {
      label: 'Sedang Diproses',
      count: Number(data?.jumlah_diproses ?? 0),
      gradient: 'from-[#235DDF] to-[#3770EE]',
    },
    {
      label: 'Siap Diambil (Selesai)',
      count: Number(data?.jumlah_selesai ?? 0),
      gradient: 'from-[#3770EE] to-[#38BDF8]',
    },
    {
      label: 'Sudah Diambil',
      count: Number(data?.jumlah_diambil ?? 0),
      gradient: 'from-[#235DDF] via-[#3770EE] to-[#A5F3FC]',
    },
  ];

  const columns = [
    {
      key: 'kode_pesanan',
      label: 'Kode Pesanan',
      isRowHeader: true,
      render: (row) => (
        <Link
          href={`/pesanan/${row.id_pesanan}`}
          className="font-mono text-sm font-bold text-cyan-700 underline-offset-2 hover:underline dark:text-cyan-300"
        >
          {row.kode_pesanan}
        </Link>
      ),
    },
    { key: 'nama_pelanggan', label: 'Pelanggan' },
    {
      key: 'status_pengerjaan',
      label: 'Status Pengerjaan',
      render: (row) => <StatusBadge value={row.status_pengerjaan} variant="pengerjaan" />,
    },
    {
      key: 'status_pembayaran',
      label: 'Pembayaran',
      render: (row) => <StatusBadge value={row.status_pembayaran} variant="pembayaran" />,
    },
    {
      key: 'total_tagihan',
      label: 'Total Tagihan',
      align: 'right',
      render: (row) => formatRupiah(row.total_tagihan),
    },
    {
      key: 'tanggal_masuk',
      label: 'Tanggal Masuk',
      render: (row) => formatTanggalWaktu(row.tanggal_masuk),
    },
  ];

  return (
    <AppShell
      title="Dashboard"
      subtitle="Ringkasan operasional dan pesanan terbaru"
      actions={
        <Link
          href="/pesanan/baru"
          className="tombol tombol-utama inline-flex min-h-11 items-center px-4 py-2 text-sm font-semibold"
        >
          + Buat Pesanan
        </Link>
      }
    >
      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-400/50 bg-red-100/80 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
        >
          {error}
        </div>
      ) : null}

      <section
        aria-label="Statistik utama"
        className={`grid grid-cols-2 gap-3 ${isAdmin ? '@xl:grid-cols-3 @4xl:grid-cols-5' : '@4xl:grid-cols-4'}`}
      >
        <KartuRingkasan
          title="Total Pesanan"
          value={data?.jumlah_pesanan ?? 0}
          description="Seluruh log pesanan masuk"
          accent="blue"
          loading={loading}
        />
        <KartuRingkasan
          title="Sedang Diproses"
          value={data?.jumlah_diproses ?? 0}
          description="Diterima s.d. Disetrika"
          accent="sky"
          loading={loading}
        />
        <KartuRingkasan
          title="Siap Diambil"
          value={data?.jumlah_selesai ?? 0}
          description="Status Selesai"
          accent="emerald"
          loading={loading}
        />
        <KartuRingkasan
          title="Sudah Diambil"
          value={data?.jumlah_diambil ?? 0}
          description="Pesanan selesai & lunas"
          accent="blue"
          loading={loading}
        />
        {isAdmin ? (
          <KartuRingkasan
            className="col-span-2 @4xl:col-span-1"
            title="Total Uang Masuk"
            value={formatRupiah(data?.total_uang_masuk ?? 0)}
            description={`Piutang: ${formatRupiah(data?.total_piutang ?? 0)}`}
            accent="teal"
            loading={loading}
          />
        ) : null}
      </section>

      <section className="glass-panel mt-4 rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Beban Pengerjaan</h2>
          {loading ? <LoadingStatus label="Memuat ringkasan..." /> : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {statusBars.map((bar) => {
            const pct = Math.round((bar.count / totalPesanan) * 100);
            return (
              <div key={bar.label}>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-600 dark:text-slate-300">{bar.label}</span>
                  {loading ? (
                    <Skeleton className="h-3.5 w-14" />
                  ) : (
                    <span className="font-bold text-slate-900 tabular-nums dark:text-white">
                      {`${bar.count} (${pct}%)`}
                    </span>
                  )}
                </div>
                {loading ? (
                  <Skeleton className="mt-2.5 h-2.5 w-full rounded-full" />
                ) : (
                  <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${bar.gradient} transition-all duration-500`}
                      style={{ width: `${Math.max(pct, bar.count > 0 ? 6 : 0)}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">5 Pesanan Terbaru</h2>
          </div>
          <Link
            href="/pesanan"
            className="text-sm font-semibold text-cyan-700 hover:underline dark:text-cyan-300"
          >
            Lihat semua log pesanan →
          </Link>
        </div>

        <Tabel
          caption="Daftar 5 pesanan terbaru"
          columns={columns}
          rows={data?.pesanan_terbaru ?? []}
          rowKey="id_pesanan"
          loading={loading}
          emptyMessage="Belum ada pesanan yang tercatat."
        />
      </section>
    </AppShell>
  );
}
