'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { batasLayanan } from '@/components/beranda/EstimasiBiaya';
import { LiquidButton } from '@/components/ui/liquid-glass-button';

const KELAS_INPUT = 'field-input glass-input mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100';
const KELAS_LABEL = 'block text-sm font-semibold text-slate-800 dark:text-slate-200';

export function FormPermintaan({ daftar, pilihan, onUbah }) {
  const [nama, setNama] = useState('');
  const [telepon, setTelepon] = useState('');
  const [catatan, setCatatan] = useState('');
  const [mengirim, setMengirim] = useState(false);
  const [error, setError] = useState('');
  const [terkirim, setTerkirim] = useState(false);

  const layanan = daftar.find((l) => l.id_layanan === pilihan.id_layanan);
  const batas = batasLayanan(layanan);

  async function handleSubmit(e) {
    e.preventDefault();
    setMengirim(true);
    setError('');
    setTerkirim(false);
    try {
      await apiClient.post('/api/publik/permintaan', {
        nama,
        no_telepon: telepon.replace(/[\s-]/g, ''),
        id_layanan: pilihan.id_layanan,
        perkiraan_jumlah: pilihan.jumlah === '' ? null : pilihan.jumlah,
        catatan,
      });
      setTerkirim(true);
      setCatatan('');
    } catch (err) {
      setError(err.message);
    } finally {
      setMengirim(false);
    }
  }

  return (
    <div id="pesan" className="min-w-0">
      <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
        Pesan Jasa Laundry
      </h2>
      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 sm:text-base">
        Kirim permintaan Anda, lalu bawa cucian ke laundry. Kode pesanan diberikan setelah cucian
        ditimbang.
      </p>

      <form onSubmit={handleSubmit} className="glass-panel mt-4 grid gap-3.5 rounded-3xl p-5 sm:grid-cols-2 sm:p-6">
          <label className={KELAS_LABEL}>
            Nama
            <input required maxLength={100} autoComplete="name" value={nama} onChange={(e) => setNama(e.target.value)} className={KELAS_INPUT} />
          </label>
          <label className={KELAS_LABEL}>
            Nomor telepon
            <input
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0812..."
              value={telepon}
              onChange={(e) => setTelepon(e.target.value)}
              className={KELAS_INPUT}
            />
          </label>
          <label className={KELAS_LABEL}>
            Layanan
            <select
              required
              disabled={daftar.length === 0}
              value={pilihan.id_layanan ?? ''}
              onChange={(e) => {
                const baru = daftar.find((l) => l.id_layanan === Number(e.target.value));
                if (!baru) return;
                onUbah({
                  id_layanan: baru.id_layanan,
                  jumlah: baru.jenis_layanan === layanan?.jenis_layanan ? pilihan.jumlah : baru.jenis_layanan === 'satuan' ? 1 : 5,
                });
              }}
              className={KELAS_INPUT}
            >
              {daftar.length === 0 ? (
                <option value="">Memuat daftar layanan...</option>
              ) : (
                daftar.map((l) => (
                  <option key={l.id_layanan} value={l.id_layanan}>
                    {l.nama_layanan}
                  </option>
                ))
              )}
            </select>
          </label>
          <label className={KELAS_LABEL}>
            Perkiraan {layanan?.jenis_layanan === 'satuan' ? 'jumlah' : 'berat'} ({layanan?.satuan ?? 'kg'}, boleh kosong)
            <input
              type="number"
              inputMode="decimal"
              min={batas.step}
              max={1000}
              step={batas.step}
              value={pilihan.jumlah}
              onChange={(e) => onUbah({ ...pilihan, jumlah: e.target.value === '' ? '' : Number(e.target.value) })}
              className={KELAS_INPUT}
            />
          </label>
          <label className={`${KELAS_LABEL} sm:col-span-2`}>
            Catatan (boleh kosong)
            <textarea rows={3} maxLength={500} placeholder="Contoh: pakaian putih dipisah" value={catatan} onChange={(e) => setCatatan(e.target.value)} className={KELAS_INPUT} />
          </label>

          {error ? (
            <p role="alert" className="rounded-xl border border-red-400/50 bg-red-100/80 px-4 py-3 text-sm text-red-800 sm:col-span-2 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200">
              {error}
            </p>
          ) : null}
          {terkirim ? (
            <p role="status" className="rounded-xl border border-emerald-400/50 bg-emerald-100/80 px-4 py-3 text-sm text-emerald-800 sm:col-span-2 dark:border-emerald-400/40 dark:bg-emerald-950/60 dark:text-emerald-200">
              Permintaan diterima. Bawa cucian ke laundry; kode pesanan diberikan setelah ditimbang.
            </p>
          ) : null}

          <LiquidButton
            type="submit"
            variant="primary"
            size="lg"
            disabled={mengirim || !layanan}
            className="min-h-12 w-full font-bold sm:col-span-2"
          >
            {mengirim ? 'Mengirim...' : 'Kirim Permintaan'}
          </LiquidButton>
      </form>
    </div>
  );
}
