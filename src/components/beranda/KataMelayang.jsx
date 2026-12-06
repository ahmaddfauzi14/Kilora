'use client';

/**
 * Tulisan beranimasi di sekeliling maskot: stiker yang selalu melayang (bisa diketuk
 * untuk menyuruh Kilo bergerak) dan letupan kata setiap kali Kilo bereaksi.
 * Seluruhnya hiasan; aksi yang sama tersedia lewat tombol untuk papan ketik.
 */

const WARNA = {
  biru: 'text-[#235DDF] dark:text-[#a9c8ff]',
  toska: 'text-teal-700 dark:text-teal-200',
  merah: 'text-pink-600 dark:text-pink-200',
  jingga: 'text-amber-700 dark:text-amber-200',
  ungu: 'text-violet-700 dark:text-violet-200',
};
const DAFTAR_WARNA = Object.values(WARNA);

// [kata, gerakan Kilo, warna, posisi, miring, hanya untuk wadah lebar]
const STIKER = [
  ['Wangi!', 'cium', WARNA.merah, { left: '2%', top: '6%' }, -9],
  ['Bersih~', 'tepuk', WARNA.biru, { right: '2%', top: '10%' }, 8],
  ['Segar!', 'mandi', WARNA.toska, { left: '3%', top: '32%' }, 6],
  ['Kilat!', 'salto', WARNA.jingga, { right: '2%', top: '36%' }, -7],
  ['Rapi', 'lambai', WARNA.ungu, { left: '2%', top: '59%' }, -6, true],
  ['Wush~', 'terbang', WARNA.biru, { right: '2%', top: '63%' }, 9, true],
  ['Plop!', 'lompat', WARNA.toska, { left: '5%', top: '83%' }, 7],
  ['Kinclong', 'joget', WARNA.merah, { right: '4%', top: '84%' }, -6],
];

const KERLIP = [
  { left: '17%', top: '20%' },
  { right: '18%', top: '4%' },
  { left: '13%', top: '73%' },
  { right: '14%', top: '53%' },
  { right: '22%', top: '80%' },
];

const KATA_REAKSI = {
  lambai: ['Haii!', 'Halo~', 'Hehe'],
  tos: ['Tos!', 'Yeay!', 'Mantap!'],
  lompat: ['Hup!', 'Boing!', 'Wiih!'],
  joget: ['Lalala~', '♪', 'Asyik!', '♫'],
  putar: ['Wiii!', 'Muter~', 'Wush!'],
  salto: ['Salto!', 'Wow!', 'Hiyaa!'],
  terbang: ['Wuuu~', 'Terbang!', 'Tinggi!'],
  tepuk: ['Prok!', 'Prok!', 'Hore!'],
  cium: ['Muach!', '♥', 'Sayang~'],
  mandi: ['Byur!', 'Busaa~', 'Wangi!', 'Kinclong!'],
  elus: ['Nyaman~', '♥', 'Purr~'],
  geli: ['Hihi!', 'Geli~', 'Kyaa!'],
  busa: ['Eeh!', 'Jambulku!'],
  pusing: ['@_@', 'Puyeng~', 'Aduh!'],
  tidur: ['Zzz'],
  bangun: ['Hah?!', 'Bangun!'],
  pesan: ['Yeay!', 'Siap!', 'Ayo!'],
  estimasi: ['Sini!', 'Cek yuk!'],
  gelembung: ['Plop!', 'Pop!'],
  pesta: ['PESTA!', 'Horeee!', '★', 'Keren!', '♥'],
};

// Titik letupan (persen) di sekeliling Kilo
const TITIK = [[18, 16], [82, 20], [16, 47], [84, 49], [20, 74], [80, 74], [50, 7], [33, 30], [68, 33]];

/** Menyusun letupan kata untuk satu kejadian; `di` = titik ketukan bila ada. */
export function buatLetupan(nama, data, di, nomor) {
  const kata = KATA_REAKSI[nama];
  if (!kata) return [];
  const titik = [...TITIK].sort(() => Math.random() - 0.5);
  const isi = nama === 'pesta' ? [...kata] : [...kata].sort(() => Math.random() - 0.5).slice(0, 3);
  // Ketukan beruntun diberi penghitung
  if (nama !== 'gelembung' && data >= 2) isi.push(`Combo x${data}`);
  return isi.map((teks, i) => {
    const [x, y] = i === 0 && di ? [Math.min(84, Math.max(16, di.x)), Math.max(8, di.y)] : titik[i];
    return {
      id: `${nomor}-${i}`,
      teks,
      x,
      y,
      miring: Math.round(Math.random() * 28 - 14),
      jeda: i * 0.1,
      warna: DAFTAR_WARNA[(nomor + i) % DAFTAR_WARNA.length],
    };
  });
}

export function KataMelayang({ letupan, onSelesai, onAksi, tidur }) {
  return (
    <div className="pointer-events-none absolute inset-0 select-none">
      <div aria-hidden="true">
        {KERLIP.map((posisi, i) => (
          <span
            key={i}
            className="kata-kerlip absolute text-base text-[#2C62D8]/65 dark:text-cyan-200/75 @sm:text-lg"
            style={{ ...posisi, animationDelay: `${i * 0.55}s` }}
          >
            ✦
          </span>
        ))}
      </div>

      {STIKER.map(([kata, aksi, warna, posisi, miring, hanyaLebar], i) => (
        <button
          key={kata}
          type="button"
          onClick={() => onAksi(aksi)}
          className={`kata-apung pointer-events-auto absolute min-h-8 cursor-pointer rounded-full border border-white/85 bg-white/85 px-3 py-1 text-xs font-extrabold shadow-lg shadow-[#2C62D8]/15 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#235DDF] active:scale-95 @sm:min-h-10 @sm:px-4 @sm:py-1.5 @sm:text-base dark:border-white/25 dark:bg-white/15 dark:focus-visible:outline-[#A5F3FC] ${warna} ${hanyaLebar ? 'hidden @sm:inline-flex @sm:items-center' : 'inline-flex items-center'}`}
          style={{ ...posisi, rotate: `${miring}deg`, animationDelay: `${i * -0.7}s` }}
        >
          {kata}
        </button>
      ))}

      <div aria-hidden="true">
        {letupan.map((l) => (
          <span
            key={l.id}
            onAnimationEnd={() => onSelesai(l.id)}
            className={`kata-letus absolute whitespace-nowrap text-xl font-black @sm:text-3xl ${l.warna}`}
            style={{ left: `${l.x}%`, top: `${l.y}%`, rotate: `${l.miring}deg`, animationDelay: `${l.jeda}s` }}
          >
            {l.teks}
          </span>
        ))}

        {tidur ? (
          <div className="absolute right-[24%] top-[12%] font-black text-[#235DDF] dark:text-[#a9c8ff]">
            {['text-sm', 'text-xl', 'text-3xl'].map((ukuran, i) => (
              <span key={ukuran} className={`kata-ngorok inline-block ${ukuran}`} style={{ animationDelay: `${i * 0.45}s` }}>
                z
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
