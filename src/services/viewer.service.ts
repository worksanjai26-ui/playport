import { getAuthenticatedUser, type AuthenticatedContext } from "@/services/auth.service";

export interface Viewer {
  /** Authoritative signed-in account only (never auto-signs in a fake demo player). */
  user: AuthenticatedContext | null;
  /** Always false in auth-enforced mode. */
  demo: boolean;
  /** Real account id when signed in. */
  realUserId?: string;
}

/**
 * Resolves the signed-in account strictly without falling back to any demo user.
 */
export async function getViewer(): Promise<Viewer> {
  const user = await getAuthenticatedUser();
  if (user) return { user, demo: false, realUserId: user.userId };
  return { user: null, demo: false };
}
