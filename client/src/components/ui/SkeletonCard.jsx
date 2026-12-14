export function SkeletonCard({ round = false }) {
  return (
    <div className="rounded-xl bg-tune-card/80 border border-tune-border/60 p-3.5 space-y-3">
      <div
        className={`w-full aspect-square skeleton-shimmer ${
          round ? 'rounded-full' : 'rounded-lg'
        }`}
      />
      <div className="space-y-2">
        <div className="h-4 w-3/4 rounded skeleton-shimmer" />
        <div className="h-3 w-1/2 rounded skeleton-shimmer" />
      </div>
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 p-2.5 rounded-xl bg-tune-card/40">
      <div className="w-11 h-11 rounded-lg skeleton-shimmer shrink-0" />
      <div className="flex-1 min-w-0 space-y-2">
        <div className="h-3.5 w-44 max-w-full rounded skeleton-shimmer" />
        <div className="h-3 w-28 max-w-full rounded skeleton-shimmer" />
      </div>
      <div className="h-3 w-10 rounded skeleton-shimmer shrink-0" />
    </div>
  );
}
