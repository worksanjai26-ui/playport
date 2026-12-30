import fs from "node:fs";
import path from "node:path";
import type { z } from "zod";
import { reasonsFor, type PlayerReport, type ReportTargetType } from "@/lib/reports";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { reportSchema } from "@/lib/validations";
import type { AuthenticatedContext } from "@/services/auth.service";
import { getConversationsForUser, getSocialUserProfile } from "@/services/social.service";

/** A reason the player should read, as opposed to something breaking. */
export class ReportError extends Error {}

/** Reports are kept in a file while Supabase isn't set up (local testing). */
const REPORTS_PATH = path.join(process.env.VERCEL ? "/tmp" : process.cwd(), ".playport-portal-reports.json");

function readLocalReports(): PlayerReport[] {
  try {
    const parsed = JSON.parse(fs.readFileSync(REPORTS_PATH, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const writeLocalReports = (reports: PlayerReport[]) => fs.writeFileSync(REPORTS_PATH, JSON.stringify(reports, null, 2), "utf8");

interface Target {
  type: ReportTargetType;
  id: string;
  name: string;
}

/** Who it's about, looked up here so the browser can't make up a name. */
async function findTarget(auth: AuthenticatedContext, username?: string, conversationId?: string): Promise<Target | null> {
  if (username) {
    const { profile } = await getSocialUserProfile(username, auth.userId);
    if (profile) return { type: "PLAYER", id: profile.id, name: `${profile.full_name} (@${profile.username})` };
  }
  if (!conversationId) return null;
  const { conversations } = await getConversationsForUser(auth.userId);
  const chat = conversations.find((c) => c.id === conversationId);
  if (!chat) return null;
  if (chat.kind === "ARENA") return { type: "ARENA", id: chat.venue_id ?? chat.id, name: chat.title };
  if (chat.kind === "GROUP") return { type: "GROUP", id: chat.id, name: chat.title };
  return { type: "PLAYER", id: chat.participant_id ?? chat.id, name: chat.title };
}

export async function createReport(auth: AuthenticatedContext, input: z.infer<typeof reportSchema>): Promise<void> {
  const target = await findTarget(auth, input.username, input.conversationId);
  if (!target) throw new ReportError("We couldn't find who this is about. Refresh the page and try again.");
  if (target.id === auth.userId) throw new ReportError("You can't report yourself.");
  if (!reasonsFor(input.kind, target.type).includes(input.reason)) throw new ReportError("Pick a reason from the list.");

  const row = {
    kind: input.kind,
    target_type: target.type,
    target_id: target.id,
    target_name: target.name,
    reason: input.reason,
    details: input.details,
  };
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    const { error } = (await supabase?.from("player_reports").insert({ ...row, reporter_id: auth.userId })) ?? { error: { message: "no database" } };
    if (!error) return;
    if (error.message.includes("Too many reports")) throw new ReportError("You've sent a lot of reports today. Try again tomorrow.");
    throw new Error(error.message);
  }
  writeLocalReports([
    { id: crypto.randomUUID(), ...row, status: "OPEN", reporter_name: auth.fullName, created_at: new Date().toISOString() },
    ...readLocalReports(),
  ]);
}

/** For the Admin Console only: open reports first, newest first. */
export async function getReports(): Promise<PlayerReport[]> {
  let reports: PlayerReport[] = [];
  if (isSupabaseConfigured()) {
    const { data } =
      (await createAdminSupabaseClient()
        ?.from("player_reports")
        .select("id, kind, target_type, target_id, target_name, reason, details, status, created_at, users:reporter_id(full_name)")
        .order("status", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100)) ?? {};
    reports = (data ?? []).map(({ users, ...r }) => ({
      ...r,
      reporter_name: (users as unknown as { full_name?: string } | null)?.full_name ?? "Player",
    }));
  } else {
    reports = readLocalReports();
  }
  return reports.sort((a, b) => Number(a.status === "DONE") - Number(b.status === "DONE") || b.created_at.localeCompare(a.created_at));
}

/** For the Admin Console only. */
export async function setReportStatus(id: string, status: PlayerReport["status"]): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const { data } = (await createAdminSupabaseClient()?.from("player_reports").update({ status }).eq("id", id).select("id")) ?? {};
    return Boolean(data?.length);
  }
  const reports = readLocalReports();
  if (!reports.some((r) => r.id === id)) return false;
  writeLocalReports(reports.map((r) => (r.id === id ? { ...r, status } : r)));
  return true;
}
