"use client";

import Link from "next/link";
import { CalendarPlus, Coins, Flag, MapPin, Navigation, Receipt, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CheckmarkDraw } from "@/components/ui/checkmark-draw";
import { NotifyAsk } from "@/components/customer/notify-ask";
import { InviteButton } from "@/components/customer/invite-players";
import type { InviteBooking } from "@/lib/invites";
import { COIN_RATE } from "@/lib/wallet";

const IST = "Asia/Kolkata";
const day = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: IST, weekday: "short", day: "numeric", month: "short" }).format(d);
const time = (d: Date) => new Intl.DateTimeFormat("en-US", { timeZone: IST, hour: "numeric", minute: "2-digit", hour12: true }).format(d);
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/** A calendar file for the game, made on the device (nothing is uploaded). */
function calendarHref(o: { title: string; where: string; start: Date; end: Date; ref: string }) {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PlayPort//Booking//EN",
    "BEGIN:VEVENT",
    `UID:${o.ref}@playport`,
    `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(o.start)}`,
    `DTEND:${f(o.end)}`,
    `SUMMARY:${o.title}`,
    `LOCATION:${o.where.replace(/[,;]/g, " ")}`,
    `DESCRIPTION:Booking ref ${o.ref}. Reach 10 minutes early.`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    "DESCRIPTION:Game in 2 hours",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}

export function BookingConfirmed({
  pendingApproval,
  bookingRef,
  venueName,
  venueAddress,
  lat,
  lng,
  court,
  start,
  end,
  paid,
  saved,
  invite,
  onBookAnother,
}: {
  pendingApproval: boolean;
  bookingRef: string;
  venueName: string;
  venueAddress: string;
  lat: number;
  lng: number;
  court: string;
  start: Date;
  end: Date;
  paid: number;
  saved: number;
  /** This booking, when it has room for more players. */
  invite: InviteBooking | null;
  onBookAnother: () => void;
}) {
  const coins = Math.round(paid * COIN_RATE);
  const arrive = new Date(start.getTime() - 10 * 60 * 1000);

  const next = [
    pendingApproval
      ? {
          icon: Timer,
          when: "Next 2 hours",
          what: `${venueName} accepts or declines your request. If they decline, the full ${inr(paid)} goes back to you.`,
        }
      : { icon: Receipt, when: "Now", what: `Paid ${inr(paid)}${saved > 0 ? `, saved ${inr(saved)}` : ""}. Your booking is in My bookings.` },
    { icon: MapPin, when: `${day(start)}, ${time(arrive)}`, what: `Reach 10 minutes early. Show ref ${bookingRef} at the desk for ${court}.` },
    { icon: Flag, when: `${time(start)} to ${time(end)}`, what: "Your game." },
    { icon: Coins, when: "After you play", what: `${inr(coins)} in coins lands in your wallet. Rate the game in one tap.` },
  ];

  return (
    <div className="animate-fade-up mt-6" role="status">
      <div className="text-center">
        <CheckmarkDraw />
        <h3 className="mt-4 text-xl font-bold text-black">{pendingApproval ? "Request sent!" : "You're booked!"}</h3>
        <p className="mt-1 text-sm text-zinc-700">
          {court} · {day(start)}, {time(start)}
        </p>
        <p className="mt-1 text-xs text-zinc-600">
          Booking ref <span className="font-semibold text-black tabular-nums">{bookingRef}</span>
        </p>
      </div>

      <div className="mt-6 rounded-2xl border border-black/10 p-4">
        <p className="text-xs font-bold text-zinc-600">What happens next</p>
        <ol className="mt-3 space-y-3">
          {next.map((n, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700">
                <n.icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-black">{n.when}</p>
                <p className="text-sm text-zinc-700">{n.what}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {invite && (
        <div className="mt-3 rounded-2xl border border-black/10 p-4">
          <p className="text-sm font-bold text-black">Need more players?</p>
          <p className="mt-1 text-sm text-zinc-700">
            {pendingApproval
              ? "Once the arena accepts, you can invite players from My bookings."
              : "Publish an invite so others can join and share the cost. You can also do this later from My bookings."}
          </p>
          {!pendingApproval && <InviteButton bookings={[invite]} className="mt-3 w-full" />}
        </div>
      )}

      <div className="mt-3 empty:hidden">
        <NotifyAsk />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
        <a
          href={calendarHref({ title: `${venueName} · ${court}`, where: venueAddress, start, end, ref: bookingRef })}
          download={`playport-${bookingRef}.ics`}
        >
          <Button type="button" variant="outline" className="w-full px-3">
            <CalendarPlus className="h-4 w-4" /> Add to calendar
          </Button>
        </a>
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`} target="_blank" rel="noreferrer">
          <Button type="button" variant="outline" className="w-full px-3">
            <Navigation className="h-4 w-4" /> Get directions
          </Button>
        </a>
      </div>
      <div className="mt-2 grid gap-2">
        <Link href="/bookings">
          <Button variant="accent" size="lg" className="w-full">
            View my booking
          </Button>
        </Link>
        <Button type="button" variant="ghost" size="lg" className="w-full" onClick={onBookAnother}>
          Book another slot
        </Button>
      </div>
    </div>
  );
}
