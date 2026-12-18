import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Availability" };

export default function OwnerAvailabilityPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-extrabold uppercase text-black">
          Availability &amp; Operating Hours
        </h1>
        <p className="text-sm text-zinc-500">
          Weekly opening hours, breaks, holidays and courts you&apos;ve blocked off.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="font-display text-xl font-extrabold uppercase text-black">
            Automatic Double-Booking &amp; Block Protection
          </h2>
          <Badge variant="success">Asia/Kolkata IST</Badge>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-600">
          <p>
            Players can&apos;t book a slot that falls on a holiday, maintenance time, special closure or a block you added.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
