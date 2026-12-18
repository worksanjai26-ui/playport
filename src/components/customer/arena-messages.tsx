"use client";

import Image from "next/image";
import { Building2, CalendarCheck } from "lucide-react";
import type { ConversationSummary } from "@/types";

interface ArenaMessagesProps {
  conversations: ConversationSummary[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

export function ArenaMessages({
  conversations,
  activeId,
  onSelect,
}: ArenaMessagesProps) {
  if (conversations.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
        <Building2 className="mx-auto h-7 w-7 text-zinc-400" />
        <p className="mt-2 text-sm font-semibold text-zinc-700">
          No arena enquiries yet
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Book a venue or send a question from any venue details page.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {conversations.map((conv) => {
        const active = conv.id === activeId;
        return (
          <button
            key={conv.id}
            type="button"
            onClick={() => onSelect(conv.id)}
            className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
              active
                ? "border-[#FF5500] bg-[#09090B] text-white"
                : "border-zinc-200 bg-white text-[#09090B] hover:border-[#FF5500]/60"
            }`}
          >
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-zinc-900">
              <Image
                src={conv.avatar_url}
                alt={conv.title}
                fill
                sizes="48px"
                className="object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-bold">{conv.title}</p>
                <span
                  className={`shrink-0 text-[10px] font-medium ${
                    active ? "text-zinc-400" : "text-zinc-400"
                  }`}
                >
                  {new Intl.DateTimeFormat("en-IN", {
                    day: "2-digit",
                    month: "short",
                    timeZone: "Asia/Kolkata",
                  }).format(new Date(conv.last_message_at))}
                </span>
              </div>

              {conv.booking_reference && (
                <p
                  className={`mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold ${
                    active ? "text-[#FF5500]" : "text-[#FF5500]"
                  }`}
                >
                  <CalendarCheck className="h-3 w-3" />
                  {conv.booking_reference} • {conv.booking_status ?? "ACTIVE"}
                </p>
              )}

              <p
                className={`mt-1 truncate text-xs ${
                  active ? "text-zinc-300" : "text-zinc-500"
                }`}
              >
                {conv.last_message_preview}
              </p>
            </div>

            {conv.unread_count > 0 && (
              <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#FF5500] px-1.5 text-[10px] font-bold text-white tabular-nums">
                {conv.unread_count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
