import { NextResponse, type NextRequest } from "next/server";
import { adminSiteAllows, isAdminSite } from "@/lib/admin-site";

/** Only does something on the admin link (see lib/admin-site). The normal site passes straight through. */
export function proxy(request: NextRequest) {
  if (!isAdminSite()) return NextResponse.next();
  const { pathname } = request.nextUrl;

  let response: NextResponse;
  if (pathname === "/" || pathname === "/admin") {
    response = NextResponse.redirect(new URL("/admin/dashboard", request.url));
  } else if (pathname === "/login") {
    response = NextResponse.rewrite(new URL("/admin-login", request.url));
  } else if (adminSiteAllows(pathname, request.method)) {
    response = NextResponse.next();
  } else if (pathname.startsWith("/api/")) {
    response = NextResponse.json({ error: "Not found" }, { status: 404 });
  } else {
    response = NextResponse.redirect(new URL("/login", request.url));
  }
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/((?!_next/|images/|fonts/|icon.png|favicon.ico).*)"],
};
