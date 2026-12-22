import { CalendarX } from "lucide-react";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getOwnerOverview } from "@/services/owner.service";
import { BookingRow, summarize } from "@/components/owner/owner-bookings";

export const metadata = { title: "Bookings · Owner Studio" };

export default async function OwnerBookingsPage() {
  const user = await getAuthenticatedUser();
  const { bookings } = user ? await getOwnerOverview(user.userId) : { bookings: [] };
  const s = summarize(bookings);
  const groups = [
    { title: "Waiting for you", hint: "These venues need you to accept each booking.", items: s.waiting },
    { title: "Coming up", items: s.upcoming },
    { title: "Earlier", items: s.past.slice(0, 30) },
  ].filter((g) => g.items.length > 0);

  if (groups.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-black/10 bg-white px-6 py-10 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-tint text-brand">
          <CalendarX className="h-7 w-7" />
        </span>
        <p className="mt-3 text-base font-bold text-black">No bookings yet</p>
        <p className="mt-1 max-w-xs text-sm text-zinc-600">
          When players book one of your live venues, the booking shows here straight away.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <section key={g.title} className="rounded-2xl border border-black/10 bg-white">
          <div className="px-4 pt-3.5">
            <p className="text-sm font-bold text-black">
              {g.title} <span className="font-semibold text-zinc-500">· {g.items.length}</span>
            </p>
            {g.hint && <p className="text-xs text-zinc-600">{g.hint}</p>}
          </div>
          <ul className="divide-y divide-black/5">
            {g.items.map((b) => (
              <BookingRow key={b.id} booking={b} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
