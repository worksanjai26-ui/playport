"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { BackButton } from "@/components/common/back-button";
import { SearchBarLoading } from "@/components/ui/search-bar";
import { SearchLoading } from "@/components/ui/search-loading";
import {
  AboutSkeleton,
  ArenasSkeleton,
  BookingsSkeleton,
  ExploreSkeleton,
  FollowsSkeleton,
  GamesSkeleton,
  GameSkeleton,
  HomeSkeleton,
  MessagesSkeleton,
  PlayerSkeleton,
  PostsSkeleton,
  ProfileSkeleton,
  SettingsSkeleton,
  SportsSkeleton,
  UpdateSkeleton,
  VenueSkeleton,
  WalletSkeleton,
} from "@/components/ui/skeletons";

/**
 * What shows while a page loads: always the shape of the page being opened.
 * Next.js shows a folder's loading screen for every page inside it, so each loading.tsx
 * uses this one, which goes by the address instead. Add new pages here.
 */
export function PageLoading() {
  const path = usePathname();
  const params = useSearchParams();

  if (path === "/") return <HomeSkeleton />;
  if (path === "/explore") return <ExploreSkeleton />;
  if (path === "/search") return <SearchLoading />;
  if (path === "/community/search") return <SearchBarLoading placeholder="Search athletes, sports, #tags" />;
  if (path === "/messages/search") return <SearchBarLoading placeholder="Search chats, players, arenas" />;
  if (path === "/community") {
    return params.get("tab") === "posts" || params.has("q") || params.has("post") ? <PostsSkeleton /> : <GamesSkeleton />;
  }
  if (path === "/messages") return params.has("to") || params.has("chat") ? <OpeningChat /> : <MessagesSkeleton />;
  if (path === "/profile") return <ProfileSkeleton />;
  if (path === "/bookings") return <BookingsSkeleton />;
  if (path === "/wallet") return <WalletSkeleton />;
  if (path === "/settings/blocked") return <FollowsSkeleton />;
  if (path === "/settings") return <SettingsSkeleton />;
  if (path === "/categories") return <SportsSkeleton />;
  if (path === "/about") return <AboutSkeleton />;
  if (path.startsWith("/arenas/")) return <ArenasSkeleton />;
  if (path.startsWith("/venues/")) return <VenueSkeleton />;
  if (path.startsWith("/updates/")) return <UpdateSkeleton />;
  if (path.startsWith("/community/games/")) return <GameSkeleton />;
  if (path.startsWith("/community/users/")) return path.endsWith("/follows") ? <FollowsSkeleton /> : <PlayerSkeleton />;
  return null;
}

/** On phones an empty chat; laptops show the list too. */
function OpeningChat() {
  return (
    <>
      {/* The list's top bar would flash its logo before the chat covers it, so this covers it from the start. */}
      <div role="status" aria-label="Opening chat" data-covering="" className="chat-page fixed inset-0 z-[55] bg-background md:hidden">
        <div className="grid grid-cols-[44px_1fr_44px] items-start gap-2 px-4 pt-[calc(0.375rem+env(safe-area-inset-top,0px))] sm:px-6">
          <BackButton fallback="/messages" />
          <div className="flex animate-pulse flex-col items-center motion-reduce:animate-none" aria-hidden>
            <span className="h-12 w-12 rounded-full bg-zinc-200" />
            <span className="-mt-1 h-11 w-40 rounded-2xl bg-zinc-200" />
          </div>
        </div>
      </div>
      <div className="hidden md:block">
        <MessagesSkeleton />
      </div>
    </>
  );
}
