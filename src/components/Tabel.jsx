'use client';

import { useId, useState } from 'react';
import { BARIS_PER_HALAMAN, Paginasi } from '@/components/Paginasi';
import { LoadingStatus, Skeleton } from '@/components/Skeleton';

const SKELETON_ROWS = [0, 1, 2, 3, 4];
const SKELETON_WIDTHS = ['w-28', 'w-36', 'w-24', 'w-20', 'w-32'];

/**
 * Tabel semantik responsif dengan sticky header dan mode kartu pada layar sempit.
 * columns: [{ key, label, isRowHeader?, align?, render(row) }]
 * menyatu: dipakai di dalam card, tanpa bayangan sendiri.
 * longgar: jarak sel lebih lapang, untuk tabel berkolom sedikit.
 * Data lebih dari BARIS_PER_HALAMAN dibagi per halaman. Beri prop key berisi nilai
 * filter agar kembali ke halaman pertama saat filter berubah.
 */
export function Tabel({
  caption,
  columns,
  rows,
  rowKey,
  emptyMessage = 'Belum ada data untuk ditampilkan.',
  loading = false,
  menyatu = false,
  longgar = false,
}) {
  const captionId = useId();
  const [halaman, setHalaman] = useState(1);
  // Dijepit agar tetap valid bila jumlah data berkurang
  const halamanAktif = Math.min(halaman, Math.max(1, Math.ceil(rows.length / BARIS_PER_HALAMAN)));
  const awal = (halamanAktif - 1) * BARIS_PER_HALAMAN;
  const barisTampil = rows.slice(awal, awal + BARIS_PER_HALAMAN);

  return (
    <div className="min-w-0">
      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className={['table-wrapper', menyatu && 'table-menyatu', longgar && 'table-longgar'].filter(Boolean).join(' ')}
      >
        <table className="kilora-table">
          <caption id={captionId} className="visually-hidden">
            {caption}
          </caption>
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={col.align === 'right' ? 'text-end' : ''}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <>
                <tr>
                  <td colSpan={columns.length} className="py-3 text-center">
                    <LoadingStatus label="Memuat data..." className="justify-center" />
                  </td>
                </tr>
                {SKELETON_ROWS.map((rIdx) => (
                  <tr key={`skeleton-${rIdx}`} aria-hidden="true">
                    {columns.map((col, colIdx) => {
                      const lebar = SKELETON_WIDTHS[(rIdx + colIdx) % SKELETON_WIDTHS.length];
                      const isi = (
                        <Skeleton className={`h-4 ${lebar} ${col.align === 'right' ? 'ms-auto' : ''}`} />
                      );
                      if (col.isRowHeader || colIdx === 0) {
                        return (
                          <th key={col.key} scope="row">
                            {isi}
                          </th>
                        );
                      }
                      return (
                        <td key={col.key} data-label={col.label}>
                          {isi}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-8 text-center text-sm text-slate-600 dark:text-slate-300">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              barisTampil.map((row, idx) => {
                const key = typeof rowKey === 'function' ? rowKey(row) : row[rowKey] ?? idx;
                return (
                  <tr key={key}>
                    {columns.map((col, colIdx) => {
                      const content = col.render ? col.render(row) : row[col.key];
                      if (col.isRowHeader || colIdx === 0) {
                        return (
                          <th key={col.key} scope="row">
                            {content}
                          </th>
                        );
                      }
                      return (
                        <td
                          key={col.key}
                          data-label={col.label}
                          className={col.align === 'right' ? 'text-end tabular-nums' : ''}
                        >
                          {content}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {loading ? null : <Paginasi halaman={halamanAktif} total={rows.length} onUbah={setHalaman} />}
    </div>
  );
}
