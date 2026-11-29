'use client';

/**
 * Latar belakang ruang laundry modern yang bersih, terang, dan nyaman
 * (cahaya pagi dari jendela, mesin cuci front-load perak, handuk terlipat, dan tanaman)
 * untuk mendukung efek frosted glassmorphism di atasnya.
 */
export function LaundryRoomBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{
        background:
          'linear-gradient(165deg, #f8fbff 0%, #eaf2ff 48%, #dceafe 100%)',
      }}
    >
      {/* Cahaya matahari pagi lembut dari sudut kiri atas */}
      <div
        className="absolute -left-24 -top-24 h-[520px] w-[520px] rounded-full opacity-75 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.7) 45%, rgba(219,234,254,0) 75%)',
        }}
      />
      <div
        className="absolute -bottom-24 right-0 h-[460px] w-[560px] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(191,219,254,0.65) 0%, rgba(239,246,255,0.35) 55%, rgba(239,246,255,0) 80%)',
        }}
      />

      {/* Ilustrasi interior ruang laundry clean & cozy */}
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full opacity-90"
      >
        <defs>
          <linearGradient id="wallGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#f1f7ff" />
            <stop offset="100%" stopColor="#e2eeff" />
          </linearGradient>
          <linearGradient id="sunbeam" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.68" />
            <stop offset="60%" stopColor="#f8fbff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#eff6ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="oakWood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#eedcc7" />
            <stop offset="100%" stopColor="#dfc5a7" />
          </linearGradient>
          <linearGradient id="silverBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="50%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="glassDoor" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="55%" stopColor="#bae6fd" />
            <stop offset="100%" stopColor="#93c5fd" />
          </linearGradient>
          <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e7effb" />
            <stop offset="100%" stopColor="#d7e5f9" />
          </linearGradient>
          <pattern id="tileGrid" width="80" height="44" patternUnits="userSpaceOnUse">
            <path
              d="M 80 0 L 0 0 0 44"
              fill="none"
              stroke="#cbd5e1"
              strokeOpacity="0.28"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        {/* Dinding ruang laundry & pola keramik putih bersih */}
        <rect width="1600" height="720" fill="url(#wallGrad)" />
        <rect y="180" width="1600" height="400" fill="url(#tileGrid)" />

        {/* Jendela besar dengan cahaya pagi dan tirai tipis */}
        <g transform="translate(88 64)">
          <rect
            x="0"
            y="0"
            width="360"
            height="430"
            rx="16"
            fill="#f0f9ff"
            stroke="#ffffff"
            strokeWidth="12"
          />
          <rect x="16" y="16" width="156" height="192" rx="6" fill="#ffffff" fillOpacity="0.88" />
          <rect x="188" y="16" width="156" height="192" rx="6" fill="#ffffff" fillOpacity="0.82" />
          <rect x="16" y="224" width="156" height="190" rx="6" fill="#e0f2fe" fillOpacity="0.65" />
          <rect x="188" y="224" width="156" height="190" rx="6" fill="#e0f2fe" fillOpacity="0.58" />
          {/* Tirai putih lembut di sisi kiri & kanan jendela */}
          <path
            d="M 8 8 Q 48 180 28 424 L 8 424 Z"
            fill="#ffffff"
            fillOpacity="0.72"
          />
          <path
            d="M 352 8 Q 310 180 332 424 L 352 424 Z"
            fill="#ffffff"
            fillOpacity="0.68"
          />
        </g>

        {/* Berkas cahaya matahari lembut menyilang ruangan */}
        <polygon points="104,80 448,80 1240,860 520,860" fill="url(#sunbeam)" />

        {/* Rak kayu oak minimalis di dinding kanan dengan handuk & botol deterjen */}
        <g transform="translate(970 165)">
          {/* Rak atas */}
          <rect x="0" y="96" width="490" height="16" rx="6" fill="url(#oakWood)" />
          <rect x="44" y="112" width="10" height="24" rx="4" fill="#d1b596" />
          <rect x="436" y="112" width="10" height="24" rx="4" fill="#d1b596" />

          {/* Tumpukan handuk putih & biru lembut */}
          <rect x="34" y="68" width="128" height="28" rx="10" fill="#ffffff" stroke="#e2e8f0" />
          <rect x="38" y="42" width="120" height="26" rx="10" fill="#dbeafe" stroke="#bfdbfe" />
          <rect x="44" y="18" width="108" height="24" rx="10" fill="#ffffff" stroke="#e2e8f0" />

          {/* Toples kaca deterjen & pelembut */}
          <rect x="208" y="26" width="46" height="70" rx="10" fill="#ffffff" fillOpacity="0.82" stroke="#cbd5e1" />
          <rect x="212" y="50" width="38" height="42" rx="6" fill="#bfdbfe" fillOpacity="0.7" />
          <rect x="215" y="18" width="32" height="10" rx="4" fill="#dfc5a7" />

          <rect x="270" y="38" width="42" height="58" rx="10" fill="#ffffff" fillOpacity="0.82" stroke="#cbd5e1" />
          <rect x="274" y="58" width="34" height="34" rx="6" fill="#e0f2fe" fillOpacity="0.85" />
          <rect x="276" y="30" width="30" height="10" rx="4" fill="#dfc5a7" />

          {/* Pot tanaman hias daun hijau segar */}
          <g transform="translate(362 12)">
            <path d="M 38 52 C 16 28 18 6 38 4 C 54 6 56 30 38 52 Z" fill="#86efac" fillOpacity="0.85" />
            <path d="M 34 52 C 8 44 2 22 18 14 C 32 14 40 34 34 52 Z" fill="#6ee7b7" fillOpacity="0.78" />
            <path d="M 42 52 C 66 44 72 22 56 14 C 42 14 34 34 42 52 Z" fill="#a7f3d0" fillOpacity="0.85" />
            <rect x="20" y="50" width="36" height="34" rx="8" fill="#ffffff" stroke="#cbd5e1" />
          </g>
        </g>

        {/* Lantai ruang laundry bersih */}
        <rect y="710" width="1600" height="190" fill="url(#floorGrad)" />

        {/* Meja konter & deretan mesin cuci front-load modern (kanan bawah) */}
        <g transform="translate(640 435)">
          {/* Kabinet meja kayu oak & putih */}
          <rect x="0" y="34" width="900" height="250" rx="16" fill="#f8fafc" stroke="#dbeafe" strokeWidth="2" />
          <rect x="-12" y="18" width="924" height="22" rx="8" fill="url(#oakWood)" />

          {/* Mesin Cuci 1 */}
          <g transform="translate(36 52)">
            <rect x="0" y="0" width="210" height="230" rx="14" fill="url(#silverBody)" stroke="#cbd5e1" />
            <rect x="0" y="0" width="210" height="36" rx="14" fill="#f1f5f9" />
            <rect x="16" y="10" width="44" height="14" rx="4" fill="#e2e8f0" />
            <circle cx="105" cy="18" r="9" fill="#94a3b8" />
            <rect x="148" y="10" width="42" height="14" rx="4" fill="#1e293b" />
            <circle cx="160" cy="17" r="3" fill="#60a5fa" />
            <circle cx="105" cy="134" r="64" fill="#334155" />
            <circle cx="105" cy="134" r="56" fill="#e2e8f0" />
            <circle cx="105" cy="134" r="46" fill="url(#glassDoor)" />
            <path d="M 74 114 A 34 34 0 0 1 124 102" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeOpacity="0.65" />
          </g>

          {/* Mesin Cuci 2 */}
          <g transform="translate(274 52)">
            <rect x="0" y="0" width="210" height="230" rx="14" fill="url(#silverBody)" stroke="#cbd5e1" />
            <rect x="0" y="0" width="210" height="36" rx="14" fill="#f1f5f9" />
            <rect x="16" y="10" width="44" height="14" rx="4" fill="#e2e8f0" />
            <circle cx="105" cy="18" r="9" fill="#94a3b8" />
            <rect x="148" y="10" width="42" height="14" rx="4" fill="#1e293b" />
            <circle cx="160" cy="17" r="3" fill="#60a5fa" />
            <circle cx="105" cy="134" r="64" fill="#334155" />
            <circle cx="105" cy="134" r="56" fill="#e2e8f0" />
            <circle cx="105" cy="134" r="46" fill="url(#glassDoor)" />
            <path d="M 74 114 A 34 34 0 0 1 124 102" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeOpacity="0.65" />
          </g>

          {/* Keranjang cucian anyaman bersih di atas meja sebelah kanan */}
          <g transform="translate(556 -48)">
            <rect x="18" y="-12" width="128" height="26" rx="10" fill="#ffffff" stroke="#e2e8f0" />
            <rect x="28" y="-28" width="110" height="20" rx="8" fill="#dbeafe" stroke="#bfdbfe" />
            <path d="M 0 10 L 164 10 L 146 66 L 18 66 Z" fill="#e5d1b8" stroke="#d4b998" strokeWidth="2" />
            <line x1="20" y1="28" x2="144" y2="28" stroke="#d4b998" strokeWidth="2" />
            <line x1="24" y1="46" x2="140" y2="46" stroke="#d4b998" strokeWidth="2" />
          </g>

          {/* Pintu lemari penyimpanan laundry rapi */}
          <rect x="514" y="52" width="176" height="230" rx="12" fill="#ffffff" stroke="#dbeafe" />
          <rect x="704" y="52" width="176" height="230" rx="12" fill="#ffffff" stroke="#dbeafe" />
          <rect x="670" y="148" width="6" height="36" rx="3" fill="#cbd5e1" />
          <rect x="718" y="148" width="6" height="36" rx="3" fill="#cbd5e1" />
        </g>

        {/* Bangku kayu kecil & keranjang anyaman di sisi kiri bawah agar ruangan terasa homey */}
        <g transform="translate(88 615)">
          <rect x="0" y="24" width="180" height="16" rx="8" fill="url(#oakWood)" />
          <rect x="22" y="40" width="14" height="72" rx="5" fill="#d9be9e" />
          <rect x="144" y="40" width="14" height="72" rx="5" fill="#d9be9e" />
          <rect x="28" y="0" width="124" height="24" rx="9" fill="#ffffff" stroke="#dbeafe" />
          <rect x="38" y="-18" width="104" height="20" rx="8" fill="#e0f2fe" stroke="#bfdbfe" />
        </g>
      </svg>

      {/* Lapisan atmosfer lembut agar elemen glassmorphism depan tetap kontras & nyaman dibaca */}
      <div
        className="absolute inset-0 backdrop-blur-[2px]"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(239,246,255,0.34) 55%, rgba(219,234,254,0.48) 100%)',
        }}
      />
    </div>
  );
}
