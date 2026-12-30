import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Check } from "lucide-react";

interface SignInPromptProps {
  icon: LucideIcon;
  title: string;
  body: string;
  /** Short reasons to sign in, shown as a checklist. */
  perks?: string[];
  /** Where to come back to after logging in. */
  next: string;
  children?: React.ReactNode;
}

/** Shown in place of personal pages (Profile, Messages) when nobody is signed in. */
export function SignInPrompt({ icon: Icon, title, body, perks = [], next, children }: SignInPromptProps) {
  const q = `?next=${encodeURIComponent(next)}`;
  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:py-14">
      <section className="rounded-3xl border border-black/10 bg-white p-6 text-center shadow-layered sm:p-8">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-tint text-brand">
          <Icon className="h-8 w-8" />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-black">{title}</h1>
        <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-zinc-600">{body}</p>

        {perks.length > 0 && (
          <ul className="mx-auto mt-5 max-w-xs space-y-2 text-left">
            {perks.map((perk) => (
              <li key={perk} className="flex items-start gap-2.5 text-sm text-zinc-700">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {perk}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            href={`/login${q}`}
            className="tactile flex h-12 items-center justify-center rounded-full bg-brand text-sm font-bold text-white hover:bg-brand-hover"
          >
            Log in
          </Link>
          <Link
            href={`/register${q}`}
            className="tactile flex h-12 items-center justify-center rounded-full border border-black/10 text-sm font-bold text-black hover:bg-zinc-50"
          >
            Create a free account
          </Link>
        </div>
      </section>
      {children}
    </div>
  );
}
