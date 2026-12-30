/**
 * The Admin Console can run on its own link: the same code, with ADMIN_SITE=1 set on the server.
 * There, only the admin pages exist and only one account can sign in. Nobody can be added.
 */
export const isAdminSite = () => process.env.ADMIN_SITE === "1";

/** The one account allowed on the admin link: the first email in ADMIN_ALLOWLIST_EMAILS. */
export const adminSiteEmail = () => (process.env.ADMIN_ALLOWLIST_EMAILS ?? "").split(",")[0].trim().toLowerCase();

/** Everything sign-in needs is set. Until then nobody gets in. */
export const adminSiteReady = () =>
  Boolean(adminSiteEmail() && process.env.ADMIN_LOCAL_PASSWORD_HASH?.includes(":") && (process.env.ADMIN_SESSION_SECRET ?? "").length >= 32);

/** What the admin link serves. Everything else (player and owner pages, sign-up) is switched off. */
export function adminSiteAllows(path: string, method: string): boolean {
  if (path === "/admin" || path.startsWith("/admin/")) return true;
  if (path === "/api/admin" || path.startsWith("/api/admin/")) return true;
  if (path === "/api/auth/logout") return true;
  // Photos of reported posts.
  return path.startsWith("/api/storage/file/") && method === "GET";
}
