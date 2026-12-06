'use client';

import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { CleanGlassBackdrop } from '@/components/CleanGlassBackdrop';
import { PublicFooter, PublicHeader } from '@/components/landing/PublicChrome';
import { LiquidButton } from '@/components/ui/liquid-glass-button';

const SOROTAN_SISTEM = [
  { nilai: '2 Mode Layanan', keterangan: 'Kiloan (kg desimal) & Satuan (pcs, stel, pasang, buah)' },
  { nilai: '6 Tahap Status', keterangan: 'Dari Diterima hingga Diambil dengan stempel waktu' },
  { nilai: 'Anti-Race Payment', keterangan: 'DP & pelunasan bertahap terkunci FOR UPDATE' },
  { nilai: 'Zona Waktu WITA', keterangan: 'Seluruh transaksi tercatat akurat di Asia/Makassar' },
];

const SOLUSI = [
  {
    judul: 'Data pelanggan dan layanan terpusat',
    deskripsi: 'Pelanggan ditemukan cepat lewat nama atau nomor telepon, sementara daftar layanan kiloan, satuan, dan tarifnya dikelola di satu tempat.',
    ikon: 'users',
  },
  {
    judul: 'Perhitungan otomatis & snapshot harga',
    deskripsi: 'Setiap item pesanan dihitung otomatis dari berat atau jumlah beserta harga layanan saat transaksi dibuat agar histori nominal tetap konsisten.',
    ikon: 'calc',
  },
  {
    judul: 'Pelacakan status dan riwayat berwaktu',
    deskripsi: 'Setiap perubahan tahap pencucian dicatat berurutan lengkap dengan waktu dan petugas yang memproses sehingga status selalu dapat ditelusuri.',
    ikon: 'clock',
  },
  {
    judul: 'Pembayaran bertahap anti-lebih bayar',
    deskripsi: 'Uang muka (DP) dan cicilan pelunasan dicatat terpisah, sisa tagihan langsung terlihat, dan sistem menolak pembayaran yang melebihi sisa tagihan.',
    ikon: 'wallet',
  },
  {
    judul: 'Laporan transaksi dan pendapatan',
    deskripsi: 'Rekapitulasi pendapatan tersedia berdasarkan rentang harian, mingguan, bulanan, maupun periode tanggal kustom untuk evaluasi usaha.',
    ikon: 'chart',
  },
  {
    judul: 'Permintaan online & kode pelacakan',
    deskripsi: 'Pelanggan dapat menghitung perkiraan biaya, mengirim permintaan dari beranda, lalu memantau progres cucian secara mandiri dengan kode pesanan.',
    ikon: 'spark',
  },
];

const LANGKAH_OPERASIONAL = [
  {
    judul: 'Daftarkan pelanggan',
    ringkas: 'Cari data lama atau catat pelanggan baru beserta kontak aktifnya.',
  },
  {
    judul: 'Buat pesanan',
    ringkas: 'Pilih layanan kiloan atau satuan, sistem menghitung total secara otomatis.',
  },
  {
    judul: 'Naikkan status',
    ringkas: 'Perbarui progres sesuai tahapan layanan hingga cucian siap diambil.',
  },
  {
    judul: 'Catat pembayaran',
    ringkas: 'Terima DP atau pelunasan penuh; status diambil hanya terbuka setelah lunas.',
  },
  {
    judul: 'Lihat laporan',
    ringkas: 'Pantau transaksi berjalan dan total pendapatan dalam zona waktu WITA.',
  },
];

const JALUR_LAYANAN = [
  {
    nama: 'Cuci Setrika & Express',
    tahapan: 'Diterima → Dicuci → Dikeringkan → Disetrika → Selesai → Diambil',
  },
  {
    nama: 'Cuci Kering',
    tahapan: 'Diterima → Dicuci → Dikeringkan → Selesai → Diambil',
  },
  {
    nama: 'Setrika Saja',
    tahapan: 'Diterima → Disetrika → Selesai → Diambil',
  },
];

const PERAN_PENGGUNA = [
  {
    peran: 'Pelanggan (Publik)',
    ringkas: 'Akses mandiri tanpa perlu login untuk menghitung biaya dan memantau cucian.',
    poin: [
      'Menghitung estimasi biaya kiloan maupun satuan secara interaktif.',
      'Mengirim permintaan layanan langsung dari halaman beranda.',
      'Melacak progres cucian secara real-time menggunakan kode pesanan.',
    ],
    ctaHref: '/#lacak',
    ctaLabel: 'Lacak Pesanan',
    isRoute: true,
  },
  {
    peran: 'Petugas / Kasir',
    ringkas: 'Menangani operasional harian di meja kasir dengan pencatatan yang tervalidasi.',
    poin: [
      'Menerima permintaan pelanggan dari beranda dan mengonversinya menjadi pesanan.',
      'Mendaftarkan pelanggan serta membuat pesanan kiloan dan satuan.',
      'Menaikkan status pencucian dan mencatat DP maupun pelunasan.',
    ],
    ctaHref: '/permintaan',
    ctaLabel: 'Buka Permintaan',
    isRoute: true,
  },
  {
    peran: 'Admin',
    ringkas: 'Memegang kendali penuh operasional, katalog layanan, laporan, dan akses tim.',
    poin: [
      'Seluruh kewenangan operasional Petugas dalam pengelolaan pesanan.',
      'Mengelola daftar layanan, tarif, serta pembaruan data pelanggan.',
      'Mengakses laporan pendapatan periodik dan mengelola akun pengguna.',
    ],
    ctaHref: '/laporan',
    ctaLabel: 'Buka Laporan',
    isRoute: true,
  },
];

const STANDAR_TEKNIS = [
  {
    judul: 'Integritas Aturan Bisnis di Database',
    isi: 'Validasi urutan status (trg_cek_urutan_status) dan pencegahan pembayaran berlebih (trg_cek_pembayaran dengan penguncian FOR UPDATE) ditegakkan langsung oleh PostgreSQL melalui CHECK constraint, GENERATED ALWAYS column, dan trigger.',
  },
  {
    judul: 'Autentikasi & Jejak Audit Pengguna',
    isi: 'Akses internal dilindungi sesi cookie bertanda tangan HMAC-SHA256 serta hashing kata sandi scrypt, lengkap dengan pencatatan pelaku (dicatat_oleh) pada setiap pembuatan pesanan, perubahan status, dan pembayaran.',
  },
];

function IkonSolusi({ jenis }) {
  const cls = 'h-5 w-5 text-[#235DDF] dark:text-[#A5F3FC]';
  switch (jenis) {
    case 'users':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'calc':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <path d="M8 6h8M8 10h2M12 10h2M16 10h0M8 14h2M12 14h2M16 14h0M8 18h6" />
        </svg>
      );
    case 'clock':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case 'wallet':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20M16 14h2" />
        </svg>
      );
    case 'chart':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M3 3v18h18" />
          <path d="m7 14 4-4 4 3 5-6" />
        </svg>
      );
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
          <path d="M5 18l.8 1.7L7.5 20.5l-1.7.8L5 23l-.8-1.7-1.7-.8 1.7-.8L5 18z" />
        </svg>
      );
  }
}

export function TentangExperience() {
  const { user } = useAuth();
  const primaryCtaHref = user ? '/dashboard' : '/login';
  const primaryCtaLabel = user ? 'Buka Dashboard' : 'Masuk ke Sistem';

  return (
    <div className="relative min-h-dvh text-slate-900 dark:text-slate-100">
      <CleanGlassBackdrop />
      <PublicHeader />

      <main className="relative z-[2] pt-24">
        {/* Hero Tentang Kilora */}
        <section className="px-4 pb-10 pt-6 sm:px-6 sm:pb-12 sm:pt-10">
          <div className="mx-auto max-w-6xl">
            <div className="glass-panel rounded-3xl p-6 sm:p-10">
              <p className="inline-flex items-center rounded-full border border-[#235DDF]/25 bg-[#235DDF]/10 px-3 py-1 text-xs font-bold tracking-wide text-[#235DDF] dark:border-[#A5F3FC]/25 dark:bg-[#A5F3FC]/10 dark:text-[#A5F3FC]">
                Tentang Kilora Laundry
              </p>
              <h1 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-[2.65rem] lg:leading-[1.14]">
                Sistem operasional laundry yang terstruktur, cepat, dan transparan.
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
                Kilora Laundry menyatukan pengalaman pelanggan di beranda dengan kendali operasional kasir dan admin—mulai dari estimasi biaya, pengiriman permintaan online, pemantauan tahapan cuci, hingga pencatatan pembayaran bertahap dan laporan pendapatan.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <LiquidButton asChild size="lg" variant="primary" className="min-h-11 font-bold">
                  <Link href="/#estimasi">Hitung Estimasi Biaya</Link>
                </LiquidButton>
                <LiquidButton asChild size="lg" variant="default" className="min-h-11 font-semibold">
                  <a href="#alur">Lihat Alur Kerja</a>
                </LiquidButton>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {SOROTAN_SISTEM.map((item) => (
                  <div key={item.nilai} className="glass-card rounded-2xl p-4">
                    <p className="text-sm font-extrabold text-[#235DDF] dark:text-[#A5F3FC]">{item.nilai}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{item.keterangan}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Solusi yang diselesaikan sistem */}
        <section id="solusi" className="border-t border-slate-900/10 px-4 py-10 dark:border-white/10 sm:px-6 sm:py-12">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Yang Diselesaikan Sistem Ini
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Dirancang untuk menghilangkan pencatatan manual yang rawan selisih hitungan, status cucian yang tidak jelas, dan tagihan yang terlewat.
              </p>
            </div>

            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SOLUSI.map((item) => (
                <li key={item.judul} className="glass-card rounded-2xl p-5">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#235DDF]/10 dark:bg-[#A5F3FC]/10">
                    <IkonSolusi jenis={item.ikon} />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{item.judul}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.deskripsi}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Alur kerja operasional & jalur status */}
        <section id="alur" className="border-t border-slate-900/10 px-4 py-10 dark:border-white/10 sm:px-6 sm:py-12">
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                  Alur Kerja Operasional
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Lima langkah standar dari penerimaan cucian hingga pelaporan pendapatan.
                </p>
              </div>
              <p className="rounded-full border border-cyan-600/25 bg-cyan-500/10 px-3.5 py-1 text-xs font-bold text-cyan-800 dark:border-cyan-300/25 dark:text-cyan-200">
                Aturan utama: pesanan wajib lunas sebelum cucian diambil
              </p>
            </div>

            <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {LANGKAH_OPERASIONAL.map((langkah, i) => (
                <li key={langkah.judul} className="glass-card rounded-2xl p-4">
                  <span className="text-xs font-bold text-[#235DDF] dark:text-[#A5F3FC]">Langkah {i + 1}</span>
                  <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{langkah.judul}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{langkah.ringkas}</p>
                </li>
              ))}
            </ol>

            <div className="mt-5 grid gap-3 lg:grid-cols-3">
              {JALUR_LAYANAN.map((item) => (
                <div key={item.nama} className="glass-panel rounded-2xl p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
                    {item.nama}
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">{item.tahapan}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Peran pengguna */}
        <section id="peran" className="border-t border-slate-900/10 px-4 py-10 dark:border-white/10 sm:px-6 sm:py-12">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Peran Pengguna
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Setiap peran mendapatkan ruang kerja dan batas akses yang jelas sesuai kebutuhan operasional.
              </p>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              {PERAN_PENGGUNA.map((item) => (
                <article key={item.peran} className="glass-panel flex flex-col items-start rounded-3xl p-6">
                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">{item.peran}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{item.ringkas}</p>
                  <ul className="mt-4 flex-1 space-y-2 text-sm text-slate-700 dark:text-slate-200">
                    {item.poin.map((p) => (
                      <li key={p} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#235DDF] dark:bg-[#A5F3FC]" aria-hidden="true" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                  <LiquidButton asChild variant="primary" size="lg" className="mt-6 min-h-11 font-bold">
                    <Link href={item.ctaHref}>{item.ctaLabel}</Link>
                  </LiquidButton>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Standar teknis & ajakan mulai */}
        <section id="standar" className="border-t border-slate-900/10 px-4 py-10 dark:border-white/10 sm:px-6 sm:py-12">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Standar Sistem & Keamanan Data
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Dibangun sebagai Proyek Akhir Kelompok 8 dengan Next.js, Tailwind CSS, dan PostgreSQL pada zona waktu WITA (Asia/Makassar).
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {STANDAR_TEKNIS.map((item) => (
                <div key={item.judul} className="glass-card rounded-2xl p-6">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.judul}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.isi}</p>
                </div>
              ))}
            </div>

            <div className="glass-panel flex flex-col items-start justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                  Siap menggunakan Kilora Laundry?
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Coba kalkulator estimasi biaya di beranda atau masuk ke portal operasional untuk mengelola pesanan.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <LiquidButton asChild size="lg" variant="default" className="min-h-11 font-semibold">
                  <Link href="/#pesan">Kirim Permintaan</Link>
                </LiquidButton>
                <LiquidButton asChild size="lg" variant="primary" className="min-h-11 font-bold">
                  <Link href={primaryCtaHref}>{primaryCtaLabel}</Link>
                </LiquidButton>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
