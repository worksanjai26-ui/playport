/**
 * Loading skeletons shaped like each screen, so the swap to real content is a
 * quiet hand-off rather than a jump. Shown only while a page's data streams in.
 */
function Bar({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`skeleton ${className}`} style={style} />;
}

function Shell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={`mx-auto ${wide ? "max-w-6xl" : "max-w-3xl"} space-y-5 px-4 py-6 sm:px-6`}
    >
      {children}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

function CardRail({ count = 3 }: { count?: number }) {
  return (
    <div className="flex gap-3 overflow-hidden">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="w-[78%] max-w-[300px] shrink-0 space-y-2">
          <Bar className="aspect-[16/10] w-full" />
          <Bar className="h-4 w-3/4" />
          <Bar className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <Shell wide>
      <Bar className="h-7 w-64" />
      <Bar className="h-12 w-full rounded-xl" />
      <div className="flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Bar key={i} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      <Bar className="aspect-[16/9] w-full md:aspect-[5/2]" />
      <Bar className="h-5 w-40" />
      <CardRail />
    </Shell>
  );
}

export function ExploreSkeleton() {
  // Same shapes as the results: search, filter chips, count, then a row of cards per sport.
  return (
    <Shell wide>
      <Bar className="h-12 w-full !rounded-full" />
      <div className="flex gap-2 overflow-hidden">
        {[28, 24, 32, 24].map((w, i) => (
          <Bar key={i} className="h-10 shrink-0 !rounded-full" style={{ width: `${w * 4}px` }} />
        ))}
      </div>
      <Bar className="h-4 w-28" />
      <Bar className="h-6 w-36" />
      <CardRail />
      <Bar className="h-6 w-32" />
      <CardRail />
    </Shell>
  );
}

export function FeedSkeleton() {
  return (
    <Shell>
      <Bar className="h-8 w-56" />
      <Bar className="h-12 w-full rounded-xl" />
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-2xl border border-black/10 p-4">
          <div className="flex items-center gap-3">
            <Bar className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Bar className="h-3.5 w-1/3" />
              <Bar className="h-3 w-1/4" />
            </div>
          </div>
          <Bar className="aspect-square w-full" />
        </div>
      ))}
    </Shell>
  );
}

export function ListSkeleton({ title = true }: { title?: boolean }) {
  return (
    <Shell>
      {title && <Bar className="h-8 w-44" />}
      <Bar className="h-12 w-full max-w-md rounded-xl" />
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl border border-black/10 p-3.5">
          <Bar className="h-12 w-12 shrink-0" />
          <div className="flex-1 space-y-2">
            <Bar className="h-3.5 w-2/3" />
            <Bar className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </Shell>
  );
}

export function ProfileSkeleton() {
  return (
    <Shell>
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-black/10 p-5">
        <Bar className="h-24 w-24 rounded-full" />
        <Bar className="mt-2 h-5 w-40" />
        <Bar className="h-3.5 w-28" />
        <Bar className="mt-2 h-3 w-64" />
        <div className="mt-3 grid w-full max-w-sm grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Bar key={i} className="h-10" />
          ))}
        </div>
      </div>
      <Bar className="h-12 w-full rounded-xl" />
      <div className="grid grid-cols-3 gap-1">
        {Array.from({ length: 6 }).map((_, i) => (
          <Bar key={i} className="aspect-square rounded-none" />
        ))}
      </div>
    </Shell>
  );
}

export function VenueSkeleton() {
  return (
    <Shell wide>
      <Bar className="aspect-[16/9] w-full md:aspect-[3/1]" />
      <Bar className="h-8 w-2/3" />
      <Bar className="h-4 w-1/3" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-3 md:col-span-2">
          <Bar className="h-4 w-full" />
          <Bar className="h-4 w-11/12" />
          <Bar className="h-4 w-4/5" />
        </div>
        <Bar className="h-64 w-full" />
      </div>
    </Shell>
  );
}
