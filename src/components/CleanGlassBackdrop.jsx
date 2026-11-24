'use client';

/**
 * Latar gradasi lembut untuk permukaan kaca. Warna mengikuti tema lewat CSS.
 */
export function CleanGlassBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(60rem_40rem_at_12%_-5%,rgb(55_112_238/0.18),transparent_70%),radial-gradient(50rem_36rem_at_100%_100%,rgb(34_211_238/0.14),transparent_70%),linear-gradient(180deg,#f3f7ff,#e8f0fd)] dark:bg-[radial-gradient(60rem_40rem_at_12%_-5%,rgb(55_112_238/0.24),transparent_70%),radial-gradient(50rem_36rem_at_100%_100%,rgb(34_211_238/0.10),transparent_70%),linear-gradient(180deg,#081329,#060e1f)]"
    />
  );
}
