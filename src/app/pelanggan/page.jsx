'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { formatTanggalWaktu } from '@/lib/format';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { FormPelanggan } from '@/components/FormPelanggan';
import { Tabel } from '@/components/Tabel';
import { useToast } from '@/components/Toast';

export default function PelangganPage() {
  const { user, isAdmin } = useAuth();
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [queryText, setQueryText] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);
  const [errorBanner, setErrorBanner] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const sp = new URLSearchParams();
    if (activeQuery) sp.set('q', activeQuery);

    apiClient
      .get(`/api/pelanggan${sp.toString() ? `?${sp}` : ''}`)
      .then((res) => {
        if (!cancelled) {
          setRows(res);
          setErrorBanner('');
        }
      })
      .catch((err) => {
        if (!cancelled) setErrorBanner(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, activeQuery, refreshTick]);

  const reload = useCallback((nextQuery = activeQuery) => {
    setLoading(true);
    setActiveQuery(nextQuery);
    setRefreshTick((t) => t + 1);
  }, [activeQuery]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    reload(queryText.trim());
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await apiClient.del(`/api/pelanggan/${deleteTarget.id_pelanggan}`);
      toast.success(`Pelanggan "${deleteTarget.nama}" berhasil dihapus`);
      setDeleteTarget(null);
      reload(activeQuery);
    } catch (err) {
      setDeleteError(err.message);
      setErrorBanner(err.message);
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    { key: 'nama', label: 'Nama Pelanggan', isRowHeader: true },
    {
      key: 'no_telepon',
      label: 'No. Telepon',
      render: (r) => <span className="font-mono tabular-nums">{r.no_telepon}</span>,
    },
    {
      key: 'alamat',
      label: 'Alamat',
      render: (r) => r.alamat || <span className="text-slate-500 dark:text-slate-400">-</span>,
    },
    {
      key: 'jumlah_pesanan',
      label: 'Pesanan',
      align: 'right',
      render: (r) => `${r.jumlah_pesanan ?? 0} transaksi`,
    },
    {
      key: 'created_at',
      label: 'Terdaftar',
      render: (r) => formatTanggalWaktu(r.created_at),
    },
    ...(isAdmin
      ? [
          {
            key: 'aksi',
            label: 'Aksi (Admin)',
            align: 'right',
            render: (r) => (
              <div className="inline-flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditTarget(r);
                    setFormOpen(true);
                  }}
                  className="tombol tombol-kaca min-h-10 px-3 py-1.5 text-xs font-semibold"
                >
                  Ubah
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError('');
                    setDeleteTarget(r);
                  }}
                  className="tombol tombol-bahaya min-h-10 px-3 py-1.5 text-xs font-semibold"
                >
                  Hapus
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <AppShell
      title="Data Pelanggan"
      subtitle="Cari pelanggan atau daftarkan pelanggan baru dengan nomor telepon unik"
      actions={
        <button
          type="button"
          onClick={() => {
            setEditTarget(null);
            setFormOpen(true);
          }}
          className="tombol tombol-utama min-h-11 px-4 py-2 text-sm font-semibold"
        >
          + Tambah Pelanggan
        </button>
      }
    >
      <search className="mb-4">
        <form
          onSubmit={handleSearchSubmit}
          className="glass-panel flex flex-wrap items-end gap-3 rounded-2xl p-4"
        >
          <div className="min-w-60 flex-1">
            <label htmlFor="cari-pelanggan" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Cari Nama atau Nomor Telepon
            </label>
            <input
              id="cari-pelanggan"
              name="q"
              type="search"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Contoh: Andi atau 0812..."
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              className="field-input glass-input mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="tombol tombol-utama min-h-11 px-5 py-2 text-sm font-semibold"
          >
            Cari
          </button>
          {queryText || activeQuery ? (
            <button
              type="button"
              onClick={() => {
                setQueryText('');
                reload('');
              }}
              className="tombol tombol-kaca min-h-11 px-4 py-2 text-sm font-semibold"
            >
              Reset
            </button>
          ) : null}
        </form>
      </search>

      {errorBanner ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-400/50 bg-red-100/80 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
        >
          {errorBanner}
        </div>
      ) : null}

      <Tabel
        key={activeQuery}
        caption="Daftar pelanggan laundry"
        columns={columns}
        rows={rows}
        rowKey="id_pelanggan"
        loading={loading}
        emptyMessage="Tidak ada pelanggan yang cocok dengan pencarian."
      />

      <FormPelanggan
        open={formOpen}
        initialData={editTarget}
        onClose={() => {
          setFormOpen(false);
          setEditTarget(null);
        }}
        onSaved={() => {
          setFormOpen(false);
          setEditTarget(null);
          reload(activeQuery);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pelanggan?"
        description={
          deleteTarget
            ? `Anda akan menghapus pelanggan "${deleteTarget.nama}" (${deleteTarget.no_telepon}). Pelanggan yang sudah memiliki riwayat pesanan tidak dapat dihapus.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        destructive
        errorMessage={deleteError}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteTarget(null);
          setDeleteError('');
        }}
      />
    </AppShell>
  );
}
