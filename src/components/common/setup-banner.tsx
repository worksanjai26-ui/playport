import { Database } from "lucide-react";

export function SetupBanner({ configured }: { configured: boolean }) {
  if (configured) return null;

  return (
    <div className="border-b border-zinc-800 bg-[#09090B] px-4 py-2 text-xs text-zinc-300">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Database className="h-3.5 w-3.5 shrink-0 text-[#FF5500]" />
          <span>
            <strong className="text-white">Prototype Preview:</strong> Displaying{" "}
            <span className="text-[#FF5500] font-semibold">Sample Arena Listings</span>. Add{" "}
            <code className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-white">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{" "}
            &amp;{" "}
            <code className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-white">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            in <code className="font-mono text-[11px] text-zinc-200">.env.local</code> for live auth &amp; bookings.
          </span>
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FF5500]">
          Multi-City Platform
        </span>
      </div>
    </div>
  );
}
