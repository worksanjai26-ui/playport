import { NextResponse } from "next/server";
import {
  ensureDriveFolder,
  getGoogleOAuthClientConfig,
  saveStoredDriveConfig,
  verifyDriveOAuthState,
} from "@/lib/gdrive-store";
import { getAdminSession } from "@/services/auth.service";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.redirect(new URL("/login?portal=owner", request.url));
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  if (oauthError) {
    return NextResponse.redirect(
      new URL(`/admin/dashboard?gdriveError=${encodeURIComponent(oauthError)}`, request.url)
    );
  }

  if (!code || !verifyDriveOAuthState(state, session.email)) {
    return NextResponse.redirect(
      new URL("/admin/dashboard?gdriveError=invalid_oauth_state", request.url)
    );
  }

  const { clientId, clientSecret, hasClient } = getGoogleOAuthClientConfig();
  if (!hasClient) {
    return NextResponse.redirect(
      new URL("/admin/dashboard?gdriveError=missing_client_config", request.url)
    );
  }

  const redirectUri = `${url.origin}/api/storage/gdrive/callback`;

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(
        new URL("/admin/dashboard?gdriveError=token_exchange_failed", request.url)
      );
    }

    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
    };

    let folderId: string | null = null;
    if (tokenJson.access_token) {
      folderId = await ensureDriveFolder(tokenJson.access_token);
    }

    if (tokenJson.refresh_token) {
      saveStoredDriveConfig({
        refreshToken: tokenJson.refresh_token,
        folderId: folderId ?? undefined,
      });
    }

    const redirectTarget = new URL("/admin/dashboard", request.url);
    redirectTarget.searchParams.set("gdrive", "connected");
    if (folderId) redirectTarget.searchParams.set("folderId", folderId);
    if (tokenJson.refresh_token) {
      // Display once to Admin in query/UI? Safer: render short HTML page with copy box instead of URL query param!
      const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>PlayPort — 5 TB Google Drive Connected</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #09090B; color: #fff; margin: 0; padding: 32px; display: flex; justify-content: center; }
    .card { max-width: 640px; width: 100%; background: #141418; border: 1px solid #27272A; border-radius: 20px; padding: 28px; }
    .badge { display: inline-block; background: #FF5500; color: #fff; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 999px; text-transform: uppercase; letter-spacing: .06em; }
    h1 { font-size: 22px; margin: 14px 0 8px; }
    p { color: #A1A1AA; font-size: 14px; line-height: 1.5; }
    pre { background: #09090B; border: 1px solid #27272A; border-radius: 12px; padding: 14px; overflow-x: auto; font-size: 12px; color: #F4F4F5; user-select: all; }
    a.btn { display: inline-block; margin-top: 18px; background: #FF5500; color: #fff; text-decoration: none; font-weight: 700; padding: 11px 18px; border-radius: 10px; font-size: 13px; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">5 TB Google Drive Connected</span>
    <h1>Google Drive Storage Linked Successfully</h1>
    <p>Your local server has saved the Drive connection. To make Vercel use this exact 5 TB Google account across all serverless deployments, copy these two lines into <strong>Vercel Project → Settings → Environment Variables</strong> (and your <code>.env.local</code>):</p>
    <pre>GOOGLE_REFRESH_TOKEN=${tokenJson.refresh_token}
${folderId ? `GOOGLE_DRIVE_FOLDER_ID=${folderId}` : ""}</pre>
    <a class="btn" href="/admin/dashboard">Return to Admin Dashboard</a>
  </div>
</body>
</html>`;
      return new NextResponse(html, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.redirect(redirectTarget);
  } catch {
    return NextResponse.redirect(
      new URL("/admin/dashboard?gdriveError=unexpected_error", request.url)
    );
  }
}
