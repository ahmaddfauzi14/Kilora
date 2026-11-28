'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { formatKuantitas, formatTanggalWaktu } from '@/lib/format';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Tabel } from '@/components/Tabel';
import { useToast } from '@/components/Toast';

const TAB_STATUS = ['Baru', 'Diproses', 'Ditolak'];

/** Dialog penimbangan: petugas mengisi berat/jumlah nyata lalu membuat pesanan. */
function DialogProses({ target, onClose, onSaved }) {
  const dialogRef = useRef(null);
  const [jumlah, setJumlah] = useState(
    target.perkiraan_jumlah === null ? '' : String(target.perkiraan_jumlah)
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const satuan = target.jenis_layanan === 'satuan';
  const namaBeda = target.nama_terdaftar && target.nama_terdaftar !== target.nama;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const hasil = await apiClient.post(`/api/permintaan/${target.id_permintaan}/proses`, {
        jumlah: Number(jumlah),
      });
      onSaved(hasil);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="judul-proses"
      className="glass-panel m-auto w-[min(28rem,calc(100dvw-2rem))] rounded-2xl p-6 text-slate-900 shadow-2xl dark:text-slate-100"
    >
      <form onSubmit={handleSubmit}>
        <h2 id="judul-proses" className="text-lg font-bold text-slate-900 dark:text-white">
          Jadikan Pesanan
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {target.nama} · {target.no_telepon} · {target.nama_layanan}
        </p>
        {namaBeda ? (
          <p className="mt-3 rounded-xl border border-amber-400/50 bg-amber-100/80 px-3.5 py-2.5 text-sm text-amber-900 dark:border-amber-400/40 dark:bg-amber-950/60 dark:text-amber-200">
            Nomor ini sudah terdaftar atas nama <strong>{target.nama_terdaftar}</strong>, sedangkan
            pengirim menulis <strong>{target.nama}</strong>. Data pelanggan lama yang akan dipakai.
          </p>
        ) : null}
        <label htmlFor="jumlah-timbang" className="mt-4 block text-sm font-semibold text-slate-800 dark:text-slate-200">
          {satuan ? `Jumlah (${target.satuan})` : 'Berat hasil timbang (kg)'}
        </label>
        <input
          id="jumlah-timbang"
          type="number"
          inputMode="decimal"
          required
          autoFocus
          min={satuan ? 1 : 0.01}
          step={satuan ? 1 : 0.01}
          value={jumlah}
          onChange={(e) => setJumlah(e.target.value)}
          className="field-input glass-input mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2 dark:border-white/20"
        />
        {error ? (
          <p role="alert" className="mt-3 rounded-xl border border-red-400/50 bg-red-100/80 px-3.5 py-2.5 text-sm text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200">
            {error}
          </p>
        ) : null}
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="tombol tombol-kaca min-h-11 px-4 py-2 text-sm font-semibold"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="tombol tombol-utama min-h-11 px-4 py-2 text-sm font-semibold"
          >
            {saving ? 'Menyimpan...' : 'Buat Pesanan'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default function PermintaanPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [status, setStatus] = useState('Baru');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState('');
  const [tick, setTick] = useState(0);
  const [prosesTarget, setProsesTarget] = useState(null);
  const [tolakTarget, setTolakTarget] = useState(null);
  const [tolakError, setTolakError] = useState('');
  const [menolak, setMenolak] = useState(false);
  const [hasilProses, setHasilProses] = useState(null);

  useEffect(() => {
    if (!user) return;
    let batal = false;
    apiClient
      .get(`/api/permintaan?status=${status}`)
      .then((res) => {
        if (batal) return;
        setRows(res);
        setErrorBanner('');
      })
      .catch((err) => !batal && setErrorBanner(err.message))
      .finally(() => !batal && setLoading(false));
    return () => {
      batal = true;
    };
  }, [user, status, tick]);

  function muatUlang() {
    setLoading(true);
    setTick((t) => t + 1);
  }

  async function handleTolak() {
    setMenolak(true);
    setTolakError('');
    try {
      await apiClient.post(`/api/permintaan/${tolakTarget.id_permintaan}/tolak`, {});
      toast.success(`Permintaan ${tolakTarget.nama} ditolak`);
      setTolakTarget(null);
      muatUlang();
    } catch (err) {
      setTolakError(err.message);
    } finally {
      setMenolak(false);
    }
  }

  // Data yang berkaitan digabung dalam satu sel agar tabel tidak sesak
  const columns = [
    {
      key: 'nama',
      label: 'Pelanggan',
      isRowHeader: true,
      render: (r) => (
        <>
          {r.nama}
          <span className="mt-1 block font-normal tabular-nums text-slate-600 dark:text-slate-300">
            {r.no_telepon}
          </span>
        </>
      ),
    },
    {
      key: 'nama_layanan',
      label: 'Permintaan',
      render: (r) => (
        <div className="min-w-0">
          <p className="font-medium">
            {r.nama_layanan}
            {r.perkiraan_jumlah === null ? null : (
              <span className="whitespace-nowrap"> · {formatKuantitas(r.perkiraan_jumlah, r.satuan)}</span>
            )}
          </p>
          {r.catatan ? (
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{r.catatan}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'created_at',
      label: 'Dikirim',
      render: (r) => {
        const [tanggal, jam] = formatTanggalWaktu(r.created_at).split(', ');
        return (
          <div>
            <p className="whitespace-nowrap">{tanggal}</p>
            {jam ? <p className="mt-1 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">{jam}</p> : null}
          </div>
        );
      },
    },
    ...(status === 'Baru'
      ? [
          {
            key: 'aksi',
            label: 'Aksi',
            align: 'right',
            render: (r) => (
              // Lebar tanggung: tombol ditumpuk sama lebar; selebihnya berjajar
              <div className="inline-flex flex-wrap justify-end gap-2 @min-[600px]:@max-3xl:w-32 @min-[600px]:@max-3xl:flex-col @min-[600px]:@max-3xl:gap-1.5">
                <button
                  type="button"
                  onClick={() => setProsesTarget(r)}
                  className="tombol tombol-utama min-h-10 whitespace-nowrap px-3 py-1.5 text-xs font-semibold"
                >
                  Jadikan Pesanan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTolakError('');
                    setTolakTarget(r);
                  }}
                  className="tombol tombol-bahaya min-h-10 whitespace-nowrap px-3 py-1.5 text-xs font-semibold"
                >
                  Tolak
                </button>
              </div>
            ),
          },
        ]
      : []),
    ...(status === 'Diproses'
      ? [
          {
            key: 'kode_pesanan',
            label: 'Pesanan',
            render: (r) => (
              <Link href={`/pesanan/${r.id_pesanan}`} className="font-semibold text-cyan-700 underline dark:text-cyan-300">
                {r.kode_pesanan}
              </Link>
            ),
          },
        ]
      : []),
  ];

  return (
    <AppShell
      title="Permintaan Pelanggan"
      subtitle="Timbang cucian, lalu jadikan permintaan dari beranda sebagai pesanan"
    >
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Saring status permintaan">
        {TAB_STATUS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            onClick={() => {
              if (s === status) return;
              setLoading(true);
              setRows([]);
              setStatus(s);
            }}
            className={`tombol min-h-11 px-4 py-2 text-sm font-semibold ${status === s ? 'tombol-utama' : 'tombol-kaca'}`}
          >
            {s}
          </button>
        ))}
      </div>

      {hasilProses ? (
        <p role="status" className="mb-4 rounded-xl border border-emerald-400/50 bg-emerald-100/80 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-950/60 dark:text-emerald-200">
          Pesanan <strong>{hasilProses.kode_pesanan}</strong> dibuat. Berikan kode ini ke pelanggan
          untuk melacak cuciannya.{' '}
          <Link href={`/pesanan/${hasilProses.id_pesanan}`} className="font-semibold text-cyan-800 underline dark:text-cyan-200">
            Buka pesanan
          </Link>
        </p>
      ) : null}

      {errorBanner ? (
        <div role="alert" className="mb-4 rounded-xl border border-red-400/50 bg-red-100/80 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200">
          {errorBanner}
        </div>
      ) : null}

      <Tabel
        key={status}
        longgar
        caption="Daftar permintaan pelanggan"
        columns={columns}
        rows={rows}
        rowKey="id_permintaan"
        loading={loading}
        emptyMessage={`Tidak ada permintaan berstatus ${status}.`}
      />

      {prosesTarget ? (
        <DialogProses
          key={prosesTarget.id_permintaan}
          target={prosesTarget}
          onClose={() => setProsesTarget(null)}
          onSaved={(hasil) => {
            setProsesTarget(null);
            setHasilProses(hasil);
            toast.success(`Pesanan ${hasil.kode_pesanan} dibuat`);
            muatUlang();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(tolakTarget)}
        title="Tolak Permintaan?"
        description={tolakTarget ? `Permintaan dari ${tolakTarget.nama} (${tolakTarget.no_telepon}) akan ditolak.` : ''}
        confirmLabel="Ya, Tolak"
        destructive
        errorMessage={tolakError}
        loading={menolak}
        onConfirm={handleTolak}
        onCancel={() => setTolakTarget(null)}
      />
    </AppShell>
  );
}
