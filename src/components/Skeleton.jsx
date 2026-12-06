'use client';

/** Balok shimmer dekoratif untuk menandai area konten yang sedang dimuat. */
export function Skeleton({ className = '' }) {
  return <span aria-hidden="true" className={`skeleton block rounded-lg ${className}`} />;
}

/** Indikator loading semantik memakai native <progress> tanpa mencuri fokus. */
export function LoadingStatus({ label = 'Memuat data...', size = 'sm', className = '' }) {
  return (
    <div className={`inline-flex items-center gap-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 ${className}`}>
      <progress
        aria-label={label}
        className={`loading-spinner ${size === 'sm' ? 'loading-spinner-sm' : ''}`}
      />
      <span>{label}</span>
    </div>
  );
}

/** Placeholder memuat kanvas 3D agar tidak tampak sebagai kotak kosong saat jaringan lambat. */
export function SkeletonKanvas({ label = 'Memuat tampilan 3D...', className = 'h-60 w-full sm:h-76' }) {
  return (
    <div className={`relative flex flex-col items-center justify-center gap-3 overflow-clip rounded-2xl ${className}`}>
      <Skeleton className="absolute inset-4 rounded-3xl opacity-70" />
      <div className="glass-panel relative z-10 flex items-center gap-3 rounded-2xl px-4 py-2.5">
        <LoadingStatus label={label} />
      </div>
    </div>
  );
}
