import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Payments" };

export default function AdminPaymentsPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold uppercase text-black">
            Payments &amp; Commission Settings
          </h1>
          <p className="text-sm text-zinc-500">
            PlayPort takes a 10% commission by default. The rate at the time of booking is kept with each booking, so later changes don&apos;t affect it.
          </p>
        </div>
        <Badge variant="accent">Prototype: Simulated Gateway</Badge>
      </div>
      <Card>
        <CardHeader><h2 className="font-display text-xl font-extrabold uppercase text-black">Active Commission Rules</h2></CardHeader>
        <CardContent className="text-sm text-slate-600">
          Default configuration: <strong>10.00% Platform Commission</strong> +{" "}
          <strong>₹25 Convenience Fee</strong> + <strong>18% GST on Fee</strong>.
        </CardContent>
      </Card>
    </div>
  );
}
