import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const metadata = { title: "Venue bookings" };

export default function OwnerBookingsPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-extrabold uppercase text-black">Venue Bookings</h1>
        <p className="text-sm text-zinc-500">
          Instant-booking venues confirm automatically after payment verification;
          other bookings wait here for you to accept or decline.
        </p>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-display text-xl font-extrabold uppercase text-black">Booking Queue</h2>
        </CardHeader>
        <CardContent className="text-sm text-slate-500">
          Sign in as a verified venue owner to manage bookings for your venues.
        </CardContent>
      </Card>
    </div>
  );
}
