import Link from "next/link";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getOwnerVenueDetails } from "@/services/owner.service";
import { CourtsEditor } from "@/components/owner/courts-editor";

export const metadata = { title: "Prices · Owner Studio" };

export default async function OwnerPricingPage() {
  const user = await getAuthenticatedUser();
  const details = user ? await getOwnerVenueDetails(user.userId) : [];
  if (details.length === 0) {
    return (
      <div className="rounded-2xl border border-black/10 bg-white p-4 text-sm text-zinc-600">
        <p>Add a venue first, then set what each court costs here.</p>
        <Link href="/owner/venues?add=1" className="mt-3 flex h-12 items-center justify-center rounded-full bg-brand font-semibold text-white">
          Add a venue
        </Link>
      </div>
    );
  }
  return <CourtsEditor details={details} />;
}
