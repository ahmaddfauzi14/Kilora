'use client';

import { useId } from 'react';
import { useModalDialog } from '@/components/useModalDialog';

/**
 * Dialog konfirmasi berbasis elemen native <dialog> (showModal).
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  destructive = false,
  errorMessage = '',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const { dialogRef, handleClose } = useModalDialog(open, onCancel, ['confirm']);
  const titleId = useId();
  const descId = useId();

  function handleFormSubmit(e) {
    const submitterValue = e.nativeEvent?.submitter?.value;
    if (submitterValue === 'confirm') {
      e.preventDefault();
      onConfirm?.();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClose={handleClose}
      className="glass-panel m-auto w-[min(28rem,calc(100dvw-2rem))] rounded-2xl p-6 text-slate-900 shadow-2xl dark:text-slate-100"
    >
      <h1 id={titleId} className="text-lg font-bold text-slate-900 dark:text-white">
        {title}
      </h1>
      <p id={descId} className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        {description}
      </p>

      {errorMessage ? (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-red-400/50 bg-red-100/85 px-3.5 py-2.5 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
        >
          {errorMessage}
        </div>
      ) : null}

      <form method="dialog" onSubmit={handleFormSubmit} className="mt-6 flex flex-wrap justify-end gap-2.5">
        <button
          type="submit"
          value="cancel"
          autoFocus={destructive}
          disabled={loading}
          className="tombol tombol-kaca min-h-11 px-4 py-2 text-sm font-semibold"
        >
          {cancelLabel}
        </button>
        <button
          type="submit"
          value="confirm"
          autoFocus={!destructive}
          disabled={loading}
          className={`tombol min-h-11 px-4 py-2 text-sm font-semibold ${destructive ? 'tombol-hapus' : 'tombol-utama'}`}
        >
          {loading ? 'Memproses...' : confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
