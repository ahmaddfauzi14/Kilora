'use client';

export const BARIS_PER_HALAMAN = 5;

const GAYA_TOMBOL = 'tombol tombol-kaca min-h-10 px-4 py-1.5 text-sm font-semibold';

/** Navigasi halaman tabel. halaman dimulai dari 1; tidak tampil bila data cukup satu halaman. */
export function Paginasi({ halaman, total, onUbah, perHalaman = BARIS_PER_HALAMAN }) {
  if (total <= perHalaman) return null;

  const totalHalaman = Math.ceil(total / perHalaman);
  const awal = (halaman - 1) * perHalaman + 1;
  const akhir = Math.min(halaman * perHalaman, total);

  return (
    <nav aria-label="Halaman tabel" className="mt-3 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs font-medium text-slate-600 dark:text-slate-300" aria-live="polite">
        {awal}–{akhir} dari {total} · Halaman {halaman} dari {totalHalaman}
      </p>
      <div className="flex gap-2">
        <button type="button" className={GAYA_TOMBOL} disabled={halaman <= 1} onClick={() => onUbah(halaman - 1)}>
          Sebelumnya
        </button>
        <button type="button" className={GAYA_TOMBOL} disabled={halaman >= totalHalaman} onClick={() => onUbah(halaman + 1)}>
          Berikutnya
        </button>
      </div>
    </nav>
  );
}
