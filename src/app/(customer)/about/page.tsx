import Link from "next/link";
import { ArrowUpRight, CalendarCheck, ShieldCheck, Users } from "lucide-react";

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
    <div className="mx-auto max-w-3xl px-4 pt-6 pb-12 sm:px-6">
      <h1 className="text-2xl font-bold leading-tight text-black sm:text-3xl">About us</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-zinc-700">
        PlayPort helps you find and book turfs, courts, pools, gyms and gaming arenas near you, with
        instant confirmation, whether it&apos;s a 5-a-side after work or an early swim.
      </p>

      {/* All three points in one white box, with the orange "Ready to play today?" below. */}
      <ul className="mt-6 divide-y divide-black/5 rounded-2xl border border-black/10 bg-white px-5 text-black">
        {POINTS.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex gap-3.5 py-5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white">
              <Icon className="h-4.5 w-4.5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold">{title}</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-zinc-600">{body}</span>
            </span>
          </li>
        ))}
      </ul>

      <Link
        href="/explore"
        className="tactile group mt-3 flex items-center justify-between gap-4 rounded-2xl bg-brand p-5 text-white"
      >
        <span>
          <span className="block text-sm font-bold">Ready to play today?</span>
          <span className="block text-xs text-white/90">Browse verified arenas and reserve your slot.</span>
        </span>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-brand">
          <ArrowUpRight className="h-4.5 w-4.5" />
        </span>
      </Link>

      <p className="mt-8 text-xs text-zinc-500">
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
