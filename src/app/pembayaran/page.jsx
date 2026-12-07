'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { METODE_PEMBAYARAN } from '@/lib/constants';
import { formatRupiah, formatTanggalWaktu } from '@/lib/format';
import { useFormAria } from '@/lib/useFormAria';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { StatusBadge } from '@/components/StatusBadge';
import { Tabel } from '@/components/Tabel';
import { useToast } from '@/components/Toast';

export default function PembayaranPage() {
  const { user } = useAuth();
  const toast = useToast();
  const formRef = useRef(null);
  const { validateBeforeSubmit } = useFormAria(formRef);

  const [unpaidOrders, setUnpaidOrders] = useState([]);
  const [riwayat, setRiwayat] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [errorBanner, setErrorBanner] = useState('');

  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [jumlahBayar, setJumlahBayar] = useState('');
  const [metode, setMetode] = useState('Tunai');
  const [submitting, setSubmitting] = useState(false);
  const [payError, setPayError] = useState('');

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    Promise.all([
      apiClient.get('/api/pesanan?limit=100'),
      apiClient.get('/api/pembayaran?limit=200'),
    ])
      .then(([ordersRes, bayarRes]) => {
        if (cancelled) return;
        const semua = ordersRes.items || [];
        setUnpaidOrders(semua.filter((o) => o.status_pembayaran !== 'Lunas'));
        setRiwayat(bayarRes);
        setErrorBanner('');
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
  }, [user, refreshTick]);

  const selectedOrder = useMemo(
    () => unpaidOrders.find((o) => String(o.id_pesanan) === String(selectedOrderId)) || null,
    [unpaidOrders, selectedOrderId]
  );

  const sisaTagihanPas = selectedOrder
    ? Math.round(Number(selectedOrder.sisa_tagihan) * 100) / 100
    : 0;
  const sisaAdaPecahan = selectedOrder ? !Number.isInteger(sisaTagihanPas) : false;

  async function handleSubmit(e) {
    e.preventDefault();
    setPayError('');
    if (!validateBeforeSubmit()) return;

    setSubmitting(true);
    try {
      const res = await apiClient.post('/api/pembayaran', {
        id_pesanan: Number(selectedOrderId),
        jumlah_bayar: Number(jumlahBayar),
        metode,
      });
      toast.success(
        `Pembayaran ${res.kode_pesanan} sebesar ${formatRupiah(res.jumlah_bayar)} tercatat (${res.status_pembayaran})`
      );
      setJumlahBayar('');
      if (res.status_pembayaran === 'Lunas') {
        setSelectedOrderId('');
      }
      setLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setPayError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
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
    { key: 'nama_pelanggan', label: 'Pelanggan' },
    {
      key: 'jumlah_bayar',
      label: 'Jumlah Bayar',
      align: 'right',
      render: (r) => <span className="font-bold">{formatRupiah(r.jumlah_bayar)}</span>,
    },
    { key: 'metode', label: 'Metode' },
    {
      key: 'status_pembayaran',
      label: 'Status Tagihan',
      render: (r) => <StatusBadge value={r.status_pembayaran} variant="pembayaran" />,
    },
    {
      key: 'tanggal_bayar',
      label: 'Waktu Bayar',
      render: (r) => <span className="whitespace-nowrap text-xs">{formatTanggalWaktu(r.tanggal_bayar)}</span>,
    },
    {
      key: 'nama_pencatat',
      label: 'Petugas',
      render: (r) => <span className="@4xl:whitespace-nowrap">{r.nama_pencatat || '-'}</span>,
    },
  ];

  return (
    <AppShell
      title="Pembayaran Kasir"
      subtitle="Catat pembayaran bertahap maupun pelunasan dan pantau riwayat uang masuk"
    >
      {errorBanner ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-400/50 bg-red-100/80 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
        >
          {errorBanner}
        </div>
      ) : null}

      <div className="grid gap-6 @6xl:grid-cols-4">
        <section className="glass-panel rounded-2xl p-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Catat Pembayaran</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Jumlah pembayaran tidak boleh melebihi sisa tagihan.
          </p>

          {payError ? (
            <div
              role="alert"
              className="mt-3 rounded-lg border border-red-400/50 bg-red-100/80 px-3 py-2 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
            >
              {payError}
            </div>
          ) : null}

          <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
            <div>
              <label htmlFor="bayar-pesanan" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                Pesanan Belum Lunas <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
              </label>
              <select
                id="bayar-pesanan"
                required
                disabled={loading}
                value={selectedOrderId}
                onChange={(e) => {
                  setSelectedOrderId(e.target.value);
                  setPayError('');
                }}
                data-error="bayar-pesanan-err"
                className="field-input glass-input mt-1.5 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
              >
                <option value="">
                  {loading ? 'Memuat pesanan belum lunas...' : `-- Pilih pesanan (${unpaidOrders.length}) --`}
                </option>
                {unpaidOrders.map((o) => (
                  <option key={o.id_pesanan} value={o.id_pesanan}>
                    {o.kode_pesanan} — {o.nama_pelanggan} (Sisa {formatRupiah(o.sisa_tagihan)})
                  </option>
                ))}
              </select>
              <span id="bayar-pesanan-err" className="field-error">
                Pilih pesanan yang akan dibayar.
              </span>
            </div>

            {selectedOrder ? (
              <dl className="grid grid-cols-3 gap-2 rounded-xl border border-slate-900/10 bg-white/50 p-3 text-xs dark:border-white/15 dark:bg-white/5">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Total</dt>
                  <dd className="mt-0.5 font-bold text-slate-900 tabular-nums dark:text-white">
                    {formatRupiah(selectedOrder.total_tagihan)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Dibayar</dt>
                  <dd className="mt-0.5 font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
                    {formatRupiah(selectedOrder.total_bayar)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Sisa</dt>
                  <dd className="mt-0.5 font-bold text-red-700 tabular-nums dark:text-red-300">
                    {formatRupiah(selectedOrder.sisa_tagihan)}
                  </dd>
                </div>
              </dl>
            ) : null}

            <div>
              <label htmlFor="bayar-nominal" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                Nominal Pembayaran (Rp) <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="bayar-nominal"
                  type="number"
                  inputMode={sisaAdaPecahan ? 'decimal' : 'numeric'}
                  min={sisaAdaPecahan ? '0.01' : '1'}
                  step={sisaAdaPecahan ? '0.01' : '1'}
                  required
                  value={jumlahBayar}
                  onChange={(e) => setJumlahBayar(e.target.value)}
                  data-error="bayar-nominal-err"
                  className="field-input glass-input w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 tabular-nums dark:border-white/20 dark:text-slate-100"
                />
                {selectedOrder ? (
                  <button
                    type="button"
                    onClick={() => setJumlahBayar(String(sisaTagihanPas))}
                    className="tombol tombol-aksen shrink-0 px-3 py-1.5 text-xs font-semibold"
                  >
                    Pas
                  </button>
                ) : null}
              </div>
              <span id="bayar-nominal-err" className="field-error">
                Masukkan nominal minimal Rp1.
              </span>
            </div>

            <fieldset>
              <legend className="text-sm font-semibold text-slate-800 dark:text-slate-200">Metode Pembayaran</legend>
              <div className="mt-1.5 flex flex-wrap gap-4">
                {METODE_PEMBAYARAN.map((m) => (
                  <label key={m} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                    <input
                      type="radio"
                      name="metode_kasir"
                      value={m}
                      checked={metode === m}
                      onChange={() => setMetode(m)}
                      className="h-4 w-4 accent-cyan-600 dark:accent-cyan-400"
                    />
                    <span>{m}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={submitting}
              className="tombol tombol-utama min-h-11 w-full px-5 py-2 text-sm font-bold"
            >
              {submitting
                ? 'Menyimpan...'
                : Number(jumlahBayar) > 0
                  ? `Catat Pembayaran ${formatRupiah(jumlahBayar)}`
                  : 'Catat Pembayaran'}
            </button>
          </form>
        </section>

        <section className="min-w-0 @6xl:col-span-3">
          <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">Riwayat Pembayaran Terbaru</h2>
          <Tabel
            caption="Riwayat pembayaran masuk"
            columns={columns}
            rows={riwayat}
            rowKey="id_pembayaran"
            loading={loading}
            emptyMessage="Belum ada pembayaran tercatat."
          />
        </section>
      </div>
    </AppShell>
  );
}
