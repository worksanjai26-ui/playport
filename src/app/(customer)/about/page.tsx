import Link from "next/link";
import { CalendarCheck, ShieldCheck, Users } from "lucide-react";

export const metadata = { title: "About us" };

const POINTS = [
  {
    icon: CalendarCheck,
    title: "Book in seconds",
    body: "See open slots and real prices, then book instantly. No calls, no waiting for a reply.",
  },
  {
    icon: ShieldCheck,
    title: "Verified arenas",
    body: "Every arena is checked by our team before it goes live, so what you see is what you get.",
  },
  {
    icon: Users,
    title: "Play together",
    body: "Find players near you, share your games and chat with arenas, all in one place.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-2 pb-12 lg:pt-6 sm:px-6">
      <h1 className="sr-only text-2xl font-bold leading-tight text-black sm:text-3xl lg:not-sr-only">About us</h1>
      <p className="text-[15px] lg:mt-3 leading-relaxed text-zinc-700">
        PlayPort helps you find and book turfs, courts, pools, gyms and gaming arenas near you, with
        instant confirmation, whether it&apos;s a 5-a-side after work or an early swim.
      </p>

      {/* All three points in one white box, with one button below. */}
      <ul className="mt-6 divide-y divide-black/5 rounded-2xl border border-black/10 bg-white px-4 text-black">
        {POINTS.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex gap-3 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700">
              <Icon className="h-4.5 w-4.5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold">{title}</span>
              <span className="mt-0.5 block text-[13px] leading-relaxed text-zinc-600">{body}</span>
            </span>
          </li>
        ))}
      </ul>

      <Link
        href="/explore"
        className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-full bg-brand px-6 text-sm font-bold text-white hover:bg-brand-hover sm:w-auto"
      >
        Find an arena
      </Link>

      <p className="mt-10 text-xs text-zinc-500">
        &copy; {new Date().getFullYear()} PlayPort ·{" "}
        <Link href="/terms" className="underline-offset-2 hover:text-black hover:underline">
          Terms
        </Link>{" "}
        ·{" "}
        <Link href="/privacy" className="underline-offset-2 hover:text-black hover:underline">
          Privacy
        </Link>
      </p>
    </div>
  );
}
