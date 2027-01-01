import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { BOOKING_EMPTY } from "@/lib/booking-empty";
import { Badge, formatStatus } from "@/components/ui/badge";
import { SignInPrompt } from "@/components/common/sign-in-prompt";
import { Button } from "@/components/ui/button";
import { getViewer } from "@/services/viewer.service";
import { DEMO_BOOKINGS } from "@/lib/demo/demo-data";
import { InviteRow } from "@/components/customer/invite-players";
import { inviteFor, type BookingRow } from "@/lib/invites";
import { getGames } from "@/services/game.service";
import { getCustomerBookings } from "@/services/booking.service";
import { formatDateIST, formatINR, formatTimeIST } from "@/lib/utils";

export const metadata = { title: "My bookings" };

export default async function CustomerBookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const activeTab = typeof params.tab === "string" ? params.tab : "upcoming";
  const { user: authUser, demo, realUserId } = await getViewer();

  if (!authUser) {
    return (
      <SignInPrompt
        icon={CalendarCheck}
        title="Your bookings"
        body="Log in to see upcoming slots, receipts and cancellation options."
        perks={["See every upcoming and past booking", "Download receipts", "Cancel or reschedule in a tap"]}
        next="/bookings"
      />
    );
  }

  const [bookings, games] = await Promise.all([
    realUserId ? getCustomerBookings(realUserId) : demo ? DEMO_BOOKINGS : [],
    getGames(realUserId),
  ]);
  const hosted = games.filter((g) => g.host_id === realUserId);
  const tabs = [
    { key: "upcoming", label: "Upcoming", statuses: ["CONFIRMED"] },
    { key: "pending", label: "Pending", statuses: ["PENDING_PAYMENT", "PENDING_APPROVAL"] },
    { key: "completed", label: "Completed", statuses: ["COMPLETED"] },
    { key: "cancelled", label: "Cancelled", statuses: ["CANCELLED", "EXPIRED", "REJECTED"] },
  ];

  const currentTab = tabs.find((t) => t.key === activeTab) ?? tabs[0];
  const filtered = bookings.filter((b: { status: string }) =>
    currentTab.statuses.includes(b.status)
  );

  return (
    <div className="beside-back-tight mx-auto max-w-5xl px-4 pt-2 pb-10 lg:pt-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="sr-only text-2xl font-extrabold tracking-tight text-black sm:text-3xl lg:not-sr-only">
            My bookings
          </h1>
          <p className="text-sm text-zinc-500">
            Times are shown in IST
          </p>
        </div>
        <Link href="/explore">
          <Button variant="accent" size="sm">Book another arena</Button>
        </Link>
      </div>

      <div className="-mx-4 mt-2 no-scrollbar flex gap-6 overflow-x-auto border-b border-black/10 px-4 sm:-mx-6 sm:px-6">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={`/bookings?tab=${tab.key}`}
            className={`inline-flex min-h-11 shrink-0 items-center border-b-2 text-sm font-semibold transition-colors ${
              currentTab.key === tab.key
                ? "border-brand text-black"
                : "border-transparent text-zinc-600 hover:text-black"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {filtered.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title={BOOKING_EMPTY[currentTab.key]?.title ?? "No bookings here"}
            body={BOOKING_EMPTY[currentTab.key]?.body ?? "Your bookings show up here."}
            action={{ label: "Find an arena", href: "/explore" }}
          />
        ) : (
          filtered.map((b: BookingRow & {
            id: string;
            booking_reference: string;
            status: string;
            total_amount: number;
            venues?: { name?: string; slug?: string; locality?: string };
            booking_items?: Array<{
              start_at: string;
              end_at: string;
              venue_resources?: { name?: string };
            }>;
          }) => {
            const firstItem = b.booking_items?.[0];
            const invite = inviteFor(b, hosted);
            return (
              <div
                key={b.id}
                className="relative flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white p-4 transition-colors has-[a:hover]:border-black/25"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-xs font-bold text-black">
                      {b.booking_reference}
                    </span>
                    <Badge>{formatStatus(b.status)}</Badge>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-black">
                    {b.venues?.slug ? (
                      // The whole card opens the arena, to see it or book again.
                      <Link href={`/venues/${b.venues.slug}`} className="after:absolute after:inset-0 after:rounded-2xl after:content-['']">
                        {b.venues?.name ?? "Venue"}
                      </Link>
                    ) : (
                      (b.venues?.name ?? "Venue")
                    )}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    {firstItem?.venue_resources?.name ?? "Resource"} ·{" "}
                    {firstItem ? formatDateIST(firstItem.start_at) : ""} ·{" "}
                    {firstItem
                      ? `${formatTimeIST(firstItem.start_at)} – ${formatTimeIST(firstItem.end_at)}`
                      : ""}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="font-mono-tech text-lg font-bold text-black">
                    {formatINR(b.total_amount)}
                  </p>
                  <p className="text-[11px] text-zinc-500">Booking total</p>
                </div>
                {invite && <InviteRow invite={invite} className="w-full border-t border-black/10 pt-3" />}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
