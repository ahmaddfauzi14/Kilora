'use client';

import { Skeleton } from '@/components/Skeleton';

export function KartuRingkasan({
  title,
  value,
  description,
  accent = 'blue',
  loading = false,
  className = '',
}) {
  const accentMap = {
    slate: 'glass-card border-slate-900/15 dark:border-white/15',
    blue: 'glass-card border-[#3770EE]/30 dark:border-[#3770EE]/30',
    teal: 'border-[#A5F3FC]/45 bg-gradient-to-br from-[#235DDF]/90 via-[#2C62D8]/90 to-[#0EA5E9]/85 text-white backdrop-blur-xl shadow-[0_18px_40px_-14px_rgba(44,98,216,0.45)]',
    sky: 'glass-card border-cyan-500/30 dark:border-[#A5F3FC]/30',
    emerald: 'glass-card border-emerald-500/30 dark:border-emerald-400/25',
    amber: 'glass-card border-amber-500/30 dark:border-amber-400/25',
  };

  const isFeatured = accent === 'teal';

  return (
    <article className={`min-w-0 rounded-2xl border p-4 ${accentMap[accent] || accentMap.blue} ${className}`}>
      <p
        className={`text-sm font-medium ${
          isFeatured ? 'text-cyan-100' : 'text-slate-600 dark:text-slate-300'
        }`}
      >
        {title}
      </p>
      {loading ? (
        <>
          <Skeleton className={`mt-2 h-7 w-24 ${isFeatured ? 'opacity-60' : ''}`} />
          {description ? <Skeleton className={`mt-2 h-3.5 w-32 ${isFeatured ? 'opacity-50' : ''}`} /> : null}
        </>
      ) : (
        <>
          <p
            className={`mt-1 whitespace-nowrap font-bold tracking-tight tabular-nums ${
              isFeatured ? 'text-xl text-white' : 'text-2xl text-slate-900 dark:text-white'
            }`}
          >
            {value}
          </p>
          {description ? (
            <p className={`mt-1 text-xs ${isFeatured ? 'text-cyan-100/90' : 'text-slate-500 dark:text-slate-400'}`}>
              {description}
            </p>
          ) : null}
        </>
      )}
    </article>
  );
}
