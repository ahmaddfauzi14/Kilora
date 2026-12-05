'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { formatKuantitas, formatRupiah, formatTanggalWaktu } from '@/lib/format';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { BARIS_PER_HALAMAN, Paginasi } from '@/components/Paginasi';
import { StatusBadge } from '@/components/StatusBadge';
import { Tabel } from '@/components/Tabel';

const STATUS_LIST = ['', 'Diterima', 'Dicuci', 'Dikeringkan', 'Disetrika', 'Selesai', 'Diambil'];
const PAY_STATUS_LIST = ['', 'Belum Bayar', 'Belum Lunas', 'Lunas'];

export default function PesananPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState('');

  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [statusPembayaran, setStatusPembayaran] = useState('');
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [queryFilters, setQueryFilters] = useState({
    q: '',
    status: '',
    statusPembayaran: '',
    dari: '',
    sampai: '',
    offset: 0,
  });

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const sp = new URLSearchParams();
    if (queryFilters.q.trim()) sp.set('q', queryFilters.q.trim());
    if (queryFilters.status) sp.set('status', queryFilters.status);
    if (queryFilters.statusPembayaran) sp.set('status_pembayaran', queryFilters.statusPembayaran);
    if (queryFilters.dari) sp.set('dari', queryFilters.dari);
    if (queryFilters.sampai) sp.set('sampai', queryFilters.sampai);
    sp.set('limit', String(BARIS_PER_HALAMAN));
    sp.set('offset', String(queryFilters.offset));

    apiClient
      .get(`/api/pesanan?${sp}`)
      .then((res) => {
        if (!cancelled) {
          setRows(res.items || []);
          setTotal(res.total || 0);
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
  }, [user, queryFilters]);

  function handleFilterSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setQueryFilters({ q, status, statusPembayaran, dari, sampai, offset: 0 });
  }

  function handleReset() {
    setQ('');
    setStatus('');
    setStatusPembayaran('');
    setDari('');
    setSampai('');
    setLoading(true);
    setQueryFilters({ q: '', status: '', statusPembayaran: '', dari: '', sampai: '', offset: 0 });
  }

  const columns = [
    {
      key: 'kode_pesanan',
      label: 'Kode Pesanan',
      isRowHeader: true,
      render: (r) => (
        <Link
          href={`/pesanan/${r.id_pesanan}`}
          className="font-mono text-sm font-bold text-cyan-700 hover:underline dark:text-cyan-300"
        >
          {r.kode_pesanan}
        </Link>
      ),
    },
    {
      key: 'nama_pelanggan',
      label: 'Pelanggan',
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{r.nama_pelanggan}</p>
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{r.no_telepon}</p>
        </div>
      ),
    },
    {
      key: 'kuantitas',
      label: 'Muatan',
      render: (r) => {
        const parts = [];
        if (Number(r.total_berat) > 0) parts.push(formatKuantitas(r.total_berat, 'kg'));
        if (Number(r.total_satuan) > 0) parts.push(`${Number(r.total_satuan)} item`);
        if (parts.length === 0) return '-';
        // Tiap bagian utuh; bila sempit, turun baris di antara keduanya
        return (
          <div>
            {parts.map((bagian, i) => (
              <span key={bagian} className="block whitespace-nowrap">
                {i > 0 ? '+ ' : ''}
                {bagian}
              </span>
            ))}
          </div>
        );
      },
    },
    {
      key: 'total_tagihan',
      label: 'Tagihan / Sisa',
      align: 'right',
      render: (r) => (
        <div className="tabular-nums">
          <p className="font-semibold text-slate-900 dark:text-white">{formatRupiah(r.total_tagihan)}</p>
          {Number(r.sisa_tagihan) > 0 ? (
            <p className="text-xs text-red-700 dark:text-red-300">Sisa {formatRupiah(r.sisa_tagihan)}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status_pengerjaan',
      label: 'Status',
      render: (r) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge value={r.status_pengerjaan} variant="pengerjaan" />
          <StatusBadge value={r.status_pembayaran} variant="pembayaran" />
        </div>
      ),
    },
    {
      key: 'tanggal_masuk',
      label: 'Masuk / Estimasi',
      render: (r) => (
        <div className="text-xs">
          <p className="@4xl:whitespace-nowrap text-slate-800 dark:text-slate-100">{formatTanggalWaktu(r.tanggal_masuk)}</p>
          <p className="mt-1 @4xl:whitespace-nowrap text-slate-500 dark:text-slate-400">Est: {formatTanggalWaktu(r.estimasi_selesai)}</p>
        </div>
      ),
    },
    {
      key: 'aksi',
      label: 'Aksi',
      align: 'right',
      render: (r) => (
        <Link
          href={`/pesanan/${r.id_pesanan}`}
          className="tombol tombol-aksen inline-flex min-h-10 items-center px-3 py-1.5 text-xs font-semibold"
        >
          Detail
        </Link>
      ),
    },
  ];

  const currentPage = Math.floor(queryFilters.offset / BARIS_PER_HALAMAN) + 1;

  return (
    <AppShell
      title="Log Pesanan"
      subtitle="Setiap orderan tercatat sebagai satu log transaksi beserta rinciannya"
      actions={
        <Link
          href="/pesanan/baru"
          className="tombol tombol-utama inline-flex min-h-11 items-center px-4 py-2 text-sm font-semibold"
        >
          + Buat Pesanan
        </Link>
      }
    >
      <search className="mb-4 block border-b border-slate-900/10 pb-4 dark:border-white/10">
        <form
          onSubmit={handleFilterSubmit}
          className="grid grid-cols-2 gap-3 @2xl:grid-cols-4 @6xl:grid-cols-6"
        >
          <div className="col-span-2">
            <label htmlFor="filter-q" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Kode / Nama / Telepon
            </label>
            <input
              id="filter-q"
              type="search"
              autoCorrect="off"
              spellCheck={false}
              placeholder="ORD-001, Andi, 0812..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="field-input glass-input mt-1 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="filter-status" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Status Pengerjaan
            </label>
            <select
              id="filter-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="field-input glass-input mt-1 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
            >
              {STATUS_LIST.map((st) => (
                <option key={st || 'all'} value={st}>
                  {st || 'Semua Status'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-bayar" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Status Bayar
            </label>
            <select
              id="filter-bayar"
              value={statusPembayaran}
              onChange={(e) => setStatusPembayaran(e.target.value)}
              className="field-input glass-input mt-1 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
            >
              {PAY_STATUS_LIST.map((st) => (
                <option key={st || 'all'} value={st}>
                  {st || 'Semua'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-dari" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Dari Tanggal
            </label>
            <input
              id="filter-dari"
              type="date"
              value={dari}
              data-kosong={dari ? undefined : ''}
              onChange={(e) => setDari(e.target.value)}
              className="field-input glass-input mt-1 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="filter-sampai" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Sampai Tanggal
            </label>
            <input
              id="filter-sampai"
              type="date"
              value={sampai}
              data-kosong={sampai ? undefined : ''}
              onChange={(e) => setSampai(e.target.value)}
              className="field-input glass-input mt-1 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
            />
          </div>

          <div className="col-span-2 flex flex-wrap gap-2 @2xl:col-span-4 @6xl:col-span-6">
            <button
              type="submit"
              className="tombol tombol-utama min-h-11 px-5 py-2 text-sm font-semibold"
            >
              Terapkan
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="tombol tombol-kaca min-h-11 px-4 py-2 text-sm font-semibold"
            >
              Reset
            </button>
            <span className="ml-auto self-center text-xs font-medium text-slate-600 dark:text-slate-300">
              Menampilkan {rows.length} dari {total} pesanan
            </span>
          </div>
        </form>
      </search>

      {errorBanner ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-400/50 bg-red-100/80 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
        >
          {errorBanner}
        </div>
      ) : null}

      <Tabel
        menyatu
        caption="Daftar seluruh pesanan laundry"
        columns={columns}
        rows={rows}
        rowKey="id_pesanan"
        loading={loading}
        emptyMessage="Tidak ada pesanan yang cocok dengan filter."
      />

      <Paginasi
        halaman={currentPage}
        total={total}
        onUbah={(halaman) => {
          setLoading(true);
          setQueryFilters((prev) => ({ ...prev, offset: (halaman - 1) * BARIS_PER_HALAMAN }));
        }}
      />
    </AppShell>
  );
}
