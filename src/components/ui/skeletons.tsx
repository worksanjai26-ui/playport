/**
 * Loading skeletons with the same shapes, sizes and spacing as each screen, so the
 * swap to real content is a quiet hand-off rather than a jump. PageLoading picks which one.
 */
function Bar({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

function Shell({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <div role="status" aria-label="Loading" className={`mx-auto w-full px-4 sm:px-6 ${className}`}>
      {children}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

const card = "rounded-2xl border border-black/10 bg-white";
const times = (n: number) => Array.from({ length: n }, (_, i) => i);

/** The two-part switch with the round search button beside it. */
function TabsAndSearch({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <Bar className="h-12 min-w-0 flex-1 rounded-full!" />
      <Bar className="h-12 w-12 shrink-0 rounded-full!" />
    </div>
  );
}

function VenueRail() {
  return (
    <div className="flex gap-3 overflow-hidden">
      {times(4).map((i) => (
        <div key={i} className={`peek-card shrink-0 overflow-hidden sm:w-[46%] lg:w-[300px] ${card}`}>
          <Bar className="aspect-[16/10] w-full rounded-none!" />
          <div className="space-y-2.5 p-4">
            <Bar className="h-4 w-3/4" />
            <Bar className="h-3.5 w-1/2" />
            <Bar className="h-3.5 w-2/5" />
            <div className="flex items-center justify-between pt-3">
              <Bar className="h-5 w-24" />
              <Bar className="h-11 w-20 rounded-full!" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Headline, the ad, sports to tap, then a row of arenas. */
export function HomeSkeleton() {
  return (
    <Shell className="max-w-7xl space-y-10 pt-1 pb-10 sm:space-y-12 lg:pt-8">
      <div className="space-y-4">
        <div className="space-y-1.5 py-0.5">
          <Bar className="h-8 w-56 sm:h-10" />
          <Bar className="h-8 w-44 sm:h-10" />
        </div>
        <div>
          <div className="flex gap-3 overflow-hidden">
            <Bar className="peek-card aspect-[16/9] shrink-0 rounded-2xl! md:aspect-[3/1] lg:aspect-[4/1] lg:w-full" />
            <Bar className="peek-card aspect-[16/9] shrink-0 rounded-2xl! md:aspect-[3/1] lg:hidden" />
          </div>
          <Bar className="mx-auto mt-3 h-1.5 w-24 rounded-full!" />
        </div>
      </div>
      <div className="space-y-6">
        <div className="flex gap-2 overflow-hidden">
          {["w-16", "w-32", "w-28", "w-24", "w-28"].map((w, i) => (
            <Bar key={i} className={`h-11 shrink-0 rounded-full! ${w}`} />
          ))}
        </div>
        <Bar className="h-7 w-56" />
        <div className="flex gap-3 overflow-hidden">
          {times(4).map((i) => (
            <div key={i} className="peek-card shrink-0 overflow-hidden rounded-2xl bg-white sm:w-[46%] md:w-[36%] lg:w-[320px]">
              <Bar className="aspect-[16/10] rounded-none!" />
              <div className="space-y-2 p-4">
                <Bar className="h-5 w-3/4" />
                <Bar className="h-4 w-1/2" />
                <div className="flex items-center justify-between pt-1">
                  <Bar className="h-5 w-24" />
                  <Bar className="h-11 w-28 rounded-full!" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Shell>
  );
}

/** Search, the filter buttons, then a row of arenas per sport. */
export function ExploreSkeleton() {
  return (
    <Shell className="max-w-7xl space-y-4 pt-1 pb-8 sm:pt-[22px]">
      <Bar className="h-11 w-full rounded-full!" />
      <div className="space-y-2">
        <div className="grid grid-cols-3 gap-2 sm:flex">
          {times(3).map((i) => (
            <Bar key={i} className="h-11 rounded-full! sm:w-24" />
          ))}
        </div>
        <div className="flex gap-2">
          <Bar className="h-11 w-32 rounded-full!" />
          <Bar className="h-11 w-28 rounded-full!" />
        </div>
      </div>
      <div className="space-y-10 pt-2">
        {times(2).map((i) => (
          <div key={i} className="space-y-3">
            <Bar className="h-7 w-32" />
            <VenueRail />
          </div>
        ))}
      </div>
    </Shell>
  );
}

function GameCard() {
  return (
    <div className={`p-4 ${card}`}>
      <div className="flex items-center gap-3">
        <Bar className="h-10 w-10 rounded-full!" />
        <Bar className="h-4 w-1/3" />
      </div>
      <div className="mt-3 flex justify-between">
        <Bar className="h-5 w-24" />
        <Bar className="h-5 w-20" />
      </div>
      <div className="mt-3 space-y-2.5">
        <Bar className="h-3.5 w-3/4" />
        <Bar className="h-3.5 w-2/5" />
        <Bar className="h-3.5 w-1/3" />
      </div>
    </div>
  );
}

/** Community's first tab: the switch, "Open games", then game cards. */
export function GamesSkeleton() {
  return (
    <Shell className="max-w-5xl space-y-4 pt-1 pb-10 sm:pt-5">
      <TabsAndSearch className="mx-auto max-w-2xl" />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-8">
        <div className="space-y-3">
          <div className="flex h-11 items-center justify-between">
            <Bar className="h-6 w-32" />
            <Bar className="h-11 w-36 rounded-full! lg:hidden" />
          </div>
          {times(3).map((i) => (
            <GameCard key={i} />
          ))}
        </div>
        <div className="hidden space-y-3 lg:block">
          <div className="flex h-11 items-center">
            <Bar className="h-6 w-32" />
          </div>
          <Bar className="h-20 rounded-2xl!" />
        </div>
      </div>
    </Shell>
  );
}

/** Community's Posts tab: a square photo with who posted it above. */
export function PostsSkeleton() {
  return (
    <Shell className="max-w-5xl space-y-4 pt-1 pb-10 sm:pt-5">
      <TabsAndSearch className="mx-auto max-w-2xl" />
      <div className="space-y-3">
      {times(2).map((i) => (
        <div key={i} className={`mx-auto max-w-2xl overflow-hidden ${card}`}>
          <div className="flex items-center gap-3 p-4">
            <Bar className="h-10 w-10 rounded-full!" />
            <div className="flex-1 space-y-2">
              <Bar className="h-4 w-1/3" />
              <Bar className="h-3 w-1/2" />
            </div>
          </div>
          <Bar className="aspect-square w-full rounded-none!" />
          <div className="space-y-2.5 p-4">
            <Bar className="h-4 w-full" />
            <Bar className="h-4 w-2/3" />
          </div>
        </div>
      ))}
      </div>
    </Shell>
  );
}

/** The switch, then a row per chat. Laptops also show the empty chat beside the list. */
export function MessagesSkeleton() {
  return (
    <Shell className="messages-page max-w-7xl pt-1 pb-5 lg:pt-5">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        <div className="md:col-span-5">
          <TabsAndSearch />
          <div className="mt-2">
            {times(8).map((i) => (
              <div key={i} className="flex min-h-[72px] items-center gap-3 px-2 py-2 max-md:px-0">
                <Bar className="h-14 w-14 shrink-0 rounded-full!" />
                <div className="flex-1 space-y-2.5">
                  <Bar className="h-4 w-2/5" />
                  <Bar className="h-3.5 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <Bar className="hidden h-(--chat-h) min-h-[360px] rounded-3xl! md:col-span-7 md:block" />
      </div>
    </Shell>
  );
}

function PersonCard({ buttons = false }: { buttons?: boolean }) {
  return (
    <div className={`flex flex-col items-center p-4 ${card}`}>
      <Bar className="h-20 w-20 rounded-full!" />
      <Bar className="mt-2.5 h-5 w-36" />
      <Bar className="mt-1.5 h-4 w-24" />
      <Bar className="mt-1.5 h-3.5 w-28" />
      <div className="mt-3 flex gap-1.5">
        <Bar className="h-5 w-16" />
        <Bar className="h-5 w-16" />
      </div>
      <div className="mt-4 grid w-full max-w-sm grid-cols-3 gap-8 border-t border-black/5 px-4 pt-4">
        {times(3).map((i) => (
          <Bar key={i} className="h-9" />
        ))}
      </div>
      {buttons && (
        <div className="mt-3 grid w-full max-w-sm grid-cols-2 gap-2">
          <Bar className="h-11 rounded-full!" />
          <Bar className="h-11 rounded-full!" />
        </div>
      )}
    </div>
  );
}

function BookingCards() {
  return times(3).map((i) => (
    <div key={i} className={`p-4 ${card}`}>
      <Bar className="h-4 w-36" />
      <Bar className="mt-2.5 h-5 w-3/5" />
      <Bar className="mt-2 h-3.5 w-4/5" />
      <Bar className="mt-3 h-5 w-16" />
      <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-3">
        <Bar className="h-3.5 w-28" />
        <Bar className="h-11 w-36 rounded-full!" />
      </div>
    </div>
  ));
}

/** Your own profile: you, the four tabs, then your bookings. */
export function ProfileSkeleton() {
  return (
    <Shell className="max-w-3xl space-y-4 pt-1 pb-10 lg:pt-6">
      <PersonCard />
      <Bar className="h-12 w-full rounded-full!" />
      <div className="flex gap-2 overflow-hidden">
        {times(4).map((i) => (
          <Bar key={i} className="h-10 w-24 shrink-0 rounded-full!" />
        ))}
      </div>
      <div className="space-y-3">
        <BookingCards />
      </div>
    </Shell>
  );
}

/** Someone else's profile: them, Follow and Message, then their moments. */
export function PlayerSkeleton() {
  return (
    <Shell className="max-w-2xl space-y-10 pt-2 pb-10 lg:pt-6">
      <PersonCard buttons />
      <div className="space-y-3">
        <Bar className="h-5 w-24" />
        <div className="grid grid-cols-3 gap-1">
          {times(6).map((i) => (
            <Bar key={i} className="aspect-square rounded-xl!" />
          ))}
        </div>
      </div>
    </Shell>
  );
}

function PersonRows() {
  return (
    <div className={`divide-y divide-black/5 px-3 ${card}`}>
      {times(8).map((i) => (
        <div key={i} className="flex items-center gap-3 py-2.5">
          <Bar className="h-12 w-12 shrink-0 rounded-full!" />
          <div className="flex-1 space-y-2">
            <Bar className="h-4 w-1/2" />
            <Bar className="h-3.5 w-2/5" />
          </div>
          <Bar className="h-11 w-24 rounded-full!" />
        </div>
      ))}
    </div>
  );
}

export function FollowsSkeleton() {
  return (
    <Shell className="max-w-2xl space-y-3 pt-2 pb-10 lg:pt-6">
      <Bar className="h-12 w-full rounded-full!" />
      <Bar className="h-11 w-full rounded-full!" />
      <PersonRows />
    </Shell>
  );
}

export function GameSkeleton() {
  return (
    <Shell className="max-w-lg pt-2 pb-28">
      <Bar className="aspect-[2/1] rounded-2xl!" />
      <Bar className="mt-4 h-6 w-3/4" />
      <Bar className="mt-2 h-4 w-2/5" />
      <div className={`mt-4 divide-y divide-black/10 px-4 ${card}`}>
        {times(4).map((i) => (
          <div key={i} className="flex justify-between py-3">
            <Bar className="h-4 w-20" />
            <Bar className="h-4 w-28" />
          </div>
        ))}
      </div>
      <Bar className="mt-4 h-4 w-11/12" />
      <Bar className="mt-3 h-11 w-full rounded-full!" />
    </Shell>
  );
}

export function UpdateSkeleton() {
  return (
    <Shell className="max-w-2xl pt-2 pb-10 sm:pt-6">
      <Bar className="aspect-[16/10] rounded-2xl!" />
      <Bar className="mt-4 h-4 w-40" />
      <Bar className="mt-3 h-7 w-11/12" />
      <Bar className="mt-2 h-7 w-3/5" />
      <div className="mt-5 space-y-3">
        <Bar className="h-4 w-full" />
        <Bar className="h-4 w-11/12" />
        <Bar className="h-4 w-4/5" />
      </div>
    </Shell>
  );
}

export function SettingsSkeleton() {
  return (
    <Shell className="max-w-2xl pt-2 pb-28 lg:pt-6">
      <Bar className="ml-4 h-4 w-28" />
      <Bar className="mt-2 ml-4 h-4 w-3/4" />
      <div className={`mt-2 divide-y divide-black/5 ${card}`}>
        {times(6).map((i) => (
          <div key={i} className="p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 space-y-2">
                <Bar className="h-4 w-2/5" />
                <Bar className="h-3.5 w-4/5" />
              </div>
              <Bar className="h-8 w-13 rounded-full!" />
            </div>
            <Bar className="mt-3 h-8 w-3/5 rounded-xl!" />
          </div>
        ))}
      </div>
    </Shell>
  );
}

export function WalletSkeleton() {
  return (
    <Shell className="max-w-3xl pt-2 pb-10 lg:pt-6">
      <div className={`p-4 ${card}`}>
        <Bar className="h-4 w-28" />
        <Bar className="mt-2 h-9 w-24" />
        <Bar className="mt-2.5 h-3.5 w-36" />
        <div className="mt-5 grid grid-cols-2 gap-4 border-y border-black/10 py-3">
          <Bar className="h-10" />
          <Bar className="h-10" />
        </div>
        <Bar className="mt-3 h-3.5 w-4/5" />
      </div>
      <Bar className="mt-10 h-5 w-48" />
      <Bar className="mt-3 h-4 w-11/12" />
      <Bar className="mt-10 h-5 w-32" />
      <div className={`mt-3 divide-y divide-black/5 px-4 ${card}`}>
        {times(3).map((i) => (
          <div key={i} className="flex gap-3 py-4">
            <Bar className="h-5 w-5 shrink-0" />
            <div className="flex-1 space-y-2">
              <Bar className="h-4 w-2/5" />
              <Bar className="h-3.5 w-4/5" />
            </div>
            <Bar className="h-4 w-16" />
          </div>
        ))}
      </div>
    </Shell>
  );
}

export function BookingsSkeleton() {
  return (
    <Shell className="beside-back-tight max-w-5xl pt-2 pb-10 lg:pt-6">
      <div className="flex items-center justify-between">
        <Bar className="h-4 w-36" />
        <Bar className="h-11 w-44 rounded-full!" />
      </div>
      <div className="mt-4 flex gap-5 overflow-hidden border-b border-black/10 py-3">
        {times(4).map((i) => (
          <Bar key={i} className="h-5 w-20 shrink-0" />
        ))}
      </div>
      <div className="mt-4 space-y-3">
        <BookingCards />
      </div>
    </Shell>
  );
}

export function SportsSkeleton() {
  return (
    <Shell className="beside-back max-w-7xl pt-2 pb-8 lg:pt-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {times(8).map((i) => (
          <div key={i} className={`overflow-hidden ${card}`}>
            <Bar className="aspect-[16/10] rounded-none!" />
            <div className="space-y-2 px-3 py-2.5">
              <Bar className="h-4 w-3/5" />
              <Bar className="h-3.5 w-2/5" />
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}

export function ArenasSkeleton() {
  return (
    <Shell className="beside-back max-w-7xl pt-2.5 pb-8 lg:pt-6">
      <Bar className="mb-3 h-10 w-24" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {times(8).map((i) => (
          <div key={i} className={`overflow-hidden ${card}`}>
            <Bar className="aspect-[4/3] rounded-none!" />
            <div className="space-y-2 p-3">
              <Bar className="h-4 w-4/5" />
              <Bar className="h-3.5 w-3/5" />
              <Bar className="h-5 w-2/5" />
              <Bar className="h-11 w-full rounded-full! lg:h-9" />
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}

export function AboutSkeleton() {
  return (
    <Shell className="max-w-3xl pt-2 pb-12 lg:pt-6">
      <div className="space-y-2.5">
        <Bar className="h-4 w-full" />
        <Bar className="h-4 w-11/12" />
        <Bar className="h-4 w-4/5" />
      </div>
      <div className={`mt-6 divide-y divide-black/5 px-4 ${card}`}>
        {times(3).map((i) => (
          <div key={i} className="flex gap-3 py-4">
            <Bar className="h-9 w-9 shrink-0 rounded-full!" />
            <div className="flex-1 space-y-2">
              <Bar className="h-4 w-2/5" />
              <Bar className="h-3.5 w-full" />
              <Bar className="h-3.5 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}

/** Arena page: name and rating first, then the photos. */
export function VenueSkeleton() {
  return (
    <Shell className="beside-back max-w-7xl pt-2 pb-28 lg:pt-6">
      <Bar className="h-4 w-32" />
      <div className="mt-2 flex items-start justify-between gap-3">
        <div className="flex-1 space-y-2">
          <Bar className="h-7 w-3/4 max-w-md" />
          <Bar className="h-7 w-1/2 max-w-xs" />
        </div>
        <Bar className="h-11 w-11 rounded-full!" />
        <Bar className="h-11 w-11 rounded-full!" />
      </div>
      <Bar className="mt-3 h-4 w-20" />
      <Bar className="mt-3 h-4 w-4/5 max-w-md" />
      <Bar className="mt-4 aspect-[4/3] rounded-3xl! sm:aspect-[2/1] lg:aspect-auto lg:h-[26rem]" />
      <div className="mt-2 flex gap-2">
        {times(3).map((i) => (
          <Bar key={i} className="h-14 w-20 rounded-xl! sm:h-16 sm:w-24" />
        ))}
      </div>
      <div className="mt-5 max-w-2xl space-y-2.5">
        <Bar className="h-4 w-full" />
        <Bar className="h-4 w-11/12" />
        <Bar className="h-4 w-4/5" />
      </div>
    </Shell>
  );
}

function DeskRows({ n }: { n: number }) {
  return (
    <div className={`space-y-4 p-4 ${card}`}>
      {times(n).map((i) => (
        <div key={i} className="space-y-2">
          <Bar className="h-4 w-1/2" />
          <Bar className="h-3.5 w-3/4" />
          <Bar className="h-3.5 w-1/3" />
        </div>
      ))}
    </div>
  );
}

/** Shows the moment a section of the Admin Console is tapped, while its data is read. */
export function AdminSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="max-w-6xl space-y-3">
      <div className="space-y-2 pb-1">
        <Bar className="h-8 w-40" />
        <Bar className="h-4 w-52" />
      </div>
      <DeskRows n={5} />
    </div>
  );
}

/** The same for Owner Studio. */
export function OwnerSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-3">
      <DeskRows n={2} />
      <DeskRows n={4} />
    </div>
  );
}
