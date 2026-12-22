import { getAuthenticatedUser } from "@/services/auth.service";
import { getOwnerVenueDetails } from "@/services/owner.service";
import { ApprovalSteps } from "@/components/owner/approval-steps";
import { AddVenue } from "@/components/owner/add-venue";
import { OwnerVenueCard } from "@/components/owner/venue-card";

export const metadata = { title: "Venues · Owner Studio" };

export default async function OwnerVenuesPage({ searchParams }: { searchParams: Promise<{ add?: string }> }) {
  const [{ add }, user] = await Promise.all([searchParams, getAuthenticatedUser()]);
  const details = user ? await getOwnerVenueDetails(user.userId) : [];

  return (
    <div className="space-y-4">
      <AddVenue startOpen={add === "1" || details.length === 0} />

      {details.length === 0 ? (
        <section className="rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
          <p className="mb-3 text-sm font-bold text-black">How approval works</p>
          <ApprovalSteps />
        </section>
      ) : (
        <ul className="space-y-3">
          {details.map((d) => (
            <OwnerVenueCard key={d.venue.id} details={d} />
          ))}
        </ul>
      )}
    </div>
  );
}
