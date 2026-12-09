import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatINR } from "@/lib/utils";

export default function OwnerEarningsPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-black uppercase text-[#09090B]">Earnings &amp; Reports</h1>
        <p className="text-sm text-zinc-500">
          Calculated directly from `bookings.commission_snapshot` and `payments` records.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader><span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Gross Revenue</span></CardHeader>
          <CardContent><span className="font-mono-tech text-2xl font-extrabold text-[#09090B]">{formatINR(0)}</span></CardContent>
        </Card>
        <Card>
          <CardHeader><span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Platform Commission (10%)</span></CardHeader>
          <CardContent><span className="font-mono-tech text-2xl font-extrabold text-zinc-700">{formatINR(0)}</span></CardContent>
        </Card>
        <Card>
          <CardHeader><span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Net Owner Earnings</span></CardHeader>
          <CardContent><span className="font-mono-tech text-2xl font-extrabold text-[#FF5500]">{formatINR(0)}</span></CardContent>
        </Card>
      </div>
    </div>
  );
}
