import { MessagesSearchScreen } from "@/components/customer/messages-search-screen";
import { getViewer } from "@/services/viewer.service";
import { getCommunityFeed, getConversationsForUser } from "@/services/social.service";

export const metadata = { title: "Search messages" };

export default async function MessagesSearchPage() {
  const { realUserId } = await getViewer();
  const [{ conversations }, { profiles }] = await Promise.all([
    getConversationsForUser(realUserId),
    getCommunityFeed({ postType: "POST", userId: realUserId }),
  ]);
  return <MessagesSearchScreen conversations={conversations} profiles={profiles} />;
}
