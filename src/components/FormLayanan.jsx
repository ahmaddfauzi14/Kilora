'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { useFormAria } from '@/lib/useFormAria';
import { useToast } from '@/components/Toast';

const SATUAN_OPTIONS = ['pcs', 'stel', 'pasang', 'buah'];

function FormLayananInner({ initialData, onClose, onSaved }) {
  const formRef = useRef(null);
  const titleId = useId();
  const toast = useToast();
  const { validateBeforeSubmit } = useFormAria(formRef);

  const isEdit = Boolean(initialData?.id_layanan);
  const initJenis = initialData?.jenis_layanan ?? 'kiloan';
  const [namaLayanan, setNamaLayanan] = useState(initialData?.nama_layanan ?? '');
  const [jenisLayanan, setJenisLayanan] = useState(initJenis);
  const [satuan, setSatuan] = useState(initialData?.satuan ?? (initJenis === 'kiloan' ? 'kg' : 'pcs'));
  const [harga, setHarga] = useState(
    initialData?.harga_per_kg !== undefined ? String(initialData.harga_per_kg) : ''
  );
  const [estimasiHari, setEstimasiHari] = useState(
    initialData?.estimasi_hari !== undefined ? String(initialData.estimasi_hari) : '2'
  );
  const [perluCuci, setPerluCuci] = useState(initialData?.perlu_cuci ?? true);
  const [perluKering, setPerluKering] = useState(initialData?.perlu_kering ?? true);
  const [perluSetrika, setPerluSetrika] = useState(initialData?.perlu_setrika ?? true);
  const [deskripsi, setDeskripsi] = useState(initialData?.deskripsi ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  function handleJenisChange(nextJenis) {
    setJenisLayanan(nextJenis);
    setSatuan(nextJenis === 'kiloan' ? 'kg' : 'pcs');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError('');
    if (!validateBeforeSubmit()) return;
    if (!perluCuci && !perluKering && !perluSetrika) {
      setApiError('Pilih minimal satu tahapan proses pengerjaan (Cuci, Kering, atau Setrika).');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        nama_layanan: namaLayanan.trim(),
        jenis_layanan: jenisLayanan,
        satuan: jenisLayanan === 'kiloan' ? 'kg' : satuan,
        harga_per_kg: Number(harga),
        estimasi_hari: Number(estimasiHari),
        perlu_cuci: perluCuci,
        perlu_kering: perluKering,
        perlu_setrika: perluSetrika,
        deskripsi: deskripsi.trim() || null,
      };

      const saved = isEdit
        ? await apiClient.put(`/api/layanan/${initialData.id_layanan}`, payload)
        : await apiClient.post('/api/layanan', payload);

      toast.success(isEdit ? 'Layanan berhasil diperbarui' : 'Layanan baru berhasil ditambahkan');
      onSaved?.(saved);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <h1 id={titleId} className="text-lg font-bold text-slate-900 dark:text-white">
        {isEdit ? 'Ubah Layanan & Harga' : 'Tambah Layanan Laundry'}
      </h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Perubahan harga hanya berlaku untuk pesanan baru (pesanan lama tetap memakai harga saat dibuat).
      </p>

      {apiError ? (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-400/50 bg-red-100/80 px-3.5 py-2.5 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
        >
          {apiError}
        </div>
      ) : null}

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div className="flex flex-col">
          <label htmlFor="layanan-nama" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Nama Layanan <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
          </label>
          <input
            id="layanan-nama"
            name="nama_layanan"
            type="text"
            required
            maxLength={100}
            autoFocus
            value={namaLayanan}
            onChange={(e) => setNamaLayanan(e.target.value)}
            data-error="layanan-nama-err"
            className="field-input glass-input mt-1.5 rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
          />
          <span id="layanan-nama-err" className="field-error">
            Nama layanan wajib diisi.
          </span>
        </div>

        <fieldset className="rounded-xl border border-slate-900/10 bg-white/45 p-3 dark:border-white/15 dark:bg-white/5">
          <legend className="px-1 text-xs font-bold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
            Kategori Layanan
          </legend>
          <div className="mt-1 flex flex-wrap gap-4">
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
              <input
                type="radio"
                name="jenis_layanan"
                value="kiloan"
                checked={jenisLayanan === 'kiloan'}
                onChange={() => handleJenisChange('kiloan')}
                className="h-4 w-4 accent-cyan-600 dark:accent-cyan-400"
              />
              <span>Kiloan (Utama — kg)</span>
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
              <input
                type="radio"
                name="jenis_layanan"
                value="satuan"
                checked={jenisLayanan === 'satuan'}
                onChange={() => handleJenisChange('satuan')}
                className="h-4 w-4 accent-cyan-600 dark:accent-cyan-400"
              />
              <span>Satuan (Tambahan — per item)</span>
            </label>
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-3">
          {jenisLayanan === 'satuan' ? (
            <div className="flex flex-col">
              <label htmlFor="layanan-satuan" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Satuan
              </label>
              <select
                id="layanan-satuan"
                name="satuan"
                value={satuan}
                onChange={(e) => setSatuan(e.target.value)}
                className="field-input glass-input mt-1.5 rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
              >
                {SATUAN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex flex-col">
              <label htmlFor="layanan-satuan-kg" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Satuan
              </label>
              <input
                id="layanan-satuan-kg"
                type="text"
                readOnly
                value="kg"
                className="field-input mt-1.5 rounded-lg border border-slate-900/10 bg-slate-900/5 px-3 py-2 text-slate-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300"
              />
            </div>
          )}

          <div className="flex flex-col">
            <label htmlFor="layanan-harga" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Harga per {jenisLayanan === 'kiloan' ? 'kg' : satuan} (Rp){' '}
              <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
            </label>
            <input
              id="layanan-harga"
              name="harga_per_kg"
              type="number"
              min="0"
              step="500"
              required
              value={harga}
              onChange={(e) => setHarga(e.target.value)}
              data-error="layanan-harga-err"
              className="field-input glass-input mt-1.5 rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 tabular-nums dark:border-white/20 dark:text-slate-100"
            />
            <span id="layanan-harga-err" className="field-error">
              Masukkan harga minimal 0.
            </span>
          </div>

          <div className="flex flex-col">
            <label htmlFor="layanan-estimasi" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Estimasi (hari) <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
            </label>
            <input
              id="layanan-estimasi"
              name="estimasi_hari"
              type="number"
              min="1"
              step="1"
              required
              value={estimasiHari}
              onChange={(e) => setEstimasiHari(e.target.value)}
              data-error="layanan-estimasi-err"
              className="field-input glass-input mt-1.5 rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 tabular-nums dark:border-white/20 dark:text-slate-100"
            />
            <span id="layanan-estimasi-err" className="field-error">
              Minimal 1 hari.
            </span>
          </div>
        </div>

        <fieldset className="rounded-xl border border-slate-900/10 bg-white/45 p-3 dark:border-white/15 dark:bg-white/5">
          <legend className="px-1 text-xs font-bold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
            Alur Tahap Pengerjaan
          </legend>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Menentukan urutan status otomatis (mis. Setrika Saja hanya Diterima → Disetrika → Selesai → Diambil).
          </p>
          <div className="mt-2 flex flex-wrap gap-4">
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={perluCuci}
                onChange={(e) => setPerluCuci(e.target.checked)}
                className="h-4 w-4 accent-cyan-600 dark:accent-cyan-400"
              />
              <span>Dicuci</span>
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={perluKering}
                onChange={(e) => setPerluKering(e.target.checked)}
                className="h-4 w-4 accent-cyan-600 dark:accent-cyan-400"
              />
              <span>Dikeringkan</span>
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={perluSetrika}
                onChange={(e) => setPerluSetrika(e.target.checked)}
                className="h-4 w-4 accent-cyan-600 dark:accent-cyan-400"
              />
              <span>Disetrika</span>
            </label>
          </div>
        </fieldset>

        <div className="flex flex-col">
          <label htmlFor="layanan-deskripsi" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Deskripsi (Opsional)
          </label>
          <textarea
            id="layanan-deskripsi"
            name="deskripsi"
            rows={2}
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            className="field-input glass-input mt-1.5 rounded-xl border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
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
            {submitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Tambah Layanan'}
          </button>
        </div>
      </form>
    </>
  );
}

/**
 * Form modal native <dialog> untuk mengelola layanan kiloan & satuan beserta alur prosesnya.
 */
export function FormLayanan({ open, initialData = null, onClose, onSaved }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.returnValue = '';
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close('programmatic');
    }
  }, [open]);

  function handleDialogClose() {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const val = dialog.returnValue;
    dialog.returnValue = '';
    if (val !== 'programmatic') {
      onClose?.();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={initialData ? 'Ubah Layanan & Harga' : 'Tambah Layanan Laundry'}
      onClose={handleDialogClose}
      className="glass-panel m-auto w-[min(36rem,calc(100dvw-2rem))] rounded-2xl p-6 text-slate-900 shadow-2xl dark:text-slate-100"
    >
      {open ? (
        <FormLayananInner
          key={`${initialData?.id_layanan ?? 'new'}-${open}`}
          initialData={initialData}
          onClose={onClose}
          onSaved={(saved) => {
            dialogRef.current?.close('saved');
            onSaved?.(saved);
          }}
        />
      ) : null}
    </dialog>
  );
}
