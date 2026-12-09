import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AdminPaymentsPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-black uppercase text-[#09090B]">
            Payments &amp; Commission Settings
          </h1>
          <p className="text-sm text-zinc-500">
            Commission percentages are stored in `commission_settings` (default 10% platform
            commission) and snapshotted onto every booking at creation time.
          </p>
        </div>
        <Badge variant="accent">Prototype: Simulated Gateway</Badge>
      </div>
      <Card>
        <CardHeader><h2 className="font-display text-xl font-extrabold uppercase text-[#09090B]">Active Commission Rules</h2></CardHeader>
        <CardContent className="text-sm text-slate-600">
          Default configuration: <strong>10.00% Platform Commission</strong> +{" "}
          <strong>₹25 Convenience Fee</strong> + <strong>18% GST on Fee</strong>.
        </CardContent>
      </Card>
    </div>
  );
}
