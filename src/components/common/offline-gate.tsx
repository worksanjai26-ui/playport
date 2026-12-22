"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CloudUpload, RefreshCw, WifiOff } from "lucide-react";
import { flushOutbox, outboxCount, subscribeOutbox } from "@/lib/outbox";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}
const isOnline = () => navigator.onLine;

const LAST_KEY = "pp-last-online";
/** Seconds between automatic retries: quick at first, then calmer. */
const RETRY_STEPS = [5, 10, 20, 30];

function ago(ms: number) {
  const min = Math.round(ms / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  return h < 24 ? `${h} hr ago` : `${Math.round(h / 24)} days ago`;
}

/** Does a real request get through? (The phone can say "online" with no internet.) */
async function reachable() {
  try {
    const res = await fetch("/api/health", { cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * While the phone has no connection the page stays on screen as the last copy
 * you saw, under an orange bar that says so, when it was last updated, and
 * how many changes are waiting on this phone. It retries on its own (with a
 * countdown) and has a Retry button. Once back, waiting changes are sent and
 * the page refreshes.
 */
export function OfflineGate({ children }: { children: React.ReactNode }) {
  const browserOnline = useSyncExternalStore(subscribe, isOnline, () => true);
  const waiting = useSyncExternalStore(subscribeOutbox, outboxCount, () => 0);
  const router = useRouter();
  const pathname = usePathname();
  const [noInternet, setNoInternet] = useState(false);
  const offline = !browserOnline || noInternet;
  const [checking, setChecking] = useState(false);
  const [countdown, setCountdown] = useState(RETRY_STEPS[0]);
  const [lastOnline, setLastOnline] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [backNote, setBackNote] = useState<string | null>(null);
  const attempt = useRef(0);

  // Remember when this page last loaded with a connection.
  useEffect(() => {
    if (offline) return;
    const t = window.setTimeout(() => {
      const at = Date.now();
      try {
        localStorage.setItem(LAST_KEY, String(at));
      } catch {}
      setLastOnline(at);
    }, 0);
    return () => window.clearTimeout(t);
  }, [pathname, offline]);

  // Offline copies of opened pages (production only, so dev reloads stay fresh).
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  // A failed request while "online" means the internet is gone even if the phone disagrees.
  useEffect(() => {
    const onFail = (e: PromiseRejectionEvent) => {
      if (e.reason instanceof TypeError && /fetch|network/i.test(String(e.reason.message))) {
        void reachable().then((ok) => !ok && setNoInternet(true));
      }
    };
    window.addEventListener("unhandledrejection", onFail);
    return () => window.removeEventListener("unhandledrejection", onFail);
  }, []);

  async function comeBack() {
    setNoInternet(false);
    attempt.current = 0;
    const sent = await flushOutbox();
    router.refresh();
    setBackNote(sent > 0 ? `You're back online. ${sent} change${sent === 1 ? "" : "s"} synced.` : "You're back online");
    window.setTimeout(() => setBackNote(null), 3000);
  }

  async function retryNow() {
    setChecking(true);
    const ok = navigator.onLine && (await reachable());
    setChecking(false);
    if (ok) {
      void comeBack();
      return;
    }
    attempt.current = Math.min(attempt.current + 1, RETRY_STEPS.length - 1);
    setCountdown(RETRY_STEPS[attempt.current]);
  }

  // Count down to the next automatic try while offline; keep "updated … ago" fresh.
  useEffect(() => {
    if (!offline) return;
    const t = window.setInterval(() => {
      setNow(Date.now());
      setCountdown((s) => {
        if (s <= 1) {
          void retryNow();
          return RETRY_STEPS[attempt.current];
        }
        return s - 1;
      });
    }, 1000);
    const start = window.setTimeout(() => {
      setNow(Date.now());
      try {
        setLastOnline(Number(localStorage.getItem(LAST_KEY)) || null);
      } catch {}
    }, 0);
    return () => {
      window.clearInterval(t);
      window.clearTimeout(start);
    };
    // retryNow reads only refs and stable setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offline]);

  // The phone says the connection is back: check and sync.
  useEffect(() => {
    const onBack = () => void retryNow();
    window.addEventListener("online", onBack);
    return () => window.removeEventListener("online", onBack);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Changes saved while online but never sent (e.g. the tab closed): send them now.
  useEffect(() => {
    if (offline || waiting === 0) return;
    const t = window.setTimeout(() => void flushOutbox(), 1500);
    return () => window.clearTimeout(t);
  }, [offline, waiting]);

  return (
    <>
      {offline && (
        <div role="alert" className="sticky top-0 z-50 bg-brand px-4 py-2.5 text-white" style={{ paddingTop: "max(0.625rem, env(safe-area-inset-top))" }}>
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <WifiOff className="h-5 w-5 shrink-0" strokeWidth={2.25} />
            <div className="min-w-0 flex-1 leading-snug">
              <p className="text-sm font-bold">You&apos;re offline</p>
              <p className="text-xs font-medium text-white/90">
                Showing what you saw last{lastOnline && now ? `, updated ${ago(now - lastOnline)}` : ""}.{" "}
                {checking ? "Checking…" : `Trying again in ${countdown}s.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void retryNow()}
              disabled={checking}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-bold text-brand cursor-pointer active:scale-95 transition-transform"
            >
              <RefreshCw className={`h-4 w-4 ${checking ? "animate-spin" : ""}`} strokeWidth={2.5} />
              Retry
            </button>
          </div>
          {waiting > 0 && (
            <p className="mx-auto mt-1.5 flex max-w-3xl items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold">
              <CloudUpload className="h-3.5 w-3.5 shrink-0" />
              {waiting} change{waiting === 1 ? "" : "s"} saved on this phone. {waiting === 1 ? "It" : "They"}&apos;ll sync when you&apos;re back online.
            </p>
          )}
        </div>
      )}
      {!offline && backNote && (
        <div role="status" className="animate-fade-up bg-emerald-600 px-4 py-2 text-center text-sm font-semibold text-white">
          {backNote}
        </div>
      )}
      {children}
    </>
  );
}
