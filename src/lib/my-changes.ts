import { withoutComment } from "@/lib/comments";
import { withoutMessages } from "@/lib/hidden-messages";
import { hideContent } from "@/lib/safety";
import type { ChatMessage, CommunityComment, CommunityPost, ConversationSummary } from "@/types";

/**
 * What you did since opening PlayPort: likes, saves, follows, comments, messages. Pages you come back
 * to are shown from a copy the app kept, made before you did it. Laying these on top keeps your like,
 * your comment and your message where you left them. When the copy already has them, nothing changes.
 */
export type Mark = "LIKE" | "SAVE";

const marks = new Map<string, { on: boolean; post: CommunityPost }>();
const comments = new Map<string, { added: CommunityComment[]; removed: string[]; likes: Map<string, boolean> }>();
const follows = new Map<string, boolean>();
const blocks = new Map<string, boolean>();
const chats = new Map<string, { chat: ConversationSummary; sent: ChatMessage[]; edits: Map<string, Partial<ChatMessage>>; removed: string[] }>();

let version = 0;
const listeners = new Set<() => void>();
function changed() {
  version += 1;
  listeners.forEach((l) => l());
}
export const myChanges = {
  subscribe(cb: () => void) {
    listeners.add(cb);
    return () => void listeners.delete(cb);
  },
  version: () => version,
};

/** Someone else is signing in: none of this is theirs. */
export function forgetMyChanges() {
  for (const map of [marks, comments, follows, blocks, chats]) map.clear();
  changed();
}

/* ---- Posts ---- */

export function noteMark(kind: Mark, post: CommunityPost, on: boolean) {
  marks.set(`${kind}:${post.id}`, { on, post });
  changed();
}

function commentsOf(postId: string) {
  const mine = comments.get(postId) ?? { added: [], removed: [], likes: new Map<string, boolean>() };
  comments.set(postId, mine);
  return mine;
}
export function noteComment(postId: string, comment: CommunityComment) {
  commentsOf(postId).added.push(comment);
  changed();
}
export function noteCommentGone(postId: string, id: string) {
  commentsOf(postId).removed.push(id);
  changed();
}
export function noteCommentLike(postId: string, id: string, on: boolean) {
  commentsOf(postId).likes.set(id, on);
  changed();
}
/** `username` in small letters. */
export function noteBlock(username: string, on: boolean) {
  blocks.set(username, on);
  changed();
}

const likesAfter = (count: number, was: boolean, on: boolean) => Math.max(0, count + (was === on ? 0 : on ? 1 : -1));

function withMyComments(post: CommunityPost): CommunityPost {
  const mine = comments.get(post.id);
  if (!mine) return post;
  let list = [...post.comments, ...mine.added.filter((a) => !post.comments.some((c) => c.id === a.id))];
  for (const id of mine.removed) list = withoutComment(list, id);
  list = list.map((c) => {
    const on = mine.likes.get(c.id);
    return on === undefined || on === Boolean(c.liked_by_me)
      ? c
      : { ...c, liked_by_me: on, likes_count: likesAfter(c.likes_count ?? 0, Boolean(c.liked_by_me), on) };
  });
  return { ...post, comments: list, comments_count: list.length };
}

export function withMyPosts(posts: CommunityPost[]): CommunityPost[] {
  const isBlocked = (p: { author_username: string }) => blocks.get(p.author_username.toLowerCase()) === true;
  const hidden = posts.flatMap((p) => [p, ...p.comments].filter(isBlocked).map((x) => x.author_id));
  return hideContent(posts, hidden).map((p) => {
    const like = marks.get(`LIKE:${p.id}`)?.on ?? Boolean(p.liked_by_me);
    const save = marks.get(`SAVE:${p.id}`)?.on ?? Boolean(p.saved_by_me);
    return withMyComments({
      ...p,
      liked_by_me: like,
      saved_by_me: save,
      likes_count: likesAfter(p.likes_count, Boolean(p.liked_by_me), like),
    });
  });
}

/** Your saved or liked posts: without the ones you just took out, and with the ones you just added first. */
export function withMyList(posts: CommunityPost[], kind: Mark): CommunityPost[] {
  const kept = posts.filter((p) => marks.get(`${kind}:${p.id}`)?.on !== false);
  const added = [...marks]
    .filter(([key, m]) => key.startsWith(`${kind}:`) && m.on && !kept.some((p) => p.id === m.post.id))
    .map(([, m]) => m.post)
    .reverse();
  return withMyPosts([...added, ...kept]);
}

/* ---- Follows ---- */

export function noteFollow(userId: string, on: boolean) {
  follows.set(userId, on);
  changed();
}
/** True once after you followed or unfollowed someone: your own Following count needs loading again. */
let countsOld = false;
export const noteCountsOld = () => void (countsOld = true);
export function takeCountsOld() {
  const was = countsOld;
  countsOld = false;
  return was;
}
export const isFollowing = (userId: string, saved: boolean) => follows.get(userId) ?? saved;

/* ---- Chats ---- */

function chatOf(chat: ConversationSummary) {
  const mine = chats.get(chat.id) ?? { chat, sent: [], edits: new Map<string, Partial<ChatMessage>>(), removed: [] };
  chats.set(chat.id, mine);
  return mine;
}
export function noteSent(chat: ConversationSummary, message: ChatMessage) {
  chatOf(chat).sent.push(message);
  changed();
}
export function noteEdited(chat: ConversationSummary, id: string, change: Partial<ChatMessage>) {
  chatOf(chat).edits.set(id, change);
  changed();
}
export function noteUnsent(chat: ConversationSummary, id: string) {
  chatOf(chat).removed.push(id);
  changed();
}

export function withMyChats(list: ConversationSummary[], preview: (m: ChatMessage) => string): ConversationSummary[] {
  const isNew = (c: ConversationSummary) =>
    c.id.startsWith("new-") && !list.some((x) => x.kind === "DIRECT" && x.participant_username?.toLowerCase() === c.participant_username?.toLowerCase());
  const started = [...chats.values()].filter((m) => m.sent.length > 0 && isNew(m.chat)).map((m) => ({ ...m.chat, messages: [] }));
  return [...started, ...list].map((c) => {
    const mine = chats.get(c.id);
    if (!mine) return c;
    const messages = [...c.messages, ...mine.sent.filter((s) => !c.messages.some((m) => m.id === s.id))].map((m) => ({ ...m, ...mine.edits.get(m.id) }));
    const last = messages.at(-1);
    const next = last ? { ...c, messages, last_message_preview: preview(last), last_message_at: last.created_at } : { ...c, messages };
    return withoutMessages(next, mine.removed);
  });
}
