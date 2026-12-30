import fs from "node:fs";
import path from "node:path";
import type { ReportRow } from "@/lib/safety";

/** Blocks, reports and what an admin removed, kept in a file while Supabase isn't set up (local testing). */
interface Store {
  blocks: { by: string; user: string }[];
  reports: ReportRow[];
  /** Ids of posts and comments an admin removed. */
  removed: string[];
}

const SAFETY_PATH = path.join(process.env.VERCEL ? "/tmp" : process.cwd(), ".playport-portal-safety.json");

export function readLocalSafety(): Store {
  try {
    const s = JSON.parse(fs.readFileSync(SAFETY_PATH, "utf8"));
    return { blocks: s.blocks ?? [], reports: s.reports ?? [], removed: s.removed ?? [] };
  } catch {
    return { blocks: [], reports: [], removed: [] };
  }
}

function write(change: Partial<Store>) {
  try {
    fs.writeFileSync(SAFETY_PATH, JSON.stringify({ ...readLocalSafety(), ...change }, null, 2), "utf8");
  } catch {
    // Read-only disk: the change still shows on screen.
  }
}

export const localBlocksOf = (by: string) => readLocalSafety().blocks.filter((b) => b.by === by).map((b) => b.user);

export function setLocalBlock(by: string, user: string, on: boolean) {
  const rest = readLocalSafety().blocks.filter((b) => b.by !== by || b.user !== user);
  write({ blocks: on ? [{ by, user }, ...rest] : rest });
}

/** Reporting the same thing twice counts once. */
export function addLocalReport(row: ReportRow) {
  const { reports } = readLocalSafety();
  if (reports.some((r) => r.reporter_id === row.reporter_id && r.target_id === row.target_id)) return;
  write({ reports: [row, ...reports] });
}

export function closeLocalReports(id: string, remove: boolean) {
  const { reports, removed } = readLocalSafety();
  write({ reports: reports.filter((r) => r.target_id !== id), removed: remove ? [...removed, id] : removed });
}
