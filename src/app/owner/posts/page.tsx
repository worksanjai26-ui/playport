import { OwnerPostsClient } from "@/components/owner/owner-posts-client";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getCommunityFeed } from "@/services/social.service";
import { searchVenues } from "@/services/venue.service";

export const metadata = { title: "Arena Posts — Owner Studio" };

export default async function OwnerPostsPage() {
  const [authUser, { posts }, { venues }] = await Promise.all([
    getAuthenticatedUser(),
    getCommunityFeed({ postType: "POST" }),
    searchVenues({ sort: "popular" }),
  ]);

  const ownerName = authUser?.fullName ?? "Arena Partner";
  const ownerUsername = ownerName.toLowerCase().replace(/[^a-z0-9]+/g, ".");

  return (
    <OwnerPostsClient
      initialPosts={posts}
      venues={venues}
      ownerName={ownerName}
      ownerUsername={ownerUsername}
    />
  );
}
