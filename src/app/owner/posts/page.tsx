import { OwnerPostsClient } from "@/components/owner/owner-posts-client";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getCommunityFeed, getExtendedProfileSettings } from "@/services/social.service";
import { searchVenues } from "@/services/venue.service";
import { getOwnerOverview } from "@/services/owner.service";

export const metadata = { title: "Posts · Owner Studio" };

export default async function OwnerPostsPage() {
  const authUser = await getAuthenticatedUser();
  const userId = authUser?.userId;
  const [{ posts }, { venues }, overview, settings] = await Promise.all([
    getCommunityFeed({ postType: "POST", userId }),
    searchVenues({ sort: "popular" }),
    userId ? getOwnerOverview(userId) : Promise.resolve({ venues: [], bookings: [] }),
    getExtendedProfileSettings(userId, authUser?.fullName),
  ]);

  // Only this owner's own posts, and only their own venues to tag.
  const mine = userId ? posts.filter((p) => p.author_id === userId) : [];
  const ownIds = new Set(overview.venues.map((v) => v.id));
  const ownVenues = venues.filter((v) => ownIds.has(v.id));

  const ownerName = authUser?.fullName ?? "Arena owner";
  const ownerUsername = settings.username || ownerName.toLowerCase().replace(/[^a-z0-9]+/g, ".");

  return (
    <OwnerPostsClient initialPosts={mine} venues={ownVenues} ownerName={ownerName} ownerUsername={ownerUsername} />
  );
}
