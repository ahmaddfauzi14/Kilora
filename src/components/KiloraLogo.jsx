'use client';

import Image from 'next/image';

/**
 * Logo resmi Kilora Laundry menggunakan ikon yang diunggah pengguna (/kilora-icon.png)
 * dipadukan dengan tipografi adaptif untuk Light Mode dan Dark Mode.
 */
export function KiloraLogo({
  size = 40,
  subtitle = 'Smart Laundry System',
  hideSubtitleOnMobile = false,
  className = '',
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Image
        src="/kilora-icon.png"
        alt="Logo Kilora Laundry"
        width={size}
        height={size}
        priority
        style={{ width: size, height: size }}
        className="shrink-0 rounded-xl object-contain drop-shadow-[0_4px_10px_rgba(35,93,223,0.3)]"
      />
      <span className="leading-tight">
        <span className="block text-sm font-bold text-[#0F172A] dark:text-white sm:text-base">
          Kilora Laundry
        </span>
        {subtitle ? (
          <span
            className={`text-[11px] font-medium text-slate-600 dark:text-slate-300 ${
              hideSubtitleOnMobile ? 'hidden sm:block' : 'block'
            }`}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );
}
