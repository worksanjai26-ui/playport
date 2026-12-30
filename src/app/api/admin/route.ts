import { NextResponse } from "next/server";
import { z } from "zod";
import { addAdminAllowlistEmail, removeAdminAllowlistEmail } from "@/lib/admin-auth";
import { isAdminSite } from "@/lib/admin-site";
import {
  getAdminSnapshot,
  removeOwnerAccount,
  removeUserAccount,
  toggleUserAccountStatus,
  updateOwnerVerificationStatus,
  updateVenueStatus,
} from "@/services/admin.service";
import { getAdminSession } from "@/services/auth.service";
import { getReports, setReportStatus } from "@/services/report.service";

const emailActionSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 401 });
  }

  const [snapshot, reports] = await Promise.all([getAdminSnapshot(), getReports()]);
  return NextResponse.json({ admin: session, ...snapshot, reports });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "";

  if (isAdminSite() && (action === "ADD_ADMIN_EMAIL" || action === "REMOVE_ADMIN_EMAIL")) {
    return NextResponse.json({ error: "This panel has one admin account. Others can't be added." }, { status: 403 });
  }

  switch (action) {
    case "ADD_ADMIN_EMAIL": {
      const parsed = emailActionSchema.safeParse({ email: body.email });
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Enter a valid email" },
          { status: 400 }
        );
      }
      const res = await addAdminAllowlistEmail(parsed.data.email);
      return NextResponse.json({ ok: true, emails: res.emails });
    }

    case "REMOVE_ADMIN_EMAIL": {
      const parsed = emailActionSchema.safeParse({ email: body.email });
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Enter a valid email" },
          { status: 400 }
        );
      }
      const res = await removeAdminAllowlistEmail(parsed.data.email);
      if (!res.removed) {
        return NextResponse.json({ error: res.reason }, { status: 400 });
      }
      return NextResponse.json({ ok: true, emails: res.emails });
    }

    case "REMOVE_USER": {
      const idOrEmail = typeof body.idOrEmail === "string" ? body.idOrEmail.trim() : "";
      if (!idOrEmail) {
        return NextResponse.json({ error: "Enter a User ID or email" }, { status: 400 });
      }
      const res = await removeUserAccount(idOrEmail, session.email);
      if (!res.ok) {
        return NextResponse.json({ error: res.error }, { status: 404 });
      }
      return NextResponse.json(res);
    }

    case "SET_USER_STATUS": {
      const userId = typeof body.userId === "string" ? body.userId : "";
      const status = body.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE";
      if (!userId) {
        return NextResponse.json({ error: "userId is required" }, { status: 400 });
      }
      return NextResponse.json(
        await toggleUserAccountStatus(userId, status, session.email)
      );
    }

    case "REMOVE_OWNER": {
      const idOrEmail = typeof body.idOrEmail === "string" ? body.idOrEmail.trim() : "";
      if (!idOrEmail) {
        return NextResponse.json({ error: "Enter an Owner ID or email" }, { status: 400 });
      }
      const res = await removeOwnerAccount(idOrEmail, session.email);
      if (!res.ok) {
        return NextResponse.json({ error: res.error }, { status: 404 });
      }
      return NextResponse.json(res);
    }

    case "SET_OWNER_STATUS": {
      const ownerId = typeof body.ownerId === "string" ? body.ownerId : "";
      const status =
        body.status === "APPROVED" || body.status === "REJECTED" || body.status === "SUSPENDED"
          ? body.status
          : "APPROVED";
      if (!ownerId) {
        return NextResponse.json({ error: "ownerId is required" }, { status: 400 });
      }
      return NextResponse.json(
        await updateOwnerVerificationStatus(ownerId, status, session.email)
      );
    }

    case "SET_VENUE_STATUS": {
      const venueId = typeof body.venueId === "string" ? body.venueId : "";
      const status =
        body.status === "APPROVED" || body.status === "REJECTED" || body.status === "SUSPENDED"
          ? body.status
          : "APPROVED";
      if (!venueId) {
        return NextResponse.json({ error: "venueId is required" }, { status: 400 });
      }
      return NextResponse.json(await updateVenueStatus(venueId, status, session.email));
    }

    case "SET_REPORT_STATUS": {
      const id = typeof body.id === "string" ? body.id : "";
      const saved = id ? await setReportStatus(id, body.status === "DONE" ? "DONE" : "OPEN") : false;
      if (!saved) return NextResponse.json({ error: "That report wasn't found. Refresh the page." }, { status: 404 });
      return NextResponse.json({ ok: true });
    }

    default:
      return NextResponse.json({ error: "Unsupported admin action" }, { status: 400 });
  }
}
