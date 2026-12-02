import Link from 'next/link';
import { LiquidButton } from '@/components/ui/liquid-glass-button';

const TUJUAN = [
  {
    judul: 'Data pelanggan dan layanan',
    jawaban: 'Pelanggan ditemukan lewat nama atau telepon; layanan dan harga dikelola di satu tempat.',
  },
  {
    judul: 'Pesanan dan hitung otomatis',
    jawaban: 'Pesanan dicatat terstruktur dan total dihitung sendiri dari berat dan harga.',
  },
  {
    judul: 'Status dan riwayat',
    jawaban: 'Setiap perubahan status tercatat beserta waktunya.',
  },
  {
    judul: 'Pembayaran bertahap',
    jawaban: 'Uang muka dan pelunasan tercatat, sisa tagihan selalu terlihat.',
  },
  {
    judul: 'Laporan transaksi dan pendapatan',
    jawaban: 'Pendapatan per hari, minggu, bulan, atau rentang tanggal.',
  },
];

const LANGKAH = ['Daftarkan pelanggan', 'Buat pesanan', 'Naikkan status', 'Catat pembayaran', 'Lihat laporan'];

const URUTAN = [
  ['Cuci Setrika & Express', 'Diterima → Dicuci → Dikeringkan → Disetrika → Selesai → Diambil'],
  ['Cuci Kering', 'Diterima → Dicuci → Dikeringkan → Selesai → Diambil'],
  ['Setrika Saja', 'Diterima → Disetrika → Selesai → Diambil'],
];

const PERAN = [
  {
    nama: 'Petugas',
    tugas: 'Mencari dan mendaftarkan pelanggan, menerima permintaan, membuat pesanan, menaikkan status, dan mencatat pembayaran.',
    tautan: ['/permintaan', 'Buka Permintaan'],
  },
  {
    nama: 'Admin',
    tugas: 'Semua tugas Petugas, ditambah mengelola layanan dan harga, mengubah atau menghapus pelanggan, laporan, dan pengguna.',
    tautan: ['/laporan', 'Buka Laporan'],
  },
];

export function InfoSistem() {
  return (
    <>
      <section id="tujuan" className="border-t border-slate-900/10 px-4 py-8 dark:border-white/10 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Yang Diselesaikan Sistem Ini
          </h2>
          <ul className="glass-panel mt-4 grid gap-x-8 gap-y-4 rounded-2xl p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
            {TUJUAN.map((t) => (
              <li key={t.judul}>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.judul}</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.jawaban}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="alur" className="border-t border-slate-900/10 px-4 py-8 dark:border-white/10 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">Alur Kerja</h2>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Pesanan harus lunas sebelum cucian diambil.</p>
          </div>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {LANGKAH.map((langkah, i) => (
              <li key={langkah} className="glass-card rounded-2xl p-4">
                <span className="text-xs font-bold text-[#235DDF] dark:text-[#A5F3FC]">Langkah {i + 1}</span>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{langkah}</p>
              </li>
            ))}
          </ol>
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            {URUTAN.map(([layanan, urutan]) => (
              <div key={layanan} className="glass-card rounded-xl p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">{layanan}</p>
                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">{urutan}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="peran" className="border-t border-slate-900/10 px-4 py-8 dark:border-white/10 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">Untuk Siapa</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {PERAN.map((p) => (
              <article key={p.nama} className="glass-panel flex flex-col items-start rounded-3xl p-5 sm:p-6">
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">{p.nama}</h3>
                <p className="mt-1.5 flex-1 text-sm text-slate-600 dark:text-slate-300">{p.tugas}</p>
                <LiquidButton asChild variant="primary" size="lg" className="mt-4 min-h-11 font-bold">
                  <Link href={p.tautan[0]}>{p.tautan[1]}</Link>
                </LiquidButton>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
