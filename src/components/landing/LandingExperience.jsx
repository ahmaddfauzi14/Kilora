'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { CleanGlassBackdrop } from '@/components/CleanGlassBackdrop';
import { EstimasiBiaya } from '@/components/beranda/EstimasiBiaya';
import { FormPermintaan } from '@/components/beranda/FormPermintaan';
import { InfoSistem } from '@/components/beranda/InfoSistem';
import { LacakPesanan } from '@/components/beranda/LacakPesanan';
import { Maskot } from '@/components/beranda/Maskot';
import { apiClient } from '@/lib/api-client';
import { KiloraLogo } from '@/components/KiloraLogo';
import { ThemeToggleButton } from '@/components/ThemeProvider';
import { LiquidButton } from '@/components/ui/liquid-glass-button';
import { useSudahDigulir } from '@/components/useSudahDigulir';

const TAUTAN_NAV = [
  ['#estimasi', 'Estimasi'],
  ['#pesan', 'Pesan'],
  ['#lacak', 'Lacak'],
  ['#alur', 'Alur Kerja'],
];

export function LandingExperience() {
  const { user } = useAuth();
  const digulir = useSudahDigulir();
  const progressBarRef = useRef(null);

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

  // Fallback JS indikator scroll bila browser tidak mendukung animation-timeline: scroll()
  useEffect(() => {
    const supportsCssScrollTimeline =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline', 'scroll()');

    if (supportsCssScrollTimeline) return undefined;

    const onFallbackScroll = () => {
      if (!progressBarRef.current) return;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const pct = scrollable > 0 ? window.scrollY / scrollable : 0;
      progressBarRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, pct))})`;
    };

    window.addEventListener('scroll', onFallbackScroll, { passive: true });
    return () => window.removeEventListener('scroll', onFallbackScroll);
  }, []);

  const primaryCtaHref = user ? '/dashboard' : '/login';
  const primaryCtaLabel = user ? 'Buka Dashboard' : 'Masuk ke Sistem';
  const primaryCtaPendek = user ? 'Dashboard' : 'Masuk';

  return (
    <div className="relative min-h-dvh text-slate-900 dark:text-slate-100">
      <CleanGlassBackdrop />

      {/* Indikator progres scroll native CSS + fallback JS */}
      <div ref={progressBarRef} className="scroll-progress-bar" aria-hidden="true" />

      {/* Navbar kaca: rata di puncak halaman, melayang setelah digulir */}
      <header className="nav-apung nav-apung-tengah fixed inset-x-0 top-0 z-40" data-apung={digulir}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-4 sm:gap-4 sm:px-6">
          <Link href="/" className="flex items-center">
            <KiloraLogo size={38} hideSubtitleOnMobile />
          </Link>

          <nav aria-label="Navigasi beranda" className="hidden items-center gap-6 text-sm font-semibold text-slate-700 dark:text-slate-300 md:flex">
            {TAUTAN_NAV.map(([href, label]) => (
              <a key={href} href={href} className="transition-colors hover:text-cyan-700 dark:hover:text-cyan-300">
                {label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggleButton size="sm" className="min-h-10 font-semibold" />
            <LiquidButton
              asChild
              size="default"
              variant="primary"
              className="min-h-10 text-xs font-bold sm:text-sm"
            >
              <Link href={primaryCtaHref}>
                <span className="sm:hidden">{primaryCtaPendek}</span>
                <span className="hidden sm:inline">{primaryCtaLabel}</span>
              </Link>
            </LiquidButton>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section
        id="beranda"
        aria-label="Beranda Kilora Laundry"
        className="relative z-[2] px-4 pb-8 pt-24 sm:px-6 sm:pb-10"
      >
        <div className="mx-auto max-w-6xl">
          <div className="grid items-center gap-8 py-4 sm:py-8 md:grid-cols-[1.1fr_1fr]">
            <div className="text-center md:text-left">
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
                Laundry bersih, status mudah dilacak
              </h1>
              <p className="mx-auto mt-3 max-w-xl md:mx-0 text-sm font-medium text-slate-700 dark:text-slate-300 sm:text-base">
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

        {/* Pesan & Lacak berdampingan di desktop agar ruang horizontal & vertikal lebih efisien */}
        <section className="border-t border-slate-900/10 px-4 py-8 dark:border-white/10 sm:px-6 sm:py-10">
          <div className="mx-auto grid max-w-6xl items-start gap-6 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <FormPermintaan daftar={daftarLayanan} pilihan={pilihan} onUbah={setPilihan} />
            </div>
            <div className="min-w-0 lg:col-span-5">
              <LacakPesanan />
            </div>
          </div>
        </section>

        <InfoSistem />
      </div>

      <footer className="glass-nav relative z-[2] border-t border-slate-900/10 border-b-0 px-4 py-6 text-center text-xs font-medium text-slate-600 dark:border-white/10 dark:text-slate-400">
        Kilora Laundry · Proyek Akhir Kelompok 8 · Zona Waktu WITA (Asia/Makassar)
      </footer>
    </div>
  );
}
