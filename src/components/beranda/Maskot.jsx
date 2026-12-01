'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { buatLetupan, KataMelayang } from '@/components/beranda/KataMelayang';
import { LiquidButton } from '@/components/ui/liquid-glass-button';

const KiloCanvas = dynamic(() => import('@/components/beranda/KiloCanvas'), {
  ssr: false,
  loading: () => <div className="h-80 w-full sm:h-96" />,
});

const SAPAAN_AWAL = 'Haiii, aku Kilo! Elus kepalaku, dong~';

// Bergantian selama tidak ada kejadian
const TIPS = [
  'Geser timbangan di bawah, yuk. Biayanya langsung kelihatan!',
  'Sudah pesan? Intip cucianmu pakai kode pesanan, ya~',
  'Colek kepala, perut, atau tanganku, hihi!',
  'Ketuk aku dua kali, nanti aku salto!',
  'Usap kepalaku atau tekan yang lama, nyaman deh~',
  'Ketuk aku lima kali cepat-cepat... ada kejutan!',
  'Tulisan di sekitarku juga bisa dipencet, lho!',
  'Pecahkan gelembung sabunnya, yuk!',
];

const UCAPAN = {
  lambai: 'Haiii! Senang ketemu kamu~',
  tos: 'Tos dulu! Yeay~',
  lompat: 'Hup, hup! Semangat~',
  joget: 'Lalala~ joget bareng, yuk!',
  putar: 'Wiii, muter-muter!',
  geli: 'Hihi, geli~ lagi, dong!',
  busa: 'Eeh, jambul busaku jangan diacak~',
  pusing: 'Aduuh, kepalaku muter-muter...',
  tidur: 'Zzz... mimpi busa...',
  bangun: 'Eh! Aku cuma merem sebentar, kok~',
  pesan: 'Yeay! Isi formulirnya, aku tunggu cucianmu~',
  estimasi: 'Di bawah sana! Geser timbangannya, ya~',
  salto: 'Hiyaa! Lihat saltoku!',
  terbang: 'Aku terbaaang~',
  tepuk: 'Prok prok! Hebat!',
  cium: 'Muach! Sayang pelanggan~',
  mandi: 'Mandi busa! Byur byur~',
  elus: 'Hmm~ nyaman banget...',
  pesta: 'PESTA BUSA! Kamu hebat!',
};

const TOMBOL = [
  ['lambai', 'Lambai'],
  ['lompat', 'Lompat'],
  ['joget', 'Joget'],
  ['salto', 'Salto'],
  ['terbang', 'Terbang'],
  ['tepuk', 'Tepuk'],
  ['cium', 'Cium'],
  ['mandi', 'Mandi'],
];

/** Maskot Kilo 3D beserta balon ucapannya. */
export function Maskot() {
  const apiRef = useRef(null);
  const tipsKe = useRef(0);
  const [ucapan, setUcapan] = useState(SAPAAN_AWAL);
  const [gagal, setGagal] = useState(false);
  const [letupan, setLetupan] = useState([]);
  const nomorLetupan = useRef(0);

  const saatKejadian = useCallback((nama, data, di) => {
    setUcapan(nama === 'gelembung' ? `Plop! Gelembung pecah: ${data}` : UCAPAN[nama] ?? SAPAAN_AWAL);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    nomorLetupan.current += 1;
    const baru = buatLetupan(nama, data, di, nomorLetupan.current);
    // Dibatasi agar layar tidak penuh saat diketuk beruntun
    setLetupan((lama) => [...lama, ...baru].slice(-10));
  }, []);
  const hapusLetupan = useCallback((id) => setLetupan((lama) => lama.filter((l) => l.id !== id)), []);
  const ajak = useCallback((nama) => apiRef.current?.aksi(nama), []);
  const saatGagal = useCallback(() => setGagal(true), []);

  // Ganti ke tips setelah beberapa detik, kecuali Kilo sedang tidur
  useEffect(() => {
    if (ucapan === UCAPAN.tidur) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const jeda = window.setTimeout(() => {
      setUcapan(TIPS[tipsKe.current % TIPS.length]);
      tipsKe.current += 1;
    }, 6000);
    return () => window.clearTimeout(jeda);
  }, [ucapan]);

  return (
    <div className="flex min-w-0 flex-col items-center">
      <p className="maskot-ucapan relative flex min-h-16 w-full max-w-[18rem] items-center justify-center rounded-2xl border border-[#2C62D8]/25 bg-white/80 px-4 py-2.5 text-center text-sm font-semibold text-slate-800 shadow-lg shadow-[#2C62D8]/15 dark:border-white/20 dark:bg-white/10 dark:text-white">
        <span key={ucapan} className="maskot-teks">
          {ucapan}
        </span>
      </p>

      {gagal ? (
        <Image src="/kilora-icon.png" alt="Logo Kilora Laundry" width={200} height={200} className="my-6" />
      ) : (
        <>
          <div className="@container relative w-full overflow-x-clip">
            <KiloCanvas apiRef={apiRef} onKejadian={saatKejadian} onGagal={saatGagal} />
            <KataMelayang
              letupan={letupan}
              onSelesai={hapusLetupan}
              onAksi={ajak}
              tidur={ucapan === UCAPAN.tidur}
            />
          </div>
          <div role="group" aria-label="Ajak Kilo bergerak" className="grid w-full max-w-sm grid-cols-4 gap-2">
            {TOMBOL.map(([nama, label]) => (
              <LiquidButton
                key={nama}
                type="button"
                size="sm"
                variant="default"
                onClick={() => ajak(nama)}
                className="min-h-10 w-full px-1 font-semibold"
              >
                {label}
              </LiquidButton>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
