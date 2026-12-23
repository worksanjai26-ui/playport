"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { RotateCw } from "lucide-react";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 pb-[12vh] text-center">
      <h1 className="font-display text-2xl font-extrabold uppercase text-black">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-zinc-600">
        This page didn&apos;t load properly. Check your connection and try again.
      </p>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-hover cursor-pointer"
        >
          <RotateCw className="h-4 w-4" /> Try again
        </button>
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
