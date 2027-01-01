"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  CheckCheck,
  ChevronRight,
  Image as ImageIcon,
  MoreHorizontal,
  Send,
  X,
} from "lucide-react";
import { BackIcon, backButtonClass } from "@/components/common/back-button";
import { PhotoPicker } from "@/components/ui/lazy-photo";
import type { PickedPhoto } from "@/components/ui/photo-picker";
import { chatLink } from "@/lib/chat-link";
import { VoiceMessage } from "@/components/customer/voice-message";
import { HoldMessage, MessageMenu, type HeldMessage } from "@/components/customer/chat-message-menu";
import { messagePreview } from "@/lib/hidden-messages";
import { canEditMessage } from "@/lib/edit-message";
import { HoldPanel, LockedPanel, MicButton, useVoiceComposer } from "@/components/customer/voice-composer";
import { usePresence } from "@/hooks/use-presence";
import type { Recording } from "@/hooks/use-voice-recorder";
import { leaveChat } from "@/lib/go-back";
import { lastSeenText } from "@/lib/last-seen";
import { uploadWithProgress } from "@/lib/upload";
import type { VoiceInfo } from "@/lib/voice";
import type { AttachmentType, ChatMessage, ConversationSummary } from "@/types";

interface ChatConversationProps {
  conversation: ConversationSummary;
  onBackMobile?: () => void;
  /** Opens the chat's menu (view profile, mute, clear, block, report) out of the ••• button. */
  onOptions?: (button: HTMLElement) => void;
  optionsOpen?: boolean;
  /** On phones the chat stays mounted behind the inbox; it returns to the newest message when shown. */
  visible?: boolean;
  /** Phones: the chat slides in from the right when tapped open, and back out on Back. */
  motion?: "in" | "out" | null;
  blocked?: boolean;
  onUnblock?: () => void;
  onSendMessage: (
    conversationId: string,
    body: string,
    attachmentUrl?: string | null,
    attachmentType?: AttachmentType | null,
    voice?: VoiceInfo,
    replyTo?: string | null
  ) => Promise<string | null>;
  /** Returns what went wrong, or null. */
  onEditMessage: (message: ChatMessage, body: string) => Promise<string | null>;
  /** A short message at the bottom of the screen, such as "Copied". */
  onNote: (note: string) => void;
  onDeleteMessage: (message: ChatMessage) => void;
  onReportMessage: (message: ChatMessage) => void;
  myPhoto?: string | null;
  myName?: string;
}

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });
const dayLabel = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const timeLabel = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** Messages from one person within five minutes read as one group. */
function sameGroup(a: ChatMessage | undefined, b: ChatMessage | undefined) {
  if (!a || !b || a.is_note || b.is_note || a.sender_id !== b.sender_id) return false;
  const gap = Math.abs(new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return gap <= 5 * 60_000 && dayKey.format(new Date(a.created_at)) === dayKey.format(new Date(b.created_at));
}

const ARENA_QUICK_REPLIES = [
  "Is parking open for our slot?",
  "Can we reschedule by 1 hour?",
  "Are bibs / equipment available at desk?",
];

export function ChatConversation({
  conversation,
  onBackMobile,
  onOptions,
  optionsOpen = false,
  visible = true,
  motion = null,
  blocked = false,
  onUnblock,
  onSendMessage,
  onEditMessage,
  onNote,
  onDeleteMessage,
  onReportMessage,
  myPhoto = null,
  myName = "You",
}: ChatConversationProps) {
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [picking, setPicking] = useState(false);
  const closePicker = useCallback(() => setPicking(false), []);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The message being held, and the one you're answering.
  const [held, setHeld] = useState<HeldMessage | null>(null);
  const closeHeld = useCallback(() => setHeld(null), []);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  // Deleted meanwhile: there's nothing left to answer.
  const answering = replyingTo && conversation.messages.some((m) => m.id === replyingTo.id) ? replyingTo : null;
  // The message being changed, and what you were typing before that.
  const [edit, setEdit] = useState<{ message: ChatMessage; draft: string } | null>(null);
  const editing = edit && conversation.messages.some((m) => m.id === edit.message.id) ? edit.message : null;
  const inputRef = useRef<HTMLInputElement>(null);
  const nameOf = (m: ChatMessage) => (m.sender_id === "self" ? "You" : conversation.kind === "GROUP" ? m.sender_name : conversation.title);

  function focusInput() {
    // After the menu hands focus back.
    window.setTimeout(() => {
      const el = inputRef.current;
      el?.focus();
      el?.setSelectionRange(el.value.length, el.value.length);
    }, 0);
  }

  function startEdit(m: ChatMessage) {
    setEdit({ message: m, draft: editing ? edit!.draft : text });
    setText(m.body);
    setError(null);
    focusInput();
  }

  function stopEdit() {
    setText(edit?.draft ?? "");
    setEdit(null);
    setError(null);
  }

  async function copyText(m: ChatMessage) {
    await navigator.clipboard.writeText(m.body).then(
      () => onNote("Message copied"),
      () => onNote("Your browser didn't allow copying")
    );
  }

  const composer = useVoiceComposer({ visible, onSend: sendVoice, onError: setError });

  async function sendVoice(rec: Recording) {
    setSending(true);
    try {
      const up = await uploadWithProgress(rec.file, () => {});
      if (!up.ok || !up.data.url) return setError(up.data.error ?? "The voice message didn't upload. Record it again.");
      const problem = await onSendMessage(conversation.id, "", up.data.url, "AUDIO", { seconds: rec.seconds, bars: rec.bars }, answering?.id);
      setError(problem);
      if (!problem) setReplyingTo(null);
    } catch {
      setError("The voice message didn't send. Check your internet and record it again.");
    } finally {
      setSending(false);
    }
  }

  // Open at the newest message, and stay there as messages are added.
  const timelineRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = timelineRef.current;
    if (el && visible) el.scrollTop = el.scrollHeight;
  }, [conversation.id, conversation.messages.length, visible]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const clean = text.trim();
    if (editing) {
      if (!clean || sending) return;
      if (clean === editing.body) return stopEdit();
      setSending(true);
      const problem = await onEditMessage(editing, clean);
      setSending(false);
      if (problem) setError(problem);
      else stopEdit();
      return;
    }
    if ((!clean && !photo) || sending) return;
    setSending(true);
    try {
      let url: string | null = null;
      if (photo?.file) {
        const up = await uploadWithProgress(photo.file, () => {});
        if (!up.ok || !up.data.url) return setError(up.data.error ?? "The photo didn't upload. Try again.");
        url = up.data.url;
      }
      const problem = await onSendMessage(
        conversation.id,
        clean,
        url,
        url ? "IMAGE" : null,
        undefined,
        answering?.id
      );
      setError(problem);
      if (problem) return;
      setText("");
      setPhoto(null);
      setReplyingTo(null);
    } catch {
      setError("The photo didn't upload. Check your internet and try again.");
    } finally {
      setSending(false);
    }
  }

  const link = chatLink(conversation);
  // Whether they're active or when they last were. Never their username or area.
  const live = usePresence(visible && conversation.kind === "DIRECT" ? conversation.id : undefined);
  const seen = live ?? conversation;
  const online = conversation.kind === "DIRECT" && Boolean(seen.is_online);
  const under =
    conversation.kind === "GROUP" ? conversation.subtitle ?? "Game" : conversation.kind === "ARENA" ? "Arena" : lastSeenText(seen);

  return (
    <div
      /* Phones: a full-screen chat page over everything (like Instagram/WhatsApp).
         Desktop: the right-hand pane of the inbox. */
      data-motion={motion ?? undefined}
      onClickCapture={(e) => (e.target as Element).closest("a[href^='/']") && leaveChat()}
      data-covering={visible && motion !== "out" ? "" : undefined}
      className="chat-page fixed inset-0 z-[55] flex h-dvh flex-col overflow-hidden bg-background md:relative md:z-auto md:h-[calc(100dvh-16rem)] md:min-h-[480px] md:rounded-3xl md:border md:border-black/10 md:shadow-2xs"
    >
      {/* Back sits exactly where the app header puts it, so it stays still between screens. */}
      {/* Floats over the messages with no box behind it: they blur and fade as they scroll under.
          Round Back on the left, photo with name and status in the middle (tap to open
          their profile or the arena page), round ••• on the right. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 grid grid-cols-[44px_1fr_44px] items-start gap-2 px-4 pt-[calc(0.375rem+env(safe-area-inset-top,0px))] pb-2 sm:px-6 md:px-4 md:pt-3 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <div className="chat-top-blur" aria-hidden />
        {onBackMobile ? (
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="Back to conversations"
            className={`${backButtonClass} relative md:invisible`}
          >
            <BackIcon />
          </button>
        ) : (
          <span className="relative" aria-hidden />
        )}

        {(() => {
          const body = (
            <>
              <span className="relative h-12 w-12 overflow-hidden rounded-full bg-zinc-200">
                <Image src={conversation.avatar_url} alt="" fill sizes="48px" className="object-cover" />
              </span>
              {online && (
                <span className="absolute top-9 left-1/2 ml-3.5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white" aria-hidden />
              )}
              <span className="-mt-1 flex max-w-full flex-col items-center rounded-2xl border border-black/5 bg-white/75 shadow-sm backdrop-blur-xl px-4 pt-1.5 pb-1.5 transition-colors group-hover:bg-white">
                <span className="flex max-w-full items-center gap-0.5">
                  <h2 className="truncate text-sm font-bold text-black">{conversation.title}</h2>
                  {link && <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />}
                </span>
                {under && <span className="truncate text-[11px] font-medium text-zinc-500">{under}</span>}
              </span>
            </>
          );
          return link ? (
            <Link
              href={link.href}
              aria-label={`Open ${conversation.title}'s ${link.label}`}
              className="group relative mx-auto flex min-w-0 max-w-full flex-col items-center"
            >
              {body}
            </Link>
          ) : (
            <div className="relative mx-auto flex min-w-0 max-w-full flex-col items-center">{body}</div>
          );
        })()}

        <div className="relative">
          <button
            type="button"
            onClick={(e) => onOptions?.(e.currentTarget)}
            aria-label="Chat options"
            aria-haspopup="dialog"
            aria-expanded={optionsOpen}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-black/5 bg-white/75 text-black shadow-sm backdrop-blur-xl hover:bg-white cursor-pointer"
          >
            <MoreHorizontal className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Messages Timeline */}
      <div ref={timelineRef} className="flex-1 overflow-y-auto overscroll-contain px-4 pt-[calc(6.75rem+env(safe-area-inset-top))] pb-4 bg-background">
        {conversation.messages.map((msg: ChatMessage, i) => {
          const isSelf = msg.sender_id === "self";
          const before = conversation.messages[i - 1];
          const sentAt = new Date(msg.created_at);
          const newDay = !before || dayKey.format(new Date(before.created_at)) !== dayKey.format(sentAt);
          const joined = sameGroup(before, msg);
          if (msg.is_note)
            return (
              <div key={msg.id} className="mt-3 text-center text-xs text-zinc-600 first:mt-0">
                {newDay && <p className="mt-2 mb-3 font-medium">{dayLabel.format(sentAt)}</p>}
                <p className="[overflow-wrap:anywhere]">{msg.body}</p>
              </div>
            );
          const answers = msg.reply_to ? conversation.messages.find((m) => m.id === msg.reply_to) : undefined;
          const lastOfGroup = !sameGroup(msg, conversation.messages[i + 1]);
          return (
            <div
              key={msg.id}
              data-message={msg.id}
              className={`flex flex-col ${isSelf ? "items-end" : "items-start"} ${joined ? "mt-1" : "mt-3 first:mt-0"}`}
            >
              {newDay && (
                <p className="mt-2 mb-3 self-center text-xs font-medium text-zinc-600">{dayLabel.format(sentAt)}</p>
              )}
              {conversation.kind === "GROUP" && !isSelf && !joined && msg.attachment_type !== "AUDIO" && (
                <p className="mb-1 max-w-[82%] truncate px-1 text-xs font-semibold text-zinc-600">{msg.sender_name}</p>
              )}
              <HoldMessage isSelf={isSelf} wide={msg.attachment_type === "AUDIO"} label={`${nameOf(msg)}: ${messagePreview(msg)}`} onHold={(anchor) => setHeld({ message: msg, anchor, canEdit: isSelf && canEditMessage(msg, Date.now()) })}>
              {answers && (
                <button
                  type="button"
                  onClick={() => timelineRef.current?.querySelector(`[data-message="${CSS.escape(answers.id)}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" })}
                  aria-label={`Go to the message from ${nameOf(answers)}`}
                  className={`mb-1 flex max-w-full min-w-0 flex-col border-zinc-300 text-left text-xs text-zinc-600 cursor-pointer ${isSelf ? "items-end border-r-2 pr-2.5" : "border-l-2 pl-2.5"}`}
                >
                  <span className="font-semibold text-black">{nameOf(answers)}</span>
                  <span className="line-clamp-1 [overflow-wrap:anywhere]">{messagePreview(answers)}</span>
                </button>
              )}
              {msg.attachment_url && msg.attachment_type === "AUDIO" && (
                <div className="max-w-full">
                  <VoiceMessage
                    url={msg.attachment_url}
                    name={conversation.kind === "ARENA" ? msg.sender_name : msg.sender_name.split(" ")[0]}
                    initial={isSelf ? myName.charAt(0) : undefined}
                    photo={isSelf ? myPhoto : conversation.kind === "GROUP" ? msg.sender_photo : conversation.avatar_url}
                    seconds={msg.voice_seconds ?? 0}
                    bars={msg.voice_bars}
                  />
                </div>
              )}
              {msg.attachment_type !== "AUDIO" && <div
                className={`max-w-full rounded-2xl px-3.5 py-2.5 text-sm shadow-2xs [overflow-wrap:anywhere] ${
                  isSelf
                    ? "bg-brand text-white rounded-br-sm"
                    : "border border-black/10 bg-white text-black rounded-bl-sm"
                }`}
              >
                {msg.attachment_url && msg.attachment_type === "IMAGE" && (
                  <div className="relative mb-2 h-44 w-56 overflow-hidden rounded-xl bg-zinc-100">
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
              </div>}
              </HoldMessage>

              {(lastOfGroup || msg.edited_at) && <div className="mt-1 flex items-center gap-1 text-[11px] text-zinc-600">
                <span>
                  {msg.edited_at && "Edited "}
                  {timeLabel.format(sentAt)}
                </span>
                {isSelf && (
                  <CheckCheck
                    className={`h-3 w-3 ${
                      msg.is_read ? "text-brand" : "text-zinc-400"
                    }`}
                  />
                )}
              </div>}
            </div>
          );
        })}
      </div>

      {/* Quick questions for the arena, just above the message box */}
      {conversation.kind === "ARENA" && !blocked && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 py-2">
          {ARENA_QUICK_REPLIES.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => setText(prompt)}
              className="whitespace-nowrap min-h-9 rounded-full border border-black/10 bg-white px-3.5 text-xs font-semibold text-zinc-700 hover:border-brand hover:text-black hover:underline cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* The message you're changing */}
      {editing && !blocked && (
        <div className="animate-fade-in flex items-center gap-3 border-t border-black/10 bg-white pt-2 pr-3 pl-4 text-sm">
          <div className="min-w-0 flex-1 border-l-2 border-brand pl-2.5">
            <p className="font-semibold text-black">Editing message</p>
            <p className="truncate text-zinc-600">{editing.body}</p>
          </div>
          <button
            type="button"
            onClick={stopEdit}
            aria-label="Cancel editing"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* The message you're answering */}
      {answering && !editing && !blocked && (
        <div className="animate-fade-in flex items-center gap-3 border-t border-black/10 bg-white pt-2 pr-3 pl-4 text-sm">
          <div className="min-w-0 flex-1 border-l-2 border-brand pl-2.5">
            <p className="truncate font-semibold text-black">Replying to {answering.sender_id === "self" ? "yourself" : nameOf(answering)}</p>
            <p className="truncate text-zinc-600">{messagePreview(answering)}</p>
          </div>
          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            aria-label="Cancel reply"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Attachment Preview */}
      {photo && !editing && !blocked && (
        <div className="flex items-center gap-3 border-t border-black/10 bg-white px-4 pt-2.5 text-sm">
          {/* eslint-disable-next-line @next/next/no-img-element -- a photo straight from the phone */}
          <img src={photo.url} alt="" className="h-14 w-14 rounded-xl object-cover" />
          <span className="flex-1 text-zinc-700">{sending ? "Sending photo…" : "Photo ready to send"}</span>
          <button
            type="button"
            onClick={() => setPhoto(null)}
            disabled={sending}
            aria-label="Remove photo"
            className="flex h-11 w-11 items-center justify-center rounded-full text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {error && !blocked && (
        <p role="alert" className="border-t border-black/10 bg-white px-4 pt-2.5 text-center text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      {/* Composer (or, once blocked, a note with Unblock) */}
      {blocked ? (
        <div className="border-t border-black/10 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center">
          <p className="text-sm text-zinc-600">
            You blocked <span className="font-semibold text-black">{conversation.title}</span>. Unblock to chat again.
          </p>
          <button
            type="button"
            onClick={onUnblock}
            className="mt-2 inline-flex h-10 items-center rounded-full bg-zinc-100 px-4 text-sm font-semibold text-black hover:bg-zinc-200 cursor-pointer"
          >
            Unblock
          </button>
        </div>
      ) : (
      <form
        onSubmit={submit}
        className="flex items-center gap-2 border-t border-black/10 bg-white px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:py-3"
      >
        {composer.mode === "locked" ? (
          <LockedPanel composer={composer} />
        ) : (
        <>
        {composer.mode === "hold" ? (
          <HoldPanel composer={composer} />
        ) : sending && !text && !photo && !editing ? (
          <p role="status" className="flex h-11 min-w-0 flex-1 items-center rounded-full bg-zinc-100 px-4 text-sm text-black">
            Sending voice message…
          </p>
        ) : (
        <>
        {!editing && <button
          type="button"
          onClick={() => setPicking(true)}
          aria-label="Add a photo"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/10 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
        >
          <ImageIcon className="h-[18px] w-[18px]" />
        </button>}

        <input
          ref={inputRef}
          type="text"
          value={text}
          maxLength={1500}
          onKeyDown={(e) => {
            if (e.key === "Escape" && editing) stopEdit();
          }}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            conversation.kind === "ARENA"
              ? "Message the arena…"
              : "Message…"
          }
          className="h-11 min-w-0 flex-1 rounded-full bg-zinc-100 px-4 text-base focus:outline-none focus:ring-2 focus:ring-black"
        />

        </>
        )}

        {/* The microphone turns into Send once there's something to send. */}
        {!text.trim() && !photo && !editing ? (
          !sending && <MicButton composer={composer} />
        ) : (
          <button
            type="submit"
            disabled={sending || Boolean(editing && !text.trim())}
            aria-label={editing ? "Save changes" : "Send message"}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white disabled:opacity-40 hover:bg-brand-hover cursor-pointer transition-colors"
          >
            {editing ? <Check className="h-5 w-5" /> : <Send className="optical-send h-4 w-4" />}
          </button>
        )}
        </>
        )}
      </form>
      )}
      <MessageMenu
        held={held}
        canReply={!blocked}
        onClose={closeHeld}
        onReply={(m) => {
          if (editing) stopEdit();
          setReplyingTo(m);
          focusInput();
        }}
        onCopy={copyText}
        onEdit={startEdit}
        onDelete={onDeleteMessage}
        onReport={onReportMessage}
      />
      {picking && <PhotoPicker onClose={closePicker} onPick={setPhoto} />}
    </div>
  );
}
