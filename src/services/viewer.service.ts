import { DEMO_USER } from "@/lib/demo/demo-data";
import { isDemoMode } from "@/lib/demo/demo-mode";
import { getAuthenticatedUser, type AuthenticatedContext } from "@/services/auth.service";

export interface Viewer {
  /** The person the customer screens are shown for: the real user, or the demo player. */
  user: AuthenticatedContext | null;
  /** True when `user` is the demo player, not a real signed-in account. */
  demo: boolean;
  /** Real account id only (never the demo id), for database queries. */
  realUserId?: string;
}

/**
 * For customer pages only. API routes and owner/admin areas must keep using
 * getAuthenticatedUser(), so the demo player can never pass an auth check.
 */
export async function getViewer(): Promise<Viewer> {
  const user = await getAuthenticatedUser();
  if (user) return { user, demo: false, realUserId: user.userId };
  if (isDemoMode()) return { user: DEMO_USER, demo: true };
  return { user: null, demo: false };
}
