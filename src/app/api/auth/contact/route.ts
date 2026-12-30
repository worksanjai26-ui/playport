import { NextResponse } from "next/server";
import { z } from "zod";
import { CONTACT_TAKEN, isContactTaken } from "@/services/contact.service";

const bodySchema = z.object({
  field: z.enum(["email", "phone"]),
  value: z.string().trim().min(1).max(254),
});

/** Live check for the sign-up form. POST, so emails and numbers stay out of URLs and logs. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
  const { field, value } = parsed.data;
  const taken = await isContactTaken(field, value);
  return NextResponse.json(
    taken ? { taken, reason: CONTACT_TAKEN[field] } : { taken },
    { headers: { "Cache-Control": "no-store" } }
  );
}
