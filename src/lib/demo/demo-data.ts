import type { RawProfileBooking } from "@/components/customer/booking-history";
import type { AuthenticatedContext } from "@/services/auth.service";
import type { CommunityPost, ExtendedProfileSettings } from "@/types";

/**
 * Sample signed-in player used only in demo mode (see ./demo-mode.ts).
 * Matches the "arjun.striker" sample community profile so posts, reels and
 * comments across the app line up with this player.
 */
export const DEMO_USER: AuthenticatedContext = {
  userId: "user-arjun",
  email: "arjun.demo@playport.test",
  fullName: "Arjun Karthik",
  roles: ["CUSTOMER"],
  supabaseConfigured: false,
};

export const DEMO_AVATAR = "/images/athletes/football-kick.jpg";

export const DEMO_PROFILE_SETTINGS: ExtendedProfileSettings = {
  username: "arjun.striker",
  bio: "Weekend 7v7 midfielder & Velachery night turf regular ⚽ Chasing clean curlers under floodlights.",
  location: "Velachery, Chennai",
  favorite_sports: ["Football", "Cricket", "Gym & Fitness"],
  preferred_locations: ["Velachery", "Adyar", "OMR"],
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

export const DEMO_STATS = { followers: 428, following: 162 };

const VENUE = {
  turf: { id: "11111111-1111-4111-8111-111111111101", name: "Marina Kickoff Turf Arena", locality: "Velachery", slug: "marina-kickoff-turf-velachery" },
  badminton: { id: "11111111-1111-4111-8111-111111111102", name: "Anna Nagar Shuttle Pavilion", locality: "Anna Nagar", slug: "anna-nagar-shuttle-pavilion" },
  gaming: { id: "11111111-1111-4111-8111-111111111103", name: "OMR Respawn Esports & PS5 Lounge", locality: "OMR", slug: "omr-respawn-esports-lounge" },
  gym: { id: "11111111-1111-4111-8111-111111111104", name: "T. Nagar IronWorks Strength Club", locality: "T. Nagar", slug: "tnagar-ironworks-fitness-club" },
  swim: { id: "11111111-1111-4111-8111-111111111105", name: "Adyar BlueWave Aquatics Centre", locality: "Adyar", slug: "adyar-bluewave-aquatics" },
};

function booking(
  ref: string,
  status: string,
  amount: number,
  venue: (typeof VENUE)[keyof typeof VENUE],
  resource: string,
  start: string,
  hours = 1
): RawProfileBooking & { venue_id: string } {
  const startAt = new Date(start);
  const endAt = new Date(startAt.getTime() + hours * 3_600_000);
  return {
    id: `demo-${ref}`,
    booking_reference: ref,
    status,
    total_amount: amount,
    venue_id: venue.id,
    venues: { name: venue.name, locality: venue.locality },
    booking_items: [
      {
        start_at: startAt.toISOString(),
        end_at: endAt.toISOString(),
        venue_resources: { name: resource },
      },
    ],
  };
}

/** Most recent first, like the real bookings query. */
export const DEMO_BOOKINGS = [
  booking("PP-24A7K", "CONFIRMED", 1800, VENUE.turf, "Turf 1 (7v7 Pro Pitch)", "2026-12-20T15:30:00Z", 2),
  booking("PP-24A9M", "CONFIRMED", 450, VENUE.badminton, "Court 2 (Wooden + Synthetic)", "2026-12-23T01:00:00Z"),
  booking("PP-24B1Q", "PENDING_PAYMENT", 440, VENUE.gaming, "PS5 Private Couch Pod A", "2026-12-26T12:30:00Z", 2),
  booking("PP-23Z4D", "COMPLETED", 300, VENUE.gym, "Open Gym Floor Access", "2026-12-12T00:30:00Z"),
  booking("PP-23Y8R", "COMPLETED", 900, VENUE.turf, "Turf 1 (7v7 Pro Pitch)", "2026-12-09T15:30:00Z"),
  booking("PP-23X2S", "COMPLETED", 350, VENUE.swim, "Lap Lane Pass", "2026-12-06T01:30:00Z"),
  booking("PP-23W6T", "CANCELLED", 900, VENUE.turf, "Turf 1 (7v7 Pro Pitch)", "2026-12-02T15:30:00Z"),
];

function post(
  id: string,
  type: "POST" | "REEL",
  media: string,
  thumb: string,
  caption: string,
  hashtags: string[],
  sport: string,
  venue: (typeof VENUE)[keyof typeof VENUE] | null,
  likes: number,
  createdAt: string
): CommunityPost {
  return {
    id,
    author_id: DEMO_USER.userId,
    author_name: DEMO_USER.fullName,
    author_username: DEMO_PROFILE_SETTINGS.username,
    author_avatar: DEMO_AVATAR,
    author_verified: true,
    post_type: type,
    media_url: media,
    media_type: type === "REEL" ? "VIDEO" : "IMAGE",
    thumbnail_url: thumb,
    caption,
    hashtags,
    sport_category: sport,
    venue_id: venue?.id ?? null,
    venue_slug: venue?.slug ?? null,
    venue_name: venue?.name ?? null,
    location_name: venue ? `${venue.locality}, Chennai` : "Chennai",
    likes_count: likes,
    comments_count: 0,
    shares_count: Math.round(likes / 12),
    liked_by_me: false,
    saved_by_me: false,
    comments: [],
    created_at: createdAt,
  };
}

/** Extra posts and reels by the demo player, on top of the sample feed. */
export const DEMO_EXTRA_POSTS: CommunityPost[] = [
  post("demo-post-1", "POST", "/images/athletes/runner-sprint.jpg", "/images/athletes/runner-sprint.jpg",
    "Sunday 5K at Besant Nagar before the turf match. Legs are cooked 🔥", ["SundayRun", "ChennaiRunners"], "Running", null, 96, "2026-12-15T01:10:00Z"),
  post("demo-reel-1", "REEL", "/videos/reels/football-reel.webm", "/images/athletes/other-arena.jpg",
    "Last-minute winner in the Velachery Night League semi. Who's coming for the final?", ["NightLeague", "VelacheryTurf"], "Football", VENUE.turf, 518, "2026-12-14T16:40:00Z"),
  post("demo-post-2", "POST", "/images/athletes/gym-strength.jpg", "/images/athletes/gym-strength.jpg",
    "Leg day at IronWorks. Squats now 120 kg 💪", ["LegDay", "TNagarGym"], "Gym & Fitness", VENUE.gym, 143, "2026-12-12T02:00:00Z"),
  post("demo-post-3", "POST", "/images/athletes/bowling-alley.jpg", "/images/athletes/bowling-alley.jpg",
    "Team night out — two strikes in a row and I'm calling myself a pro now.", ["BowlingNight", "Squad"], "Bowling", null, 77, "2026-12-10T14:20:00Z"),
  post("demo-reel-2", "REEL", "/videos/reels/gaming-reel.webm", "/images/athletes/gaming-arena.jpg",
    "FIFA rematch at Respawn. Still undefeated on the PS5 pods 🎮", ["FIFA", "OMRGaming"], "Esports", VENUE.gaming, 204, "2026-12-08T13:00:00Z"),
  post("demo-post-4", "POST", "/images/athletes/tennis-action.jpg", "/images/athletes/tennis-action.jpg",
    "Trying tennis for the first time. Backhand needs work 😅", ["NewSport", "Tennis"], "Tennis", null, 61, "2026-12-05T01:30:00Z"),
  post("demo-post-5", "POST", "/images/athletes/swimmer-dive.jpg", "/images/athletes/swimmer-dive.jpg",
    "Recovery laps at BlueWave after a heavy week.", ["Recovery", "AdyarSwim"], "Swimming", VENUE.swim, 88, "2026-12-03T00:45:00Z"),
];
