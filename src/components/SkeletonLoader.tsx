export function SkeletonCard() {
  return (
    <div className="glass-card rounded-[14px] p-5 space-y-4">
      <div className="skeleton h-5 w-32 rounded"></div>
      <div className="space-y-3">
        <div className="skeleton h-40 w-full rounded"></div>
      </div>
    </div>
  );
}

export function SkeletonStatCard() {
  return (
    <div className="glass-card rounded-[14px] p-5 card-hover">
      <div className="flex items-start justify-between mb-4">
        <div className="space-y-2 flex-1">
          <div className="skeleton h-4 w-24 rounded"></div>
          <div className="skeleton h-8 w-16 rounded"></div>
        </div>
        <div className="skeleton h-10 w-10 rounded-full"></div>
      </div>
      <div className="skeleton h-3 w-20 rounded"></div>
    </div>
  );
}

export function SkeletonTable() {
  return (
    <div className="glass-card rounded-[14px] p-5 space-y-3">
      <div className="skeleton h-5 w-40 rounded mb-4"></div>
      <div className="space-y-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex gap-4">
            <div className="skeleton h-8 flex-1 rounded"></div>
            <div className="skeleton h-8 flex-1 rounded"></div>
            <div className="skeleton h-8 flex-1 rounded"></div>
            <div className="skeleton h-8 flex-1 rounded"></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-8">
      <div className="w-8 h-8 rounded-full border-2 border-[var(--border)] border-t-[var(--lime)] animate-spin"></div>
    </div>
  );
}
