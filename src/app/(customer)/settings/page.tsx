import { SettingsScreen } from "@/components/customer/settings-screen";
import { getExtendedProfileSettings } from "@/services/social.service";
import { getBlockedIds } from "@/services/safety.service";
import { canUseInvite } from "@/services/referral.service";
import { getViewer } from "@/services/viewer.service";
import { DEMO_PROFILE_SETTINGS } from "@/lib/demo/demo-data";

export const metadata = { title: "Settings" };

// Signed-out visitors are sent to /login by the (customer) layout.
export default async function SettingsPage() {
  const { user, demo, realUserId } = await getViewer();
  const [settings, blocked, inviteOpen] = await Promise.all([
    demo ? DEMO_PROFILE_SETTINGS : getExtendedProfileSettings(realUserId, user?.fullName),
    getBlockedIds(realUserId),
    canUseInvite(realUserId),
  ]);
  return <SettingsScreen settings={settings} fullName={user?.fullName ?? ""} blockedCount={blocked.length} inviteOpen={inviteOpen} />;
}
