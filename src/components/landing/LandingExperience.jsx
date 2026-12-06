'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CleanGlassBackdrop } from '@/components/CleanGlassBackdrop';
import { EstimasiBiaya } from '@/components/beranda/EstimasiBiaya';
import { FormPermintaan } from '@/components/beranda/FormPermintaan';
import { LacakPesanan } from '@/components/beranda/LacakPesanan';
import { Maskot } from '@/components/beranda/Maskot';
import { PublicFooter, PublicHeader } from '@/components/landing/PublicChrome';
import { LiquidButton } from '@/components/ui/liquid-glass-button';
import { apiClient } from '@/lib/api-client';

export function LandingExperience() {
  // Layanan aktif untuk estimasi biaya dan form permintaan
  const [daftarLayanan, setDaftarLayanan] = useState([]);
  const [memuatLayanan, setMemuatLayanan] = useState(true);
  const [errorLayanan, setErrorLayanan] = useState('');
  const [pilihan, setPilihan] = useState({ id_layanan: null, jumlah: 5 });

  useEffect(() => {
    let batal = false;
    apiClient
      .get('/api/publik/layanan')
      .then((rows) => {
        if (batal) return;
        setDaftarLayanan(rows);
        const awal = rows.find((l) => l.nama_layanan === 'Cuci Setrika') ?? rows[0];
        if (awal) {
          setPilihan({ id_layanan: awal.id_layanan, jumlah: awal.jenis_layanan === 'satuan' ? 1 : 5 });
        }
      })
      .catch((err) => !batal && setErrorLayanan(err.message))
      .finally(() => !batal && setMemuatLayanan(false));
    return () => {
      batal = true;
    };
  }, []);

  const keForm = () => document.getElementById('pesan')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div className="relative min-h-dvh text-slate-900 dark:text-slate-100">
      <CleanGlassBackdrop />
      <PublicHeader />

      <main>
        {/* Hero */}
        <section
          id="beranda"
          aria-label="Beranda Kilora Laundry"
          className="relative z-[2] px-4 pb-6 pt-22 sm:px-6 sm:pb-8 sm:pt-24"
        >
          <div className="mx-auto max-w-6xl">
            <div className="grid items-center gap-7 py-3 sm:py-5 md:grid-cols-[1fr_1.15fr]">
              <div className="text-center md:text-left">
                <h1 className="text-[clamp(1.75rem,1.25rem+2.3vw,2.75rem)] font-extrabold leading-[1.12] tracking-tight text-slate-900 dark:text-white">
                  Laundry bersih, status mudah dilacak
                </h1>
                <p className="mx-auto mt-3 max-w-xl text-sm font-medium text-slate-700 dark:text-slate-300 sm:text-base md:mx-0">
                  Hitung perkiraan biaya, kirim permintaan, lalu pantau cucian Anda dengan kode pesanan.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3 md:justify-start">
                  <LiquidButton asChild size="lg" variant="primary" className="min-h-11 font-bold">
                    <a href="#pesan" data-kilo="pesan">Pesan Sekarang</a>
                  </LiquidButton>
                  <LiquidButton asChild size="lg" variant="default" className="min-h-11 font-semibold">
                    <a href="#estimasi" data-kilo="estimasi">Hitung Estimasi</a>
                  </LiquidButton>
                </div>
              </div>
              <Maskot />
            </div>
          </div>
        </section>

        <div className="relative z-20">
          <EstimasiBiaya
            daftar={daftarLayanan}
            memuat={memuatLayanan}
            error={errorLayanan}
            pilihan={pilihan}
            onUbah={setPilihan}
            onPakai={keForm}
          />

          <section className="border-t border-slate-900/10 px-4 py-8 dark:border-white/10 sm:px-6 sm:py-9">
            <div className="mx-auto max-w-6xl">
              <FormPermintaan daftar={daftarLayanan} pilihan={pilihan} onUbah={setPilihan} />
            </div>
          </section>

          <section className="border-t border-slate-900/10 px-4 py-8 dark:border-white/10 sm:px-6 sm:py-9">
            <div className="mx-auto max-w-6xl">
              <LacakPesanan />
            </div>
          </section>

          <section className="border-t border-slate-900/10 px-4 py-8 dark:border-white/10 sm:px-6 sm:py-9">
            <div className="mx-auto max-w-6xl">
              <div className="glass-panel flex flex-col items-start justify-between gap-4 rounded-3xl p-5 sm:flex-row sm:items-center sm:p-7">
                <div className="max-w-2xl">
                  <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                    Mengenal Sistem Kilora Lebih Dekat
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                    Pelajari alur tahapan layanan, pembagian peran Pelanggan, Petugas, dan Admin, serta standar keamanan data kami.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <LiquidButton asChild size="lg" variant="default" className="min-h-11 font-semibold">
                    <Link href="/tentang#alur">Lihat Alur Kerja</Link>
                  </LiquidButton>
                  <LiquidButton asChild size="lg" variant="primary" className="min-h-11 font-bold">
                    <Link href="/tentang">Tentang Kilora</Link>
                  </LiquidButton>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
