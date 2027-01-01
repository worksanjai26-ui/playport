import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/services/auth.service";
import { redeemInvite } from "@/services/referral.service";

const bodySchema = z.object({ code: z.string().trim().min(1).max(40) });

/** Use a friend's invite code, once per account. */
export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Sign in to use an invite code." }, { status: 401 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter an invite code." }, { status: 400 });
  const result = await redeemInvite(user.userId, parsed.data.code);
  return NextResponse.json(result, { status: result.ok ? 200 : 409 });
}
