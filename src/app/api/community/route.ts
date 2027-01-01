import { setLocalFollow } from "@/lib/local-follows";
import { addLocalComment, deleteLocalComment, findLocalComment, setLocalCommentLike } from "@/lib/local-comments";
import { addLocalReport, localBlocksOf } from "@/lib/local-safety";
import { setBlock } from "@/services/safety.service";
import { NextResponse } from "next/server";
import { appendCreatedPostAsync, findLocalPortalAccountAsync } from "@/lib/portal-auth";
import { getAdminSession, getAuthenticatedUser } from "@/services/auth.service";
import { getCommunityFeed } from "@/services/social.service";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { contentReportSchema, createCommentSchema, createCommunityPostSchema } from "@/lib/validations";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sport = searchParams.get("sport") ?? undefined;
  const authUser = await getAuthenticatedUser();

  const data = await getCommunityFeed({
    postType: "POST",
    sport,
    userId: authUser?.userId,
  });

  // Messages search only needs the people.
  if (searchParams.get("only") === "profiles") return NextResponse.json({ profiles: data.profiles });
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "CREATE_POST";
  const authUser = await getAuthenticatedUser();

  // Works the same with and without Supabase.
  if (action === "BLOCK" && authUser) {
    const { error } = await setBlock(
      authUser.userId,
      {
        id: typeof body.userId === "string" ? body.userId : undefined,
        username: typeof body.username === "string" ? body.username : undefined,
      },
      Boolean(body.active)
    );
    return error ? NextResponse.json({ error }, { status: 400 }) : NextResponse.json({ ok: true, persisted: true });
  }

  // If Supabase is configured cleanly, enforce authenticated writes
  if (isSupabaseConfigured()) {
    if (!authUser) {
      return NextResponse.json(
        { error: "Authentication required for community actions" },
        { status: 401 }
      );
    }
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
    }

    if (action === "CREATE_POST") {
      const parsed = createCommunityPostSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid post data" },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from("community_posts")
        .insert({
          author_id: authUser.userId,
          post_type: "POST",
          media_url: parsed.data.mediaType === "IMAGE" ? parsed.data.mediaUrl : "",
          media_type: parsed.data.mediaType,
          caption: parsed.data.caption,
          hashtags: parsed.data.hashtags,
          sport_category: parsed.data.sportCategory,
          venue_id: parsed.data.venueId ?? null,
          location_name: parsed.data.locationName ?? "Chennai",
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ post: data, persisted: true }, { status: 201 });
    }

    if (action === "COMMENT") {
      const parsed = createCommentSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid comment" },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from("community_comments")
        .insert({
          post_id: parsed.data.postId,
          author_id: authUser.userId,
          body: parsed.data.body,
          ...(parsed.data.parentId ? { parent_id: parsed.data.parentId } : {}),
        })
        .select("*, users:author_id(full_name, username, avatar_url)")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      const { users, ...row } = data;
      const comment = {
        ...row,
        author_name: users?.full_name ?? authUser.fullName,
        author_username: users?.username ?? "player",
        author_avatar: users?.avatar_url ?? "/images/athletes/runner-sprint.jpg",
        mine: true,
        can_delete: true,
      };
      return NextResponse.json({ comment, persisted: true }, { status: 201 });
    }

    if (action === "LIKE_COMMENT" || action === "DELETE_COMMENT") {
      const commentId = typeof body.commentId === "string" ? body.commentId : "";
      if (!commentId) {
        return NextResponse.json({ error: "commentId is required" }, { status: 400 });
      }
      const likes = supabase.from("community_comment_likes");
      const like = { comment_id: commentId, user_id: authUser.userId };
      if (action === "DELETE_COMMENT") {
        // The database lets you delete your own comments, and any on your own post.
        const { data, error } = await supabase.from("community_comments").delete().eq("id", commentId).select("id");
        if (error || !data?.length) {
          return NextResponse.json({ error: error?.message ?? "You can't delete this comment." }, { status: error ? 400 : 403 });
        }
        return NextResponse.json({ ok: true, persisted: true });
      }
      const { error } = body.active
        ? await likes.upsert(like, { ignoreDuplicates: true })
        : await likes.delete().match(like);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, persisted: true });
    }

    if (action === "REPORT") {
      const parsed = contentReportSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Pick a reason and try again." }, { status: 400 });
      }
      const { type, id, reason } = parsed.data;
      const { error } = await supabase.rpc("report_content", { p_type: type, p_id: id, p_reason: reason });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, persisted: true });
    }

    if (action === "TOGGLE_INTERACTION") {
      const postId = typeof body.postId === "string" ? body.postId : "";
      const kind = body.kind === "SAVE" ? "SAVE" : "LIKE";
      const active = Boolean(body.active);
      if (!postId) {
        return NextResponse.json({ error: "postId is required" }, { status: 400 });
      }

      if (active) {
        await supabase.from("community_post_interactions").upsert({
          user_id: authUser.userId,
          post_id: postId,
          interaction_type: kind,
        });
      } else {
        await supabase
          .from("community_post_interactions")
          .delete()
          .match({ user_id: authUser.userId, post_id: postId, interaction_type: kind });
      }

      return NextResponse.json({ ok: true, persisted: true });
    }

    if (action === "TOGGLE_FOLLOW") {
      const targetUserId = typeof body.targetUserId === "string" ? body.targetUserId : "";
      const follow = Boolean(body.follow);
      if (!targetUserId || targetUserId === authUser.userId) {
        return NextResponse.json({ error: "Valid targetUserId required" }, { status: 400 });
      }

      if (follow) {
        await supabase.from("user_follows").upsert({
          follower_id: authUser.userId,
          following_id: targetUserId,
        });
      } else {
        await supabase
          .from("user_follows")
          .delete()
          .match({ follower_id: authUser.userId, following_id: targetUserId });
      }
      return NextResponse.json({ ok: true, persisted: true });
    }
  }

  // Prototype mode (Supabase not configured): require signed-in session and persist posts locally
  const adminSession = !authUser ? await getAdminSession() : null;
  if (!authUser && !adminSession) {
    return NextResponse.json(
      { error: "Please sign in to post or interact." },
      { status: 401 }
    );
  }

  if (action === "TOGGLE_FOLLOW" && authUser) {
    const targetUserId = typeof body.targetUserId === "string" ? body.targetUserId : "";
    if (!targetUserId || targetUserId === authUser.userId) {
      return NextResponse.json({ error: "Valid targetUserId required" }, { status: 400 });
    }
    setLocalFollow(authUser.userId, targetUserId, Boolean(body.follow));
    return NextResponse.json({ ok: true, persisted: true });
  }

  const authorId = authUser?.userId ?? adminSession?.userId ?? "member";
  const authorName = authUser?.fullName ?? adminSession?.fullName ?? "PlayPort Member";
  // The @username the player chose at sign-up (falls back for older accounts).
  const ownAccount = authUser ? await findLocalPortalAccountAsync(authUser.userId) : null;
  const authorUsername = ownAccount?.username ?? authorName.toLowerCase().replace(/[^a-z0-9]+/g, ".");

  if (action === "CREATE_POST") {
    const parsed = createCommunityPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid post data" },
        { status: 400 }
      );
    }

    const postId = `post-${Date.now()}`;
    const createdPost = {
      id: postId,
      author_id: authorId,
      author_name: authorName,
      author_username: authorUsername,
      author_avatar: "/images/athletes/turf-night.jpg",
      author_verified: Boolean(authUser?.roles.includes("OWNER")),
      post_type: "POST" as const,
      media_url: parsed.data.mediaType === "IMAGE" ? parsed.data.mediaUrl : "",
      media_type: parsed.data.mediaType,
      thumbnail_url: parsed.data.mediaType === "IMAGE" ? parsed.data.mediaUrl : null,
      caption: parsed.data.caption,
      hashtags: parsed.data.hashtags,
      sport_category: parsed.data.sportCategory,
      venue_id: parsed.data.venueId ?? null,
      location_name: parsed.data.locationName ?? "Chennai",
      likes_count: 0,
      comments_count: 0,
      shares_count: 0,
      liked_by_me: false,
      saved_by_me: false,
      comments: [],
      created_at: new Date().toISOString(),
    };
    await appendCreatedPostAsync(createdPost);

    return NextResponse.json({ ok: true, persisted: true, post: createdPost, data: parsed.data }, { status: 201 });
  }

  if (action === "COMMENT") {
    const parsed = createCommentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid comment" },
        { status: 400 }
      );
    }
    const post = (await getCommunityFeed({})).posts.find((p) => p.id === parsed.data.postId);
    if (!post) {
      return NextResponse.json({ error: "This post was deleted." }, { status: 404 });
    }
    if (localBlocksOf(post.author_id).includes(authorId)) {
      return NextResponse.json({ error: "You can't comment on this post." }, { status: 403 });
    }
    const comment = addLocalComment({
      id: `cmt-${crypto.randomUUID()}`,
      post_id: parsed.data.postId,
      parent_id: parsed.data.parentId ?? null,
      author_id: authorId,
      author_name: authorName,
      author_username: authorUsername,
      author_avatar: ownAccount?.avatarUrl ?? "/images/athletes/turf-night.jpg",
      body: parsed.data.body,
      created_at: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, persisted: true, comment: { ...comment, likes_count: 0, mine: true, can_delete: true } }, { status: 201 });
  }

  if (action === "REPORT") {
    const parsed = contentReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Pick a reason and try again." }, { status: 400 });
    }
    const { type, id, reason } = parsed.data;
    const { posts } = await getCommunityFeed({});
    const post = type === "POST" ? posts.find((p) => p.id === id) : undefined;
    const comment = type === "COMMENT" ? posts.flatMap((p) => p.comments).find((c) => c.id === id) : undefined;
    const target = post ?? comment;
    if (!target) {
      return NextResponse.json({ error: "This was already deleted." }, { status: 404 });
    }
    if (target.author_id === authorId) {
      return NextResponse.json({ error: "You can't report yourself." }, { status: 400 });
    }
    addLocalReport({
      reporter_id: authorId,
      type,
      target_id: id,
      author_name: target.author_name,
      body: post ? post.caption : (comment?.body ?? ""),
      photo_url: post?.media_url ?? null,
      reason,
      created_at: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, persisted: true });
  }

  if (action === "LIKE_COMMENT" || action === "DELETE_COMMENT") {
    const commentId = typeof body.commentId === "string" ? body.commentId : "";
    if (!commentId) {
      return NextResponse.json({ error: "commentId is required" }, { status: 400 });
    }
    if (action === "LIKE_COMMENT") {
      setLocalCommentLike(commentId, authorId, Boolean(body.active));
    } else {
      const comment = findLocalComment(commentId);
      const post = comment && (await getCommunityFeed({})).posts.find((p) => p.id === comment.post_id);
      if (!comment || (comment.author_id !== authorId && post?.author_id !== authorId)) {
        return NextResponse.json({ error: "You can't delete this comment." }, { status: 403 });
      }
      deleteLocalComment(commentId);
    }
    return NextResponse.json({ ok: true, persisted: true });
  }

  return NextResponse.json({ ok: true, persisted: false });
}
