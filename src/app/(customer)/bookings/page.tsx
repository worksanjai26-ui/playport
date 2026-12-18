import Link from "next/link";
import { CalendarCheck, AlertCircle } from "lucide-react";
import { Badge, formatStatus } from "@/components/ui/badge";
import { SignInPrompt } from "@/components/common/sign-in-prompt";
import { Button } from "@/components/ui/button";
import { getViewer } from "@/services/viewer.service";
import { DEMO_BOOKINGS } from "@/lib/demo/demo-data";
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

  const bookings = realUserId ? await getCustomerBookings(realUserId) : demo ? DEMO_BOOKINGS : [];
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
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold uppercase text-black">
            My Bookings
          </h1>
          <p className="text-sm text-zinc-500">
            Times are shown in IST
          </p>
        </div>
        <Link href="/explore">
          <Button variant="accent" size="sm">Book Another Arena</Button>
        </Link>
      </div>

      <div className="mt-6 flex gap-2 border-b border-black/10 pb-3 overflow-x-auto">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={`/bookings?tab=${tab.key}`}
            className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
              currentTab.key === tab.key
                ? "bg-[#09090B] text-white"
                : "bg-white text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-zinc-400" />
            <p className="mt-3 text-sm font-semibold text-zinc-700">
              No {currentTab.label.toLowerCase()} bookings found.
            </p>
            <Link href="/explore" className="mt-3 inline-block text-xs font-bold uppercase tracking-wider text-black">
              Discover Chennai arenas &rarr;
            </Link>
          </div>
        ) : (
          filtered.map((b: {
            id: string;
            booking_reference: string;
            status: string;
            total_amount: number;
            venues?: { name?: string; locality?: string };
            booking_items?: Array<{
              start_at: string;
              end_at: string;
              venue_resources?: { name?: string };
            }>;
          }) => {
            const firstItem = b.booking_items?.[0];
            return (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white p-5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-xs font-bold text-black">
                      {b.booking_reference}
                    </span>
                    <Badge>{formatStatus(b.status)}</Badge>
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold uppercase text-black">
                    {b.venues?.name ?? "Venue"}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    {firstItem?.venue_resources?.name ?? "Resource"} •{" "}
                    {firstItem ? formatDateIST(firstItem.start_at) : ""} •{" "}
                    {firstItem
                      ? `${formatTimeIST(firstItem.start_at)} – ${formatTimeIST(firstItem.end_at)}`
                      : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono-tech text-lg font-bold text-black">
                    {formatINR(b.total_amount)}
                  </p>
                  <p className="text-[11px] text-zinc-500">Booking total</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
