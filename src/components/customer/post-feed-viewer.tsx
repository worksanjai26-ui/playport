"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { BackIcon, backButtonClass } from "@/components/common/back-button";
import { CommunityPost } from "@/components/customer/community-post";
import { PostComments } from "@/components/customer/post-comments";
import { useCommentActions } from "@/hooks/use-comment-actions";
import { usePostMenu } from "@/hooks/use-post-menu";
import { useOpenComments } from "@/hooks/use-open-comments";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { lockScroll } from "@/lib/lock-scroll";
import type { CommunityPost as Post } from "@/types";
import { ShareSheet, type ShareItem } from "@/components/customer/share-sheet";
import { readPlace, setPlace, useRestorePlace } from "@/lib/place";
import { noteMark, withMyPosts } from "@/lib/my-changes";
import { cornerOf, flyPhoto, reduceMotion, setHidden } from "@/lib/fly-photo";

function send(body: Record<string, unknown>) {
  return fetch("/api/community", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {});
}

/** The square that was tapped, so its photo can grow out of it and shrink back into it. */
type Origin = HTMLElement;

/** How far down each opened list was, for coming back to it from another page. */
const leftAt = new Map<string, number>();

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
  const router = useRouter();
  // On the way out the top bar and the tabs come back at once, under the fading screen.
  const [leaving, setLeaving] = useState(false);
  useHideBottomNav(!leaving);
  // The first draw finds out which captions need a "more" line. Only after that are the posts in their final place.
  const [laidOut, setLaidOut] = useState(false);
  const [posts, setPosts] = useState(() => withMyPosts(initialPosts));
  const comments = useCommentActions(setPosts);
  const openComments = useOpenComments();
  const openPost = posts.find((p) => p.id === openComments.openId);
  const [note, setNote] = useState<string | null>(null);
  const [shareItem, setShareItem] = useState<ShareItem | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  // Came back to it from another page: it is simply there, at the post you left.
  const [cameBack] = useState(() => readPlace()?.viewer?.list === title);
  const [spot] = useState(() => `${window.location.pathname} ${title}`);

  const photoOf = (id: string) =>
    listRef.current?.querySelector<HTMLElement>(`[data-post-id="${CSS.escape(id)}"] [data-post-photo]`) ?? null;

  // Grow: the tapped photo grows into its place while the rest of the screen fades in around it.
  useLayoutEffect(() => {
    if (!laidOut) return;
    const left = cameBack ? leftAt.get(spot) : undefined;
    if (left !== undefined) listRef.current?.scrollTo({ top: left, behavior: "instant" });
    else listRef.current?.querySelector<HTMLElement>(`[data-post-id="${CSS.escape(startId)}"]`)?.scrollIntoView({ block: "start", behavior: "instant" });
    const dialog = dialogRef.current;
    if (!dialog || !origin || reduceMotion()) return;
    const fade = dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });

    const target = photoOf(startId);
    // The copy already on screen, so there is nothing to download before it can move.
    const src = origin.querySelector("img")?.currentSrc;
    if (!target || !src) return () => fade.cancel();
    let over = false;
    setHidden(target, true);
    setHidden(origin, true);
    const fly = flyPhoto(src, origin.getBoundingClientRect(), cornerOf(origin), target.getBoundingClientRect(), "grow");
    // The same small photo waits inside the post, so the post can take over the moment the photo
    // lands (and scroll with it), even while the sharp one is still loading.
    const cover = document.createElement("img");
    cover.src = src;
    cover.alt = "";
    cover.setAttribute("aria-hidden", "true");
    Object.assign(cover.style, { position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" });
    target.appendChild(cover);
    const sharp = target.querySelector("img");
    const ready = sharp ? Promise.race([sharp.decode().catch(() => {}), new Promise((r) => setTimeout(r, 4000))]) : null;
    void fly.done.then(() => {
      if (over) return;
      setHidden(target, false);
      setHidden(origin, false);
      // One frame with both, so the hand-over can't flash.
      requestAnimationFrame(() => fly.remove());
      // Then the small photo melts into the sharp one.
      void Promise.resolve(ready).then(() => {
        const melt = cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "linear", fill: "forwards" });
        melt.finished.then(() => cover.remove(), () => cover.remove());
      });
    });
    // If the viewer closes (or re-runs) mid-animation, tidy up so nothing is left floating.
    return () => {
      fade.cancel();
      over = true;
      setHidden(target, false);
      setHidden(origin, false);
      cover.remove();
      fly.remove();
    };
    // Runs once, when the posts are in place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [laidOut]);

  /** The post you're looking at shrinks back into its own square, then the viewer closes. */
  function animateClose() {
    if (closing.current) return;
    closing.current = true;
    const dialog = dialogRef.current;
    const squares = document.querySelector<HTMLElement>(`[data-post-squares="${CSS.escape(title)}"]`);
    if (!dialog || !squares || reduceMotion()) return onClose();
    setLeaving(true);

    const middle = window.innerHeight / 2;
    const inView = posts
      .map((p) => ({ id: p.id, photo: photoOf(p.id) }))
      .flatMap(({ id, photo }) => {
        const r = photo?.getBoundingClientRect();
        return photo && r && r.bottom > 56 && r.top < window.innerHeight
          ? [{ id, photo, r, gap: Math.abs(r.top + r.height / 2 - middle) }]
          : [];
      })
      .sort((x, y) => x.gap - y.gap);
    const best = inView.find((p) => p.id === startId) ?? inView[0];
    const square = best
      ? squares.querySelector<HTMLElement>(`[data-square="${CSS.escape(best.id)}"]`)
      : null;
    const src = best?.photo.querySelector("img")?.currentSrc;

    const fade = dialog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: "ease-out", fill: "forwards" });
    if (!best || !square || !src) {
      fade.finished.then(onClose, onClose);
      return;
    }
    // Scrolled to another post: bring its square into view behind the fading screen.
    const spot = square.getBoundingClientRect();
    if (spot.top < 64 || spot.bottom > window.innerHeight - 88) square.scrollIntoView({ block: "center", behavior: "instant" });
    setHidden(best.photo, true);
    setHidden(square, true);
    const fly = flyPhoto(src, square.getBoundingClientRect(), cornerOf(square), best.r, "shrink");
    void fly.done.then(() => {
      setHidden(square, false);
      requestAnimationFrame(() => fly.remove());
      onClose();
    });
  }

  // Open at the tapped post; lock the page behind; Esc and the phone's Back close it.
  useEffect(() => {
    const unlock = lockScroll();
    if (!readPlace()?.viewer) setPlace({ viewer: { list: title, id: startId } }, "push");
    const onPop = () => {
      // Only the comments on top were closed: this is still the step you're on.
      if (!readPlace()?.viewer) animateClose();
    };
    const onKey = (e: KeyboardEvent) => {
      // An open sheet closes first.
      if (e.key === "Escape" && !document.querySelector(".sheet-panel:not([data-closing])")) history.back();
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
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
    noteMark(kind, post, active);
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

  function share(post: Post) {
    setShareItem({ title: "Share post", text: `${post.author_name} on PlayPort`, path: `/community?post=${post.id}` });
  }

  function showNote(text: string) {
    setNote(text);
    window.setTimeout(() => setNote(null), 2000);
  }

  const postMenu = usePostMenu({
    posts,
    actions: comments,
    onLike: (id) => toggle(id, "LIKE"),
    onSave: (id) => toggle(id, "SAVE"),
    onShare: share,
    onNote: showNote,
  });

  // Blocked the only person here: nothing is left to look at, so go back to an up-to-date page.
  const empty = posts.length === 0;
  useEffect(() => {
    if (!empty) return;
    router.refresh();
    const t = window.setTimeout(() => history.back(), 900);
    return () => window.clearTimeout(t);
  }, [empty, router]);

  // Rendered on <body> so no parent on the page can hide it under the top bar.
  return createPortal(
    <div
      ref={(el) => {
        dialogRef.current = el;
        if (el && !laidOut) setLaidOut(true);
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-full-screen={leaving ? undefined : ""}
      className="fixed inset-0 z-[60] flex flex-col bg-background"
    >
      <ShareSheet item={shareItem} onClose={() => setShareItem(null)} onNote={showNote} />
      {postMenu.menu}
      <header className="relative flex h-14 shrink-0 items-center px-4 pt-[env(safe-area-inset-top,0px)] box-content sm:px-6">
        {/* Laptops: the same spot as on every other page, under where the logo is. */}
        <div className="lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-18 lg:z-10 lg:mx-auto lg:max-w-7xl lg:px-6">
          <button type="button" onClick={() => history.back()} aria-label="Back to profile" className={`pointer-events-auto ${backButtonClass.replace("shared-back ", "")}`}>
            <BackIcon />
          </button>
        </div>
        <div className="pointer-events-none absolute inset-x-16 text-center">
          {subtitle && <p className="truncate text-xs font-medium text-zinc-500">{subtitle}</p>}
          <p className="truncate text-base font-bold leading-tight text-black">{title}</p>
        </div>
      </header>
      <div ref={listRef} onScroll={(e) => leftAt.set(spot, e.currentTarget.scrollTop)} data-post-scroller className="flex-1 overflow-y-auto overscroll-contain">
        <div className={openPost ? "beside-back-tight mx-auto max-w-5xl lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-3" : undefined}>
        <div data-feed-column className={`mx-auto max-w-xl space-y-3 px-4 pt-1 pb-10 ${openPost ? "lg:w-full" : ""}`}>
          {posts.map((post) => (
            <div key={post.id} data-post-id={post.id} className="scroll-mt-3">
              <CommunityPost
                post={post}
                onToggleLike={(id) => toggle(id, "LIKE")}
                onToggleSave={(id) => toggle(id, "SAVE")}
                onLikeComment={comments.like}
                onToggleComments={openComments.toggle}
                commentsOpen={post.id === openPost?.id}
                onMenu={postMenu.openMenu}
                onShare={share}
              />
            </div>
          ))}
        </div>
        {openPost && (
          <PostComments
            key={openPost.id}
            post={openPost}
            actions={comments}
            onClose={openComments.close}
            panelClassName="top-3 mt-3 mr-3 h-[calc(100dvh-80px)]"
          />
        )}
        </div>
      </div>
      {note && (
        <p role="status" className="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 rounded-md bg-brand px-4 py-2 text-xs font-semibold text-white">
          {note}
        </p>
      )}
    </div>,
    document.body
  );
}

/** Which post is open full screen. Coming back from another page, it is still open. */
function useOpenPost(posts: Post[], list: string) {
  const [open, setOpen] = useState<{ id: string; origin?: Origin } | null>(null);
  useRestorePlace(({ viewer }) => {
    if (viewer?.list === list && posts.some((p) => p.id === viewer.id)) setOpen({ id: viewer.id });
  });
  return [open, setOpen] as const;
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
  const [open, setOpen] = useOpenPost(posts, title);

  if (posts.length === 0) {
    return (
      <div className="rounded-2xl border border-black/10 bg-white p-8 text-center text-sm text-zinc-500">
        {emptyText}
      </div>
    );
  }

  return (
    <>
      <div data-post-squares={title} className="grid grid-cols-3 gap-1">
        {posts.map((post) => (
          <button
            key={post.id}
            data-square={post.id}
            type="button"
            onClick={(e) =>
              setOpen({
                id: post.id,
                origin: e.currentTarget,
              })
            }
            aria-label={`Open moment: ${post.caption.slice(0, 60)}`}
            className="relative aspect-square overflow-hidden rounded-xl bg-zinc-100 active:scale-100 cursor-pointer"
          >
            {post.thumbnail_url || post.media_url ? (
              <Image
                src={post.thumbnail_url ?? post.media_url}
                alt=""
                fill
                sizes="(max-width: 768px) 33vw, 240px"
                unoptimized={/^(blob:|data:|\/api\/)/.test(post.thumbnail_url ?? post.media_url ?? "")}
                className="object-cover"
              />
            ) : (
              <span className="flex h-full items-center justify-center p-2.5 text-center text-[11px] font-medium text-zinc-200">
                <span className="line-clamp-4">{post.caption}</span>
              </span>
            )}
            <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-white drop-shadow">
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
  const [open, setOpen] = useOpenPost(posts, title);

  // Taking the last one out while it is open full screen: the row goes, the open post stays.
  if (posts.length === 0 && !open) {
    return typeof emptyText === "string" ? <p className="py-4 text-center text-sm text-zinc-500">{emptyText}</p> : <>{emptyText}</>;
  }

  return (
    <>
      <ul data-post-squares={title} className="inset-list min-w-0">
        {posts.map((p) => {
          const src = p.thumbnail_url ?? p.media_url;
          return (
            <li key={p.id} className="min-w-0">
              <button
                type="button"
                onClick={(e) => {
                  const thumb = e.currentTarget.querySelector<HTMLElement>("[data-thumb]") ?? e.currentTarget;
                  setOpen({ id: p.id, origin: thumb });
                }}
                className="flex w-full min-w-0 items-center gap-3 px-4 py-2.5 text-left active:scale-100 active:bg-zinc-100 cursor-pointer"
              >
                <span data-thumb data-square={p.id} className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md bg-zinc-100">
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
