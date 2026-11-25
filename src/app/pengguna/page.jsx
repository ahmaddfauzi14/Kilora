'use client';

import { useEffect, useRef, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { formatTanggalWaktu } from '@/lib/format';
import { useFormAria } from '@/lib/useFormAria';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { Tabel } from '@/components/Tabel';
import { useToast } from '@/components/Toast';

export default function PenggunaPage() {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const formRef = useRef(null);
  const { validateBeforeSubmit } = useFormAria(formRef);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [errorBanner, setErrorBanner] = useState('');

  const [username, setUsername] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('petugas');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!user || !isAdmin) return;
    let cancelled = false;
    apiClient
      .get('/api/pengguna')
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
  }, [user, isAdmin, refreshTick]);

  async function handleCreateUser(e) {
    e.preventDefault();
    setFormError('');
    if (!validateBeforeSubmit()) return;

    setSubmitting(true);
    try {
      await apiClient.post('/api/pengguna', {
        username: username.trim(),
        nama_lengkap: namaLengkap.trim(),
        password,
        role,
      });
      toast.success(`Pengguna "${username.trim()}" berhasil ditambahkan`);
      setUsername('');
      setNamaLengkap('');
      setPassword('');
      setRole('petugas');
      setLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleAktif(row) {
    try {
      await apiClient.patch(`/api/pengguna/${row.id_pengguna}/aktif`, {
        is_active: !row.is_active,
      });
      toast.success(
        !row.is_active
          ? `Akun ${row.username} diaktifkan`
          : `Akun ${row.username} dinonaktifkan`
      );
      setLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setErrorBanner(err.message);
      toast.error(err.message);
    }
  }

  const columns = [
    {
      key: 'username',
      label: 'Username',
      isRowHeader: true,
      render: (r) => <span className="font-mono font-bold">{r.username}</span>,
    },
    { key: 'nama_lengkap', label: 'Nama Lengkap' },
    {
      key: 'role',
      label: 'Role',
      render: (r) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
            r.role === 'admin'
              ? 'bg-gradient-to-r from-[#235DDF] to-[#3770EE] text-white'
              : 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-800 dark:border-cyan-400/35 dark:bg-cyan-500/20 dark:text-cyan-200'
          }`}
        >
          {r.role}
        </span>
      ),
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (r) => (r.is_active ? 'Aktif' : 'Nonaktif'),
    },
    {
      key: 'created_at',
      label: 'Dibuat',
      render: (r) => formatTanggalWaktu(r.created_at),
    },
    {
      key: 'aksi',
      label: 'Aksi',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={() => handleToggleAktif(r)}
          className="tombol tombol-kaca min-h-10 px-3 py-1.5 text-xs font-semibold"
        >
          {r.is_active ? 'Nonaktifkan' : 'Aktifkan'}
        </button>
      ),
    },
  ];

  return (
    <AppShell
      title="Kelola Pengguna"
      subtitle="Daftar akun Admin dan Petugas yang dapat masuk dan mencatat transaksi"
    >
      {!isAdmin ? (
        <div role="alert" className="rounded-xl border border-amber-400/50 bg-amber-100/80 p-5 text-sm font-medium text-amber-900 dark:border-amber-400/40 dark:bg-amber-950/60 dark:text-amber-200">
          Akses ditolak: Halaman kelola akun pengguna hanya untuk Admin.
        </div>
      ) : (
        <div className="grid gap-6 @4xl:grid-cols-3">
          <section className="glass-panel rounded-2xl p-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Tambah Akun Baru</h2>
            {formError ? (
              <div
                role="alert"
                className="mt-3 rounded-lg border border-red-400/50 bg-red-100/80 px-3 py-2 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
              >
                {formError}
              </div>
            ) : null}

            <form ref={formRef} onSubmit={handleCreateUser} noValidate className="mt-4 space-y-4">
              <div>
                <label htmlFor="u-username" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Username <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
                </label>
                <span className="text-xs text-slate-500 dark:text-slate-400">Minimal 3 karakter (huruf, angka, _, ., -)</span>
                <input
                  id="u-username"
                  type="text"
                  required
                  pattern="^[a-zA-Z0-9_.-]{3,50}$"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  data-error="u-username-err"
                  className="field-input glass-input mt-1 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
                />
                <span id="u-username-err" className="field-error">
                  Username minimal 3 karakter valid.
                </span>
              </div>

              <div>
                <label htmlFor="u-nama" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Nama Lengkap <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
                </label>
                <input
                  id="u-nama"
                  type="text"
                  required
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  data-error="u-nama-err"
                  className="field-input glass-input mt-1 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
                />
                <span id="u-nama-err" className="field-error">
                  Nama lengkap wajib diisi.
                </span>
              </div>

              <div>
                <label htmlFor="u-pass" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Kata Sandi <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
                </label>
                <span className="text-xs text-slate-500 dark:text-slate-400">Minimal 6 karakter</span>
                <input
                  id="u-pass"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  data-error="u-pass-err"
                  className="field-input glass-input mt-1 w-full rounded-lg border border-slate-900/15 px-3 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
                />
                <span id="u-pass-err" className="field-error">
                  Kata sandi minimal 6 karakter.
                </span>
              </div>

              <fieldset>
                <legend className="text-sm font-semibold text-slate-800 dark:text-slate-200">Role Akun</legend>
                <div className="mt-1.5 flex gap-4">
                  {[
                    { value: 'petugas', label: 'Petugas' },
                    { value: 'admin', label: 'Admin' },
                  ].map((opt) => (
                    <label key={opt.value} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                      <input
                        type="radio"
                        name="u_role"
                        value={opt.value}
                        checked={role === opt.value}
                        onChange={() => setRole(opt.value)}
                        className="h-4 w-4 accent-cyan-600 dark:accent-cyan-400"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <button
                type="submit"
                disabled={submitting}
                className="tombol tombol-utama min-h-11 w-full px-5 py-2 text-sm font-bold"
              >
                {submitting ? 'Menyimpan...' : 'Tambah Pengguna'}
              </button>
            </form>
          </section>

          <section className="@4xl:col-span-2">
            {errorBanner ? (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-red-400/50 bg-red-100/80 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
              >
                {errorBanner}
              </div>
            ) : null}
            <Tabel
              caption="Daftar akun pengguna sistem"
              columns={columns}
              rows={rows}
              rowKey="id_pengguna"
              loading={loading}
              emptyMessage="Belum ada pengguna."
            />
          </section>
        </div>
      )}
    </AppShell>
  );
}
