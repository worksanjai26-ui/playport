/** Reports and blocks: what a player can say, checked the same way on the phone and the server. */
export type ReportKind = "REPORT" | "BLOCK";
export type ReportTargetType = "PLAYER" | "ARENA" | "GROUP";

export const MAX_REPORT_DETAILS = 500;

const REASONS: Record<ReportTargetType, string[]> = {
  PLAYER: ["Spam or scam", "Harassment or bullying", "Fake account", "Unsafe behaviour at a game", "Something else"],
  ARENA: ["Spam or scam", "Rude or abusive messages", "Wrong price or details", "Something else"],
  GROUP: ["Spam or scam", "Harassment or bullying", "Something else"],
};

export function reasonsFor(kind: ReportKind, target: ReportTargetType): string[] {
  return kind === "BLOCK" ? ["I don't know them", "Spam or scam", "Harassment or bullying", "Something else"] : REASONS[target];
}

export interface PlayerReport {
  id: string;
  kind: ReportKind;
  target_type: ReportTargetType;
  target_id: string;
  target_name: string;
  reason: string;
  details: string;
  status: "OPEN" | "DONE";
  reporter_name: string;
  created_at: string;
}
