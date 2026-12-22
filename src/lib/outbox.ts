/**
 * Changes made while offline wait here, on this phone, and go out once the
 * connection is back. Each entry has a key, so saving settings twice offline
 * keeps only the newest version.
 */
type Entry = { key: string; url: string; method: string; body: string; label: string; at: number };

const KEY = "pp-outbox";
const EVENT = "pp-outbox-change";

function read(): Entry[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Entry[];
  } catch {
    return [];
  }
}

function write(list: Entry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage full or blocked: nothing more we can keep.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeOutbox(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** How many changes are waiting (a number, so it works as a snapshot). */
export function outboxCount() {
  return read().length;
}

export type SendResult =
  | { status: "sent"; res: Response }
  | { status: "queued" };

/**
 * Sends now when there's a connection; otherwise (or if the network drops
 * mid-request) keeps it on the phone to send later.
 */
export async function sendOrQueue(req: { key: string; url: string; method: string; body: unknown; label: string }): Promise<SendResult> {
  const entry: Entry = { key: req.key, url: req.url, method: req.method, body: JSON.stringify(req.body), label: req.label, at: Date.now() };
  const queue = () => {
    write([...read().filter((e) => e.key !== entry.key), entry]);
    return { status: "queued" as const };
  };
  if (typeof navigator !== "undefined" && !navigator.onLine) return queue();
  try {
    const res = await fetch(entry.url, { method: entry.method, headers: { "Content-Type": "application/json" }, body: entry.body });
    return { status: "sent", res };
  } catch {
    return queue();
  }
}

/** Sends everything waiting, oldest first. Returns how many went out. */
export async function flushOutbox(): Promise<number> {
  let sent = 0;
  for (const e of read()) {
    try {
      const res = await fetch(e.url, { method: e.method, headers: { "Content-Type": "application/json" }, body: e.body });
      // A server error may pass, so keep it; anything else is done with.
      if (res.status >= 500) continue;
      if (res.ok) sent += 1;
      write(read().filter((x) => x.key !== e.key || x.at !== e.at));
    } catch {
      break; // Still offline: try again later.
    }
  }
  return sent;
}

/** Remove offline copies of pages (on sign-in, so one person never sees another's). */
export function clearOfflinePages() {
  try {
    if ("caches" in window) void caches.delete("pp-pages-v1");
  } catch {}
}
