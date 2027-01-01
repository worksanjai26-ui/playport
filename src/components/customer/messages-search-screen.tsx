"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SearchBar } from "@/components/ui/search-bar";
import { SearchDrop } from "@/components/ui/search-drop";
import { useLeaveSearch } from "@/hooks/use-leave-search";
import { useKeptText } from "@/hooks/use-kept-text";
import { Building2, Clock, MessageCircle, X } from "lucide-react";
import { VerifiedTick } from "@/components/ui/verified-tick";
import { forgivingScore } from "@/lib/search/forgiving";
import { messagesRecent } from "@/lib/recent-searches";
import { isDeleted, useClearedChats, withoutCleared } from "@/lib/cleared-chats";
import { messagePreview, useHiddenMessages, withoutMessages } from "@/lib/hidden-messages";
import { withMyChats } from "@/lib/my-changes";
import type { ConversationSummary, SocialUserProfile } from "@/types";

/**
 * Messages search: a screen of its own on phones, the chat list's column on wider ones (`panel`). Empty: recent searches, your latest chats and
 * players you could message. Typing: matching chats, players, arenas and the
 * messages that contain your words.
 */
export function MessagesSearchScreen({
  conversations: saved,
  profiles,
  panel,
}: {
  conversations: ConversationSummary[];
  profiles: SocialUserProfile[];
  /** Inside the Messages page: chats open beside it, and Back returns to the list. */
  panel?: {
    onOpenChat: (chat: ConversationSummary) => void;
    onOpenPlayer: (player: SocialUserProfile) => void;
    onClose: () => void;
  };
}) {
  const router = useRouter();
  const leave = useLeaveSearch("/messages");
  const [query, setQuery] = useKeptText();
  const recent = messagesRecent.use();
  const [mine] = useState(() => withMyChats(saved, messagePreview));
  // The Messages page keeps its chats up to date itself.
  const all = panel ? saved : mine;
  const cleared = useClearedChats();
  const hidden = useHiddenMessages();
  const conversations = useMemo(
    () => all.map((c) => withoutMessages(withoutCleared(c, cleared), hidden)).filter((c) => !isDeleted(c, cleared)),
    [all, cleared, hidden]
  );
  const q = query.trim().replace(/^@/, "");
  const lower = q.toLowerCase();

  const latest = useMemo(
    () =>
      [...conversations]
        .sort((a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime())
        .slice(0, 8),
    [conversations]
  );
  const chatting = useMemo(
    () => new Set(conversations.map((c) => (c.participant_username ?? "").toLowerCase()).filter(Boolean)),
    [conversations]
  );
  // Players you haven't messaged yet.
  const newPeople = useMemo(
    () => profiles.filter((p) => !chatting.has(p.username.toLowerCase())),
    [profiles, chatting]
  );

  const chatHits = useMemo(() => {
    if (!q) return [];
    return conversations
      .map((c) => ({ c, score: Math.max(forgivingScore(q, c.title), forgivingScore(q, c.participant_username ?? "")) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.c);
  }, [q, conversations]);

  const peopleHits = useMemo(() => {
    if (!q) return [];
    return newPeople
      .map((p) => ({ p, score: Math.max(forgivingScore(q, p.username), forgivingScore(q, p.full_name), ...p.favorite_sports.map((s) => forgivingScore(q, s))) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((r) => r.p);
  }, [q, newPeople]);

  // Messages whose text contains the words, newest first.
  const messageHits = useMemo(() => {
    if (lower.length < 2) return [];
    return conversations
      .flatMap((c) => c.messages.filter((m) => m.body.toLowerCase().includes(lower)).map((m) => ({ c, m })))
      .sort((a, b) => new Date(b.m.created_at).getTime() - new Date(a.m.created_at).getTime())
      .slice(0, 8);
  }, [lower, conversations]);

  function remember() {
    if (q) messagesRecent.add(query.trim());
  }
  const openChat = (c: ConversationSummary) => {
    remember();
    if (panel) return panel.onOpenChat(c);
    router.push(`/messages?chat=${encodeURIComponent(c.id)}`);
  };
  const messagePlayer = (p: SocialUserProfile) => {
    remember();
    if (panel) return panel.onOpenPlayer(p);
    router.push(`/messages?to=${encodeURIComponent(p.username)}`);
  };

  const row =
    "flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-zinc-100 active:bg-zinc-100 cursor-pointer";
  const heading = "text-base font-bold text-black";
  const nothing = q && chatHits.length === 0 && peopleHits.length === 0 && messageHits.length === 0;

  return (
    <div
      className={panel ? "pt-0.5 pb-8" : "mx-auto w-full max-w-[720px] px-4 pt-1.5 pb-8 sm:px-6 sm:pt-[22px]"}
      onKeyDown={panel && ((e) => e.key === "Escape" && panel.onClose())}
    >
      <SearchBar
        label="Search messages"
        placeholder="Search chats, players, arenas"
        value={query}
        onChange={setQuery}
        onSubmit={remember}
        onBack={panel?.onClose ?? leave}
      />

      <SearchDrop>
      {q ? (
        <div className="mt-5 space-y-8">
          {chatHits.length > 0 && (
            <section aria-label="Chats">
              <h2 className={heading}>Chats</h2>
              <ul className="-mx-2 mt-1">
                {chatHits.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => openChat(c)} className={row}>
                      <Avatar src={c.avatar_url} arena={c.kind === "ARENA"} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-black">{c.title}</span>
                        <span className="block truncate text-xs text-zinc-500">{c.last_message_preview}</span>
                      </span>
                      {c.unread_count > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[10px] font-bold text-white">
                          {c.unread_count}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {peopleHits.length > 0 && (
            <section aria-label="Players">
              <h2 className={heading}>Players</h2>
              <ul className="-mx-2 mt-1">
                {peopleHits.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => messagePlayer(p)} className={row}>
                      <Avatar src={p.avatar_url} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1 truncate text-sm font-semibold text-black">
                          {p.username} {p.is_verified && <VerifiedTick />}
                        </span>
                        <span className="block truncate text-xs text-zinc-500">
                          {[p.full_name, p.favorite_sports.slice(0, 2).join(", ")].filter(Boolean).join(" • ")}
                        </span>
                      </span>
                      <span className="inline-flex h-8 items-center gap-1 rounded-full bg-brand px-3 text-xs font-bold text-white">
                        <MessageCircle className="h-3.5 w-3.5" /> Message
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {messageHits.length > 0 && (
            <section aria-label="Messages">
              <h2 className={heading}>Messages</h2>
              <ul className="-mx-2 mt-1">
                {messageHits.map(({ c, m }) => (
                  <li key={m.id}>
                    <button type="button" onClick={() => openChat(c)} className={row}>
                      <Avatar src={c.avatar_url} arena={c.kind === "ARENA"} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-semibold text-black">{c.title}</span>
                          <span className="shrink-0 text-[11px] text-zinc-500">
                            {new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(new Date(m.created_at))}
                          </span>
                        </span>
                        <Snippet text={m.body} term={lower} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {nothing && (
            <p className="px-2 text-sm text-zinc-600">
              No chats, players or messages match &ldquo;{q}&rdquo;. Try a name, @username or a word from a message.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-5 space-y-8">
          {recent.length > 0 && (
            <section aria-labelledby="m-recent">
              <div className="flex items-center justify-between">
                <h2 id="m-recent" className={heading}>Recent searches</h2>
                <button type="button" onClick={messagesRecent.clear} className="h-8 px-2 text-xs font-semibold text-brand cursor-pointer">
                  Clear recent
                </button>
              </div>
              <ul className="-mx-2">
                {recent.slice(0, 4).map((term) => (
                  <li key={term} className="flex items-center">
                    <button type="button" onClick={() => setQuery(term)} className={`${row} min-h-10 text-sm text-black`}>
                      <Clock className="h-4 w-4 shrink-0 text-zinc-500" />
                      <span className="min-w-0 flex-1 truncate">{term}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => messagesRecent.remove(term)}
                      aria-label={`Remove ${term} from recent searches`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {latest.length > 0 && (
            <section aria-labelledby="m-latest">
              <h2 id="m-latest" className={heading}>Your chats</h2>
              <ul className={`mt-1.5 flex gap-3 overflow-x-auto no-scrollbar pt-1.5 ${panel ? "-ml-1" : "-mx-4 px-3 sm:-mx-6 sm:px-5"}`}>
                {latest.map((c) => (
                  <li key={c.id} className="w-16 shrink-0">
                    <button type="button" onClick={() => openChat(c)} className="flex w-full flex-col items-center gap-1 cursor-pointer">
                      <span className="relative block">
                        <Avatar src={c.avatar_url} arena={c.kind === "ARENA"} size={56} />
                        {c.unread_count > 0 && (
                          <span className="absolute top-0 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white ring-2 ring-white">
                            {c.unread_count}
                          </span>
                        )}
                      </span>
                      <span className="w-full truncate text-center text-[11px] font-medium text-black">{c.title.split(" ")[0]}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {newPeople.length > 0 && (
            <section aria-labelledby="m-people">
              <h2 id="m-people" className={heading}>Players to message</h2>
              <ul className="-mx-2 mt-1">
                {newPeople.slice(0, 4).map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => messagePlayer(p)} className={row}>
                      <Avatar src={p.avatar_url} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1 truncate text-sm font-semibold text-black">
                          {p.username} {p.is_verified && <VerifiedTick />}
                        </span>
                        <span className="block truncate text-xs text-zinc-500">{p.favorite_sports.slice(0, 2).join(", ") || p.full_name}</span>
                      </span>
                      <MessageCircle className="h-4 w-4 shrink-0 text-zinc-500" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="text-sm text-zinc-600">
            Search by name or @username, or by a word from a message. Arena chats show up by the arena&apos;s name.{" "}
            <Link href="/community/search" className="font-semibold text-brand">Find more players</Link>
          </p>
        </div>
      )}
      </SearchDrop>
    </div>
  );
}

function Avatar({ src, arena = false, size = 40 }: { src: string; arena?: boolean; size?: number }) {
  return (
    <span
      className="relative block shrink-0 overflow-hidden rounded-full bg-zinc-100"
      style={{ width: size, height: size }}
    >
      {src ? (
        <Image src={src} alt="" fill sizes={`${size}px`} className="object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-zinc-500">
          {arena ? <Building2 className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        </span>
      )}
    </span>
  );
}

/** The part of a message around the searched words, with the words in bold. */
function Snippet({ text, term }: { text: string; term: string }) {
  const at = text.toLowerCase().indexOf(term);
  if (at < 0) return <span className="block truncate text-xs text-zinc-600">{text}</span>;
  const start = Math.max(0, at - 24);
  return (
    <span className="block truncate text-xs text-zinc-600">
      {start > 0 && "…"}
      {text.slice(start, at)}
      <strong className="font-bold text-black">{text.slice(at, at + term.length)}</strong>
      {text.slice(at + term.length)}
    </span>
  );
}
