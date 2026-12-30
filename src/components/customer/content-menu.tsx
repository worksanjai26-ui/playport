"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Ban, ChevronRight, Flag, type LucideIcon } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { REPORT_REASONS } from "@/lib/safety";

export interface MenuAction {
  icon: LucideIcon;
  label: string;
  danger?: boolean;
  onClick: () => void;
}

/** What was held: a post or a comment. */
export interface MenuTarget {
  title: "Post" | "Comment";
  /** The words in it, so you can see you held the right one. */
  preview: string;
  authorName: string;
  /** Your own can't be reported, and you can't block yourself. */
  mine: boolean;
  actions: MenuAction[];
}

const itemClass = "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-base font-medium hover:bg-zinc-100 cursor-pointer";

/**
 * The menu that opens when you hold a post or a comment. Report and Block come last, in red,
 * and each asks one more question, so a stray tap does nothing.
 */
export function ContentMenu({
  target,
  open,
  onClose,
  onReport,
  onBlock,
}: {
  target: MenuTarget | null;
  open: boolean;
  onClose: () => void;
  onReport: (reason: string) => Promise<void>;
  onBlock: () => Promise<void>;
}) {
  const [step, setStep] = useState<"menu" | "report" | "block">("menu");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setStep("menu");
      setError(null);
    }
  }
  if (!target) return null;
  const { authorName } = target;

  async function run(job: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await job();
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const title = step === "report" ? `Report this ${target.title.toLowerCase()}` : step === "block" ? `Block ${authorName}?` : target.title;

  // On <body>, so the screen it opens from can't cover it.
  return createPortal(
    <BottomSheet
      open={open}
      onClose={onClose}
      title={title}
      closeInstantly
      footer={
        step === "block" ? (
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" size="lg" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" size="lg" loading={busy} onClick={() => run(onBlock)}>
              Block
            </Button>
          </div>
        ) : undefined
      }
    >
      {error && (
        <p role="alert" className="pb-2 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      {step === "menu" && (
        <div className="-mx-2 pb-2">
          <p className="mx-3 mb-2 line-clamp-2 text-sm text-zinc-500 [overflow-wrap:anywhere]">{target.preview}</p>
          {target.actions.map(({ icon: Icon, label, danger, onClick }) => (
            <button
              key={label}
              type="button"
              className={`${itemClass} ${danger ? "text-red-700" : "text-black"}`}
              onClick={() => {
                onClose();
                onClick();
              }}
            >
              <Icon className="h-5 w-5 shrink-0" /> {label}
            </button>
          ))}
          {!target.mine && (
            <>
              <div className="mx-3 my-1 border-t border-black/5" aria-hidden />
              <button type="button" className={`${itemClass} text-red-700`} onClick={() => setStep("report")}>
                <Flag className="h-5 w-5 shrink-0" /> Report
              </button>
              <button type="button" className={`${itemClass} text-red-700`} onClick={() => setStep("block")}>
                <Ban className="h-5 w-5 shrink-0" /> <span className="truncate">Block {authorName}</span>
              </button>
            </>
          )}
        </div>
      )}
      {step === "report" && (
        <div className="animate-fade-in -mx-2 pb-2">
          <p className="px-3 pb-2 text-sm text-zinc-600">What&apos;s wrong with it? We won&apos;t tell {authorName} who reported it.</p>
          {REPORT_REASONS.map((reason) => (
            <button key={reason} type="button" disabled={busy} className={`${itemClass} justify-between text-black disabled:opacity-50`} onClick={() => run(() => onReport(reason))}>
              {reason} <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
            </button>
          ))}
        </div>
      )}
      {step === "block" && (
        <p className="animate-fade-in pb-3 text-[15px] leading-relaxed text-zinc-700">
          You won&apos;t see their posts or comments, they can&apos;t comment on yours, and your chat with them closes. We won&apos;t tell them. You can unblock them in Settings.
        </p>
      )}
    </BottomSheet>,
    document.body
  );
}
