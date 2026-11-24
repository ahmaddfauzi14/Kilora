'use client';

const WORK_STATUS_STYLE = {
  Diterima: {
    cls: 'border-slate-400/40 bg-slate-200/70 text-slate-800 dark:border-slate-400/30 dark:bg-slate-500/20 dark:text-slate-200',
    symbol: '•',
  },
  Dicuci: {
    cls: 'border-cyan-500/40 bg-cyan-100/80 text-cyan-800 dark:border-cyan-400/35 dark:bg-cyan-500/20 dark:text-cyan-200',
    symbol: '◎',
  },
  Dikeringkan: {
    cls: 'border-sky-500/40 bg-sky-100/80 text-sky-800 dark:border-sky-400/35 dark:bg-sky-500/20 dark:text-sky-200',
    symbol: '☀',
  },
  Disetrika: {
    cls: 'border-[#3770EE]/35 bg-[#3770EE]/15 text-[#235DDF] dark:border-[#3770EE]/40 dark:bg-[#3770EE]/25 dark:text-[#A5F3FC]',
    symbol: '◈',
  },
  Selesai: {
    cls: 'border-emerald-500/40 bg-emerald-100/80 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200',
    symbol: '✓',
  },
  Diambil: {
    cls: 'border-[#A5F3FC]/50 bg-gradient-to-r from-[#235DDF]/90 to-[#0EA5E9]/85 text-white dark:border-[#A5F3FC]/45',
    symbol: '✔',
  },
};

const PAYMENT_STATUS_STYLE = {
  'Belum Bayar': {
    cls: 'border-red-500/40 bg-red-100/80 text-red-800 dark:border-red-400/40 dark:bg-red-500/20 dark:text-red-200',
    symbol: '!',
  },
  'Belum Lunas': {
    cls: 'border-amber-500/40 bg-amber-100/80 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200',
    symbol: '◐',
  },
  Lunas: {
    cls: 'border-emerald-500/40 bg-emerald-100/80 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200',
    symbol: '✓',
  },
};

const JENIS_STYLE = {
  kiloan: 'border-cyan-500/40 bg-cyan-100/80 text-cyan-800 dark:border-[#A5F3FC]/35 dark:bg-cyan-500/20 dark:text-[#A5F3FC]',
  satuan: 'border-[#3770EE]/35 bg-[#3770EE]/15 text-[#235DDF] dark:border-[#3770EE]/40 dark:bg-[#3770EE]/25 dark:text-sky-200',
};

export function StatusBadge({ value, variant = 'pengerjaan' }) {
  if (!value) return <span className="text-slate-400">-</span>;

  if (variant === 'jenis') {
    const cls = JENIS_STYLE[value] || 'border-slate-200 bg-slate-100 text-slate-700';
    return (
      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize @4xl:whitespace-nowrap ${cls}`}>
        {value === 'kiloan' ? 'Kiloan (Utama)' : 'Satuan (Tambahan)'}
      </span>
    );
  }

  const map = variant === 'pembayaran' ? PAYMENT_STATUS_STYLE : WORK_STATUS_STYLE;
  const cfg = map[value] || {
    cls: 'border-slate-200 bg-slate-100 text-slate-700',
    symbol: '•',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cfg.cls}`}>
      <span aria-hidden="true">{cfg.symbol}</span>
      <span>{value}</span>
    </span>
  );
}
