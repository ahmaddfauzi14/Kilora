'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { CleanGlassBackdrop } from '@/components/CleanGlassBackdrop';
import { KiloraLogo } from '@/components/KiloraLogo';
import { ThemeToggleButton } from '@/components/ThemeProvider';
import { LiquidButton } from '@/components/ui/liquid-glass-button';

const NAV_OPERASIONAL = [
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/pesanan', label: 'Pesanan', icon: 'orders' },
  { href: '/pesanan/baru', label: 'Buat Pesanan', icon: 'plus' },
  { href: '/permintaan', label: 'Permintaan', icon: 'orders' },
  { href: '/pelanggan', label: 'Pelanggan', icon: 'users' },
  { href: '/pembayaran', label: 'Pembayaran', icon: 'cash' },
];

const NAV_ADMIN = [
  { href: '/layanan', label: 'Layanan & Harga', icon: 'tag' },
  { href: '/laporan', label: 'Laporan Pendapatan', icon: 'chart' },
  { href: '/pengguna', label: 'Pengguna', icon: 'shield' },
];

function NavIcon({ name }) {
  switch (name) {
    case 'dashboard':
      return (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case 'orders':
      return (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
          <rect x="9" y="3" width="6" height="4" rx="1" />
          <path d="M9 12h6M9 16h4" />
        </svg>
      );
    case 'plus':
      return (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
    case 'users':
      return (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'cash':
      return (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M6 12h.01M18 12h.01" />
        </svg>
      );
    case 'tag':
      return (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 2H2v10l9.29 9.29a1 1 0 0 0 1.42 0l7.58-7.58a1 1 0 0 0 0-1.42L12 2Z" />
          <circle cx="7.5" cy="7.5" r="1.5" fill="currentColor" />
        </svg>
      );
    case 'chart':
      return (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M3 3v18h18" />
          <path d="m7 14 4-4 4 3 5-6" />
        </svg>
      );
    default:
      return (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
        </svg>
      );
  }
}

function isLinkActive(pathname, href) {
  if (href === '/dashboard') return pathname === '/dashboard';
  if (href === '/pesanan') {
    return pathname === '/pesanan' || (pathname.startsWith('/pesanan/') && pathname !== '/pesanan/baru');
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavContent({ pathname, isAdmin, onNavigate }) {
  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <div>
        <Link
          href="/"
          onClick={onNavigate}
          className="mb-6 flex items-center rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-900/5 dark:hover:bg-white/10"
        >
          <KiloraLogo size={40} />
        </Link>

        <nav aria-label="Navigasi utama" className="space-y-5">
          <div>
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Operasional Kasir
            </p>
            <ul className="space-y-1">
              {NAV_OPERASIONAL.map((item) => {
                const active = isLinkActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#2C62D8]/12 text-[#1d4ed8] dark:bg-white/10 dark:text-white'
                          : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
                      }`}
                    >
                      <NavIcon name={item.icon} />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Area Admin
            </p>
            <ul className="space-y-1">
              {NAV_ADMIN.map((item) => {
                const active = isLinkActive(pathname, item.href);
                if (!isAdmin) {
                  return (
                    <li key={item.href}>
                      <span
                        title="Khusus Admin"
                        className="flex min-h-11 cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-400 dark:text-slate-500"
                      >
                        <NavIcon name={item.icon} />
                        <span>{item.label}</span>
                      </span>
                    </li>
                  );
                }
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#2C62D8]/12 text-[#1d4ed8] dark:bg-white/10 dark:text-white'
                          : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
                      }`}
                    >
                      <NavIcon name={item.icon} />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
      </div>

      <Link
        href="/"
        onClick={onNavigate}
        className="flex min-h-10 items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10"
      >
        <span>Lihat Beranda</span>
        <span aria-hidden="true">↗</span>
      </Link>
    </div>
  );
}

export function AppShell({ title, subtitle, actions, children }) {
  const pathname = usePathname();
  const { user, loading, isAdmin, logout } = useAuth();
  const drawerRef = useRef(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  if (pathname === '/login' || pathname === '/') {
    return <main className="min-h-dvh">{children}</main>;
  }

  if (loading || !user) {
    return (
      <div className="relative flex min-h-dvh items-center justify-center p-6">
        <CleanGlassBackdrop />
        <div className="glass-panel relative z-10 flex items-center gap-3 rounded-2xl px-6 py-4 text-sm font-medium text-slate-900 dark:text-slate-100">
          <progress aria-label="Memeriksa sesi" className="loading-spinner" />
          <span>Memeriksa sesi pengguna...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-dvh overflow-hidden text-slate-900 dark:text-slate-100">
      <CleanGlassBackdrop />
      {/* Panel kiri: sidebar melayang, tampil mulai lebar tablet */}
      <aside className="vt-sidebar z-10 my-2 ml-3 hidden w-60 shrink-0 md:block lg:w-64">
        <div className="glass-panel h-full rounded-3xl p-3">
          <div className="h-full overflow-y-auto p-1">
            <NavContent pathname={pathname} isAdmin={isAdmin} />
          </div>
        </div>
      </aside>

      {/* Drawer navigasi tablet/mobile memakai native modal <dialog> */}
      <dialog
        ref={drawerRef}
        aria-label="Menu navigasi"
        closedby="any"
        onClose={() => setDrawerOpen(false)}
        className="drawer-nav glass-panel m-2 h-[calc(100dvh-1rem)] max-h-none w-[min(19rem,84dvw)] max-w-none rounded-3xl p-4 text-slate-900 flex-col shadow-2xl open:flex dark:text-slate-100"
      >
        <div className="mb-3 flex items-center justify-end">
          <LiquidButton
            type="button"
            size="sm"
            variant="default"
            autoFocus
            onClick={() => setDrawerOpen(false)}
            aria-label="Tutup menu"
            className="min-h-11 font-semibold"
          >
            Tutup
          </LiquidButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-1">
          <NavContent
            pathname={pathname}
            isAdmin={isAdmin}
            onNavigate={() => setDrawerOpen(false)}
          />
        </div>
      </dialog>

      {/* Panel kanan: satu panel kaca penuh berisi judul dan isi; hanya isinya yang digulir */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col p-2 md:px-3">
        <div className="vt-panel glass-panel flex min-h-0 flex-1 flex-col rounded-3xl">
          <header className="vt-header @container shrink-0 border-b border-slate-900/10 dark:border-white/10">
            {/* Panel sempit: judul + tema/keluar di atas, aksi halaman di baris bawah */}
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-2 gap-y-2 px-3 py-3 @md:gap-x-3 sm:px-5 [@media(max-height:500px)]:py-2">
              <div className="order-1 flex min-w-0 flex-1 basis-0 items-center gap-2 @md:gap-3">
                <LiquidButton
                  type="button"
                  size="sm"
                  variant="default"
                  onClick={() => setDrawerOpen(true)}
                  aria-expanded={drawerOpen}
                  aria-label="Buka menu navigasi"
                  className="size-11 shrink-0 p-0 md:hidden"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M4 7h16M4 12h16M4 17h16" />
                  </svg>
                </LiquidButton>
                <div className="min-w-0">
                  <h1 className="text-base font-bold leading-tight tracking-tight text-slate-900 dark:text-white @md:text-lg @2xl:text-xl">
                    {title}
                  </h1>
                  {subtitle ? (
                    <p className="line-clamp-2 text-sm text-slate-500 dark:text-slate-400 @max-md:hidden [@media(max-height:500px)]:hidden">
                      {subtitle}
                    </p>
                  ) : null}
                </div>
              </div>

              {actions ? (
                <div className="order-3 flex w-full flex-wrap justify-end gap-2 *:justify-center *:text-center @max-md:*:flex-1 @3xl:order-2 @3xl:w-auto">
                  {actions}
                </div>
              ) : null}

              <div className="order-2 flex shrink-0 items-center gap-2 @3xl:order-3">
                <ThemeToggleButton size="sm" className="min-h-11" />
                <div className="hidden text-right leading-tight @4xl:block">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{user.nama_lengkap}</p>
                  <p className="text-xs capitalize text-slate-500 dark:text-slate-400">{user.role}</p>
                </div>
                <LiquidButton type="button" size="sm" variant="default" onClick={logout} className="min-h-11 px-2.5 @md:px-4">
                  Keluar
                </LiquidButton>
              </div>
            </div>
          </header>

          <main className="vt-konten min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-b-3xl">
            {/* @container: susunan isi mengikuti lebar panel, bukan lebar layar */}
            <div className="@container mx-auto w-full max-w-7xl p-3 sm:p-5">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
