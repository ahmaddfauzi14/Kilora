'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { formatRupiah } from '@/lib/format';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { FormLayanan } from '@/components/FormLayanan';
import { StatusBadge } from '@/components/StatusBadge';
import { Tabel } from '@/components/Tabel';
import { useToast } from '@/components/Toast';

function formatProses(row) {
  const steps = ['Diterima'];
  if (row.perlu_cuci) steps.push('Dicuci');
  if (row.perlu_kering) steps.push('Dikeringkan');
  if (row.perlu_setrika) steps.push('Disetrika');
  steps.push('Selesai', 'Diambil');
  return steps.join(' → ');
}

export default function LayananPage() {
  const { user, isAdmin } = useAuth();
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [jenisFilter, setJenisFilter] = useState('semua');
  const [refreshTick, setRefreshTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  useEffect(() => {
    if (!user || !isAdmin) return;
    let cancelled = false;
    const sp = new URLSearchParams();
    if (jenisFilter !== 'semua') sp.set('jenis', jenisFilter);

    apiClient
      .get(`/api/layanan${sp.toString() ? `?${sp}` : ''}`)
      .then((data) => {
        if (!cancelled) {
          setRows(data);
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
  }, [user, isAdmin, jenisFilter, refreshTick]);

  async function handleToggleAktif(row) {
    try {
      await apiClient.patch(`/api/layanan/${row.id_layanan}/aktif`, {
        is_active: !row.is_active,
      });
      toast.success(
        !row.is_active
          ? `Layanan "${row.nama_layanan}" diaktifkan`
          : `Layanan "${row.nama_layanan}" dinonaktifkan`
      );
      setLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setErrorBanner(err.message);
      toast.error(err.message);
    }
  }

  const columns = [
    { key: 'nama_layanan', label: 'Nama Layanan', isRowHeader: true },
    {
      key: 'jenis_layanan',
      label: 'Kategori',
      render: (r) => <StatusBadge value={r.jenis_layanan} variant="jenis" />,
    },
    {
      key: 'harga_per_kg',
      label: 'Harga',
      align: 'right',
      render: (r) => <span className="@4xl:whitespace-nowrap">{`${formatRupiah(r.harga_per_kg)} / ${r.satuan}`}</span>,
    },
    {
      key: 'estimasi_hari',
      label: 'Estimasi',
      render: (r) => <span className="@4xl:whitespace-nowrap">{r.estimasi_hari} hari</span>,
    },
    {
      key: 'proses',
      label: 'Alur Tahap',
      render: (r) => <span className="text-xs text-slate-600 dark:text-slate-300">{formatProses(r)}</span>,
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (r) => (
        <span
          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
            r.is_active
              ? 'border-emerald-500/40 bg-emerald-100/80 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
              : 'border-slate-400/40 bg-slate-200/70 text-slate-700 dark:border-slate-400/30 dark:bg-slate-500/20 dark:text-slate-300'
          }`}
        >
          {r.is_active ? 'Aktif' : 'Nonaktif'}
        </span>
      ),
    },
    {
      key: 'aksi',
      label: 'Aksi',
      align: 'right',
      render: (r) => (
        <div className="inline-flex justify-end gap-2">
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
            onClick={() => handleToggleAktif(r)}
            className={`tombol min-h-10 px-3 py-1.5 text-xs font-semibold ${r.is_active ? 'tombol-peringatan' : 'tombol-sukses'}`}
          >
            {r.is_active ? 'Nonaktifkan' : 'Aktifkan'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <AppShell
      title="Layanan & Harga"
      subtitle="Kelola layanan kiloan utama, layanan satuan tambahan, harga, dan alur status"
      actions={
        isAdmin ? (
          <button
            type="button"
            onClick={() => {
              setEditTarget(null);
              setFormOpen(true);
            }}
            className="tombol tombol-utama min-h-11 px-4 py-2 text-sm font-semibold"
          >
            + Tambah Layanan
          </button>
        ) : null
      }
    >
      {!isAdmin ? (
        <div role="alert" className="rounded-2xl border border-amber-400/50 bg-amber-100/80 p-5 text-sm font-medium text-amber-900 dark:border-amber-400/40 dark:bg-amber-950/60 dark:text-amber-200">
          Akses ditolak: Halaman pengelolaan layanan dan harga hanya tersedia untuk Admin.
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter kategori layanan">
            {[
              { id: 'semua', label: 'Semua Layanan' },
              { id: 'kiloan', label: 'Kiloan (Utama)' },
              { id: 'satuan', label: 'Satuan (Tambahan)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={jenisFilter === tab.id}
                onClick={() => {
                  setLoading(true);
                  setJenisFilter(tab.id);
                }}
                className={`tombol min-h-10 px-4 py-1.5 text-sm font-semibold ${jenisFilter === tab.id ? 'tombol-utama' : 'tombol-kaca'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {errorBanner ? (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-400/50 bg-red-100/80 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
            >
              {errorBanner}
            </div>
          ) : null}

          <Tabel
            key={jenisFilter}
            caption="Daftar layanan laundry kiloan dan satuan"
            columns={columns}
            rows={rows}
            rowKey="id_layanan"
            loading={loading}
            emptyMessage="Belum ada layanan pada kategori ini."
          />

          <FormLayanan
            open={formOpen}
            initialData={editTarget}
            onClose={() => {
              setFormOpen(false);
              setEditTarget(null);
            }}
            onSaved={() => {
              setFormOpen(false);
              setEditTarget(null);
              setLoading(true);
              setRefreshTick((t) => t + 1);
            }}
          />
        </>
      )}
    </AppShell>
  );
}
