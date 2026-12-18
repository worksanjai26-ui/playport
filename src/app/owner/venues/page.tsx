import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { VenueCreateForm } from "@/components/owner/venue-create-form";

export const metadata = { title: "My venues" };

export default function OwnerVenuesPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold uppercase text-black">
            Business &amp; Venue Management
          </h1>
          <p className="text-sm text-zinc-500">
            Register businesses, add venues with multiple courts/resources, and submit for
            admin review.
          </p>
        </div>
        <Badge variant="accent">Approval Status: DRAFT &rarr; SUBMITTED &rarr; APPROVED</Badge>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-black">
            Register / Submit New Venue
          </h2>
          <p className="text-xs text-zinc-500">
            Save it as a draft, or submit it for review. Our team checks every venue before it goes live.
          </p>
        </CardHeader>
        <CardContent>
          <VenueCreateForm />
        </CardContent>
      </Card>
    </div>
  );
}
