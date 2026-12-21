import { NextResponse } from "next/server";
import { createDriveOAuthState, getGoogleOAuthClientConfig } from "@/lib/gdrive-store";
import { getAdminSession } from "@/services/auth.service";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 401 });
  }

  const { clientId, hasClient } = getGoogleOAuthClientConfig();
  if (!hasClient) {
    return NextResponse.json(
      {
        error:
          "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not set in environment variables yet.",
      },
      { status: 400 }
    );
  }

  const origin = new URL(request.url).origin;
  const redirectUri = `${origin}/api/storage/gdrive/callback`;
  const state = createDriveOAuthState(session.email);

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "https://www.googleapis.com/auth/drive.file");
  authUrl.searchParams.set("access_type", "offline");
  // Prompt account picker + consent so the admin can sign into their 5 TB Google account cleanly
  authUrl.searchParams.set("prompt", "consent select_account");
  authUrl.searchParams.set("state", state);

  return NextResponse.redirect(authUrl.toString());
}
