import { NextResponse } from "next/server";
import { reportSchema } from "@/lib/validations";
import { getAuthenticatedUser } from "@/services/auth.service";
import { createReport, ReportError } from "@/services/report.service";

export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: "Log in to send this." }, { status: 401 });

  const parsed = reportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Pick a reason." }, { status: 400 });

  try {
    await createReport(auth, parsed.data);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    if (e instanceof ReportError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("Report not saved:", e);
    return NextResponse.json({ error: "That didn't send. Try again in a minute." }, { status: 500 });
  }
}
