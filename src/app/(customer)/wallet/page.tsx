import { Wallet } from "lucide-react";
import { SignInPrompt } from "@/components/common/sign-in-prompt";
import { WalletScreen } from "@/components/customer/wallet-screen";
import { DEMO_BOOKINGS, DEMO_PROFILE_SETTINGS } from "@/lib/demo/demo-data";
import { getExtendedProfileSettings } from "@/services/social.service";
import { buildWallet } from "@/lib/wallet";
import { getCustomerBookings } from "@/services/booking.service";
import { getViewer } from "@/services/viewer.service";

export const metadata = { title: "Wallet" };

export default async function WalletPage() {
  const { user: authUser, demo, realUserId } = await getViewer();

  if (!authUser) {
    return (
      <SignInPrompt
        icon={Wallet}
        title="Your wallet"
        body="Log in to see the coins you earn from every game."
        perks={["5% back on every game", "See when coins expire", "Track every coin you earn"]}
        next="/wallet"
      />
    );
  }

  const [bookings, settings] = await Promise.all([
    realUserId ? getCustomerBookings(realUserId) : Promise.resolve(demo ? DEMO_BOOKINGS : []),
    demo || !realUserId ? Promise.resolve(DEMO_PROFILE_SETTINGS) : getExtendedProfileSettings(realUserId, authUser.fullName),
  ]);
  return (
    <WalletScreen
      wallet={buildWallet(bookings)}
      username={settings.username}
    />
  );
}
