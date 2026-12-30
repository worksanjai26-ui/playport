"use client";

import { useState } from "react";
import { setPlace, useRestorePlace } from "@/lib/place";
import Link from "next/link";
import { CalendarCheck, ArrowRight } from "lucide-react";
import { Badge, formatStatus } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { InviteRow } from "@/components/customer/invite-players";
import type { BookingInvite } from "@/lib/invites";
import { BOOKING_EMPTY } from "@/lib/booking-empty";
import { formatDateIST, formatINR, formatTimeIST } from "@/lib/utils";

export interface RawProfileBooking {
  id: string;
  booking_reference: string;
  status: string;
  total_amount: number;
  venues?: { name?: string; slug?: string; locality?: string } | null;
  booking_items?: Array<{
    start_at: string;
    end_at: string;
    venue_resources?: { name?: string } | null;
  }>;
}

const TABS = [
  { key: "upcoming", label: "Upcoming", statuses: ["CONFIRMED"] },
  { key: "pending", label: "Pending", statuses: ["PENDING_PAYMENT", "PENDING_APPROVAL"] },
  { key: "completed", label: "Completed", statuses: ["COMPLETED"] },
  { key: "cancelled", label: "Cancelled", statuses: ["CANCELLED", "EXPIRED", "REJECTED"] },
] as const;

export function BookingHistory({
  bookings,
  authenticated,
  invites,
}: {
  bookings: RawProfileBooking[];
  authenticated: boolean;
  /** By booking id: its published invite, or the booking to invite with. */
  invites: Record<string, BookingInvite>;
}) {
  type Tab = (typeof TABS)[number]["key"];
  const [activeTab, setTabState] = useState<Tab>("upcoming");
  useRestorePlace((place) => {
    if (place.filter) setTabState(place.filter as Tab);
  });
  function setActiveTab(next: Tab) {
    setTabState(next);
    setPlace({ filter: next }, "replace");
  }
  const current = TABS.find((t) => t.key === activeTab) ?? TABS[0];
  const filtered = bookings.filter((b) =>
    (current.statuses as readonly string[]).includes(b.status)
  );

  if (!authenticated) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center">
        <CalendarCheck className="mx-auto h-9 w-9 text-brand" />
        <h3 className="mt-3 font-display text-xl font-extrabold text-black">
          Sign in to sync your live bookings
        </h3>
        <p className="mt-1 text-xs text-zinc-500">
          View upcoming confirmed slots, test payment receipts, and manage cancellations across arenas.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <Link href="/login">
            <Button variant="accent" size="sm">
              Sign In
            </Button>
          </Link>
          <Link href="/explore">
            <Button variant="outline" size="sm">
              Explore Venues
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:-mx-6 sm:px-6">
        <div className="flex gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`h-10 whitespace-nowrap rounded-xl px-4 text-[13px] font-bold cursor-pointer transition-colors ${
                activeTab === t.key
                  ? "bg-brand text-white"
                  : "border border-black/10 bg-white text-zinc-600 hover:border-brand"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <Link
          href="/bookings"
          className="shrink-0 text-xs font-bold text-black hover:underline inline-flex items-center gap-1"
        >
          Full view <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={BOOKING_EMPTY[current.key].title}
          body={BOOKING_EMPTY[current.key].body}
          action={{ label: "Find an arena", href: "/explore" }}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const first = b.booking_items?.[0];
            return (
              <div
                key={b.id}
                className="relative flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white p-4 transition-colors has-[a:hover]:border-brand/60"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-xs font-bold text-black">
                      {b.booking_reference}
                    </span>
                    <Badge variant={b.status === "CONFIRMED" ? "success" : "default"}>
                      {formatStatus(b.status)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm font-bold text-black">
                    {b.venues?.slug ? (
                      // The whole card opens the arena, to see it or book again.
                      <Link href={`/venues/${b.venues.slug}`} className="after:absolute after:inset-0 after:rounded-2xl after:content-['']">
                        {b.venues?.name ?? "PlayPort Venue"}
                      </Link>
                    ) : (
                      (b.venues?.name ?? "PlayPort Venue")
                    )}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {first?.venue_resources?.name ?? "Primary Slot"}
                    {first
                      ? ` • ${formatDateIST(first.start_at)} (${formatTimeIST(first.start_at)} – ${formatTimeIST(first.end_at)})`
                      : ""}
                  </p>
                </div>
                <p className="text-base font-extrabold text-black tabular-nums">
                  {formatINR(b.total_amount)}
                </p>
                {invites[b.id] && <InviteRow invite={invites[b.id]} className="w-full border-t border-black/10 pt-3" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
