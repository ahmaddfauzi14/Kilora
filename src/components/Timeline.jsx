'use client';

import { formatTanggalWaktu } from '@/lib/format';

/**
 * Menampilkan tahapan alur laundry sesuai jenis layanan pada pesanan.
 */
export function Timeline({ alur = [], riwayat = [], statusSekarang }) {
  const riwayatByStatus = new Map();
  for (const item of riwayat) {
    riwayatByStatus.set(item.status, item);
  }

  const tahapan = alur.length > 0
    ? alur
    : ['Diterima', 'Dicuci', 'Dikeringkan', 'Disetrika', 'Selesai', 'Diambil'];

  const activeIdx = tahapan.indexOf(statusSekarang);

  return (
    <ol className="space-y-3" aria-label="Linimasa status pengerjaan">
      {tahapan.map((tahap, index) => {
        const log = riwayatByStatus.get(tahap);
        const sudah = Boolean(log) || (activeIdx >= 0 && index <= activeIdx);
        const sedangAktif = tahap === statusSekarang;

        return (
          <li
            key={tahap}
            aria-current={sedangAktif ? 'step' : undefined}
            className={`flex items-start gap-3 rounded-xl border p-3.5 transition-colors ${
              sedangAktif
                ? 'border-cyan-500/60 bg-cyan-500/15 shadow-xs dark:border-cyan-400/60'
                : sudah
                  ? 'border-[#3770EE]/35 bg-[#3770EE]/10 dark:border-[#3770EE]/40'
                  : 'border-slate-900/10 bg-white/40 opacity-75 dark:border-white/10 dark:bg-white/5'
            }`}
          >
            <span
              aria-hidden="true"
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                sedangAktif
                  ? 'bg-gradient-to-r from-[#235DDF] to-[#0EA5E9] text-white'
                  : sudah
                    ? 'bg-[#2C62D8] text-white dark:bg-[#3770EE]/85'
                    : 'border border-slate-900/20 bg-white/60 text-slate-600 dark:border-white/20 dark:bg-white/10 dark:text-slate-300'
              }`}
            >
              {sudah ? '✓' : index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{tahap}</p>
                {log ? (
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {formatTanggalWaktu(log.waktu_perubahan)}
                  </span>
                ) : (
                  <span className="text-xs text-slate-500 dark:text-slate-400">Menunggu tahap sebelumnya</span>
                )}
              </div>
              {log?.catatan ? (
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{log.catatan}</p>
              ) : null}
              {log?.nama_pencatat ? (
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Dicatat oleh: {log.nama_pencatat}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
