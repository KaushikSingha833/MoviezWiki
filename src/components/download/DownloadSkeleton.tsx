"use client";

export default function DownloadSkeleton({ showEpisodeBar = false }: { showEpisodeBar?: boolean }) {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading download options">
      {showEpisodeBar && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="h-12 rounded-xl bg-white/[0.06] border border-white/[0.06]" />
          <div className="h-12 rounded-xl bg-white/[0.06] border border-white/[0.06]" />
        </div>
      )}

      <div className="rounded-2xl border border-white/[0.08] bg-black/35 overflow-hidden">
        {/* Table Header Skeleton */}
        <div className="grid grid-cols-4 gap-3 px-4 py-3.5 border-b border-white/[0.08] bg-white/[0.03]">
          <div className="h-3.5 w-16 rounded bg-white/10" />
          <div className="h-3.5 w-12 rounded bg-white/10 mx-auto" />
          <div className="h-3.5 w-12 rounded bg-white/10 mx-auto" />
          <div className="h-3.5 w-14 rounded bg-white/10 mx-auto" />
        </div>

        {/* Rows Skeleton */}
        {[0, 1, 2, 3].map((row) => (
          <div
            key={row}
            className="grid grid-cols-4 gap-3 items-center px-4 py-3.5 border-b last:border-b-0 border-white/[0.05]"
          >
            <div className="space-y-1.5">
              <div className="h-4 w-20 rounded bg-white/10" />
              <div className="h-3 w-14 rounded bg-white/[0.06]" />
            </div>
            <div className="h-9 rounded-xl bg-white/[0.06]" />
            <div className="h-9 rounded-xl bg-white/[0.06]" />
            <div className="h-9 rounded-xl bg-white/[0.06]" />
          </div>
        ))}
      </div>
    </div>
  );
}

