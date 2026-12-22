/**
 * Refer a friend: what each side gets, and the player's share code.
 * Rewards are shown as "starting soon" until referral tracking (who invited
 * whom, and crediting the coins) is built on the server.
 */
export const REFERRAL = {
  /** Coins the inviter gets once the friend finishes their first game. */
  youGet: 100,
  /** Off the friend's first booking. */
  friendGets: 100,
  live: false,
};

export function referralCode(username: string) {
  return `PLAY-${username.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 10) || "FRIEND"}`;
}
