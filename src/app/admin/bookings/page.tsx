import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const metadata = { title: "All bookings" };

export default function AdminBookingsPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-extrabold uppercase text-black">Booking Monitoring</h1>
        <p className="text-sm text-zinc-500">
          Search booking IDs, filter by Chennai city/locality, venue, or booking status.
        </p>
      </div>
      <Card>
        <CardHeader><h2 className="font-display text-xl font-extrabold uppercase text-black">Platform Bookings</h2></CardHeader>
        <CardContent className="text-sm text-slate-500">
          Live bookings from `public.bookings` appear here for authorized admins.
        </CardContent>
      </Card>
    </div>
  );
}
