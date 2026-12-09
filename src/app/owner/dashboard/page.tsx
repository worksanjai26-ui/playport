import Link from "next/link";
import {
  Building2,
  CalendarCheck,
  Clock,
  IndianRupee,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function OwnerDashboardPage() {
  const configured = isSupabaseConfigured();

  const metrics = [
    { label: "Total Venues", value: "0", note: "Approved & Draft facilities", icon: Building2 },
    { label: "Total Bookings", value: "0", note: "All-time reservations", icon: CalendarCheck },
    { label: "Today's Bookings", value: "0", note: "Scheduled today (IST)", icon: Clock },
    { label: "Upcoming Bookings", value: "0", note: "Confirmed future slots", icon: TrendingUp },
    { label: "Completed Bookings", value: "0", note: "Fulfilled sessions", icon: CheckCircle2 },
    { label: "Pending Bookings", value: "0", note: "Awaiting payment / approval", icon: AlertCircle },
    { label: "Total Booking Revenue", value: formatINR(0), note: "Gross booking value", icon: IndianRupee },
    { label: "Monthly Revenue", value: formatINR(0), note: "Current billing month", icon: IndianRupee },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-black uppercase text-[#09090B]">
            Partner Overview
          </h1>
          <p className="text-sm text-zinc-500">
            Manage Chennai arenas, flexible pricing models, slot availability &amp; payouts.
          </p>
        </div>
        <Link href="/owner/venues">
          <Button variant="accent">+ Add Business / Venue</Button>
        </Link>
      </div>

      {!configured && (
        <div className="rounded-2xl border border-zinc-800 bg-[#09090B] p-4 text-xs text-zinc-300">
          Connect Supabase in <code className="font-mono-tech text-[#FF5500]">.env.local</code>{" "}
          and sign in as an <strong className="text-white">OWNER</strong> to populate live
          PostgreSQL metrics.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  {m.label}
                </span>
                <Icon className="h-4 w-4 text-[#FF5500]" />
              </CardHeader>
              <CardContent>
                <div className="font-mono-tech text-2xl font-extrabold text-[#09090B]">
                  {m.value}
                </div>
                <p className="mt-1 text-xs text-zinc-500">{m.note}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="font-display text-xl font-extrabold uppercase text-[#09090B]">
              Weekly Booking Volume
            </h2>
            <p className="text-xs text-zinc-500">
              Aggregated from `bookings` scoped by `owner_id` RLS policy
            </p>
          </CardHeader>
          <CardContent>
            <div className="flex h-44 items-end gap-3 rounded-xl bg-zinc-950 p-4">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                <div key={day} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full rounded-t-lg bg-[#FF5500]/40 h-3" />
                  <span className="font-mono-tech text-[11px] font-bold text-zinc-400">{day}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-display text-xl font-extrabold uppercase text-[#09090B]">
              Quick Partner Actions
            </h2>
            <p className="text-xs text-zinc-500">
              Owners cannot self-approve venues; Platform Admins review submissions.
            </p>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Link href="/owner/venues" className="rounded-xl border border-zinc-200 p-3.5 hover:border-[#FF5500]">
              <p className="text-sm font-bold text-[#09090B]">Register Business</p>
              <p className="text-xs text-zinc-500">Submit KYC docs &amp; GPS coordinates</p>
            </Link>
            <Link href="/owner/pricing" className="rounded-xl border border-zinc-200 p-3.5 hover:border-[#FF5500]">
              <p className="text-sm font-bold text-[#09090B]">Configure Pricing</p>
              <p className="text-xs text-zinc-500">Hourly, Pass, Per-Person or Per-Game</p>
            </Link>
            <Link href="/owner/availability" className="rounded-xl border border-zinc-200 p-3.5 hover:border-[#FF5500]">
              <p className="text-sm font-bold text-[#09090B]">Manage Schedule</p>
              <p className="text-xs text-zinc-500">Set hours, breaks &amp; manual blocks</p>
            </Link>
            <Link href="/owner/earnings" className="rounded-xl border border-zinc-200 p-3.5 hover:border-[#FF5500]">
              <p className="text-sm font-bold text-[#09090B]">View Net Payouts</p>
              <p className="text-xs text-zinc-500">After platform commission snapshot</p>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
