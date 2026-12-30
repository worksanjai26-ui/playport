import fs from "node:fs";
import path from "node:path";

/** Who follows whom, kept in a file while Supabase isn't set up (local testing). */
export interface FollowEdge {
  follower: string;
  following: string;
}

const FOLLOWS_PATH = path.join(process.env.VERCEL ? "/tmp" : process.cwd(), ".playport-portal-follows.json");

export function readLocalFollows(): FollowEdge[] {
  try {
    const parsed = JSON.parse(fs.readFileSync(FOLLOWS_PATH, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function setLocalFollow(follower: string, following: string, on: boolean): void {
  const rest = readLocalFollows().filter((e) => e.follower !== follower || e.following !== following);
  try {
    fs.writeFileSync(FOLLOWS_PATH, JSON.stringify(on ? [{ follower, following }, ...rest] : rest, null, 2), "utf8");
  } catch {
    // Read-only disk: the button still changes on screen.
  }
}
