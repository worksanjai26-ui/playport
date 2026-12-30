"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { decideBooking } from "@/app/owner/actions";
import { ResultNote, fieldInput, useAction } from "@/components/owner/owner-ui";

/** Accept or decline a booking that waits for the owner. Declining asks for a short reason. */
export function BookingDecision({ bookingId }: { bookingId: string }) {
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const { pending, result, run } = useAction();

  if (result?.ok) return <ResultNote result={result} />;

  return (
    <div className="space-y-3">
      {declining ? (
        <>
          <label className="block text-xs font-semibold text-black">
            Tell the player why <span className="font-normal text-zinc-500">(optional)</span>
            <input className={`${fieldInput} mt-1 h-11 text-sm`} value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder="e.g. The turf is closed for repairs that day" />
          </label>
          <div className="flex gap-2 sm:max-w-sm">
            <button type="button" onClick={() => setDeclining(false)} className="h-11 shrink-0 rounded-full border border-black/15 px-5 text-sm font-semibold text-black cursor-pointer">
              Back
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => decideBooking(bookingId, false, reason))}
              className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-rose-600 text-sm font-semibold text-[#fff] cursor-pointer disabled:opacity-60"
            >
              <X className="h-4 w-4 shrink-0 max-[359px]:hidden" /> {pending ? "Declining…" : "Decline and refund"}
            </button>
          </div>
        </>
      ) : (
        <div className="flex gap-2 sm:max-w-sm">
          <button
            type="button"
            disabled={pending}
            onClick={() => setDeclining(true)}
            className="h-11 flex-1 rounded-full border border-black/15 text-sm font-semibold text-black cursor-pointer disabled:opacity-60"
          >
            Decline
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => decideBooking(bookingId, true))}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-brand text-sm font-semibold text-white hover:bg-brand-hover cursor-pointer disabled:opacity-60"
          >
            <Check className="h-4 w-4" /> {pending ? "Accepting…" : "Accept"}
          </button>
        </div>
      )}
      <ResultNote result={result} />
    </div>
  );
}
