import { BlockedPeople } from "@/components/customer/blocked-people";
import { getBlockedPeople } from "@/services/safety.service";
import { getViewer } from "@/services/viewer.service";

export const metadata = { title: "Blocked accounts" };

export default async function BlockedAccountsPage() {
  const { realUserId } = await getViewer();
  return <BlockedPeople people={await getBlockedPeople(realUserId)} />;
}
