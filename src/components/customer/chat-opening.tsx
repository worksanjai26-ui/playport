"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { BackButton } from "@/components/common/back-button";

/**
 * Loading screens show this when the link opens a chat. On phones it covers the page like the chat
 * will, so the top bar and its logo don't flash first. Everywhere else, `children` show as usual.
 */
export function ChatOpening({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const params = useSearchParams();
  if (path !== "/messages" || (!params.has("to") && !params.has("chat"))) return children;
  return (
    <>
      <div role="status" aria-label="Opening chat" data-covering="" className="chat-page fixed inset-0 z-[55] bg-background md:hidden">
        <div className="grid grid-cols-[44px_1fr_44px] items-start gap-2 px-4 pt-[calc(0.375rem+env(safe-area-inset-top,0px))] sm:px-6">
          <BackButton fallback="/messages" />
          <div className="flex animate-pulse flex-col items-center motion-reduce:animate-none" aria-hidden>
            <span className="h-12 w-12 rounded-full bg-zinc-200" />
            <span className="-mt-1 h-11 w-40 rounded-2xl bg-zinc-200" />
          </div>
        </div>
      </div>
      <div className="hidden md:block">{children}</div>
    </>
  );
}
