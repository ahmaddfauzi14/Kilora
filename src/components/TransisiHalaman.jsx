'use client';

import { usePathname } from 'next/navigation';
import { ViewTransition } from 'react';

/**
 * Animasi perpindahan halaman memakai View Transitions bawaan browser.
 * Halaman lama memudar keluar, halaman baru naik perlahan (lihat globals.css).
 * Di browser yang belum mendukung, halaman berganti seperti biasa.
 */
export function TransisiHalaman({ children }) {
  const pathname = usePathname();

  return (
    <ViewTransition key={pathname} enter="halaman" exit="halaman" default="none">
      {children}
    </ViewTransition>
  );
}
