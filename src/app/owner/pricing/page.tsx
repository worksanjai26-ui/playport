import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const PRICING_MODELS = [
  { model: "HOURLY", example: "Turf — ₹1,200/hr base, ₹1,600/hr peak (6 PM – 10 PM)" },
  { model: "COURT_HOURLY", example: "Badminton — ₹450/court/hr, ₹650/court/hr weekend" },
  { model: "DAILY_PASS / WEEKLY_PASS / MONTHLY_MEMBERSHIP", example: "Gym — ₹299 day pass, ₹1,199 weekly pass" },
  { model: "PER_PERSON / PER_SESSION", example: "Swimming — ₹350 per person per 60m session" },
  { model: "PER_GAME", example: "Bowling — ₹380 per game per lane" },
];

export default function OwnerPricingPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-black uppercase text-[#09090B]">
          Flexible Pricing Management
        </h1>
        <p className="text-sm text-zinc-500">
          Configure category-specific pricing models, peak-hour rates, weekend rates, and
          minimum/maximum durations stored in `pricing_rules`.
        </p>
      </div>

      <div className="grid gap-4">
        {PRICING_MODELS.map((item) => (
          <Card key={item.model}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="font-mono-tech text-sm font-bold text-[#09090B]">{item.model}</span>
              <Badge variant="accent">Supported in DB &amp; Pricing Engine</Badge>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-zinc-600">{item.example}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
