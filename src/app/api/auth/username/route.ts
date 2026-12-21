import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/services/auth.service";
import { checkUsername } from "@/services/username.service";

/** Live check for the sign-up and edit-profile forms: GET /api/auth/username?u=name */
export async function GET(request: Request) {
  const u = new URL(request.url).searchParams.get("u") ?? "";
  const me = await getAuthenticatedUser();
  const result = await checkUsername(u, me?.userId);
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
