"use client";

import { useState } from "react";
import { Check, Copy, Gift, Link2, Mail, MessageCircle, Share2 } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { REFERRAL } from "@/lib/referral";
import { formatINR } from "@/lib/utils";

const rowClass =
  "flex min-h-12 w-full items-center gap-3 px-4 text-left text-base text-black hover:bg-zinc-50 cursor-pointer";

/**
 * Refer a friend: what both people get, the player's own code, and a way to send it.
 * The friend isn't on PlayPort yet, so this never offers PlayPort's own share list.
 */
export function ReferFriend({ code }: { code: string | null }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<"code" | "invite" | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);

  const invite = () => {
    const url = `${window.location.origin}/register?ref=${encodeURIComponent(code ?? "")}`;
    const text = `Join me on PlayPort and get ${REFERRAL.friendGets} coins (${formatINR(REFERRAL.friendGets)}) for your first booking. My invite code is ${code}.`;
    return { url, text };
  };

  async function copy(what: "code" | "invite") {
    const { url, text } = invite();
    try {
      await navigator.clipboard.writeText(what === "code" ? code! : `${text} ${url}`);
      setCopyFailed(false);
      setCopied(what);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopyFailed(true);
    }
  }

  async function send() {
    // Phones open their own share menu. Browsers without one get the short list below.
    if ("share" in navigator) {
      try {
        await navigator.share({ title: "Join me on PlayPort", ...invite() });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    setOpen(true);
  }

  function openApp(app: "whatsapp" | "email") {
    const { url, text } = invite();
    const body = encodeURIComponent(`${text} ${url}`);
    if (app === "whatsapp") window.open(`https://wa.me/?text=${body}`, "_blank", "noopener");
    else window.location.assign(`mailto:?subject=${encodeURIComponent("Join me on PlayPort")}&body=${body}`);
    setOpen(false);
  }

  const failed = copyFailed && (
    <p role="alert" className="mt-2 text-sm font-medium text-red-700">
      Your browser didn&apos;t allow copying. Press and hold the code to copy it.
    </p>
  );

  return (
    <section aria-labelledby="refer-heading" className="mt-10 rounded-2xl border border-black/10 bg-white p-4">
      <div className="flex items-center gap-2">
        <Gift className="h-5 w-5 text-zinc-500" />
        <h2 id="refer-heading" className="text-base font-bold text-black">Refer a friend</h2>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-zinc-100 p-3">
          <p className="text-xs text-zinc-600">You get</p>
          <p className="text-lg font-bold text-black">{REFERRAL.youGet} coins</p>
          <p className="text-xs text-zinc-600">after their first paid game</p>
        </div>
        <div className="rounded-xl bg-zinc-100 p-3">
          <p className="text-xs text-zinc-600">Your friend gets</p>
          <p className="text-lg font-bold text-black">{REFERRAL.friendGets} coins</p>
          <p className="text-xs text-zinc-600">when they join with your code</p>
        </div>
      </div>
      {code ? (
        <div className="mt-3 grid gap-2">
          <button
            type="button"
            onClick={() => copy("code")}
            aria-label={`Copy your code ${code}`}
            className="flex h-11 select-text items-center justify-center gap-2 rounded-full border border-black/15 bg-white px-3 text-sm hover:bg-zinc-50 cursor-pointer"
          >
            <span className="text-xs font-medium text-zinc-500" aria-live="polite">{copied === "code" ? "Copied" : "Your code"}</span>
            <span className="font-bold text-black">{code}</span>
            {copied === "code" ? <Check className="h-4 w-4 text-zinc-500" /> : <Copy className="h-4 w-4 text-zinc-500" />}
          </button>
          <button
            type="button"
            onClick={send}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-black/15 bg-white px-4 text-sm font-bold text-black hover:bg-zinc-50 cursor-pointer"
          >
            <Share2 className="h-4 w-4" /> Invite a friend
          </button>
          {!open && failed}
        </div>
      ) : (
        <p className="mt-3 text-sm text-zinc-600">Your invite code isn&apos;t ready yet. Check back soon.</p>
      )}

      <BottomSheet open={open} onClose={() => setOpen(false)} title="Invite a friend">
        <div className="divide-y divide-black/5 overflow-hidden rounded-2xl border border-black/10">
          <button type="button" className={rowClass} onClick={() => openApp("whatsapp")}>
            <MessageCircle className="h-5 w-5 text-zinc-500" /> WhatsApp
          </button>
          <button type="button" className={rowClass} onClick={() => openApp("email")}>
            <Mail className="h-5 w-5 text-zinc-500" /> Email
          </button>
          <button type="button" className={rowClass} onClick={() => copy("invite")}>
            {copied === "invite" ? <Check className="h-5 w-5 text-zinc-500" /> : <Link2 className="h-5 w-5 text-zinc-500" />}
            <span aria-live="polite">{copied === "invite" ? "Invite copied" : "Copy invite"}</span>
          </button>
        </div>
        {failed}
      </BottomSheet>
    </section>
  );
}
