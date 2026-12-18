import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatINR } from "@/lib/utils";

export const metadata = { title: "Earnings" };

export default function OwnerEarningsPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-extrabold uppercase text-black">Earnings &amp; Reports</h1>
        <p className="text-sm text-zinc-500">
          Worked out from your paid bookings, after PlayPort&apos;s commission.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader><span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Gross Revenue</span></CardHeader>
          <CardContent><span className="font-mono-tech text-2xl font-extrabold text-black">{formatINR(0)}</span></CardContent>
        </Card>
        <Card>
          <CardHeader><span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Platform Commission (10%)</span></CardHeader>
          <CardContent><span className="font-mono-tech text-2xl font-extrabold text-zinc-700">{formatINR(0)}</span></CardContent>
        </Card>
        <Card>
          <CardHeader><span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Net Owner Earnings</span></CardHeader>
          <CardContent><span className="font-mono-tech text-2xl font-extrabold text-black">{formatINR(0)}</span></CardContent>
        </Card>
      </div>
    </div>
  );
}
