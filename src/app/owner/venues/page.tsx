import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { VenueCreateForm } from "@/components/owner/venue-create-form";

export default function OwnerVenuesPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-black uppercase text-[#09090B]">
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
          <h2 className="text-base font-bold text-[#09090B]">
            Register / Submit New Venue
          </h2>
          <p className="text-xs text-zinc-500">
            Enforces RLS: owners can only create DRAFT or SUBMITTED records for their own
            account (`owner_id`).
          </p>
        </CardHeader>
        <CardContent>
          <VenueCreateForm />
        </CardContent>
      </Card>
    </div>
  );
}
