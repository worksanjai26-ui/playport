import type { FeedItem } from "@/types";

type Linkable = Pick<FeedItem, "kind" | "cta_href" | "cta_label" | "venue_slug" | "promo_code">;

/**
 * Where an offer, ad or update should take you: its own arena, not the general
 * Explore list. Offers and deals open the arena at its booking box (#book), where a
 * claimed code fills in by itself. Only items with no arena keep their own link.
 */
export function feedHref(item: Linkable): string {
  const toBooking = item.kind === "OFFER" || Boolean(item.promo_code);
  const own = item.cta_href || "";
  if (own.startsWith("/venues/")) return toBooking && !own.includes("#") ? `${own}#book` : own;
  if (item.venue_slug) return `/venues/${item.venue_slug}${toBooking ? "#book" : ""}`;
  return own || "/explore";
}

/** The button text to match: "Claim & Explore" becomes "Claim & Book" when it opens an arena. */
export function feedLabel(item: Linkable): string {
  const href = feedHref(item);
  if (!href.startsWith("/venues/")) return item.cta_label;
  return item.cta_label.replace(/\bExplore( Arenas?)?\b/i, "Book");
}
