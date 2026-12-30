import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Payments" };

export default function AdminPaymentsPage() {
  return (
    <div className="max-w-6xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-black">
            Payments
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            PlayPort takes a 10% commission by default. The rate at the time of booking is kept with each booking, so later changes don&apos;t affect it.
          </p>
        </div>
        <Badge variant="accent">Test payments only</Badge>
      </div>
      <Card>
        <CardHeader><h2 className="text-base font-bold text-black">Commission</h2></CardHeader>
        <CardContent className="text-sm text-zinc-600">
          Default configuration: <strong>10% platform commission</strong> +{" "}
          <strong>₹25 convenience fee</strong> + <strong>18% GST on the fee</strong>.
        </CardContent>
      </Card>
    </div>
  );
}
