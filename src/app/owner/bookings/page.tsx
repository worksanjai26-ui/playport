import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function OwnerBookingsPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-black uppercase text-[#09090B]">Venue Bookings</h1>
        <p className="text-sm text-zinc-500">
          Instant-booking venues confirm automatically after payment verification;
          approval-based venues appear under `PENDING_APPROVAL` for owner action.
        </p>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-display text-xl font-extrabold uppercase text-[#09090B]">Booking Queue</h2>
        </CardHeader>
        <CardContent className="text-sm text-slate-500">
          Sign in as a verified venue owner with Supabase connected to manage live bookings
          for your facilities.
        </CardContent>
      </Card>
    </div>
  );
}
