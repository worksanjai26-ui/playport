import { Check, Clock, PauseCircle, Send, Store, X } from "lucide-react";
import type { ApprovalStatus } from "@/services/owner.service";

const STEPS = [
  { title: "You send it", hint: "Name, address, sport and contact details.", icon: Send },
  { title: "We check it", hint: "Our team checks the details. We may call you to confirm.", icon: Clock },
  { title: "It goes live", hint: "Players can find your venue and book slots.", icon: Store },
];

/** How many steps are finished: 0 not sent, 1 sent (we're checking), 3 live. */
function progress(status: ApprovalStatus): number {
  if (status === "DRAFT") return 0;
  if (status === "SUBMITTED" || status === "UNDER_REVIEW" || status === "REJECTED") return 1;
  return 3;
}

/** The three-step approval process, with the venue's current step lit up. */
export function ApprovalSteps({ status, reason }: { status?: ApprovalStatus; reason?: string | null }) {
  if (status === "SUSPENDED") {
    return (
      <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
        <PauseCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>This venue is paused, so players can&apos;t book it. Message PlayPort support to turn it back on.</span>
      </p>
    );
  }
  const rejected = status === "REJECTED";
  const done = status ? progress(status) : -1;
  return (
    <ol className="space-y-0">
      {STEPS.map((step, i) => {
        const finished = done > i;
        const failed = rejected && i === 1;
        const current = !rejected && done === i;
        const Icon = finished ? Check : failed ? X : step.icon;
        const lit = finished || current || failed;
        return (
          <li key={step.title} className="relative flex gap-3 pb-4 last:pb-0">
            {i < STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute left-[15px] top-8 bottom-0 w-0.5 ${finished ? "bg-brand" : "bg-zinc-200"}`}
              />
            )}
            <span
              className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                failed
                  ? "bg-rose-600 text-white"
                  : finished
                    ? "bg-brand text-white"
                    : current
                      ? "bg-brand-tint text-brand ring-2 ring-brand"
                      : "bg-zinc-100 text-zinc-400"
              }`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 pt-1">
              <p className={`text-sm font-bold ${lit ? "text-black" : "text-zinc-500"}`}>
                {failed ? "Changes needed" : step.title}
                {current && i === 1 && (
                  <span className="ml-2 rounded-full bg-brand-tint px-2 py-0.5 text-[11px] font-bold text-brand">
                    {status === "UNDER_REVIEW" ? "Checking now" : "Waiting"}
                  </span>
                )}
              </p>
              <p className="text-xs text-zinc-600">
                {failed ? reason || "Some details need fixing. Update them and send it again." : step.hint}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Short label and colour for a venue's approval state. */
export function approvalLabel(status: ApprovalStatus): { text: string; tone: string } {
  switch (status) {
    case "APPROVED":
      return { text: "Live", tone: "bg-emerald-50 text-emerald-700" };
    case "REJECTED":
      return { text: "Changes needed", tone: "bg-rose-50 text-rose-700" };
    case "SUSPENDED":
      return { text: "Paused", tone: "bg-amber-50 text-amber-800" };
    case "DRAFT":
      return { text: "Not sent", tone: "bg-zinc-100 text-zinc-700" };
    default:
      return { text: "We're checking", tone: "bg-brand-tint text-brand" };
  }
}
