'use client';

import Link from 'next/link';
import { use, useEffect, useId, useRef, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { METODE_PEMBAYARAN } from '@/lib/constants';
import { formatKuantitas, formatRupiah, formatTanggalWaktu } from '@/lib/format';
import { useFormAria } from '@/lib/useFormAria';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { StatusBadge } from '@/components/StatusBadge';
import { LoadingStatus, Skeleton } from '@/components/Skeleton';
import { Tabel } from '@/components/Tabel';
import { Timeline } from '@/components/Timeline';
import { useToast } from '@/components/Toast';
import { useModalDialog } from '@/components/useModalDialog';

function EditPelangganForm({ idPesanan, order, onClose, onSaved }) {
  const formRef = useRef(null);
  const titleId = useId();
  const toast = useToast();
  const { validateBeforeSubmit } = useFormAria(formRef);

  const [nama, setNama] = useState(order?.nama_pelanggan ?? '');
  const [noTelepon, setNoTelepon] = useState(order?.no_telepon ?? '');
  const [alamat, setAlamat] = useState(order?.alamat_pelanggan ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError('');
    if (!validateBeforeSubmit()) return;

    setSubmitting(true);
    try {
      const updated = await apiClient.patch(`/api/pesanan/${idPesanan}`, {
        nama: nama.trim(),
        no_telepon: noTelepon.trim(),
        alamat: alamat.trim() || null,
      });
      toast.success('Data pelanggan pada pesanan diperbarui');
      onSaved(updated);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <h2 id={titleId} className="text-lg font-bold text-slate-900 dark:text-white">
        Ubah Data Pelanggan
      </h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Perbaiki kekeliruan nama, nomor telepon, atau alamat untuk pesanan {order?.kode_pesanan}.
      </p>

      {apiError ? (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-400/50 bg-red-100/80 px-3.5 py-2.5 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
        >
          {apiError}
        </div>
      ) : null}

      <form ref={formRef} onSubmit={handleSubmit} noValidate aria-labelledby={titleId} className="mt-4 space-y-4">
        <div className="flex flex-col">
          <label htmlFor="edit-order-nama" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Nama Pelanggan <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
          </label>
          <input
            id="edit-order-nama"
            name="nama"
            type="text"
            required
            maxLength={100}
            autoComplete="name"
            autoFocus
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            data-error="edit-order-nama-err"
            className="field-input glass-input mt-1.5 rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
          />
          <span id="edit-order-nama-err" className="field-error">
            Nama pelanggan wajib diisi.
          </span>
        </div>

        <div className="flex flex-col">
          <label htmlFor="edit-order-telepon" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Nomor Telepon <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
          </label>
          <span id="edit-order-telepon-hint" className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Format: 8–20 karakter angka atau awalan + (contoh: 081234567890)
          </span>
          <input
            id="edit-order-telepon"
            name="no_telepon"
            type="tel"
            inputMode="tel"
            required
            pattern="^[0-9+]{8,20}$"
            autoComplete="tel"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby="edit-order-telepon-hint"
            data-error="edit-order-telepon-err"
            value={noTelepon}
            onChange={(e) => setNoTelepon(e.target.value)}
            className="field-input glass-input mt-1.5 rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 tabular-nums dark:border-white/20 dark:text-slate-100"
          />
          <span id="edit-order-telepon-err" className="field-error">
            Masukkan nomor telepon 8–20 digit angka atau tanda +.
          </span>
        </div>

        <div className="flex flex-col">
          <label htmlFor="edit-order-alamat" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Alamat (Opsional)
          </label>
          <textarea
            id="edit-order-alamat"
            name="alamat"
            rows={3}
            autoComplete="street-address"
            value={alamat}
            onChange={(e) => setAlamat(e.target.value)}
            className="field-input glass-input mt-1.5 rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="tombol tombol-kaca min-h-11 px-4 py-2 text-sm font-semibold"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="tombol tombol-utama min-h-11 px-5 py-2 text-sm font-semibold"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>
    </>
  );
}

function DialogEditPelanggan({ open, idPesanan, order, onClose, onSaved }) {
  const { dialogRef, handleClose } = useModalDialog(open, onClose);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-label="Ubah Data Pelanggan"
      onClose={handleClose}
      className="glass-panel m-auto w-[min(32rem,calc(100dvw-2rem))] rounded-2xl p-6 text-slate-900 shadow-2xl dark:text-slate-100"
    >
      {open && order ? (
        <EditPelangganForm
          key={`${order.id_pesanan}-${order.nama_pelanggan}-${order.no_telepon}-${open}`}
          idPesanan={idPesanan}
          order={order}
          onClose={onClose}
          onSaved={(updated) => {
            dialogRef.current?.close('saved');
            onSaved?.(updated);
          }}
        />
      ) : null}
    </dialog>
  );
}

export default function DetailPesananPage({ params }) {
  const { id } = use(params);
  const { user } = useAuth();
  const toast = useToast();

  const payFormRef = useRef(null);
  const { validateBeforeSubmit: validatePay } = useFormAria(payFormRef);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [errorBanner, setErrorBanner] = useState('');
  const [editPelangganOpen, setEditPelangganOpen] = useState(false);

  const [statusCatatan, setStatusCatatan] = useState('');
  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const [statusError, setStatusError] = useState('');

  const [jumlahBayar, setJumlahBayar] = useState('');
  const [metode, setMetode] = useState('Tunai');
  const [paySubmitting, setPaySubmitting] = useState(false);
  const [payError, setPayError] = useState('');

  useEffect(() => {
    if (!user || !id) return;
    let cancelled = false;
    apiClient
      .get(`/api/pesanan/${id}`)
      .then((res) => {
        if (!cancelled) {
          setOrder(res);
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
  }, [user, id, refreshTick]);

  async function handleAdvanceStatus(e) {
    e.preventDefault();
    setStatusError('');
    setStatusSubmitting(true);
    try {
      const updated = await apiClient.patch(`/api/pesanan/${id}/status`, {
        catatan: statusCatatan.trim() || null,
      });
      setStatusCatatan('');
      toast.success(`Status dinaikkan menjadi "${updated.status_pengerjaan}"`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setStatusError(err.message);
      toast.error(err.message);
    } finally {
      setStatusSubmitting(false);
    }
  }

  async function handlePaySubmit(e) {
    e.preventDefault();
    setPayError('');
    if (!validatePay()) return;

    setPaySubmitting(true);
    try {
      const res = await apiClient.post('/api/pembayaran', {
        id_pesanan: Number(id),
        jumlah_bayar: Number(jumlahBayar),
        metode,
      });
      setJumlahBayar('');
      toast.success(
        `Pembayaran ${formatRupiah(res.jumlah_bayar)} dicatat (${res.status_pembayaran})`
      );
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setPayError(err.message);
      toast.error(err.message);
    } finally {
      setPaySubmitting(false);
    }
  }

  const itemColumns = [
    { key: 'nama_layanan', label: 'Layanan', isRowHeader: true },
    {
      key: 'jenis_layanan',
      label: 'Jenis',
      render: (r) => <StatusBadge value={r.jenis_layanan} variant="jenis" />,
    },
    {
      key: 'berat_kg',
      label: 'Kuantitas',
      align: 'right',
      render: (r) => formatKuantitas(r.berat_kg, r.satuan),
    },
    {
      key: 'harga_per_kg',
      label: 'Harga',
      align: 'right',
      render: (r) => `${formatRupiah(r.harga_per_kg)} / ${r.satuan}`,
    },
    {
      key: 'subtotal',
      label: 'Subtotal',
      align: 'right',
      render: (r) => <span className="font-bold">{formatRupiah(r.subtotal)}</span>,
    },
  ];

  const bayarColumns = [
    {
      key: 'tanggal_bayar',
      label: 'Waktu Bayar',
      isRowHeader: true,
      render: (r) => formatTanggalWaktu(r.tanggal_bayar),
    },
    { key: 'metode', label: 'Metode' },
    {
      key: 'jumlah_bayar',
      label: 'Jumlah',
      align: 'right',
      render: (r) => <span className="font-bold">{formatRupiah(r.jumlah_bayar)}</span>,
    },
    {
      key: 'nama_pencatat',
      label: 'Dicatat Oleh',
      render: (r) => r.nama_pencatat || '-',
    },
  ];

  const sisaTagihanPas = order ? Math.round(Number(order.sisa_tagihan) * 100) / 100 : 0;
  const sisaAdaPecahan = order ? !Number.isInteger(sisaTagihanPas) : false;

  return (
    <AppShell
      title={order ? `Detail Pesanan ${order.kode_pesanan}` : 'Detail Pesanan'}
      subtitle="Rincian layanan, status pengerjaan, dan pembayaran"
      actions={
        <>
          <Link
            href="/pesanan"
            className="tombol tombol-kaca inline-flex min-h-11 items-center px-4 py-2 text-sm font-semibold"
          >
            ← Kembali ke Log Pesanan
          </Link>
          {order ? (
            <Link
              href={`/pesanan/${id}/cetak`}
              className="tombol tombol-utama inline-flex min-h-11 items-center px-4 py-2 text-sm font-semibold"
            >
              Cetak Resi
            </Link>
          ) : null}
        </>
      }
    >
      {errorBanner ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-400/50 bg-red-100/80 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
        >
          {errorBanner}
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-4">
          <LoadingStatus label="Memuat detail pesanan..." />
          <div className="grid gap-6 @4xl:grid-cols-3" aria-hidden="true">
            <div className="space-y-6 @4xl:col-span-2">
              <div className="glass-panel space-y-4 rounded-2xl p-5">
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-7 w-40" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Skeleton className="h-16 rounded-xl" />
                  <Skeleton className="h-16 rounded-xl" />
                  <Skeleton className="h-16 rounded-xl" />
                </div>
              </div>
              <div className="glass-panel space-y-3 rounded-2xl p-5">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            </div>
            <div className="glass-panel space-y-4 rounded-2xl p-5">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-28 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          </div>
        </div>
      ) : !order ? (
        <div className="glass-panel rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
          Data pesanan tidak tersedia.
        </div>
      ) : (
        <div className="grid gap-6 @4xl:grid-cols-3">
          {/* Kolom kiri (2/3): Info Pesanan, Item, & Pembayaran */}
          <div className="space-y-6 @4xl:col-span-2">
            <section className="glass-panel rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                    {order.kode_pesanan}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <p className="text-sm text-slate-700 dark:text-slate-200">
                      Pelanggan: <span className="font-bold text-slate-900 dark:text-white">{order.nama_pelanggan}</span> (
                      <span className="font-mono text-cyan-700 dark:text-cyan-200">{order.no_telepon}</span>)
                    </p>
                    <button
                      type="button"
                      onClick={() => setEditPelangganOpen(true)}
                      className="tombol tombol-kaca min-h-10 px-3 py-1.5 text-xs font-semibold"
                    >
                      Ubah Data
                    </button>
                  </div>
                  {order.alamat_pelanggan ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{order.alamat_pelanggan}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge value={order.status_pengerjaan} variant="pengerjaan" />
                  <StatusBadge value={order.status_pembayaran} variant="pembayaran" />
                </div>
              </div>

              <dl className="mt-4 grid gap-3 border-t border-slate-900/10 pt-4 text-xs dark:border-white/15 sm:grid-cols-3">
                <div>
                  <dt className="font-semibold text-slate-500 dark:text-slate-400">Tanggal Masuk</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {formatTanggalWaktu(order.tanggal_masuk)}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-500 dark:text-slate-400">Estimasi Selesai</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {formatTanggalWaktu(order.estimasi_selesai)}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-500 dark:text-slate-400">Dicatat Oleh</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {order.nama_pencatat || 'Sistem'}
                  </dd>
                </div>
              </dl>
              {order.catatan ? (
                <p className="mt-3 rounded-lg border border-slate-900/10 bg-white/50 px-3 py-2 text-xs text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
                  <span className="font-semibold text-cyan-700 dark:text-cyan-300">Catatan:</span> {order.catatan}
                </p>
              ) : null}
            </section>

            {/* Detail Item */}
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Rincian Layanan</h2>
                <span className="text-sm font-bold text-cyan-700 tabular-nums dark:text-cyan-300">
                  Total: {formatRupiah(order.total_tagihan)}
                </span>
              </div>
              <Tabel
                caption="Rincian item layanan pada pesanan"
                columns={itemColumns}
                rows={order.items || []}
                rowKey="id_detail"
              />
            </section>

            {/* Ringkasan & Form Pembayaran */}
            <section className="glass-panel rounded-2xl p-5">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Pembayaran &amp; Pelunasan</h2>

              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-900/10 bg-white/50 p-3 dark:border-white/15 dark:bg-white/5">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Total Tagihan</p>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                    {formatRupiah(order.total_tagihan)}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/15 p-3 dark:border-emerald-400/35">
                  <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">Sudah Dibayar</p>
                  <p className="mt-1 text-lg font-bold text-emerald-800 tabular-nums dark:text-emerald-200">
                    {formatRupiah(order.total_bayar)}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/15 p-3 dark:border-amber-400/35">
                  <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">Sisa Tagihan</p>
                  <p className="mt-1 text-lg font-bold text-amber-900 tabular-nums dark:text-amber-200">
                    {formatRupiah(order.sisa_tagihan)}
                  </p>
                </div>
              </div>

              {Number(order.sisa_tagihan) > 0 ? (
                <form
                  ref={payFormRef}
                  onSubmit={handlePaySubmit}
                  noValidate
                  className="mt-4 rounded-xl border border-slate-900/10 bg-white/45 p-4 dark:border-white/15 dark:bg-white/5"
                >
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Catat Pembayaran Baru</h3>

                  {payError ? (
                    <div
                      role="alert"
                      className="mt-2 rounded-lg border border-red-400/50 bg-red-100/80 px-3 py-2 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
                    >
                      {payError}
                    </div>
                  ) : null}

                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="detail-jumlah-bayar" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Jumlah Bayar (Rp) <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
                      </label>
                      <div className="mt-1 flex gap-2">
                        <input
                          id="detail-jumlah-bayar"
                          type="number"
                          inputMode={sisaAdaPecahan ? 'decimal' : 'numeric'}
                          min={sisaAdaPecahan ? '0.01' : '1'}
                          step={sisaAdaPecahan ? '0.01' : '1'}
                          required
                          value={jumlahBayar}
                          onChange={(e) => setJumlahBayar(e.target.value)}
                          data-error="detail-jumlah-bayar-err"
                          className="field-input glass-input w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 tabular-nums dark:border-white/20 dark:text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() => setJumlahBayar(String(sisaTagihanPas))}
                          className="tombol tombol-aksen shrink-0 px-3 py-1.5 text-xs font-semibold"
                        >
                          Bayar Pas
                        </button>
                      </div>
                      <span id="detail-jumlah-bayar-err" className="field-error">
                        Masukkan nominal lebih dari 0.
                      </span>
                    </div>

                    <fieldset>
                      <legend className="text-xs font-semibold text-slate-700 dark:text-slate-300">Metode Pembayaran</legend>
                      <div className="mt-2 flex flex-wrap gap-3">
                        {METODE_PEMBAYARAN.map((m) => (
                          <label key={m} className="flex min-h-10 cursor-pointer items-center gap-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                            <input
                              type="radio"
                              name="metode_detail"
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
                  </div>

                  <button
                    type="submit"
                    disabled={paySubmitting}
                    className="tombol tombol-utama mt-4 min-h-11 px-5 py-2 text-sm font-semibold"
                  >
                    {paySubmitting
                      ? 'Menyimpan...'
                      : Number(jumlahBayar) > 0
                        ? `Simpan Pembayaran ${formatRupiah(jumlahBayar)}`
                        : 'Simpan Pembayaran'}
                  </button>
                </form>
              ) : (
                <p className="mt-4 rounded-xl border border-emerald-400/50 bg-emerald-100/80 px-4 py-2.5 text-sm font-semibold text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-950/60 dark:text-emerald-200">
                  Tagihan sudah lunas. Pesanan siap diserahkan ke status Diambil.
                </p>
              )}

              <div className="mt-5">
                <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">Riwayat Pembayaran</h3>
                <Tabel
                  caption="Riwayat pembayaran pesanan"
                  columns={bayarColumns}
                  rows={order.pembayaran || []}
                  rowKey="id_pembayaran"
                  emptyMessage="Belum ada pembayaran untuk pesanan ini."
                />
              </div>
            </section>
          </div>

          {/* Kolom kanan (1/3): Status & Timeline */}
          <aside className="space-y-4">
            <section className="glass-panel rounded-2xl p-5">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Status &amp; Alur Pengerjaan</h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Tahapan disesuaikan otomatis dengan jenis layanan pesanan ini.
              </p>

              <div className="mt-4 rounded-xl border border-slate-900/10 bg-white/50 p-4 dark:border-white/15 dark:bg-white/5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Tahap Berikutnya
                </p>
                <p className="mt-1 text-lg font-bold text-cyan-700 dark:text-cyan-300">
                  {order.status_berikutnya || 'Selesai / Sudah Diambil (Final)'}
                </p>

                {order.status_berikutnya === 'Diambil' && order.status_pembayaran !== 'Lunas' ? (
                  <div
                    role="status"
                    className="mt-3 rounded-lg border border-amber-400/50 bg-amber-100/80 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-400/40 dark:bg-amber-950/60 dark:text-amber-200"
                  >
                    Pesanan harus <strong>Lunas</strong> sebelum diubah ke status{' '}
                    <strong>Diambil</strong> (sisa {formatRupiah(order.sisa_tagihan)}).
                  </div>
                ) : null}

                {statusError ? (
                  <div
                    role="alert"
                    className="mt-3 rounded-lg border border-red-400/50 bg-red-100/80 px-3 py-2 text-xs font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
                  >
                    {statusError}
                  </div>
                ) : null}

                <form onSubmit={handleAdvanceStatus} className="mt-3 space-y-3">
                  <div>
                    <label htmlFor="status-catatan" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Catatan Tahap (Opsional)
                    </label>
                    <input
                      id="status-catatan"
                      type="text"
                      disabled={!order.status_berikutnya}
                      placeholder="Contoh: Masuk mesin 2 / Diambil sendiri"
                      value={statusCatatan}
                      onChange={(e) => setStatusCatatan(e.target.value)}
                      className="field-input glass-input mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-slate-900 disabled:opacity-50 dark:border-white/20 dark:text-slate-100"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!order.status_berikutnya || statusSubmitting}
                    className="tombol tombol-utama min-h-11 w-full px-4 py-2 text-sm font-bold"
                  >
                    {statusSubmitting
                      ? 'Memperbarui...'
                      : order.status_berikutnya
                        ? `Naikkan Status → ${order.status_berikutnya}`
                        : 'Pesanan Sudah Diambil'}
                  </button>
                </form>
              </div>

              <div className="mt-5">
                <Timeline
                  alur={order.alur_status || []}
                  riwayat={order.riwayat_status || []}
                  statusSekarang={order.status_pengerjaan}
                />
              </div>
            </section>
          </aside>
        </div>
      )}

      <DialogEditPelanggan
        open={editPelangganOpen}
        idPesanan={id}
        order={order}
        onClose={() => setEditPelangganOpen(false)}
        onSaved={(updated) => {
          setOrder(updated);
          setEditPelangganOpen(false);
        }}
      />
    </AppShell>
  );
}
