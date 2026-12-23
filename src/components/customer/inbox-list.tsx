"use client";

import Image from "next/image";
import Link from "next/link";
import { BellOff, Building2, MoreHorizontal, Pin } from "lucide-react";
import type { ConversationSummary } from "@/types";
import { usePressHold } from "@/hooks/use-press-hold";
import { bookingStatusStyle } from "@/lib/utils/booking-status";

export function shortTimeAgo(iso: string, now = Date.now()) {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d`;
  return `${Math.round(days / 7)}w`;
}

/** Inbox rows: big round avatar, name, "preview · time", unread dot. Hold or right-click for options. */
export function InboxList({
  conversations,
  activeId,
  pinned,
  muted,
  collapsingId,
  onSelect,
  onOptions,
}: {
  conversations: ConversationSummary[];
  activeId: string | null;
  pinned: Set<string>;
  muted: Set<string>;
  collapsingId: string | null;
  onSelect: (id: string) => void;
  onOptions: (conv: ConversationSummary) => void;
}) {
  if (conversations.length === 0) {
    return (
      <p className="px-1 py-8 text-center text-sm text-zinc-600">
        No chats yet. Message a player from their profile, or book an arena to chat with it.
      </p>
    );
  }
  return (
    <ul className="stagger-rows -mx-2">
      {conversations.map((c) => (
        <li key={c.id} className="collapse-row" data-collapsed={collapsingId === c.id}>
          <div>
            <InboxRow
              conv={c}
              active={c.id === activeId}
              isPinned={pinned.has(c.id)}
              isMuted={muted.has(c.id)}
              onSelect={() => onSelect(c.id)}
              onOptions={() => onOptions(c)}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function InboxRow({
  conv,
  active,
  isPinned,
  isMuted,
  onSelect,
  onOptions,
}: {
  conv: ConversationSummary;
  active: boolean;
  isPinned: boolean;
  isMuted: boolean;
  onSelect: () => void;
  onOptions: () => void;
}) {
  const { holding, bind } = usePressHold(onOptions);
  const unread = conv.unread_count > 0;
  const status = conv.kind === "ARENA" && conv.booking_status ? bookingStatusStyle(conv.booking_status) : null;
  const profileHref =
    conv.kind === "DIRECT" && conv.participant_username
      ? `/community/users/${encodeURIComponent(conv.participant_username)}`
      : conv.venue_slug
        ? `/venues/${conv.venue_slug}`
        : null;

  return (
    <div
      className={`group press-hold relative flex items-center rounded-2xl select-none [-webkit-touch-callout:none] ${
        active ? "md:bg-brand-tint" : "hover:bg-zinc-100"
      }`}
      data-holding={holding}
      {...bind}
    >
      {/* Tapping the photo opens their profile (or the arena page); the rest of the row opens the chat. */}
      {profileHref && (
        <Link
          href={profileHref}
          aria-label={`Open ${conv.title}'s ${conv.kind === "ARENA" ? "arena page" : "profile"}`}
          className="absolute top-1/2 left-2 z-[1] h-14 w-14 -translate-y-1/2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        />
      )}
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? "true" : undefined}
        className="flex min-h-[72px] min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-2 text-left cursor-pointer"
      >
        <span className="relative h-14 w-14 shrink-0">
          <span className="relative block h-14 w-14 overflow-hidden rounded-full bg-zinc-200">
            <Image src={conv.avatar_url} alt="" fill sizes="56px" className="object-cover" />
          </span>
          {conv.kind === "ARENA" ? (
            <span className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white ring-2 ring-white">
              <Building2 className="h-3 w-3" />
            </span>
          ) : (
            conv.is_online && (
              <span className="absolute right-0.5 bottom-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-[2.5px] ring-white" />
            )
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className={`truncate text-[15px] text-black ${unread ? "font-bold" : "font-medium"}`}>
              {conv.title}
            </span>
            {isPinned && <Pin className="h-3.5 w-3.5 shrink-0 rotate-45 text-zinc-600" aria-label="Pinned" />}
            {isMuted && <BellOff className="h-3.5 w-3.5 shrink-0 text-zinc-600" aria-label="Muted" />}
          </span>
          {/* Message, then " · 3d" tight against it (no wide gap). */}
          <span className={`mt-0.5 flex min-w-0 items-baseline text-[13px] ${unread ? "font-semibold text-black" : "text-zinc-600"}`}>
            <span className="min-w-0 truncate">{conv.last_message_preview}</span>
            <span className="shrink-0 pl-1 font-normal text-zinc-500" suppressHydrationWarning>
              · {shortTimeAgo(conv.last_message_at)}
            </span>
          </span>
          {status && (
            <span className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600">
              <span className={`size-1.5 rounded-full ${status.dot}`} aria-hidden />
              {status.label}
            </span>
          )}
        </span>

        {unread && (
          <span className="animate-badge-pop mr-1 h-2.5 w-2.5 shrink-0 rounded-full bg-brand" aria-label={`${conv.unread_count} unread`} />
        )}
      </button>

      {/* Mouse and keyboard users get a visible way in; on phones, hold the row. */}
      <button
        type="button"
        onClick={onOptions}
        aria-label={`Options for chat with ${conv.title}`}
        className="mr-1 hidden h-11 w-11 shrink-0 items-center justify-center rounded-full text-zinc-700 opacity-0 hover:bg-zinc-200 focus-visible:opacity-100 group-hover:opacity-100 md:flex cursor-pointer"
      >
        <MoreHorizontal className="h-5 w-5" />
      </button>
    </div>
  );
}
