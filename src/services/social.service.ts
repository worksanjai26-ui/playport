import { completeDirectChats } from "@/services/presence.service";
import { completeGroupChats, localGameChats } from "@/services/game.service";
import { DEFAULT_NOTIFICATIONS, withNotificationDefaults } from "@/lib/notifications";
import {
  SAMPLE_COMMUNITY_POSTS,
  SAMPLE_CONVERSATIONS,
  SAMPLE_FEED_ITEMS,
  SAMPLE_SOCIAL_PROFILES,
} from "@/lib/social-sample-data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_EXTRA_POSTS } from "@/lib/demo/demo-data";
import { isDemoMode } from "@/lib/demo/demo-mode";
import { findLocalPortalAccountAsync, readCreatedPostsAsync, readPortalAccountsAsync } from "@/lib/portal-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { readLocalSafety } from "@/lib/local-safety";
import { hideContent } from "@/lib/safety";
import { getBlockedIds } from "@/services/safety.service";
import { withLocalComments } from "@/lib/local-comments";
import { getFollowCounts, isFollowing } from "@/services/follow.service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { UnreadChat } from "@/lib/chat-marks";
import type {
  CommunityPost,
  AttachmentType,
  ConversationKind,
  ConversationSummary,
  ExtendedProfileSettings,
  FeedItem,
  SocialUserProfile,
} from "@/types";

/** Moments always have a photo; older text-only ones are not shown. */
const hasPhoto = (p: CommunityPost) => p.media_type === "IMAGE" && Boolean(p.media_url);

export const DEFAULT_PROFILE_SETTINGS: ExtendedProfileSettings = {
  username: "playport.player",
  bio: "",
  location: "Chennai, India",
  favorite_sports: [],
  preferred_locations: ["Velachery", "Anna Nagar", "OMR"],
  notification_settings: DEFAULT_NOTIFICATIONS,
  privacy_settings: {
    publicProfile: true,
    showOnlineStatus: true,
    allowDirectMessages: true,
  },
};

export async function getHomeFeedItems(userId?: string): Promise<{
  items: FeedItem[];
  source: "database" | "sample";
}> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const [{ data, error }, { data: interactions }] = await Promise.all([
          supabase
            .from("promotions_updates")
            .select("*, venues(name, slug)")
            .eq("is_active", true)
            .order("created_at", { ascending: false })
            .limit(30),
          userId
            ? supabase.from("feed_interactions").select("item_id, interaction_type").eq("user_id", userId)
            : Promise.resolve({ data: null }),
        ]);

        if (!error && data && data.length > 0) {
          const interactionSet = new Set((interactions ?? []).map((i) => `${i.item_id}:${i.interaction_type}`));

          const mapped: FeedItem[] = data.map((row) => ({
            id: row.id,
            kind: row.kind,
            title: row.title,
            subtitle: row.subtitle,
            description: row.description,
            image_url: row.image_url,
            media_type: row.media_type ?? "IMAGE",
            sponsor_name: row.sponsor_name,
            venue_id: row.venue_id,
            venue_slug: row.venues?.slug ?? null,
            venue_name: row.venues?.name ?? null,
            sport_tag: row.sport_tag,
            city: row.city ?? "Chennai",
            promo_code: row.promo_code,
            discount_text: row.discount_text,
            valid_until: row.valid_until,
            cta_label: row.cta_label,
            cta_href: row.cta_href,
            is_sponsored: Boolean(row.is_sponsored),
            likes_count: row.likes_count ?? 0,
            liked_by_me: interactionSet.has(`${row.id}:LIKE`),
            saved_by_me: interactionSet.has(`${row.id}:SAVE`),
            created_at: row.created_at,
          }));
          return { items: mapped, source: "database" };
        }
      }
    } catch {
      // Fallback to rich sample sports feed if migration 0003 hasn't been seeded yet
    }
  }

  return { items: SAMPLE_FEED_ITEMS, source: "sample" };
}

/**
 * Replies and likes on comments. Asked for separately, so the feed still loads on a
 * database that hasn't had migration 0014 run yet.
 */
async function getCommentExtras(
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>,
  postIds: string[],
  userId?: string
) {
  const [{ data: rows }, { data: likes }] = await Promise.all([
    supabase.from("community_comments").select("id, parent_id, likes_count").in("post_id", postIds),
    userId
      ? supabase.from("community_comment_likes").select("comment_id").eq("user_id", userId)
      : Promise.resolve({ data: null }),
  ]);
  return {
    rows: new Map((rows ?? []).map((r) => [r.id as string, r as { parent_id: string | null; likes_count: number }])),
    liked: new Set((likes ?? []).map((l) => l.comment_id as string)),
  };
}

export async function getCommunityFeed(
  options: { postType?: "POST"; sport?: string; userId?: string } = {}
): Promise<{
  posts: CommunityPost[];
  profiles: SocialUserProfile[];
  source: "database" | "sample";
}> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        let query = supabase
          .from("community_posts")
          .select(
            `
            *,
            users:author_id(id, full_name, username, avatar_url),
            venues:venue_id(id, name, slug),
            community_comments(id, post_id, author_id, body, created_at, users:author_id(full_name, username, avatar_url))
          `
          )
          .eq("is_published", true)
          .order("created_at", { ascending: false })
          .limit(40);

        if (options.postType) {
          query = query.eq("post_type", options.postType);
        }
        if (options.sport && options.sport !== "All") {
          query = query.ilike("sport_category", `%${options.sport}%`);
        }

        const [{ data, error }, { data: inter }, blockedIds] = await Promise.all([
          query,
          options.userId
            ? supabase.from("community_post_interactions").select("post_id, interaction_type").eq("user_id", options.userId)
            : Promise.resolve({ data: null }),
          getBlockedIds(options.userId),
        ]);
        if (!error && data && data.length > 0) {
          const interactionSet = new Set((inter ?? []).map((i) => `${i.post_id}:${i.interaction_type}`));

          const extras = await getCommentExtras(
            supabase,
            data.map((row) => row.id),
            options.userId
          );

          const mapped: CommunityPost[] = data.map((row) => ({
            id: row.id,
            author_id: row.author_id,
            author_name: row.users?.full_name ?? "PlayPort Athlete",
            author_username: row.users?.username ?? "athlete",
            author_avatar: row.users?.avatar_url ?? "/images/athletes/football-kick.jpg",
            post_type: "POST",
            media_url: row.media_type === "IMAGE" ? row.media_url : "",
            media_type: row.media_type === "IMAGE" && row.media_url ? "IMAGE" : "NONE",
            thumbnail_url: row.thumbnail_url,
            caption: row.caption,
            hashtags: row.hashtags ?? [],
            sport_category: row.sport_category,
            venue_id: row.venue_id,
            venue_slug: row.venues?.slug ?? null,
            venue_name: row.venues?.name ?? null,
            location_name: row.location_name,
            likes_count: row.likes_count ?? 0,
            comments_count: row.comments_count ?? (row.community_comments?.length ?? 0),
            shares_count: row.shares_count ?? 0,
            liked_by_me: interactionSet.has(`${row.id}:LIKE`),
            saved_by_me: interactionSet.has(`${row.id}:SAVE`),
            mine: Boolean(options.userId && row.author_id === options.userId),
            comments: (row.community_comments ?? []).map(
              (c: {
                id: string;
                post_id: string;
                author_id: string;
                body: string;
                created_at: string;
                users?: { full_name?: string; username?: string; avatar_url?: string };
              }) => ({
                id: c.id,
                post_id: c.post_id,
                author_id: c.author_id,
                author_name: c.users?.full_name ?? "Player",
                author_username: c.users?.username ?? "player",
                author_avatar: c.users?.avatar_url ?? "/images/athletes/runner-sprint.jpg",
                body: c.body,
                created_at: c.created_at,
                parent_id: extras.rows.get(c.id)?.parent_id ?? null,
                likes_count: extras.rows.get(c.id)?.likes_count ?? 0,
                liked_by_me: extras.liked.has(c.id),
                mine: Boolean(options.userId && c.author_id === options.userId),
                can_delete: Boolean(options.userId && [c.author_id, row.author_id].includes(options.userId)),
              })
            ),
            created_at: row.created_at,
          }));

          return {
            posts: hideContent(mapped.filter(hasPhoto), blockedIds),
            profiles: SAMPLE_SOCIAL_PROFILES,
            source: "database",
          };
        }
      }
    } catch {
      // Fallback cleanly to sample posts if DB tables are unmigrated/empty
    }
  }

  const createdLocalPosts = await readCreatedPostsAsync();
  let posts = isDemoMode()
    ? [...createdLocalPosts, ...SAMPLE_COMMUNITY_POSTS, ...DEMO_EXTRA_POSTS].sort((a, b) =>
        b.created_at.localeCompare(a.created_at)
      )
    : [...createdLocalPosts, ...SAMPLE_COMMUNITY_POSTS].sort((a, b) =>
        b.created_at.localeCompare(a.created_at)
      );
  if (options.postType) {
    posts = posts.filter((p) => p.post_type === options.postType);
  }
  if (options.sport && options.sport !== "All") {
    const s = options.sport.toLowerCase();
    posts = posts.filter((p) => p.sport_category.toLowerCase().includes(s));
  }

  const shown = hideContent(
    withLocalComments(posts.filter(hasPhoto), options.userId),
    await getBlockedIds(options.userId),
    readLocalSafety().removed
  );
  return { posts: shown, profiles: SAMPLE_SOCIAL_PROFILES, source: "sample" };
}

/** Accounts made while Supabase isn't set up have public profiles too. */
async function localProfile(username: string): Promise<SocialUserProfile | null> {
  if (isSupabaseConfigured()) return null;
  const account = (await readPortalAccountsAsync()).find(
    (a) => a.username?.toLowerCase() === username && a.role === "CUSTOMER" && a.status === "ACTIVE"
  );
  if (!account) return null;
  return {
    id: account.id,
    username: account.username!,
    full_name: account.fullName,
    avatar_url: account.avatarUrl ?? "/images/athletes/turf-night.jpg",
    bio: account.bio ?? "",
    location: account.location ?? "Chennai, India",
    favorite_sports: account.favoriteSports ?? [],
    preferred_locations: [],
    followers_count: 0,
    following_count: 0,
  };
}

export async function getSocialUserProfile(username: string, viewerId?: string): Promise<{
  profile: SocialUserProfile | null;
  posts: CommunityPost[];
}> {
  const clean = username.replace(/^@/, "").toLowerCase();

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        // People can only read their own row, so other profiles come through the server key.
        const { data: userRow } = await (createAdminSupabaseClient() ?? supabase)
          .from("users")
          .select("id, full_name, username, avatar_url, bio, location, favorite_sports, preferred_locations, privacy_settings, account_status")
          .ilike("username", clean.replace(/[\\%_]/g, "\\$&"))
          .maybeSingle();

        // Closed accounts, and players who turned off "Public profile", aren't shown to others.
        if (userRow && userRow.id !== viewerId) {
          const isPrivate = userRow.privacy_settings?.publicProfile === false;
          if (isPrivate || userRow.account_status !== "ACTIVE") return { profile: null, posts: [] };
        }

        if (userRow) {
          const [counts, following, { posts }] = await Promise.all([
            getFollowCounts(userRow.id),
            isFollowing(viewerId, userRow.id),
            getCommunityFeed({ userId: viewerId }),
          ]);

          const authorPosts = posts.filter((p) => p.author_id === userRow.id);
          return {
            profile: {
              id: userRow.id,
              username: userRow.username ?? clean,
              full_name: userRow.full_name,
              avatar_url: userRow.avatar_url ?? "/images/athletes/football-kick.jpg",
              bio: userRow.bio ?? "",
              location: userRow.location ?? "Chennai, India",
              favorite_sports: userRow.favorite_sports ?? ["Football"],
              preferred_locations: userRow.preferred_locations ?? ["Chennai"],
              followers_count: counts.followers,
              following_count: counts.following,
              is_following: following,
            },
            posts: authorPosts,
          };
        }
      }
    } catch {
      // Fallback to sample profiles
    }
  }

  const found = SAMPLE_SOCIAL_PROFILES.find((p) => p.username.toLowerCase() === clean) ?? (await localProfile(clean));
  if (!found) return { profile: null, posts: [] };
  const [counts, following, { posts: feed }] = await Promise.all([
    getFollowCounts(found.id),
    isFollowing(viewerId, found.id),
    getCommunityFeed({ userId: viewerId }),
  ]);
  const profile = { ...found, followers_count: counts.followers, following_count: counts.following, is_following: following };
  const posts = feed.filter((p) => p.author_id === found.id);

  return { profile, posts };
}

/** Group chats and one-to-one chats are looked up side by side, then put back in order. */
async function complete(chats: ConversationSummary[], userId: string) {
  const [groups, directs] = await Promise.all([completeGroupChats(chats), completeDirectChats(chats, userId)]);
  return chats.map((c, i) => (c.kind === "GROUP" ? groups[i] : directs[i]));
}

/** Just the unread counts, for the badge on every page: no messages, names or photos. */
export async function getUnreadChats(userId?: string): Promise<UnreadChat[]> {
  if (isSupabaseConfigured() && userId) {
    const supabase = await createServerSupabaseClient();
    const { data } = (await supabase
      ?.from("conversations")
      .select("id, last_message_at, conversation_participants!inner(user_id, unread_count)")
      .eq("conversation_participants.user_id", userId)) ?? { data: null };
    if (data?.length) {
      return data.map((c) => ({
        id: c.id,
        unread_count: c.conversation_participants[0]?.unread_count ?? 0,
        last_message_at: c.last_message_at,
      }));
    }
  }
  return withoutDatabase(userId).map(({ id, unread_count, last_message_at }) => ({ id, unread_count: unread_count ?? 0, last_message_at }));
}

export async function getConversationsForUser(
  userId?: string,
  kind?: ConversationKind
): Promise<{
  conversations: ConversationSummary[];
  source: "database" | "sample";
}> {
  if (isSupabaseConfigured() && userId) {
    try {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        let query = supabase
          .from("conversations")
          .select(
            `
            *,
            venues:venue_id(id, name, slug),
            bookings:booking_id(booking_reference, status),
            conversation_participants!inner(user_id, unread_count),
            messages(*, users:sender_id(full_name))
          `
          )
          .eq("conversation_participants.user_id", userId)
          .order("last_message_at", { ascending: false });

        if (kind) {
          query = query.eq("kind", kind);
        }

        const { data, error } = await query;
        if (!error && data && data.length > 0) {
          const mapped: ConversationSummary[] = data.map((row) => ({
            id: row.id,
            kind: row.kind,
            title: row.title ?? row.venues?.name ?? "PlayPort Chat",
            subtitle: row.venues?.name
              ? `${row.venues.name} • Booking Desk`
              : "Direct Message",
            avatar_url: "/images/brand/playport-mark.png",
            venue_id: row.venue_id,
            venue_slug: row.venues?.slug ?? null,
            booking_reference: row.bookings?.booking_reference ?? null,
            booking_status: row.bookings?.status ?? null,
            unread_count: row.conversation_participants?.[0]?.unread_count ?? 0,
            last_message_preview: row.last_message_preview ?? "Open conversation",
            last_message_at: row.last_message_at,
            messages: [...(row.messages ?? [])]
              .sort((a, b) => a.created_at.localeCompare(b.created_at))
              .map(
              (m: {
                id: string;
                conversation_id: string;
                sender_id: string;
                body: string;
                attachment_url?: string | null;
                attachment_type?: AttachmentType | null;
                voice_seconds?: number | null;
                voice_bars?: string | null;
                is_read: boolean;
                is_note?: boolean;
                reply_to?: string | null;
                edited_at?: string | null;
                created_at: string;
                users?: { full_name?: string };
              }) => ({
                id: m.id,
                conversation_id: m.conversation_id,
                sender_id: m.sender_id === userId && !m.is_note ? "self" : m.sender_id,
                sender_name:
                  m.sender_id === userId ? "You" : m.users?.full_name ?? "Member",
                body: m.body,
                attachment_url: m.attachment_url,
                attachment_type: m.attachment_type,
                voice_seconds: m.voice_seconds,
                voice_bars: m.voice_bars,
                is_read: m.is_read,
                is_note: m.is_note ?? false,
                reply_to: m.reply_to,
                edited_at: m.edited_at,
                created_at: m.created_at,
              })
            ),
          }));

          return { conversations: await complete(mapped, userId), source: "database" };
        }
      }
    } catch {
      // Fall through cleanly if migration 0003 hasn't been applied
    }
  }

  return { conversations: withoutDatabase(userId, kind), source: "sample" };
}

/** The chats shown while the database has none, or isn't set up. */
function withoutDatabase(userId?: string, kind?: ConversationKind): ConversationSummary[] {
  const all = isSupabaseConfigured() ? SAMPLE_CONVERSATIONS : [...localGameChats(userId), ...SAMPLE_CONVERSATIONS];
  // Sample players who aren't active: seen a while ago, each a different while.
  const hoursAgo: Record<string, number> = { "conv-dm-3": 0.4, "conv-dm-6": 3, "conv-dm-7": 26, "conv-dm-8": 75 };
  return (kind ? all.filter((c) => c.kind === kind) : all).map((c) =>
    hoursAgo[c.id] ? { ...c, last_seen_at: new Date(Date.now() - hoursAgo[c.id] * 3_600_000).toISOString() } : c
  );
}

export async function getExtendedProfileSettings(
  userId?: string,
  fallbackName?: string
): Promise<ExtendedProfileSettings> {
  if (isSupabaseConfigured() && userId) {
    try {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const { data } = await supabase
          .from("users")
          .select(
            "username, avatar_url, bio, location, favorite_sports, preferred_locations, notification_settings, privacy_settings"
          )
          .eq("id", userId)
          .maybeSingle();

        if (data) {
          return {
            avatar_url: data.avatar_url ?? null,
            username:
              data.username ??
              (fallbackName
                ? fallbackName.toLowerCase().replace(/[^a-z0-9]+/g, ".")
                : DEFAULT_PROFILE_SETTINGS.username),
            bio: data.bio ?? DEFAULT_PROFILE_SETTINGS.bio,
            location: data.location ?? DEFAULT_PROFILE_SETTINGS.location,
            favorite_sports:
              data.favorite_sports ?? DEFAULT_PROFILE_SETTINGS.favorite_sports,
            preferred_locations:
              data.preferred_locations ?? DEFAULT_PROFILE_SETTINGS.preferred_locations,
            notification_settings: withNotificationDefaults(data.notification_settings),
            privacy_settings:
              data.privacy_settings ?? DEFAULT_PROFILE_SETTINGS.privacy_settings,
          };
        }
      }
    } catch {
      // Fallback safely when migration 0003 columns aren't present yet
    }
  }

  // Accounts made before Supabase is connected keep their details locally.
  if (!isSupabaseConfigured() && userId) {
    const account = await findLocalPortalAccountAsync(userId);
    if (account) {
      return {
        ...DEFAULT_PROFILE_SETTINGS,
        username:
          account.username ??
          (fallbackName ? fallbackName.toLowerCase().replace(/[^a-z0-9]+/g, ".") : DEFAULT_PROFILE_SETTINGS.username),
        avatar_url: account.avatarUrl ?? null,
        bio: account.bio ?? "",
        location: account.location ?? DEFAULT_PROFILE_SETTINGS.location,
        favorite_sports: account.favoriteSports ?? [],
      };
    }
  }

  return {
    ...DEFAULT_PROFILE_SETTINGS,
    username: fallbackName
      ? fallbackName.toLowerCase().replace(/[^a-z0-9]+/g, ".")
      : DEFAULT_PROFILE_SETTINGS.username,
  };
}
