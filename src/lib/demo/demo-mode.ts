/**
 * Demo mode fills the app with a sample signed-in player (profile, posts,
 * reels, bookings) so screens look real while we build and test.
 *
 * - On by default in `npm run dev`.
 * - Off by default in production builds (`npm run build` / deployed site).
 * - Override either way with NEXT_PUBLIC_DEMO_MODE=true or =false
 *   (for example to show demo data on a staging deploy).
 *
 * A real signed-in user always wins over the demo player.
 */
export function isDemoMode(): boolean {
  const flag = process.env.NEXT_PUBLIC_DEMO_MODE;
  if (flag === "true") return true;
  if (flag === "false") return false;
  return process.env.NODE_ENV !== "production";
}
