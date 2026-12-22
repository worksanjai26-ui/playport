export type UserRole = "CUSTOMER" | "OWNER" | "ADMIN";

export type ApprovalStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED";

export type PricingModel =
  | "HOURLY"
  | "COURT_HOURLY"
  | "DAILY_PASS"
  | "WEEKLY_PASS"
  | "MONTHLY_MEMBERSHIP"
  | "PER_PERSON"
  | "PER_SESSION"
  | "PER_GAME";

export type BookingStatus =
  | "PENDING_PAYMENT"
  | "PENDING_APPROVAL"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED"
  | "REJECTED";

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon_name: string;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
  venue_count?: number;
}

export interface VenueResource {
  id: string;
  venue_id: string;
  name: string;
  resource_type: string;
  description: string | null;
  capacity: number;
  slot_duration_minutes: number;
  buffer_minutes: number;
  is_active: boolean;
}

export interface PricingRule {
  id: string;
  venue_id: string;
  resource_id: string | null;
  name: string;
  pricing_model: PricingModel;
  base_price: number;
  peak_hour_price: number | null;
  off_peak_price: number | null;
  weekend_price: number | null;
  special_day_price: number | null;
  peak_start_time: string | null;
  peak_end_time: string | null;
  min_duration_minutes: number;
  max_duration_minutes: number;
  currency: string;
  is_active: boolean;
}

export interface OperatingHour {
  day_of_week: number;
  open_time: string;
  close_time: string;
  break_start_time?: string | null;
  break_end_time?: string | null;
  is_closed: boolean;
}

export interface VenueReview {
  id: string;
  customer_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface VenueSummary {
  id: string;
  slug: string;
  name: string;
  description: string;
  category_id: string;
  category_slug: string;
  category_name: string;
  address_line: string;
  city: string;
  locality: string;
  latitude: number;
  longitude: number;
  starting_price: number;
  /** Price before the current offer; when set, starting_price is the discounted price. */
  original_price?: number | null;
  pricing_label: string;
  average_rating: number;
  review_count: number;
  total_bookings: number;
  booking_mode: "INSTANT" | "APPROVAL_REQUIRED";
  approval_status: ApprovalStatus;
  is_active: boolean;
  is_sample: boolean;
  is_featured: boolean;
  distance_km?: number | null;
  primary_image_url: string;
  images: string[];
  amenities: string[];
  resources: VenueResource[];
  pricing_rules: PricingRule[];
  operating_hours: OperatingHour[];
  reviews: VenueReview[];
  contact_phone?: string | null;
  contact_email?: string | null;
  created_at: string;
}

export interface PriceBreakdown {
  pricing_model: PricingModel;
  unit_price: number;
  quantity: number;
  base_amount: number;
  convenience_fee: number;
  gst_amount: number;
  fees_amount: number;
  discount_amount: number;
  total_amount: number;
  commission_percent: number;
  platform_commission_amount: number;
  owner_earnings_amount: number;
  is_peak?: boolean;
  is_weekend?: boolean;
}

export interface BookingRecord {
  id: string;
  booking_reference: string;
  venue_id: string;
  venue_name: string;
  venue_locality: string;
  resource_name: string;
  booking_date: string;
  time_range: string;
  participant_count: number;
  status: BookingStatus;
  base_amount: number;
  fees_amount: number;
  discount_amount: number;
  total_amount: number;
  is_test_transaction: boolean;
  created_at: string;
}

/* =========================================================
   MOBILE APP: HOME FEED, COMMUNITY, REELS, MESSAGES & PROFILE
   ========================================================= */

export type FeedItemKind = "SPONSORED_AD" | "SPORTS_UPDATE" | "OFFER";

export interface FeedItem {
  id: string;
  kind: FeedItemKind;
  title: string;
  subtitle?: string | null;
  description: string;
  image_url: string;
  media_type: "IMAGE" | "VIDEO";
  sponsor_name?: string | null;
  venue_id?: string | null;
  venue_slug?: string | null;
  venue_name?: string | null;
  sport_tag?: string | null;
  city: string;
  promo_code?: string | null;
  discount_text?: string | null;
  original_price?: number | null;
  offer_price?: number | null;
  price_unit?: string | null;
  valid_until?: string | null;
  cta_label: string;
  cta_href: string;
  is_sponsored: boolean;
  likes_count: number;
  liked_by_me?: boolean;
  saved_by_me?: boolean;
  created_at: string;
}

export interface SocialUserProfile {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string;
  bio: string;
  location: string;
  favorite_sports: string[];
  preferred_locations: string[];
  posts_count: number;
  followers_count: number;
  following_count: number;
  is_following?: boolean;
  is_verified?: boolean;
}

export interface CommunityComment {
  id: string;
  post_id: string;
  author_id: string;
  author_name: string;
  author_username: string;
  author_avatar: string;
  body: string;
  created_at: string;
}

export interface CommunityPost {
  id: string;
  author_id: string;
  author_name: string;
  author_username: string;
  author_avatar: string;
  author_verified?: boolean;
  post_type: "POST";
  media_url: string;
  media_type: "IMAGE" | "NONE";
  thumbnail_url?: string | null;
  caption: string;
  hashtags: string[];
  sport_category: string;
  venue_id?: string | null;
  venue_slug?: string | null;
  venue_name?: string | null;
  location_name?: string | null;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  liked_by_me?: boolean;
  saved_by_me?: boolean;
  comments: CommunityComment[];
  created_at: string;
}

export type ConversationKind = "ARENA" | "DIRECT";

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  body: string;
  attachment_url?: string | null;
  attachment_type?: "IMAGE" | "VIDEO" | null;
  is_read: boolean;
  created_at: string;
}

export interface ConversationSummary {
  id: string;
  kind: ConversationKind;
  title: string;
  subtitle?: string | null;
  avatar_url: string;
  venue_id?: string | null;
  venue_slug?: string | null;
  booking_reference?: string | null;
  booking_status?: string | null;
  participant_id?: string | null;
  participant_username?: string | null;
  is_online?: boolean;
  unread_count: number;
  last_message_preview: string;
  last_message_at: string;
  messages: ChatMessage[];
}

export interface ExtendedProfileSettings {
  username: string;
  /** Profile photo URL, or null for the letter avatar. */
  avatar_url?: string | null;
  bio: string;
  location: string;
  favorite_sports: string[];
  preferred_locations: string[];
  /** Alert types, channels and quiet hours (see src/lib/notifications.ts). */
  notification_settings: import("@/lib/notifications").NotificationSettings;
  privacy_settings: {
    publicProfile: boolean;
    showOnlineStatus: boolean;
    allowDirectMessages: boolean;
  };
}
