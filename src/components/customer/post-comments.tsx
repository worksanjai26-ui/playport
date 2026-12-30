"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { ArrowUp, ChevronLeft, Copy, Heart, HeartOff, MoreHorizontal, Reply, Trash2, X } from "lucide-react";
import { PostCaption } from "@/components/customer/community-post";
import { ContentMenu, type MenuTarget } from "@/components/customer/content-menu";
import { LikeIcon } from "@/components/ui/toggle-icon";
import type { CommentActions } from "@/hooks/use-comment-actions";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { useWideScreen } from "@/hooks/use-open-comments";
import { usePressHold } from "@/hooks/use-press-hold";
import { dropDraft, findDraft, keepDraft } from "@/lib/comment-drafts";
import { readPlace, setPlace } from "@/lib/place";
import { growComments } from "@/lib/grow-comments";
import { orderComments, repliesTo, shortAgo } from "@/lib/comments";
import type { CommunityComment, CommunityPost } from "@/types";

interface PostCommentsProps {
  post: CommunityPost;
  actions: CommentActions;
  onClose: () => void;
  /** Where the laptop panel sticks and how tall it is. */
  panelClassName: string;
}

/** Every comment on a post: the card grows into a full screen on phones, a panel beside the feed on laptops. */
export function PostComments(props: PostCommentsProps) {
  const wide = useWideScreen();
  if (wide) {
    return (
      <aside
        aria-label="Comments"
        className={`animate-fade-in sticky flex flex-col overflow-hidden rounded-3xl border border-black/10 bg-white ${props.panelClassName}`}
      >
        <CommentsBody {...props} wide />
      </aside>
    );
  }
  // Rendered on <body> so no parent on the page can hide it under the top bar.
  return createPortal(<PhoneScreen {...props} />, document.body);
}

function PhoneScreen(props: PostCommentsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { onClose } = props;
  const postId = props.post.id;
  const [closing, setClosing] = useState(false);
  // Came back to it from another page: it is simply there, without growing out of the card again.
  const [cameBack] = useState(() => readPlace()?.comments === postId);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);
  useHideBottomNav(!closing);

  // The post's card grows into this screen, and this screen shrinks back into the card.
  useLayoutEffect(() => {
    if (!ref.current || (cameBack && !closing)) return;
    const motion = growComments(ref.current, postId, closing ? "shrink" : "grow");
    let live = true;
    void motion.done.then(() => {
      if (!live) return;
      if (closing) close.current();
      else motion.tidy();
    });
    return () => {
      live = false;
      motion.tidy();
    };
  }, [closing, postId, cameBack]);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // The phone's Back button closes the comments, not the page.
    if (readPlace()?.comments !== postId) setPlace({ comments: postId }, "push");
    const onPop = () => {
      if (readPlace()?.comments === postId) return;
      // Puts the keyboard away first, so the card is back where it was.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      setClosing(true);
    };
    window.addEventListener("popstate", onPop);

    // Stay above the keyboard: iPhones slide it over the page without resizing it.
    const vv = window.visualViewport;
    const fit = () => {
      if (!vv || !ref.current) return;
      ref.current.style.height = `${vv.height}px`;
      ref.current.style.top = `${vv.offsetTop}px`;
    };
    fit();
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("popstate", onPop);
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
    };
  }, [postId]);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Comments"
      data-full-screen={closing ? undefined : ""}
      data-comments-closing={closing ? "" : undefined}
      className="fixed inset-x-0 top-0 z-[65] flex h-dvh flex-col bg-white pt-[env(safe-area-inset-top,0px)]"
    >
      <CommentsBody {...props} onClose={() => history.back()} wide={false} />
    </div>
  );
}

function CommentsBody({ post, actions, onClose, wide }: PostCommentsProps & { wide: boolean }) {
  // Times are measured from when the comments were opened.
  const [now] = useState(() => Date.now());
  // Left with a comment half written? It waits here for 15 seconds.
  const [draft] = useState(() => findDraft(post.id));
  const [text, setText] = useState(draft?.text ?? "");
  const [replyTo, setReplyTo] = useState<CommunityComment | null>(() =>
    post.comments.some((c) => c.id === draft?.replyTo?.id) ? draft!.replyTo : null
  );
  const [openThreads, setOpenThreads] = useState<string[]>([]);
  const [menuFor, setMenuFor] = useState<CommunityComment | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const comments = post.comments;
  const ordered = orderComments(comments);

  const writing = useRef({ text, replyTo });
  useEffect(() => {
    writing.current = { text, replyTo };
  }, [text, replyTo]);
  useEffect(() => () => keepDraft(post.id, writing.current), [post.id]);

  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 4000);
    return () => window.clearTimeout(t);
  }, [note]);

  // Esc steps back one thing at a time: the menu, then the reply, then the comments.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || menuOpen) return;
      e.stopPropagation();
      if (replyTo) cancelReply();
      else onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  const show = (id: string) =>
    requestAnimationFrame(() =>
      listRef.current?.querySelector(`[data-comment="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" })
    );

  function startReply(c: CommunityComment) {
    setReplyTo(c);
    // Answering a reply: say who it's for, since they all sit in one thread.
    const mention = c.parent_id ? `@${c.author_username} ` : "";
    setText((t) => (t.trim() && !/^@\S+ ?$/.test(t) ? t : mention));
    inputRef.current?.focus();
    show(c.id);
  }

  function cancelReply() {
    setReplyTo(null);
    setText((t) => (/^@\S+ ?$/.test(t) ? "" : t));
  }

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setNote(null);
    try {
      const parentId = replyTo ? (replyTo.parent_id ?? replyTo.id) : undefined;
      const saved = await actions.add(post.id, body, parentId);
      dropDraft(post.id);
      setText("");
      setReplyTo(null);
      if (parentId) setOpenThreads((ids) => (ids.includes(parentId) ? ids : [...ids, parentId]));
      show(saved.id);
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setSending(false);
    }
  }

  const like = (c: CommunityComment) => actions.like(post.id, c).catch((e: Error) => setNote(e.message));

  async function copy(c: CommunityComment) {
    await navigator.clipboard.writeText(c.body).then(
      () => setNote("Copied"),
      () => setNote("Couldn't copy. Try again.")
    );
  }

  function remove(c: CommunityComment) {
    if (replyTo && (replyTo.id === c.id || replyTo.parent_id === c.id)) cancelReply();
    actions.remove(post.id, c.id).then(
      () => setNote("Comment deleted"),
      (e: Error) => setNote(e.message)
    );
  }

  const menuTarget: MenuTarget | null = menuFor && {
    title: "Comment",
    preview: menuFor.body,
    authorName: menuFor.author_name,
    mine: Boolean(menuFor.mine),
    actions: [
      { icon: menuFor.liked_by_me ? HeartOff : Heart, label: menuFor.liked_by_me ? "Unlike" : "Like", onClick: () => like(menuFor) },
      { icon: Reply, label: "Reply", onClick: () => startReply(menuFor) },
      { icon: Copy, label: "Copy text", onClick: () => copy(menuFor) },
      ...(menuFor.can_delete ? [{ icon: Trash2, label: "Delete comment", danger: true, onClick: () => remove(menuFor) }] : []),
    ],
  };

  async function block(c: CommunityComment) {
    // Their own post goes away with them, so leave its comments first.
    if (c.author_id === post.author_id) onClose();
    await actions.block(c);
    if (replyTo?.author_id === c.author_id) cancelReply();
    setNote(`${c.author_name} is blocked`);
  }

  const row = (c: CommunityComment) => (
    <CommentRow
      comment={c}
      time={shortAgo(c.created_at, now)}
      active={replyTo?.id === c.id}
      onReply={() => startReply(c)}
      onLike={() => like(c)}
      onMenu={() => {
        setMenuFor(c);
        setMenuOpen(true);
      }}
    />
  );

  return (
    <>
      <header data-comments-top className={`relative z-10 flex shrink-0 items-center ${wide ? "h-16 pr-3 pl-5" : "h-14 px-1.5"}`}>
        {!wide && (
          <button type="button" onClick={onClose} aria-label="Back to the post" className="flex h-11 w-11 items-center justify-center rounded-full text-black cursor-pointer">
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}
        <h2 className="text-lg font-bold text-black">Comments</h2>
        {comments.length > 0 && <span className="ml-2 text-[15px] text-zinc-500 tabular-nums">{comments.length}</span>}
        {wide && (
          <button type="button" onClick={onClose} aria-label="Close comments" className="ml-auto flex h-11 w-11 items-center justify-center rounded-full text-black hover:bg-zinc-100 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        )}
      </header>

      <div ref={listRef} data-comments-scroll className="flex min-h-0 flex-1 flex-col overflow-x-clip overflow-y-auto overscroll-contain pb-2">
        {/* On laptops the post is right beside this, description and all. */}
        {!wide && (post.caption || post.hashtags.length > 0) && (
          <div className="mx-[18px] shrink-0 border-b border-black/10 pt-1 pb-4">
            <p data-comments-caption className="text-sm leading-relaxed whitespace-pre-line text-black [overflow-wrap:anywhere]">
              <PostCaption post={post} />
            </p>
          </div>
        )}
        <div data-comments-list className="flex flex-1 flex-col pt-2">
        {ordered.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-8 text-center">
            <p className="text-lg font-bold text-black">No comments yet</p>
            <p className="mt-1 text-[15px] text-zinc-500">Be the first to say something.</p>
          </div>
        ) : (
          <ul>
            {ordered.map((c) => {
              const replies = repliesTo(comments, c.id);
              const open = openThreads.includes(c.id);
              return (
                <li key={c.id}>
                  {row(c)}
                  {replies.length > 0 && (
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenThreads((ids) => (open ? ids.filter((i) => i !== c.id) : [...ids, c.id]))}
                      className="-mt-2.5 ml-[58px] flex h-11 items-center px-2 text-sm font-medium text-zinc-500 hover:text-black cursor-pointer"
                    >
                      {open ? "Hide replies" : replies.length === 1 ? "1 reply" : `${replies.length} replies`}
                    </button>
                  )}
                  {open && replies.length > 0 && (
                    <ul className="animate-fade-in mb-2 ml-[34px] border-l-2 border-black/5">
                      {replies.map((r) => (
                        <li key={r.id}>{row(r)}</li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        </div>
      </div>

      <div data-comments-top className="relative z-10 shrink-0 border-t border-black/10 bg-white pb-[env(safe-area-inset-bottom,0px)]">
        <p role="status" className={note ? "px-5 pt-2.5 text-sm font-medium text-black" : "sr-only"}>
          {note}
        </p>
        {replyTo && (
          <div className="animate-fade-in flex items-center gap-3 pt-2 pr-3 pl-5">
            <Reply className="h-5 w-5 shrink-0 text-zinc-500" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-black">
                Replying to <span className="font-bold">{replyTo.mine ? "yourself" : replyTo.author_name}</span>
              </p>
              <p className="truncate text-[13px] text-zinc-500">{replyTo.body}</p>
            </div>
            <button type="button" onClick={cancelReply} aria-label="Cancel reply" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100 cursor-pointer">
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="flex items-end gap-2 px-3 py-2.5"
        >
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // Enter sends on a laptop; Shift+Enter makes a new line.
              if (wide && e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
            rows={1}
            maxLength={500}
            placeholder={replyTo ? "Write a reply" : "Write a comment"}
            aria-label={replyTo ? `Reply to ${replyTo.author_name}` : "Write a comment"}
            className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-[22px] bg-zinc-100 px-4 py-2.5 text-base leading-6 text-black outline-none placeholder:text-zinc-500"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            // Keeps the phone's keyboard open while it sends.
            onPointerDown={(e) => e.preventDefault()}
            aria-label={replyTo ? "Send reply" : "Send comment"}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${text.trim() ? "bg-brand text-white cursor-pointer" : "bg-zinc-200 text-zinc-500"}`}
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        </form>
      </div>

      <ContentMenu
        target={menuTarget}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onReport={async (reason) => {
          if (!menuFor) return;
          await actions.report("COMMENT", menuFor.id, reason);
          setNote("Report sent. Our team will look at it.");
        }}
        onBlock={async () => {
          if (menuFor) await block(menuFor);
        }}
      />
    </>
  );
}

/** One comment. Tap it to reply, hold it for more; like and reply sit at the right edge. */
function CommentRow({
  comment: c,
  time,
  active,
  onReply,
  onLike,
  onMenu,
}: {
  comment: CommunityComment;
  time: string;
  active: boolean;
  onReply: () => void;
  onLike: () => void;
  onMenu: () => void;
}) {
  const { bind } = usePressHold(onMenu);
  const name = c.mine ? "You" : c.author_name;
  const profile = `/community/users/${encodeURIComponent(c.author_username)}`;
  const likes = c.likes_count ?? 0;
  return (
    <div data-comment={c.id} className={`group flex scroll-my-3 items-start gap-3 py-2.5 pr-1.5 pl-[18px] transition-colors duration-200 ${active ? "bg-brand-tint" : ""}`}>
      <Link href={profile} aria-label={`${c.author_name}'s profile`} className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-zinc-100">
        <Image src={c.author_avatar} alt="" fill sizes="36px" className="object-cover" />
      </Link>
      <div
        {...bind}
        onClick={() => {
          // Selecting text with a mouse isn't a tap.
          if (!window.getSelection()?.toString()) onReply();
        }}
        className="min-w-0 flex-1 cursor-pointer [-webkit-touch-callout:none] max-lg:select-none"
      >
        <p className="flex items-baseline gap-1.5 text-sm">
          <span className="truncate font-bold text-black">{name}</span>
          <span className="shrink-0 text-[13px] text-zinc-500">{time}</span>
        </p>
        <p className="text-[15px] leading-snug whitespace-pre-line text-black [overflow-wrap:anywhere]">{c.body}</p>
      </div>
      {/* Big enough to tap, pulled up so the icons line up with the name. */}
      <div className="-my-3 flex shrink-0 items-center text-zinc-500">
        <button
          type="button"
          onClick={onMenu}
          aria-label={`More for ${name}'s comment`}
          className="hidden h-11 w-8 items-center justify-center opacity-0 group-hover:opacity-100 hover:text-black focus-visible:opacity-100 lg:flex cursor-pointer"
        >
          <MoreHorizontal className="h-[18px] w-[18px]" />
        </button>
        <button
          type="button"
          onClick={onLike}
          aria-pressed={Boolean(c.liked_by_me)}
          aria-label={`Like ${name}'s comment, ${likes} ${likes === 1 ? "like" : "likes"}`}
          className={`flex h-11 min-w-11 items-center justify-end gap-1.5 pr-2.5 text-[13px] font-medium tabular-nums cursor-pointer ${c.liked_by_me ? "text-brand" : "hover:text-black"}`}
        >
          {likes > 0 && likes}
          <LikeIcon active={Boolean(c.liked_by_me)} className="h-[18px] w-[18px]" />
        </button>
        <button type="button" onClick={onReply} aria-label={`Reply to ${name}`} className="flex h-11 w-11 items-center justify-center hover:text-black cursor-pointer">
          <Reply className="h-[18px] w-[18px]" />
        </button>
      </div>
    </div>
  );
}
