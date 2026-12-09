import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function OwnerAvailabilityPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-black uppercase text-[#09090B]">
          Availability &amp; Operating Hours
        </h1>
        <p className="text-sm text-zinc-500">
          Weekly operating hours, break periods, holidays, and resource-level manual blocks
          (`operating_hours` &amp; `availability_blocks`).
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="font-display text-xl font-extrabold uppercase text-[#09090B]">
            Automatic Double-Booking &amp; Block Protection
          </h2>
          <Badge variant="success">Asia/Kolkata IST</Badge>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-600">
          <p>
            Any slot overlapping an `availability_blocks` entry (`HOLIDAY`, `MAINTENANCE`,
            `MANUAL_BLOCK`, `SPECIAL_CLOSURE`) is automatically rejected by
            `create_booking_with_hold` at the PostgreSQL layer.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
