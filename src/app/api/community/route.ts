import { NextResponse } from "next/server";
import { appendCreatedPostAsync, findLocalPortalAccountAsync } from "@/lib/portal-auth";
import { getAdminSession, getAuthenticatedUser } from "@/services/auth.service";
import { getCommunityFeed } from "@/services/social.service";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createCommentSchema, createCommunityPostSchema } from "@/lib/validations";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sport = searchParams.get("sport") ?? undefined;
  const authUser = await getAuthenticatedUser();

  const data = await getCommunityFeed({
    postType: "POST",
    sport,
    userId: authUser?.userId,
  });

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
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ comment: data, persisted: true }, { status: 201 });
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
    return NextResponse.json({ ok: true, persisted: false, data: parsed.data }, { status: 201 });
  }

  return NextResponse.json({ ok: true, persisted: false });
}
