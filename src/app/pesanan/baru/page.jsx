'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { METODE_PEMBAYARAN } from '@/lib/constants';
import { bangunAlurProses, formatRupiah, formatTanggalWaktu } from '@/lib/format';
import { useFormAria } from '@/lib/useFormAria';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { StatusBadge } from '@/components/StatusBadge';
import { LoadingStatus, Skeleton } from '@/components/Skeleton';
import { useToast } from '@/components/Toast';

export default function BuatPesananPage() {
  const { user } = useAuth();
  const toast = useToast();
  const formRef = useRef(null);
  const { validateBeforeSubmit } = useFormAria(formRef);

  const [pelangganList, setPelangganList] = useState([]);
  const [layananList, setLayananList] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [namaPelanggan, setNamaPelanggan] = useState('');
  const [noTelepon, setNoTelepon] = useState('');
  const [alamatPelanggan, setAlamatPelanggan] = useState('');

  const [items, setItems] = useState([{ id_layanan: '', berat_kg: '1' }]);
  const [estimasiSelesai, setEstimasiSelesai] = useState('');
  const [catatan, setCatatan] = useState('');
  const [bayarAwal, setBayarAwal] = useState('');
  const [metodeBayar, setMetodeBayar] = useState('Tunai');

  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    Promise.all([
      apiClient.get('/api/pelanggan'),
      apiClient.get('/api/layanan?aktif=true'),
    ])
      .then(([pelRes, layRes]) => {
        if (cancelled) return;
        setPelangganList(pelRes);
        setLayananList(layRes);
        const defaultKiloan = layRes.find((l) => l.jenis_layanan === 'kiloan') || layRes[0];
        if (defaultKiloan) {
          setItems([{ id_layanan: String(defaultKiloan.id_layanan), berat_kg: '1' }]);
        }
      })
      .catch((err) => {
        if (!cancelled) setApiError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingInit(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const layananMap = useMemo(() => {
    const m = new Map();
    for (const l of layananList) {
      m.set(String(l.id_layanan), l);
    }
    return m;
  }, [layananList]);

  const matchedCustomer = useMemo(() => {
    const telp = noTelepon.trim();
    if (!telp) return null;
    return pelangganList.find((p) => p.no_telepon === telp) || null;
  }, [noTelepon, pelangganList]);

  function handleTeleponChange(val) {
    setNoTelepon(val);
    const cocok = pelangganList.find((p) => p.no_telepon === val.trim());
    if (cocok) {
      setNamaPelanggan(cocok.nama);
      setAlamatPelanggan(cocok.alamat || '');
    }
  }

  function handleNamaChange(val) {
    setNamaPelanggan(val);
    if (!noTelepon.trim()) {
      const target = val.trim().toLowerCase();
      if (!target) return;
      const cocok = pelangganList.filter((p) => p.nama.toLowerCase() === target);
      if (cocok.length === 1) {
        setNoTelepon(cocok[0].no_telepon);
        setAlamatPelanggan(cocok[0].alamat || '');
      }
    }
  }

  const layananKiloan = useMemo(
    () => layananList.filter((l) => l.jenis_layanan === 'kiloan'),
    [layananList]
  );
  const layananSatuan = useMemo(
    () => layananList.filter((l) => l.jenis_layanan === 'satuan'),
    [layananList]
  );

  // Pratinjau total tagihan, estimasi hari terlama, dan alur status
  const preview = useMemo(() => {
    let total = 0;
    let maxHari = 1;
    let cuci = false;
    let kering = false;
    let setrika = false;

    for (const it of items) {
      const lay = layananMap.get(String(it.id_layanan));
      const qty = Number(it.berat_kg);
      if (lay) {
        if (Number.isFinite(qty) && qty > 0) {
          total += qty * Number(lay.harga_per_kg);
        }
        if (lay.estimasi_hari > maxHari) maxHari = lay.estimasi_hari;
        if (lay.perlu_cuci) cuci = true;
        if (lay.perlu_kering) kering = true;
        if (lay.perlu_setrika) setrika = true;
      }
    }

    const alur = bangunAlurProses({ perlu_cuci: cuci, perlu_kering: kering, perlu_setrika: setrika });

    return {
      total: Math.round(total * 100) / 100,
      maxHari,
      alur,
    };
  }, [items, layananMap]);

  const totalAdaPecahan = !Number.isInteger(preview.total);

  function addItemRow() {
    const defaultLay = layananKiloan[0] || layananList[0];
    setItems((prev) => [
      ...prev,
      { id_layanan: defaultLay ? String(defaultLay.id_layanan) : '', berat_kg: '1' },
    ]);
  }

  function removeItemRow(idx) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateItem(idx, field, value) {
    setItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (field === 'id_layanan') {
          const lay = layananMap.get(String(value));
          const nextQty =
            lay?.jenis_layanan === 'satuan'
              ? String(Math.max(1, Math.round(Number(row.berat_kg) || 1)))
              : row.berat_kg;
          return { ...row, id_layanan: value, berat_kg: nextQty };
        }
        return { ...row, [field]: value };
      })
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError('');
    if (!validateBeforeSubmit()) return;

    setSubmitting(true);
    try {
      const dataPelanggan = {
        nama: namaPelanggan.trim(),
        no_telepon: noTelepon.trim(),
        alamat: alamatPelanggan.trim() || null,
      };
      const payload = {
        pelanggan: dataPelanggan,
        estimasi_selesai: estimasiSelesai ? `${estimasiSelesai}:00` : null,
        catatan: catatan.trim() || null,
        items: items.map((it) => ({
          id_layanan: Number(it.id_layanan),
          berat_kg: Number(it.berat_kg),
        })),
      };

      if (bayarAwal !== '' && Number(bayarAwal) !== 0) {
        payload.pembayaran_awal = {
          jumlah_bayar: Number(bayarAwal),
          metode: metodeBayar,
        };
      }

      const hasil = await apiClient.post('/api/pesanan', payload);
      setPelangganList((prev) => {
        const exists = prev.some((p) => p.no_telepon === dataPelanggan.no_telepon);
        if (exists) {
          return prev.map((p) =>
            p.no_telepon === dataPelanggan.no_telepon
              ? { ...p, nama: dataPelanggan.nama, alamat: dataPelanggan.alamat ?? p.alamat }
              : p
          );
        }
        return [
          { id_pelanggan: `local-${dataPelanggan.no_telepon}`, ...dataPelanggan },
          ...prev,
        ];
      });
      setCreatedOrder(hasil);
      toast.success(`Pesanan ${hasil.kode_pesanan} berhasil dibuat`);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function resetFormForNewOrder() {
    setCreatedOrder(null);
    setApiError('');
    setNamaPelanggan('');
    setNoTelepon('');
    setAlamatPelanggan('');
    setCatatan('');
    setEstimasiSelesai('');
    setBayarAwal('');
    setMetodeBayar('Tunai');
    const defaultLay = layananKiloan[0] || layananList[0];
    setItems([{ id_layanan: defaultLay ? String(defaultLay.id_layanan) : '', berat_kg: '1' }]);
  }

  if (createdOrder) {
    return (
      <AppShell
        title="Pesanan Berhasil Disimpan"
        subtitle="Berikan kode pesanan ini kepada pelanggan"
      >
        <section className="glass-panel mx-auto max-w-2xl rounded-2xl border-emerald-500/40 p-6 dark:border-emerald-400/40">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Pesanan tersimpan
              </p>
              <h2 className="mt-1 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
                {createdOrder.kode_pesanan}
              </h2>
            </div>
            <div className="flex gap-2">
              <StatusBadge value={createdOrder.status_pengerjaan} variant="pengerjaan" />
              <StatusBadge value={createdOrder.status_pembayaran} variant="pembayaran" />
            </div>
          </div>

          <dl className="mt-6 grid gap-3 rounded-xl border border-slate-900/10 bg-white/50 p-4 text-sm dark:border-white/15 dark:bg-white/5 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold text-slate-600 dark:text-slate-300">Total Tagihan</dt>
              <dd className="mt-0.5 text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                {formatRupiah(createdOrder.total_tagihan)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-600 dark:text-slate-300">Sudah Dibayar</dt>
              <dd className="mt-0.5 text-lg font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
                {formatRupiah(createdOrder.total_bayar)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-600 dark:text-slate-300">Sisa Tagihan</dt>
              <dd className="mt-0.5 font-bold text-slate-900 tabular-nums dark:text-white">
                {formatRupiah(createdOrder.sisa_tagihan)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-600 dark:text-slate-300">Estimasi Selesai</dt>
              <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-100">
                {formatTanggalWaktu(createdOrder.estimasi_selesai)}
              </dd>
            </div>
          </dl>

          <p className="mt-4 text-xs text-slate-600 dark:text-slate-300">
            Alur status pesanan ini:{' '}
            <span className="font-semibold text-cyan-700 dark:text-cyan-200">
              {(createdOrder.alur_status || []).join(' → ')}
            </span>
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/pesanan/${createdOrder.id_pesanan}`}
              className="tombol tombol-utama inline-flex min-h-11 items-center px-5 py-2 text-sm font-semibold"
            >
              Lihat Detail &amp; Proses Status
            </Link>
            <button
              type="button"
              onClick={resetFormForNewOrder}
              className="tombol tombol-kaca min-h-11 px-4 py-2 text-sm font-semibold"
            >
              Buat Pesanan Lagi
            </button>
          </div>
        </section>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Buat Pesanan Baru"
      subtitle="Isi data pelanggan dan layanan, lalu simpan sebagai log pesanan"
    >
      {apiError ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-400/50 bg-red-100/80 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
        >
          {apiError}
        </div>
      ) : null}

      {loadingInit ? (
        <div className="space-y-4">
          <LoadingStatus label="Memuat layanan aktif..." />
          <div className="grid gap-6 @4xl:grid-cols-3" aria-hidden="true">
            <div className="space-y-6 @4xl:col-span-2">
              <div className="glass-panel space-y-4 rounded-2xl p-5">
                <Skeleton className="h-5 w-40" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Skeleton className="h-11 rounded-xl" />
                  <Skeleton className="h-11 rounded-xl" />
                </div>
                <Skeleton className="h-20 rounded-xl" />
              </div>
              <div className="glass-panel space-y-3 rounded-2xl p-5">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            </div>
            <div className="glass-panel space-y-4 rounded-2xl p-5">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          </div>
        </div>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="grid gap-6 @4xl:grid-cols-3">
          <div className="space-y-6 @4xl:col-span-2">
            {/* Bagian 1: Data Pelanggan */}
            <section className="glass-panel rounded-2xl p-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">1. Data Pelanggan</h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Ketik langsung nama dan nomor telepon. Setiap pesanan dicatat sebagai satu log transaksi tersendiri.
                </p>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="order-telepon" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Nomor Telepon <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <span id="order-telepon-hint" className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                    8–20 angka atau awalan + (dipakai juga untuk pelacakan resi).
                  </span>
                  <input
                    id="order-telepon"
                    name="no_telepon"
                    type="tel"
                    inputMode="tel"
                    required
                    pattern="^[0-9+]{8,20}$"
                    autoComplete="tel"
                    autoCorrect="off"
                    spellCheck={false}
                    list="riwayat-telepon-pelanggan"
                    placeholder="Contoh: 081234567890"
                    value={noTelepon}
                    onChange={(e) => handleTeleponChange(e.target.value)}
                    aria-describedby="order-telepon-hint"
                    data-error="order-telepon-err"
                    className="field-input glass-input mt-1.5 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 tabular-nums dark:border-white/20 dark:text-slate-100"
                  />
                  <span id="order-telepon-err" className="field-error">
                    Masukkan nomor telepon 8–20 digit angka atau tanda +.
                  </span>
                  <datalist id="riwayat-telepon-pelanggan">
                    {pelangganList.map((p) => (
                      <option key={p.id_pelanggan} value={p.no_telepon}>
                        {p.nama}
                      </option>
                    ))}
                  </datalist>
                </div>

                <div>
                  <label htmlFor="order-nama" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Nama Pelanggan <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <span id="order-nama-hint" className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                    Otomatis terisi bila nomor pernah bertransaksi; bisa diubah langsung.
                  </span>
                  <input
                    id="order-nama"
                    name="nama"
                    type="text"
                    required
                    maxLength={100}
                    autoComplete="name"
                    list="riwayat-nama-pelanggan"
                    placeholder="Contoh: Budi Santoso"
                    value={namaPelanggan}
                    onChange={(e) => handleNamaChange(e.target.value)}
                    aria-describedby="order-nama-hint"
                    data-error="order-nama-err"
                    className="field-input glass-input mt-1.5 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
                  />
                  <span id="order-nama-err" className="field-error">
                    Nama pelanggan wajib diisi.
                  </span>
                  <datalist id="riwayat-nama-pelanggan">
                    {pelangganList.map((p) => (
                      <option key={p.id_pelanggan} value={p.nama}>
                        {p.no_telepon}
                      </option>
                    ))}
                  </datalist>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="order-alamat" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Alamat (Opsional)
                  </label>
                  <input
                    id="order-alamat"
                    name="alamat"
                    type="text"
                    autoComplete="street-address"
                    placeholder="Contoh: Jl. Toddopuli X No. 21"
                    value={alamatPelanggan}
                    onChange={(e) => setAlamatPelanggan(e.target.value)}
                    className="field-input glass-input mt-1.5 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
                  />
                </div>
              </div>

              {matchedCustomer ? (
                <p
                  role="status"
                  className="mt-3 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2 text-xs font-medium text-cyan-800 dark:border-cyan-400/30 dark:text-cyan-200"
                >
                  Nomor ini pernah bertransaksi atas nama <strong>{matchedCustomer.nama}</strong>.
                  Order baru akan dicatat sebagai log transaksi terpisah — ubah nama/alamat di atas bila perlu koreksi.
                </p>
              ) : null}
            </section>

            {/* Bagian 2: Item Layanan Kiloan & Satuan */}
            <section className="glass-panel rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">2. Item Layanan</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Harga mengikuti daftar saat ini. Jumlah layanan satuan harus bilangan bulat.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addItemRow}
                  className="tombol tombol-kaca min-h-10 px-3 py-1.5 text-xs font-semibold"
                >
                  + Tambah Baris Item
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {items.map((item, idx) => {
                  const lay = layananMap.get(String(item.id_layanan));
                  const isSatuan = lay?.jenis_layanan === 'satuan';
                  const subtotalPreview =
                    lay && Number(item.berat_kg) > 0
                      ? Number(item.berat_kg) * Number(lay.harga_per_kg)
                      : 0;

                  return (
                    <div
                      key={idx}
                      className="grid items-end gap-3 rounded-xl border border-slate-900/10 bg-white/45 p-3 dark:border-white/15 dark:bg-white/5 sm:grid-cols-12"
                    >
                      <div className="sm:col-span-6">
                        <label
                          htmlFor={`item-layanan-${idx}`}
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Layanan #{idx + 1}
                        </label>
                        <select
                          id={`item-layanan-${idx}`}
                          required
                          value={item.id_layanan}
                          onChange={(e) => updateItem(idx, 'id_layanan', e.target.value)}
                          className="field-input glass-input mt-1 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
                        >
                          <option value="">-- Pilih layanan --</option>
                          {layananKiloan.length > 0 ? (
                            <optgroup label="Layanan Kiloan (Utama)">
                              {layananKiloan.map((l) => (
                                <option key={l.id_layanan} value={l.id_layanan}>
                                  {l.nama_layanan} — {formatRupiah(l.harga_per_kg)}/{l.satuan}
                                </option>
                              ))}
                            </optgroup>
                          ) : null}
                          {layananSatuan.length > 0 ? (
                            <optgroup label="Layanan Satuan (Tambahan)">
                              {layananSatuan.map((l) => (
                                <option key={l.id_layanan} value={l.id_layanan}>
                                  {l.nama_layanan} — {formatRupiah(l.harga_per_kg)}/{l.satuan}
                                </option>
                              ))}
                            </optgroup>
                          ) : null}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label
                          htmlFor={`item-qty-${idx}`}
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          {isSatuan ? `Jumlah (${lay?.satuan || 'pcs'})` : 'Berat (kg)'}
                        </label>
                        <input
                          id={`item-qty-${idx}`}
                          type="number"
                          required
                          min={isSatuan ? '1' : '0.1'}
                          step={isSatuan ? '1' : '0.1'}
                          value={item.berat_kg}
                          onChange={(e) => updateItem(idx, 'berat_kg', e.target.value)}
                          data-error={`item-qty-err-${idx}`}
                          className="field-input glass-input mt-1 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 tabular-nums dark:border-white/20 dark:text-slate-100"
                        />
                        <span id={`item-qty-err-${idx}`} className="field-error">
                          {isSatuan ? 'Minimal 1 (bilangan bulat).' : 'Berat harus lebih dari 0.'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 sm:col-span-3 sm:justify-end">
                        <div className="text-end">
                          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Pratinjau</p>
                          <p className="text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                            {formatRupiah(subtotalPreview)}
                          </p>
                        </div>
                        {items.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => removeItemRow(idx)}
                            aria-label={`Hapus baris item ${idx + 1}`}
                            className="tombol tombol-bahaya min-h-10 px-2.5 py-1.5 text-xs font-semibold"
                          >
                            Hapus
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Bagian 3: Jadwal & Catatan */}
            <section className="glass-panel rounded-2xl p-5">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">3. Estimasi &amp; Catatan</h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="order-estimasi" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Estimasi Selesai (Opsional)
                  </label>
                  <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                    Kosongkan untuk hitung otomatis (+{preview.maxHari} hari dari layanan terlama).
                  </span>
                  <input
                    id="order-estimasi"
                    type="datetime-local"
                    value={estimasiSelesai}
                    data-kosong={estimasiSelesai ? undefined : ''}
                    onChange={(e) => setEstimasiSelesai(e.target.value)}
                    className="field-input glass-input mt-1.5 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="order-catatan" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Catatan Pesanan (Opsional)
                  </label>
                  <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                    Misalnya pakaian putih dipisah atau tanpa pewangi.
                  </span>
                  <input
                    id="order-catatan"
                    type="text"
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    className="field-input glass-input mt-1.5 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Panel Ringkasan & Pembayaran Awal */}
          <aside className="space-y-4">
            <section className="glass-panel sticky top-20 rounded-2xl p-5">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Ringkasan</h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Total pasti dihitung saat pesanan disimpan.
              </p>

              <div className="mt-4 rounded-xl border border-[#A5F3FC]/40 bg-gradient-to-br from-[#235DDF]/90 via-[#2C62D8]/90 to-[#0EA5E9]/85 p-4 text-white shadow-sm shadow-[#2C62D8]/30">
                <p className="text-xs font-semibold uppercase tracking-wide text-cyan-100">
                  Perkiraan Total
                </p>
                <p className="mt-1 text-2xl font-extrabold text-white tabular-nums">
                  {formatRupiah(preview.total)}
                </p>
              </div>

              <div className="mt-4 rounded-xl border border-slate-900/10 bg-white/50 p-3 text-xs text-slate-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300">
                <p className="font-bold text-slate-900 dark:text-white">Alur Status Otomatis:</p>
                <p className="mt-1 font-semibold text-cyan-700 dark:text-cyan-300">{preview.alur.join(' → ')}</p>
                <p className="mt-2 text-slate-500 dark:text-slate-400">
                  Default estimasi: +{preview.maxHari} hari
                </p>
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-900/10 pt-4 dark:border-white/15">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Pembayaran Awal / DP (Opsional)</h3>
                <div>
                  <label htmlFor="bayar-awal" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Jumlah Bayar (Rp)
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      id="bayar-awal"
                      type="number"
                      inputMode={totalAdaPecahan ? 'decimal' : 'numeric'}
                      min="0"
                      step={totalAdaPecahan ? '0.01' : '1'}
                      placeholder="0 bila belum bayar"
                      value={bayarAwal}
                      onChange={(e) => setBayarAwal(e.target.value)}
                      data-error="bayar-awal-err"
                      className="field-input glass-input w-full rounded-xl border border-slate-900/15 px-3 py-2 text-slate-900 tabular-nums dark:border-white/20 dark:text-slate-100"
                    />
                    {preview.total > 0 ? (
                      <button
                        type="button"
                        onClick={() => setBayarAwal(String(preview.total))}
                        className="tombol tombol-aksen shrink-0 px-3 py-1 text-xs font-semibold"
                      >
                        Lunas
                      </button>
                    ) : null}
                  </div>
                  <span id="bayar-awal-err" className="field-error">
                    Masukkan nominal minimal 0.
                  </span>
                </div>

                <fieldset>
                  <legend className="text-xs font-semibold text-slate-700 dark:text-slate-300">Metode Pembayaran</legend>
                  <div className="mt-1.5 flex flex-wrap gap-3">
                    {METODE_PEMBAYARAN.map((m) => (
                      <label key={m} className="flex min-h-10 cursor-pointer items-center gap-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                        <input
                          type="radio"
                          name="metode_awal"
                          value={m}
                          checked={metodeBayar === m}
                          onChange={() => setMetodeBayar(m)}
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
                disabled={submitting}
                className="tombol tombol-utama mt-6 min-h-12 w-full px-5 py-3 text-sm font-bold"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Pesanan'}
              </button>
            </section>
          </aside>
        </form>
      )}
    </AppShell>
  );
}
