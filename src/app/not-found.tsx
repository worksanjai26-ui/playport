import Link from "next/link";
import { Compass } from "lucide-react";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 pb-[12vh] text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-white">
        <Compass className="h-7 w-7" />
      </span>
      <h1 className="mt-5 font-display text-2xl font-extrabold uppercase text-black">
        This page isn&apos;t here
      </h1>
      <p className="mt-2 max-w-sm text-sm text-zinc-600">
        The arena or page may have moved, or the link has a typo.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/explore"
          className="inline-flex h-11 items-center rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-hover"
        >
          Explore arenas
        </Link>
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-xl border border-black/10 bg-white px-5 text-sm font-bold text-black hover:bg-zinc-50"
        >
          Go home
        </Link>
      </div>
    </main>
  );
}
