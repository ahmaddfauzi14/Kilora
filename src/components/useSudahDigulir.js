import { useSyncExternalStore } from 'react';

const langgan = (panggil) => {
  window.addEventListener('scroll', panggil, { passive: true });
  return () => window.removeEventListener('scroll', panggil);
};

/** Bernilai true bila halaman tidak lagi berada di posisi paling atas. */
export function useSudahDigulir() {
  return useSyncExternalStore(
    langgan,
    () => window.scrollY > 8,
    () => false,
  );
}
