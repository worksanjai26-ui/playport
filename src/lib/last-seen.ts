/** How long after someone's last sign of life they still count as active. */
export const ACTIVE_MS = 2 * 60_000;

const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });
const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** "Active now", "Last seen today at 9:41 pm", "Last seen 18 Dec", or null when it isn't known. */
export function lastSeenText({ is_online, last_seen_at }: { is_online?: boolean; last_seen_at?: string | null }, now = Date.now()): string | null {
  if (is_online) return "Active now";
  if (!last_seen_at) return null;
  const then = new Date(last_seen_at);
  const on = day.format(then);
  if (on === day.format(now)) return `Last seen today at ${time.format(then)}`;
  if (on === day.format(now - 86_400_000)) return `Last seen yesterday at ${time.format(then)}`;
  return `Last seen ${date.format(then)}`;
}
