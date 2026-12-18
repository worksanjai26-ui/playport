import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Pricing" };

const PRICING_MODELS = [
  { name: "By the hour", example: "Turf: ₹1,200 an hour, ₹1,600 in peak hours (6 PM – 10 PM)" },
  { name: "Per court, by the hour", example: "Badminton: ₹450 a court an hour, ₹650 on weekends" },
  { name: "Day, week or month passes", example: "Gym: ₹299 for a day, ₹1,199 for a week" },
  { name: "Per person or per session", example: "Swimming: ₹350 a person for a 60-minute session" },
  { name: "Per game", example: "Bowling: ₹380 a game, per lane" },
];

export default function OwnerPricingPage() {
  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold uppercase text-black sm:text-3xl">
          Pricing
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Choose how each court or turf is charged. You can set peak-hour and weekend rates, plus
          the shortest and longest booking you accept.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {PRICING_MODELS.map((item) => (
          <Card key={item.name}>
            <CardContent className="space-y-1 p-5">
              <p className="text-base font-bold text-black">{item.name}</p>
              <p className="text-sm text-zinc-600">{item.example}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
