"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CheckCheck,
  ChevronRight,
  Image as ImageIcon,
  MoreHorizontal,
  Send,
  UserRound,
  X,
} from "lucide-react";
import { MenuPopover, menuItemClass } from "@/components/ui/menu-popover";
import type { ChatMessage, ConversationSummary } from "@/types";

interface ChatConversationProps {
  conversation: ConversationSummary;
  onBackMobile?: () => void;
  onSendMessage: (
    conversationId: string,
    body: string,
    attachmentUrl?: string | null,
    attachmentType?: "IMAGE" | "VIDEO" | null
  ) => Promise<void>;
}

const ARENA_QUICK_REPLIES = [
  "Is parking open for our slot?",
  "Can we reschedule by 1 hour?",
  "Are bibs / equipment available at desk?",
];

export function ChatConversation({
  conversation,
  onBackMobile,
  onSendMessage,
}: ChatConversationProps) {
  const [text, setText] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [attachmentType, setAttachmentType] = useState<"IMAGE" | "VIDEO" | null>(
    null
  );
  const [sending, setSending] = useState(false);

  function handleAttachFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setAttachmentUrl(url);
    setAttachmentType(file.type.startsWith("video/") ? "VIDEO" : "IMAGE");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const clean = text.trim();
    if (!clean && !attachmentUrl) return;
    setSending(true);
    try {
      await onSendMessage(
        conversation.id,
        clean,
        attachmentUrl,
        attachmentType
      );
      setText("");
      setAttachmentUrl(null);
      setAttachmentType(null);
    } finally {
      setSending(false);
    }
  }

  const profileHref =
    conversation.kind === "DIRECT" && conversation.participant_username
      ? `/community/users/${encodeURIComponent(conversation.participant_username)}`
      : conversation.venue_slug
        ? `/venues/${conversation.venue_slug}`
        : null;

  return (
    <div
      /* Phones: a full-screen chat page over everything (like Instagram/WhatsApp).
         Desktop: the right-hand pane of the inbox. */
      className="fixed inset-0 z-[55] flex h-dvh flex-col overflow-hidden bg-white md:static md:z-auto md:h-[calc(100dvh-16rem)] md:min-h-[480px] md:rounded-3xl md:border md:border-black/10 md:shadow-2xs"
    >
      {/* Header: round Back on the left, photo with name and status in the
          middle (tap to open their profile or the arena page), round ••• on the right. */}
      <div className="grid grid-cols-[44px_1fr_44px] items-start gap-2 border-b border-black/5 px-3 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 md:px-4 md:py-3">
        {onBackMobile ? (
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="Back to conversations"
            className="mt-1 flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-black hover:bg-zinc-200 md:invisible cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        ) : (
          <span aria-hidden />
        )}

        {(() => {
          const body = (
            <>
              <span className="relative h-12 w-12 overflow-hidden rounded-full bg-zinc-200">
                <Image src={conversation.avatar_url} alt="" fill sizes="48px" className="object-cover" />
              </span>
              {conversation.kind === "DIRECT" && conversation.is_online && (
                <span className="absolute top-9 left-1/2 ml-3.5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white" aria-hidden />
              )}
              <span className="-mt-1 flex max-w-full flex-col items-center rounded-2xl bg-zinc-100 px-4 pt-1.5 pb-1.5 transition-colors group-hover:bg-zinc-200">
                <span className="flex max-w-full items-center gap-0.5">
                  <h2 className="truncate text-sm font-bold text-black">{conversation.title}</h2>
                  {profileHref && <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />}
                </span>
                <span className="truncate text-[11px] font-medium text-zinc-500">
                  {conversation.kind === "DIRECT" && conversation.is_online ? "Active now" : conversation.subtitle ?? (conversation.kind === "ARENA" ? "Arena" : "PlayPort")}
                </span>
              </span>
            </>
          );
          return profileHref ? (
            <Link
              href={profileHref}
              aria-label={`Open ${conversation.title}'s ${conversation.kind === "ARENA" ? "arena page" : "profile"}`}
              className="group relative mx-auto flex min-w-0 max-w-full flex-col items-center"
            >
              {body}
            </Link>
          ) : (
            <div className="relative mx-auto flex min-w-0 max-w-full flex-col items-center">{body}</div>
          );
        })()}

        <div className="mt-1">
          <button
            ref={menuRef}
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Chat options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-black hover:bg-zinc-200 cursor-pointer"
          >
            <MoreHorizontal className="h-5 w-5" />
          </button>
          <MenuPopover open={menuOpen} onClose={() => setMenuOpen(false)} anchorRef={menuRef} label="Chat options">
            {conversation.kind === "DIRECT" && conversation.participant_username && (
              <Link
                role="menuitem"
                className={menuItemClass}
                href={`/community/users/${encodeURIComponent(conversation.participant_username)}`}
              >
                <UserRound className="h-4.5 w-4.5" /> View profile
              </Link>
            )}
            {conversation.venue_slug && (
              <Link role="menuitem" className={menuItemClass} href={`/venues/${conversation.venue_slug}`}>
                <Building2 className="h-4.5 w-4.5" /> View arena
              </Link>
            )}
            <Link role="menuitem" className={menuItemClass} href="/bookings">
              <CheckCheck className="h-4.5 w-4.5" /> My bookings
            </Link>
          </MenuPopover>
        </div>
      </div>

      {/* Arena Quick Actions Strip */}
      {conversation.kind === "ARENA" && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar border-b border-black/5 bg-zinc-50 px-4 py-2">
          {ARENA_QUICK_REPLIES.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => setText(prompt)}
              className="whitespace-nowrap rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] font-semibold text-zinc-700 hover:border-brand hover:text-black hover:underline cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Messages Timeline */}
      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 bg-background">
        {conversation.messages.map((msg: ChatMessage) => {
          const isSelf = msg.sender_id === "self";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isSelf ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm shadow-2xs ${
                  isSelf
                    ? "bg-[#09090B] text-white rounded-br-sm"
                    : "border border-black/10 bg-white text-black rounded-bl-sm"
                }`}
              >
                {msg.attachment_url && msg.attachment_type === "IMAGE" && (
                  <div className="relative mb-2 h-44 w-56 overflow-hidden rounded-xl bg-zinc-900">
                    <Image
                      src={msg.attachment_url}
                      alt="Attachment"
                      fill
                      unoptimized={msg.attachment_url.startsWith("blob:")}
                      sizes="224px"
                      className="object-cover"
                    />
                  </div>
                )}
                {msg.attachment_url && msg.attachment_type === "VIDEO" && (
                  <video
                    src={msg.attachment_url}
                    controls
                    playsInline
                    className="mb-2 max-h-48 rounded-xl"
                  />
                )}
                {msg.body && <p className="leading-relaxed">{msg.body}</p>}
              </div>

              <div className="mt-1 flex items-center gap-1 text-[10px] text-zinc-600">
                <span>
                  {new Intl.DateTimeFormat("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Asia/Kolkata",
                  }).format(new Date(msg.created_at))}
                </span>
                {isSelf && (
                  <CheckCheck
                    className={`h-3 w-3 ${
                      msg.is_read ? "text-brand" : "text-zinc-400"
                    }`}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Attachment Preview */}
      {attachmentUrl && (
        <div className="flex items-center justify-between border-t border-black/10 bg-zinc-50 px-4 py-2 text-xs">
          <span className="font-semibold text-zinc-700">
            Ready to send {attachmentType?.toLowerCase()} attachment
          </span>
          <button
            type="button"
            onClick={() => {
              setAttachmentUrl(null);
              setAttachmentType(null);
            }}
            aria-label="Remove attachment"
            className="text-zinc-500 hover:text-rose-600 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={submit}
        className="flex items-center gap-2 border-t border-black/10 bg-white px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:py-3"
      >
        <label
          aria-label="Attach photo or video"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/10 text-zinc-600 hover:border-brand hover:text-black hover:underline cursor-pointer"
        >
          <ImageIcon className="h-4 w-4" />
          <input
            type="file"
            accept="image/*,video/*"
            onChange={handleAttachFile}
            className="sr-only"
          />
        </label>

        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            conversation.kind === "ARENA"
              ? "Message the arena…"
              : "Message…"
          }
          className="h-11 min-w-0 flex-1 rounded-full bg-zinc-100 px-4 text-base focus:outline-none focus:ring-2 focus:ring-black"
        />

        <button
          type="submit"
          disabled={sending || (!text.trim() && !attachmentUrl)}
          aria-label="Send message"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white disabled:opacity-40 hover:bg-brand-hover cursor-pointer transition-colors"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
