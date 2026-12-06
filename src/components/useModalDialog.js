'use client';

import { useEffect, useRef } from 'react';

/**
 * Menyinkronkan status boolean `open` ke elemen native `<dialog>` (`showModal`/`close`)
 * dan memanggil `onClose` hanya bila dialog ditutup langsung oleh pengguna.
 */
export function useModalDialog(open, onClose, ignoreReturnValues = []) {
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

  function handleClose() {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const val = dialog.returnValue;
    dialog.returnValue = '';
    if (val !== 'programmatic' && !ignoreReturnValues.includes(val)) {
      onClose?.();
    }
  }

  return { dialogRef, handleClose };
}
