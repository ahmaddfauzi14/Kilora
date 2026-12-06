'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { KiloraLogo } from '@/components/KiloraLogo';
import { ThemeToggleButton } from '@/components/ThemeProvider';
import { LiquidButton } from '@/components/ui/liquid-glass-button';
import { useSudahDigulir } from '@/components/useSudahDigulir';

const TAUTAN_NAV = [
  { href: '/#estimasi', localHref: '#estimasi', label: 'Estimasi' },
  { href: '/#pesan', localHref: '#pesan', label: 'Pesan' },
  { href: '/#lacak', localHref: '#lacak', label: 'Lacak' },
  { href: '/tentang', label: 'Tentang', isRoute: true },
];

const TAUTAN_FOOTER_CEPAT = [
  { href: '/', localHref: '#beranda', label: 'Beranda' },
  { href: '/#estimasi', localHref: '#estimasi', label: 'Estimasi Biaya' },
  { href: '/#pesan', localHref: '#pesan', label: 'Kirim Permintaan' },
  { href: '/#lacak', localHref: '#lacak', label: 'Lacak Pesanan' },
];

const TAUTAN_FOOTER_TENTANG = [
  { href: '/tentang', label: 'Tentang Kilora', isRoute: true },
  { href: '/tentang#peran', label: 'Peran Pengguna', isRoute: true },
  { href: '/tentang#alur', label: 'Alur Kerja', isRoute: true },
  { href: '/tentang#standar', label: 'Standar Sistem', isRoute: true },
];

const FOOTER_LINK_CLASS =
  'inline-flex min-h-7 items-center rounded text-sm font-semibold text-slate-700 transition-colors hover:text-[#235DDF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#235DDF] dark:text-slate-200 dark:hover:text-[#A5F3FC] dark:focus-visible:outline-[#A5F3FC]';

function FooterNavItem({ href, label, isRoute }) {
  return (
    <li>
      {isRoute ? (
        <Link href={href} className={FOOTER_LINK_CLASS}>
          {label}
        </Link>
      ) : (
        <a href={href} className={FOOTER_LINK_CLASS}>
          {label}
        </a>
      )}
    </li>
  );
}

/**
 * Header kaca mengapung dan indikator progres gulir untuk halaman publik.
 */
export function PublicHeader() {
  const { user } = useAuth();
  const pathname = usePathname();
  const digulir = useSudahDigulir();
  const progressBarRef = useRef(null);
  const diBeranda = pathname === '/';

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

    onFallbackScroll();
    window.addEventListener('scroll', onFallbackScroll, { passive: true });
    return () => window.removeEventListener('scroll', onFallbackScroll);
  }, [pathname]);

  const primaryCtaHref = user ? '/dashboard' : '/login';
  const primaryCtaLabel = user ? 'Buka Dashboard' : 'Masuk ke Sistem';
  const primaryCtaPendek = user ? 'Dashboard' : 'Masuk';

  return (
    <>
      <div ref={progressBarRef} className="scroll-progress-bar" aria-hidden="true" />

      <header className="nav-apung nav-apung-tengah fixed inset-x-0 top-0 z-40" data-apung={digulir}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-4 sm:gap-4 sm:px-6">
          <Link href="/" className="flex items-center">
            <KiloraLogo size={38} hideSubtitleOnMobile />
          </Link>

          <nav
            aria-label="Navigasi beranda"
            className="hidden items-center gap-6 text-sm font-semibold text-slate-700 dark:text-slate-300 md:flex"
          >
            {TAUTAN_NAV.map((item) => {
              if (item.isRoute) {
                const aktif = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={aktif ? 'page' : undefined}
                    className={`transition-colors hover:text-cyan-700 dark:hover:text-cyan-300 ${
                      aktif ? 'text-[#235DDF] dark:text-[#A5F3FC]' : ''
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              }
              return diBeranda ? (
                <a
                  key={item.href}
                  href={item.localHref}
                  className="transition-colors hover:text-cyan-700 dark:hover:text-cyan-300"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className="transition-colors hover:text-cyan-700 dark:hover:text-cyan-300"
                >
                  {item.label}
                </Link>
              );
            })}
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
    </>
  );
}

/**
 * Footer terstruktur untuk halaman publik Kilora Laundry.
 */
export function PublicFooter() {
  const { user } = useAuth();
  const pathname = usePathname();
  const diBeranda = pathname === '/';

  const primaryCtaHref = user ? '/dashboard' : '/login';
  const primaryCtaLabel = user ? 'Buka Dashboard' : 'Masuk ke Sistem';

  return (
    <footer className="glass-nav relative z-[2] border-t border-slate-900/10 border-b-0 dark:border-white/10">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          {/* Identitas & deskripsi singkat Kilora */}
          <div className="max-w-md">
            <Link
              href="/"
              className="inline-flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#235DDF] dark:focus-visible:outline-[#A5F3FC]"
            >
              <Image
                src="/kilora-icon.png"
                alt=""
                width={36}
                height={36}
                className="h-9 w-9 shrink-0 rounded-xl object-contain drop-shadow-[0_4px_10px_rgba(35,93,223,0.3)]"
              />
              <span className="text-base font-extrabold tracking-[0.24em] text-slate-900 dark:text-white">
                KILORA
              </span>
            </Link>

            <p className="mt-4 text-sm font-bold text-slate-900 dark:text-white">
              Sistem Manajemen Laundry Kilora
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
              Ruang operasional kasir dan pelanggan untuk laundry kiloan maupun satuan, dilengkapi estimasi biaya, permintaan online, dan pelacakan status cucian.
            </p>
          </div>

          {/* Dua kolom tautan navigasi */}
          <div className="grid grid-cols-2 gap-10 sm:gap-16">
            <nav aria-label="Tautan cepat">
              <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                Tautan Cepat
              </h2>
              <ul className="mt-3 space-y-1.5">
                {TAUTAN_FOOTER_CEPAT.map((item) => (
                  <FooterNavItem
                    key={item.href}
                    href={diBeranda ? item.localHref : item.href}
                    label={item.label}
                    isRoute={!diBeranda}
                  />
                ))}
                <FooterNavItem href={primaryCtaHref} label={primaryCtaLabel} isRoute />
              </ul>
            </nav>

            <nav aria-label="Tentang Kilora">
              <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                Tentang
              </h2>
              <ul className="mt-3 space-y-1.5">
                {TAUTAN_FOOTER_TENTANG.map((item) => (
                  <FooterNavItem key={item.href} {...item} />
                ))}
              </ul>
            </nav>
          </div>
        </div>

        <hr className="my-8 border-slate-900/10 dark:border-white/10" />

        {/* Baris hak cipta & tautan repositori */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>© 2026 Kilora Laundry. Seluruh hak cipta dilindungi.</span>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">Proyek Akhir Kelompok 8</span>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">|</span>
              <span>Zona Waktu WITA (Asia/Makassar)</span>
            </p>
            <p className="text-slate-500 dark:text-slate-400">
              Seluruh catatan transaksi, riwayat status, dan pembayaran bertahap dikelola secara terintegrasi untuk layanan kiloan maupun satuan.
            </p>
          </div>

          <a
            href="https://github.com/ahmaddfauzi14/Kilora"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Repositori GitHub Kilora Laundry"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-900/12 bg-slate-900/5 text-slate-700 transition-colors hover:border-[#235DDF]/40 hover:bg-[#235DDF]/10 hover:text-[#235DDF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#235DDF] dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:border-[#A5F3FC]/40 dark:hover:bg-white/10 dark:hover:text-white dark:focus-visible:outline-[#A5F3FC]"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
              />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
