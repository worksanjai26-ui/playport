import { REPORT_REASONS } from "@/lib/safety";
import { MAX_REPORT_DETAILS } from "@/lib/reports";
import { z } from "zod";
import { MAX_NAME, MAX_PLAYERS, MIN_PLAYERS } from "@/lib/games";
import { MAX_VOICE_SECONDS, VOICE_BAR_COUNT } from "@/lib/voice";
import { favoriteSportsSchema, usernameSchema } from "@/lib/username";

const normalizeIndianPhone = (val: string) =>
  val.replace(/[\s\-()]/g, "").replace(/^(\+91|91)/, "");

const passwordRule = z
  .string()
  .min(8, "Use at least 8 characters — add a few more.")
  .regex(/[A-Za-z]/, "Add at least one letter (a–z) to your password.")
  .regex(/\d/, "Add at least one number (0–9) to your password.");

export const customerRegisterSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name (at least 2 letters).").max(100),
    username: usernameSchema,
    favoriteSports: favoriteSportsSchema,
    email: z.string().trim().email("Enter an email like name@gmail.com (check for a missing @ or dot)."),
    phone: z
      .string()
      .trim()
      .transform(normalizeIndianPhone)
      .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a valid mobile number."),
    password: passwordRule,
    confirmPassword: z.string().min(1, "Type your password again to confirm it."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "The two passwords don't match. Retype the same password in both boxes.",
    path: ["confirmPassword"],
  });

export const ownerRegisterSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name (at least 2 letters).").max(100),
    email: z.string().trim().email("Enter an email like name@gmail.com (check for a missing @ or dot)."),
    phone: z
      .string()
      .trim()
      .transform(normalizeIndianPhone)
      .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a valid mobile number."),
    businessName: z.string().trim().min(2, "Enter your business or facility name (at least 2 letters).").max(120),
    password: passwordRule,
    confirmPassword: z.string().min(1, "Type your password again to confirm it."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "The two passwords don't match. Retype the same password in both boxes.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Enter an email like name@gmail.com (check for a missing @ or dot)."),
  password: z
    .string()
    .min(8, "Passwords are at least 8 characters. Check for a typo, or reset it below."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter an email like name@gmail.com (check for a missing @ or dot)."),
});

export const venueSearchSchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(1).max(100).default(25),
  city: z.string().trim().optional(),
  locality: z.string().trim().optional(),
  category: z.string().trim().optional(),
  q: z.string().trim().max(120).optional(),
  maxPrice: z.coerce.number().positive().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  sort: z
    .enum(["nearest", "price_asc", "rating_desc", "popular", "recent"])
    .default("popular"),
});

export const createBookingSchema = z.object({
  venueId: z.string().uuid("Invalid venue ID"),
  resourceId: z.string().uuid("Invalid resource ID"),
  pricingRuleId: z.string().uuid("Invalid pricing rule ID"),
  startAt: z.string().datetime("Invalid start timestamp"),
  endAt: z.string().datetime("Invalid end timestamp"),
  participantCount: z.number().int().min(1).max(100).default(1),
  idempotencyKey: z.string().min(8).max(128),
  couponCode: z.string().trim().max(24).optional(),
  /** Pay part of the booking with PlayPort Coins (the server works out how many). */
  useCoins: z.boolean().optional(),
});

export const confirmTestPaymentSchema = z.object({
  bookingId: z.string().uuid("Invalid booking ID"),
  simulateSuccess: z.boolean().default(true),
});

export const createVenueSchema = z.object({
  name: z.string().trim().min(3, "Venue name must be at least 3 characters").max(150),
  categorySlug: z.string().trim().min(2),
  description: z.string().trim().min(20, "Description must be at least 20 characters").max(2000),
  addressLine: z.string().trim().min(5, "Full address is required").max(300),
  city: z.string().trim().min(2).default("Chennai"),
  locality: z.string().trim().min(2, "Locality is required").max(100),
  postalCode: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit PIN code, like 600042."),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  contactPhone: z
    .string()
    .trim()
    .transform(normalizeIndianPhone)
    .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a valid mobile number."),
  contactEmail: z.string().trim().email("Enter a valid contact email"),
  bookingMode: z.enum(["INSTANT", "APPROVAL_REQUIRED"]).default("INSTANT"),
});

export const pricingRuleSchema = z.object({
  venueId: z.string().uuid(),
  resourceId: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(2).max(100),
  pricingModel: z.enum([
    "HOURLY",
    "COURT_HOURLY",
    "DAILY_PASS",
    "WEEKLY_PASS",
    "MONTHLY_MEMBERSHIP",
    "PER_PERSON",
    "PER_SESSION",
    "PER_GAME",
  ]),
  basePrice: z.number().nonnegative(),
  peakHourPrice: z.number().nonnegative().nullable().optional(),
  offPeakPrice: z.number().nonnegative().nullable().optional(),
  weekendPrice: z.number().nonnegative().nullable().optional(),
  specialDayPrice: z.number().nonnegative().nullable().optional(),
  minDurationMinutes: z.number().int().positive().default(60),
  maxDurationMinutes: z.number().int().positive().default(240),
});

export const createCommunityPostSchema = z
  .object({
    postType: z.enum(["POST"]).default("POST"),
    // Every moment has a photo.
    mediaUrl: z.string().trim().min(1, "Add a photo to your moment."),
    mediaType: z.literal("IMAGE").default("IMAGE"),
    caption: z.string().trim().min(3, "Write a short caption (at least 3 characters).").max(1000),
    hashtags: z.array(z.string().trim().max(40)).max(12).default([]),
    sportCategory: z.string().trim().min(2).max(50).default("Football"),
    venueId: z.string().optional().nullable(),
    locationName: z.string().trim().max(120).optional().nullable(),
  });

export const createCommentSchema = z.object({
  postId: z.string().trim().min(1),
  body: z.string().trim().min(1, "Comment cannot be empty").max(500, "Keep it under 500 letters"),
  parentId: z.string().trim().min(1).nullish(),
});

/** Reporting a post or a comment. */
export const contentReportSchema = z.object({
  type: z.enum(["POST", "COMMENT"]),
  id: z.string().trim().min(1),
  reason: z.enum(REPORT_REASONS),
});

export const sendMessageSchema = z
  .object({
    conversationId: z.string().trim().min(1),
    body: z.string().trim().max(1500).default(""),
    attachmentUrl: z.string().trim().optional().nullable(),
    attachmentType: z.enum(["IMAGE", "VIDEO", "AUDIO"]).optional().nullable(),
    replyTo: z.string().trim().min(1).max(100).optional().nullable(),
    voice: z
      .object({
        seconds: z.number().int().min(1).max(MAX_VOICE_SECONDS),
        bars: z.string().regex(new RegExp(`^[1-9]{${VOICE_BAR_COUNT}}$`)),
      })
      .optional(),
  })
  .refine((d) => d.body.trim().length > 0 || Boolean(d.attachmentUrl), {
    message: "Enter a message or attach media",
  })
  .refine((d) => (d.attachmentType === "AUDIO") === Boolean(d.voice), { message: "That voice message is incomplete. Record it again." });

export const editMessageSchema = z.object({
  id: z.string().trim().min(1).max(100),
  body: z.string().trim().min(1, "Write something first.").max(1500),
});

/** Reporting or blocking someone. The reason itself is checked against the list for who it's about. */
export const reportSchema = z
  .object({
    kind: z.enum(["REPORT", "BLOCK"]),
    username: z.string().trim().min(1).max(60).optional(),
    conversationId: z.string().trim().min(1).max(100).optional(),
    reason: z.string().trim().min(1, "Pick a reason.").max(100),
    details: z.string().trim().max(MAX_REPORT_DETAILS, `Keep it under ${MAX_REPORT_DETAILS} letters.`).default(""),
  })
  .refine((d) => d.username || d.conversationId, { message: "We couldn't tell who this is about." });

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  username: usernameSchema,
  /** Profile photo: an uploaded file URL, or a small resized image from the browser. */
  avatarUrl: z
    .string()
    .trim()
    .max(600_000, "That photo is too large. Try a smaller one.")
    .refine(
      (v) => v === "" || /^https:\/\//.test(v) || v.startsWith("/api/storage/") || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v),
      "Use a JPG, PNG or WebP photo."
    )
    .optional()
    .nullable(),
  bio: z.string().trim().max(300).default(""),
  location: z.string().trim().min(2).max(100).default("Chennai, India"),
  favoriteSports: z.array(z.string().trim().max(40)).max(12).default([]),
  preferredLocations: z.array(z.string().trim().max(60)).max(10).default([]),
  notificationSettings: z
    .object({
      bookingAlerts: z.boolean(),
      messageAlerts: z.boolean(),
      walletAlerts: z.boolean().default(true),
      promoOffers: z.boolean(),
      communityActivity: z.boolean(),
      channels: z
        .record(
          z.enum(["bookingAlerts", "messageAlerts", "walletAlerts", "promoOffers", "communityActivity"]),
          z.object({ push: z.boolean(), email: z.boolean(), sms: z.boolean() })
        )
        .optional(),
      quietHours: z
        .object({
          enabled: z.boolean(),
          start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
          end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        })
        .optional(),
    })
    .optional(),
  privacySettings: z
    .object({
      publicProfile: z.boolean(),
      showOnlineStatus: z.boolean(),
      allowDirectMessages: z.boolean(),
    })
    .optional(),
});

export const hostGameSchema = z.object({
  bookingId: z.string().trim().min(1, "Pick a booking."),
  sport: z.string().trim().min(2, "Pick a sport.").max(30),
  spots: z.number().int().min(MIN_PLAYERS, "A game needs at least 2 players.").max(MAX_PLAYERS, "A game can have up to 30 players."),
  note: z.string().trim().max(200, "Keep the note under 200 letters.").default(""),
});
export const chatNameSchema = z.string().trim().min(1, "Type a name for the chat.").max(MAX_NAME, "Keep the name under 40 letters.");
