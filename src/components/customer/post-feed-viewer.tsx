"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ArrowLeft, Heart } from "lucide-react";
import { CommunityPost } from "@/components/customer/community-post";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import type { CommunityPost as Post } from "@/types";
import { ShareSheet, type ShareItem } from "@/components/customer/share-sheet";

function send(body: Record<string, unknown>) {
  return fetch("/api/community", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {});
}

/** Where the tapped square was, so the photo can grow out of it. */
type Origin = { rect: DOMRect; src: string | null; el: HTMLElement };

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Copies the photo into a floating image and moves it between two boxes.
 * Returns when the move is done.
 */
function flyPhoto(src: string, from: DOMRect, to: DOMRect, radius: [number, number], ms: number) {
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  Object.assign(img.style, {
    position: "fixed",
    left: `${to.left}px`,
    top: `${to.top}px`,
    width: `${to.width}px`,
    height: `${to.height}px`,
    objectFit: "cover",
    zIndex: "61",
    pointerEvents: "none",
    willChange: "transform",
  });
  document.body.appendChild(img);
  const sx = from.width / to.width;
  const sy = from.height / to.height;
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const anim = img.animate(
    [
      { transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, borderRadius: `${radius[0] / sx}px / ${radius[0] / sy}px` },
      { transformOrigin: "0 0", transform: "none", borderRadius: `${radius[1]}px` },
    ],
    { duration: ms, easing: EASE, fill: "forwards" }
  );
  const done = anim.finished.then(() => img.remove(), () => img.remove());
  return {
    done,
    cancel: () => {
      anim.cancel();
      img.remove();
    },
  };
}

/**
 * Full-screen list of a profile's posts, like Instagram: opens at the post
 * that was tapped, and every other post is above and below it to scroll through.
 */
function PostFeedViewer({
  posts: initialPosts,
  startId,
  title,
  subtitle,
  origin,
  onClose,
}: {
  posts: Post[];
  startId: string;
  title: string;
  subtitle?: string;
  origin?: Origin;
  onClose: () => void;
}) {
  useHideBottomNav(true);
  const [posts, setPosts] = useState(initialPosts);
  const [note, setNote] = useState<string | null>(null);
  const [shareItem, setShareItem] = useState<ShareItem | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);

  const photoOf = (id: string) =>
    listRef.current?.querySelector<HTMLElement>(`[data-post-id="${CSS.escape(id)}"] [data-post-photo]`) ?? null;

  // Grow: the tapped square's photo grows into its place in the list while the list fades in.
  useLayoutEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-post-id="${CSS.escape(startId)}"]`)
      ?.scrollIntoView({ block: "start" });
    const dialog = dialogRef.current;
    if (!dialog || !origin || reduceMotion()) return;
    const target = photoOf(startId);
    const o = origin.rect;
    const fade = dialog.animate(
      [
        { opacity: 0, transformOrigin: `${o.left + o.width / 2}px ${o.top + o.height / 2}px`, transform: "scale(0.94)" },
        { opacity: 1, transformOrigin: `${o.left + o.width / 2}px ${o.top + o.height / 2}px`, transform: "none" },
      ],
      { duration: 320, easing: EASE }
    );
    let fly: ReturnType<typeof flyPhoto> | null = null;
    if (target && origin.src) {
      target.style.visibility = "hidden";
      fly = flyPhoto(origin.src, o, target.getBoundingClientRect(), [16, 0], 380);
      fly.done.then(() => {
        target.style.visibility = "";
      });
    }
    // If the viewer is closed (or re-run) mid-animation, tidy up so nothing is left floating.
    return () => {
      fade.cancel();
      fly?.cancel();
      if (target) target.style.visibility = "";
    };
    // Runs once when the viewer opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Shrink back into the square (if it's on screen), then close. */
  function animateClose() {
    if (closing.current) return;
    closing.current = true;
    const dialog = dialogRef.current;
    if (!dialog || !origin || reduceMotion() || !origin.el.isConnected) return onClose();
    const back = origin.el.getBoundingClientRect();
    // The post you were last looking at shrinks back, if it's the one you opened.
    const photo = photoOf(startId);
    const visible = photo && photo.getBoundingClientRect().bottom > 0 && photo.getBoundingClientRect().top < window.innerHeight;
    if (photo && visible && origin.src) {
      const from = photo.getBoundingClientRect();
      photo.style.visibility = "hidden";
      flyBack(origin.src, from, back);
    }
    dialog
      .animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: "ease-out", fill: "forwards" })
      .finished.then(onClose, onClose);
  }

  function flyBack(src: string, from: DOMRect, to: DOMRect) {
    // Same move as opening, run the other way: start full size, end as the square.
    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    Object.assign(img.style, {
      position: "fixed",
      left: `${from.left}px`,
      top: `${from.top}px`,
      width: `${from.width}px`,
      height: `${from.height}px`,
      objectFit: "cover",
      zIndex: "61",
      pointerEvents: "none",
    });
    document.body.appendChild(img);
    img
      .animate(
        [
          { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, borderRadius: "0px" },
          { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px`, borderRadius: "16px" },
        ],
        { duration: 300, easing: EASE, fill: "forwards" }
      )
      .finished.then(() => img.remove(), () => img.remove());
  }

  // Open at the tapped post; lock the page behind; Esc and the phone's Back close it.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    history.pushState({ postViewer: true }, "");
    const onPop = () => animateClose();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") history.back();
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
    };
    // Runs once when the viewer opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggle(postId: string, kind: "LIKE" | "SAVE") {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    const active = kind === "LIKE" ? !post.liked_by_me : !post.saved_by_me;
    setPosts((prev) =>
      prev.map((p) =>
        p.id !== postId
          ? p
          : kind === "LIKE"
            ? { ...p, liked_by_me: active, likes_count: Math.max(0, p.likes_count + (active ? 1 : -1)) }
            : { ...p, saved_by_me: active }
      )
    );
    send({ action: "TOGGLE_INTERACTION", postId, kind, active });
  }

  async function addComment(postId: string, body: string) {
    await send({ action: "COMMENT", postId, body });
    setPosts((prev) =>
      prev.map((p) =>
        p.id !== postId
          ? p
          : {
              ...p,
              comments_count: p.comments_count + 1,
              comments: [
                ...p.comments,
                {
                  id: `cmt-${Date.now()}`,
                  post_id: postId,
                  author_id: "self",
                  author_name: "You",
                  author_username: "you",
                  author_avatar: "/images/athletes/football-kick.jpg",
                  body,
                  created_at: new Date().toISOString(),
                },
              ],
            }
      )
    );
  }

  function share(post: Post) {
    setShareItem({ title: "Share post", text: `${post.author_name} on PlayPort`, path: `/community?post=${post.id}` });
  }

  function showNote(text: string) {
    setNote(text);
    window.setTimeout(() => setNote(null), 2000);
  }

  // Rendered on <body> so no parent on the page can hide it under the top bar.
  return createPortal(
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[60] flex flex-col bg-[#FAFAFA]">
      <ShareSheet item={shareItem} onClose={() => setShareItem(null)} onNote={showNote} />
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-black/5 bg-white px-2">
        <button
          type="button"
          onClick={() => history.back()}
          aria-label="Back to profile"
          className="flex h-11 w-11 items-center justify-center rounded-full text-black hover:bg-zinc-100 cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          {subtitle && <p className="truncate text-xs font-medium text-zinc-500">{subtitle}</p>}
          <p className="truncate text-base font-bold leading-tight text-black">{title}</p>
        </div>
      </header>
      <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-xl space-y-4 px-3 py-3 pb-10">
          {posts.map((post) => (
            <div key={post.id} data-post-id={post.id} className="scroll-mt-3">
              <CommunityPost
                post={post}
                onToggleLike={(id) => toggle(id, "LIKE")}
                onToggleSave={(id) => toggle(id, "SAVE")}
                onAddComment={addComment}
                onShare={share}
              />
            </div>
          ))}
        </div>
      </div>
      {note && (
        <p role="status" className="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white">
          {note}
        </p>
      )}
    </div>,
    document.body
  );
}

/** Instagram-style 3-column grid; tapping a square opens all the posts as a scrollable feed. */
export function PostGrid({
  posts,
  title = "Moments",
  subtitle,
  emptyText = "No moments yet.",
}: {
  posts: Post[];
  title?: string;
  subtitle?: string;
  emptyText?: React.ReactNode;
}) {
  const [open, setOpen] = useState<{ id: string; origin: Origin } | null>(null);

  if (posts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-black/15 bg-white p-8 text-center text-sm text-zinc-500">
        {emptyText}
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-3 gap-1.5">
        {posts.map((post) => (
          <button
            key={post.id}
            type="button"
            onClick={(e) =>
              setOpen({
                id: post.id,
                origin: { rect: e.currentTarget.getBoundingClientRect(), src: post.media_url || null, el: e.currentTarget },
              })
            }
            aria-label={`Open moment: ${post.caption.slice(0, 60)}`}
            className="group relative aspect-square overflow-hidden rounded-2xl bg-zinc-100 cursor-pointer"
          >
            {post.thumbnail_url || post.media_url ? (
              <Image
                src={post.thumbnail_url ?? post.media_url}
                alt=""
                fill
                sizes="(max-width: 768px) 33vw, 240px"
                unoptimized={/^(blob:|data:|\/api\/)/.test(post.thumbnail_url ?? post.media_url ?? "")}
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <span className="flex h-full items-center justify-center p-2.5 text-center text-[11px] font-medium text-zinc-200">
                <span className="line-clamp-4">{post.caption}</span>
              </span>
            )}
            <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-0.5 text-[11px] font-semibold text-white drop-shadow">
              <Heart className="h-3 w-3 fill-white" />
              {post.likes_count}
            </span>
          </button>
        ))}
      </div>
      {open && (
        <PostFeedViewer
          posts={posts}
          startId={open.id}
          origin={open.origin}
          title={title}
          subtitle={subtitle}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

/** Compact rows (photo, @username, one line of caption) that open the posts as a scrollable feed. */
export function PostRows({
  posts,
  title,
  emptyText = "Nothing here yet.",
}: {
  posts: Post[];
  title: string;
  emptyText?: React.ReactNode;
}) {
  const [open, setOpen] = useState<{ id: string; origin: Origin } | null>(null);

  if (posts.length === 0) {
    return typeof emptyText === "string" ? <p className="py-4 text-center text-sm text-zinc-500">{emptyText}</p> : <>{emptyText}</>;
  }

  return (
    <>
      <ul className="min-w-0 space-y-2">
        {posts.map((p) => {
          const src = p.thumbnail_url ?? p.media_url;
          return (
            <li key={p.id} className="min-w-0">
              <button
                type="button"
                onClick={(e) => {
                  const thumb = e.currentTarget.querySelector<HTMLElement>("[data-thumb]") ?? e.currentTarget;
                  setOpen({ id: p.id, origin: { rect: thumb.getBoundingClientRect(), src: p.media_url || null, el: thumb } });
                }}
                className="flex w-full min-w-0 items-center gap-3 rounded-2xl border border-black/10 bg-white p-2.5 text-left transition-colors hover:border-black/25 cursor-pointer"
              >
                <span data-thumb className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md bg-zinc-100">
                  {src && (
                    <Image src={src} alt="" fill sizes="44px" unoptimized={/^(blob:|data:|\/api\/)/.test(src)} className="object-cover" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-black">@{p.author_username}</span>
                  <span className="block truncate text-xs text-zinc-500">{p.caption}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {open && (
        <PostFeedViewer posts={posts} startId={open.id} origin={open.origin} title={title} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
