import { CleanGlassBackdrop } from '@/components/CleanGlassBackdrop';
import { LoadingStatus, Skeleton } from '@/components/Skeleton';

/**
 * Instant Loading UI tingkat rute (Next.js App Router) saat perpindahan halaman
 * tertunda pada jaringan lambat.
 */
export default function Loading() {
  return (
    <div className="relative min-h-dvh px-4 py-8 sm:px-6">
      <CleanGlassBackdrop />

      <div className="relative z-10 mx-auto max-w-6xl space-y-6">
        <div className="glass-panel flex items-center justify-between gap-4 rounded-2xl px-5 py-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-xl" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
          <LoadingStatus label="Memuat halaman..." />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="glass-card rounded-2xl p-5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="mt-3 h-7 w-28" />
              <Skeleton className="mt-2 h-3 w-36" />
            </div>
          ))}
        </div>

        <div className="glass-panel space-y-4 rounded-3xl p-6">
          <Skeleton className="h-5 w-48" />
          <div className="space-y-3">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
