import Link from "next/link";
import { CalendarCheck, ChevronRight, Clock, Hourglass, IndianRupee, Plus } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getOwnerOverview } from "@/services/owner.service";
import { ApprovalSteps, approvalLabel } from "@/components/owner/approval-steps";
import { BookingRow, summarize } from "@/components/owner/owner-bookings";

export const metadata = { title: "Owner Studio" };

export default async function OwnerDashboardPage() {
  const user = await getAuthenticatedUser();
  const { venues, bookings } = user ? await getOwnerOverview(user.userId) : { venues: [], bookings: [] };
  const s = summarize(bookings);
  const firstName = (user?.fullName ?? "").split(" ")[0];

  const stats = [
    { label: "Today", value: String(s.today.length), note: s.today.length === 1 ? "booking" : "bookings", icon: CalendarCheck },
    { label: "Coming up", value: String(s.upcoming.length), note: "confirmed", icon: Clock },
    { label: "Waiting for you", value: String(s.waiting.length), note: "to accept", icon: Hourglass },
    { label: "This month", value: formatINR(s.monthEarnings), note: "you earn", icon: IndianRupee },
  ];

  return (
    <div className="space-y-3">
      {firstName && <p className="text-base font-semibold text-black">Hi {firstName}</p>}

      {venues.length === 0 ? (
        <section className="rounded-2xl border border-black/10 bg-white p-4">
          <p className="text-base font-bold text-black">Add your first venue</p>
          <p className="mt-1 text-sm text-zinc-600">
            Players can book you once we approve it. Here&apos;s how it works:
          </p>
          <div className="mt-4">
            <ApprovalSteps />
          </div>
          <Link
            href="/owner/venues?add=1"
            className="mt-4 flex h-12 items-center justify-center gap-2 rounded-full bg-brand px-6 text-base sm:inline-flex font-semibold text-white hover:bg-brand-hover"
          >
            <Plus className="h-5 w-5" /> Add a venue
          </Link>
        </section>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.label} className="rounded-2xl border border-black/10 bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-zinc-600">{m.label}</span>
                    <Icon className="h-4 w-4 shrink-0 text-zinc-500 max-[359px]:hidden" />
                  </div>
                  <p className="mt-1 truncate text-xl font-extrabold tabular-nums text-black">{m.value}</p>
                  <p className="text-xs text-zinc-500">{m.note}</p>
                </div>
              );
            })}
          </section>

          <section className="rounded-2xl border border-black/10 bg-white">
            <div className="flex items-center justify-between px-4 pt-4">
              <p className="text-sm font-bold text-black">Your venues</p>
              <Link href="/owner/venues" className="-my-3 flex h-11 items-center text-sm font-semibold text-brand">
                See all
              </Link>
            </div>
            <ul className="divide-y divide-black/5">
              {venues.slice(0, 3).map((v) => {
                const tag = approvalLabel(v.approval_status);
                return (
                  <li key={v.id}>
                    <Link href="/owner/venues" className="flex min-h-14 items-center gap-3 px-4 py-3">
                      <span className="flex min-w-0 flex-1 items-center gap-3 max-[359px]:flex-col max-[359px]:items-start max-[359px]:gap-1.5">
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-black">{v.name}</span>
                          <span className="block truncate text-xs text-zinc-500">{v.locality}</span>
                        </span>
                        <span className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-bold ${tag.tone}`}>{tag.text}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-2xl border border-black/10 bg-white">
            <div className="flex items-center justify-between px-4 pt-4">
              <p className="text-sm font-bold text-black">Next bookings</p>
              <Link href="/owner/bookings" className="-my-3 flex h-11 items-center text-sm font-semibold text-brand">
                See all
              </Link>
            </div>
            {s.upcoming.length === 0 && s.waiting.length === 0 ? (
              <p className="px-4 pt-1 pb-4 text-sm text-zinc-600">
                No bookings coming up. New bookings show here as soon as players pay.
              </p>
            ) : (
              <ul className="divide-y divide-black/5">
                {[...s.waiting, ...s.upcoming].slice(0, 4).map((b) => (
                  <BookingRow key={b.id} booking={b} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
