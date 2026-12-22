/**
 * Alert preferences: each type of alert can be on or off and sent by the
 * channels the player picks, and quiet hours hold the noisy ones overnight.
 * Stored inside the profile's notification_settings JSON, so older saved
 * settings (just the four on/off switches) still load and get defaults.
 */

export const ALERT_TYPES = [
  { key: "bookingAlerts", label: "Bookings", hint: "Holds, confirmations, changes and game-day reminders" },
  { key: "messageAlerts", label: "Messages", hint: "When a player or arena messages you" },
  { key: "walletAlerts", label: "Wallet and coins", hint: "Coins earned, and a reminder 7 days before coins expire" },
  { key: "promoOffers", label: "Offers and deals", hint: "Discounts at arenas you like and near you" },
  { key: "communityActivity", label: "Community", hint: "Likes, comments and new followers" },
] as const;
export type AlertType = (typeof ALERT_TYPES)[number]["key"];

export const CHANNELS = [
  { key: "push", label: "App" },
  { key: "email", label: "Email" },
  { key: "sms", label: "SMS" },
] as const;
export type Channel = (typeof CHANNELS)[number]["key"];
export type ChannelSet = Record<Channel, boolean>;

export type NotificationSettings = Record<AlertType, boolean> & {
  channels: Record<AlertType, ChannelSet>;
  quietHours: { enabled: boolean; start: string; end: string };
};

const set = (push: boolean, email: boolean, sms: boolean): ChannelSet => ({ push, email, sms });

export const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  bookingAlerts: true,
  messageAlerts: true,
  walletAlerts: true,
  promoOffers: true,
  communityActivity: true,
  channels: {
    bookingAlerts: set(true, true, true),
    messageAlerts: set(true, false, false),
    walletAlerts: set(true, true, false),
    promoOffers: set(true, false, false),
    communityActivity: set(true, false, false),
  },
  quietHours: { enabled: true, start: "22:00", end: "07:00" },
};

/** Fills in anything missing from older saved settings. */
export function withNotificationDefaults(raw: Partial<NotificationSettings> | null | undefined): NotificationSettings {
  const r = raw ?? {};
  const out = { ...DEFAULT_NOTIFICATIONS, ...r } as NotificationSettings;
  out.channels = { ...DEFAULT_NOTIFICATIONS.channels };
  for (const t of ALERT_TYPES) {
    out[t.key] = typeof r[t.key] === "boolean" ? (r[t.key] as boolean) : DEFAULT_NOTIFICATIONS[t.key];
    out.channels[t.key] = { ...DEFAULT_NOTIFICATIONS.channels[t.key], ...(r.channels?.[t.key] ?? {}) };
  }
  out.quietHours = { ...DEFAULT_NOTIFICATIONS.quietHours, ...(r.quietHours ?? {}) };
  return out;
}

/** "10:00 PM" from "22:00". */
export function clockLabel(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const hour = ((h + 11) % 12) + 1;
  return `${hour}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
