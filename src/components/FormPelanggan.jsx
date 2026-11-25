'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { useFormAria } from '@/lib/useFormAria';
import { useToast } from '@/components/Toast';

function FormPelangganInner({ initialData, onClose, onSaved }) {
  const formRef = useRef(null);
  const titleId = useId();
  const toast = useToast();
  const { validateBeforeSubmit } = useFormAria(formRef);

  const isEdit = Boolean(initialData?.id_pelanggan);
  const [nama, setNama] = useState(initialData?.nama ?? '');
  const [noTelepon, setNoTelepon] = useState(initialData?.no_telepon ?? '');
  const [alamat, setAlamat] = useState(initialData?.alamat ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError('');
    if (!validateBeforeSubmit()) return;

    setSubmitting(true);
    try {
      const payload = {
        nama: nama.trim(),
        no_telepon: noTelepon.trim(),
        alamat: alamat.trim() || null,
      };
      const saved = isEdit
        ? await apiClient.put(`/api/pelanggan/${initialData.id_pelanggan}`, payload)
        : await apiClient.post('/api/pelanggan', payload);

      toast.success(isEdit ? 'Data pelanggan diperbarui' : 'Pelanggan baru berhasil didaftarkan');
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
        {isEdit ? 'Ubah Data Pelanggan' : 'Daftar Pelanggan Baru'}
      </h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Nomor telepon bersifat unik sebagai identitas pelanggan.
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
          <label htmlFor="pelanggan-nama" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Nama Pelanggan <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
          </label>
          <input
            id="pelanggan-nama"
            name="nama"
            type="text"
            required
            maxLength={100}
            autoComplete="name"
            autoFocus
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            data-error="pelanggan-nama-err"
            className="field-input glass-input mt-1.5 rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
          />
          <span id="pelanggan-nama-err" className="field-error">
            Nama pelanggan wajib diisi.
          </span>
        </div>

        <div className="flex flex-col">
          <label htmlFor="pelanggan-telepon" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Nomor Telepon <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
          </label>
          <span id="pelanggan-telepon-hint" className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Format: 8–20 karakter angka atau awalan + (contoh: 081234567890)
          </span>
          <input
            id="pelanggan-telepon"
            name="no_telepon"
            type="tel"
            inputMode="tel"
            required
            pattern="^[0-9+]{8,20}$"
            autoComplete="tel"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby="pelanggan-telepon-hint"
            data-error="pelanggan-telepon-err"
            value={noTelepon}
            onChange={(e) => setNoTelepon(e.target.value)}
            className="field-input glass-input mt-1.5 rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 tabular-nums dark:border-white/20 dark:text-slate-100"
          />
          <span id="pelanggan-telepon-err" className="field-error">
            Masukkan nomor telepon 8–20 digit angka atau tanda +.
          </span>
        </div>

        <div className="flex flex-col">
          <label htmlFor="pelanggan-alamat" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Alamat (Opsional)
          </label>
          <textarea
            id="pelanggan-alamat"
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
            {submitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Pelanggan'}
          </button>
        </div>
      </form>
    </>
  );
}

/**
 * Form modal native <dialog> untuk menambah atau mengubah pelanggan.
 */
export function FormPelanggan({ open, initialData = null, onClose, onSaved }) {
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
      aria-label={initialData ? 'Ubah Data Pelanggan' : 'Daftar Pelanggan Baru'}
      onClose={handleDialogClose}
      className="glass-panel m-auto w-[min(32rem,calc(100dvw-2rem))] rounded-2xl p-6 text-slate-900 shadow-2xl dark:text-slate-100"
    >
      {open ? (
        <FormPelangganInner
          key={`${initialData?.id_pelanggan ?? 'new'}-${open}`}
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
