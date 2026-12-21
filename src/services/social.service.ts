import {
  SAMPLE_COMMUNITY_POSTS,
  SAMPLE_CONVERSATIONS,
  SAMPLE_FEED_ITEMS,
  SAMPLE_SOCIAL_PROFILES,
} from "@/lib/social-sample-data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_EXTRA_POSTS } from "@/lib/demo/demo-data";
import { isDemoMode } from "@/lib/demo/demo-mode";
import { findLocalPortalAccountAsync, readCreatedPostsAsync } from "@/lib/portal-auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  CommunityPost,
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
  notification_settings: {
    bookingAlerts: true,
    messageAlerts: true,
    promoOffers: true,
    communityActivity: true,
  },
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
        const { data, error } = await supabase
          .from("promotions_updates")
          .select("*, venues(name, slug)")
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(30);

        if (!error && data && data.length > 0) {
          let interactionSet = new Set<string>();
          if (userId) {
            const { data: interactions } = await supabase
              .from("feed_interactions")
              .select("item_id, interaction_type")
              .eq("user_id", userId);
            interactionSet = new Set(
              (interactions ?? []).map((i) => `${i.item_id}:${i.interaction_type}`)
            );
          }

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

        const { data, error } = await query;
        if (!error && data && data.length > 0) {
          let interactionSet = new Set<string>();
          if (options.userId) {
            const { data: inter } = await supabase
              .from("community_post_interactions")
              .select("post_id, interaction_type")
              .eq("user_id", options.userId);
            interactionSet = new Set(
              (inter ?? []).map((i) => `${i.post_id}:${i.interaction_type}`)
            );
          }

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
              })
            ),
            created_at: row.created_at,
          }));

          return {
            posts: mapped.filter(hasPhoto),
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

  return { posts: posts.filter(hasPhoto), profiles: SAMPLE_SOCIAL_PROFILES, source: "sample" };
}

export async function getSocialUserProfile(username: string): Promise<{
  profile: SocialUserProfile | null;
  posts: CommunityPost[];
}> {
  const clean = username.replace(/^@/, "").toLowerCase();

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const { data: userRow } = await supabase
          .from("users")
          .select("id, full_name, username, avatar_url, bio, location, favorite_sports, preferred_locations")
          .ilike("username", clean)
          .maybeSingle();

        if (userRow) {
          const [{ count: followersCount }, { count: followingCount }, { posts }] =
            await Promise.all([
              supabase
                .from("user_follows")
                .select("*", { count: "exact", head: true })
                .eq("following_id", userRow.id),
              supabase
                .from("user_follows")
                .select("*", { count: "exact", head: true })
                .eq("follower_id", userRow.id),
              getCommunityFeed(),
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
              posts_count: authorPosts.length,
              followers_count: followersCount ?? 0,
              following_count: followingCount ?? 0,
            },
            posts: authorPosts,
          };
        }
      }
    } catch {
      // Fallback to sample profiles
    }
  }

  const profile =
    SAMPLE_SOCIAL_PROFILES.find((p) => p.username.toLowerCase() === clean) ?? null;
  const posts = profile
    ? SAMPLE_COMMUNITY_POSTS.filter((p) => p.author_id === profile.id && hasPhoto(p))
    : [];

  return { profile, posts };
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
            messages(id, conversation_id, sender_id, body, attachment_url, attachment_type, is_read, created_at, users:sender_id(full_name))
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
            messages: (row.messages ?? []).map(
              (m: {
                id: string;
                conversation_id: string;
                sender_id: string;
                body: string;
                attachment_url?: string | null;
                attachment_type?: "IMAGE" | "VIDEO" | null;
                is_read: boolean;
                created_at: string;
                users?: { full_name?: string };
              }) => ({
                id: m.id,
                conversation_id: m.conversation_id,
                sender_id: m.sender_id === userId ? "self" : m.sender_id,
                sender_name:
                  m.sender_id === userId ? "You" : m.users?.full_name ?? "Member",
                body: m.body,
                attachment_url: m.attachment_url,
                attachment_type: m.attachment_type,
                is_read: m.is_read,
                created_at: m.created_at,
              })
            ),
          }));

          return { conversations: mapped, source: "database" };
        }
      }
    } catch {
      // Fall through cleanly if migration 0003 hasn't been applied
    }
  }

  const list = kind
    ? SAMPLE_CONVERSATIONS.filter((c) => c.kind === kind)
    : SAMPLE_CONVERSATIONS;
  return { conversations: list, source: "sample" };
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
            notification_settings:
              data.notification_settings ??
              DEFAULT_PROFILE_SETTINGS.notification_settings,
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
