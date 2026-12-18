import { cache } from "react";
import { haversineDistanceKm } from "@/lib/location/chennai";
import { SAMPLE_CATEGORIES, SAMPLE_CHENNAI_VENUES } from "@/lib/sample-data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Category, VenueSummary } from "@/types";

export interface VenueQueryFilters {
  lat?: number;
  lng?: number;
  radiusKm?: number;
  city?: string;
  locality?: string;
  category?: string;
  q?: string;
  maxPrice?: number;
  minRating?: number;
  sort?: "nearest" | "price_asc" | "rating_desc" | "popular" | "recent";
}

export async function getCategories(): Promise<{
  categories: Category[];
  source: "database" | "sample";
}> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("categories")
          .select("*")
          .eq("is_active", true)
          .order("display_order", { ascending: true });

        if (!error && data && data.length > 0) {
          return { categories: data as Category[], source: "database" };
        }
      }
    } catch {
      // Fall through to sample categories if DB is unreachable or unmigrated
    }
  }
  return { categories: SAMPLE_CATEGORIES, source: "sample" };
}

export async function searchVenues(filters: VenueQueryFilters = {}): Promise<{
  venues: VenueSummary[];
  source: "database" | "sample";
}> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase.rpc("search_nearby_venues", {
          p_lat: filters.lat ?? null,
          p_lng: filters.lng ?? null,
          p_radius_km: filters.radiusKm ?? 25,
          p_city: filters.city ?? null,
          p_locality: filters.locality ?? null,
          p_category_slug: filters.category ?? null,
          p_search: filters.q ?? null,
          p_max_price: filters.maxPrice ?? null,
          p_min_rating: filters.minRating ?? null,
          p_sort_by: filters.sort ?? "popular",
        });

        if (!error && data && Array.isArray(data) && data.length > 0) {
          const mapped: VenueSummary[] = data.map((row) => ({
            ...row,
            pricing_label: `₹${row.starting_price} onwards`,
            approval_status: "APPROVED",
            is_active: true,
            images: row.primary_image_url ? [row.primary_image_url] : ["/images/venues/turf.svg"],
            amenities: [],
            resources: [],
            pricing_rules: [],
            operating_hours: [],
            reviews: [],
            created_at: new Date().toISOString(),
          }));
          return { venues: mapped, source: "database" };
        }
      }
    } catch {
      // Fall back to clearly badged Chennai sample data
    }
  }

  // Filter & sort sample Chennai catalog identically to PostGIS query behavior
  let results = SAMPLE_CHENNAI_VENUES.map((venue) => {
    const distance_km =
      filters.lat !== undefined && filters.lng !== undefined
        ? haversineDistanceKm(filters.lat, filters.lng, venue.latitude, venue.longitude)
        : null;
    return { ...venue, distance_km };
  });

  if (filters.city) {
    results = results.filter(
      (v) => v.city.toLowerCase() === filters.city!.toLowerCase()
    );
  }
  if (filters.locality && filters.locality !== "All Chennai") {
    const loc = filters.locality.toLowerCase().split(" ")[0];
    results = results.filter((v) => v.locality.toLowerCase().includes(loc));
  }
  if (filters.category) {
    results = results.filter((v) => v.category_slug === filters.category);
  }
  if (filters.q) {
    const q = filters.q.toLowerCase();
    results = results.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.locality.toLowerCase().includes(q) ||
        v.category_name.toLowerCase().includes(q)
    );
  }
  if (filters.maxPrice !== undefined) {
    results = results.filter((v) => v.starting_price <= filters.maxPrice!);
  }
  if (filters.minRating !== undefined) {
    results = results.filter((v) => v.average_rating >= filters.minRating!);
  }
  if (filters.lat !== undefined && filters.lng !== undefined && filters.radiusKm) {
    results = results.filter(
      (v) => v.distance_km !== null && v.distance_km !== undefined && v.distance_km <= filters.radiusKm!
    );
  }

  switch (filters.sort) {
    case "nearest":
      results.sort((a, b) => (a.distance_km ?? 999) - (b.distance_km ?? 999));
      break;
    case "price_asc":
      results.sort((a, b) => a.starting_price - b.starting_price);
      break;
    case "rating_desc":
      results.sort((a, b) => b.average_rating - a.average_rating);
      break;
    case "recent":
      results.sort((a, b) => b.created_at.localeCompare(a.created_at));
      break;
    default:
      results.sort((a, b) => b.total_bookings - a.total_bookings);
  }

  return { venues: results, source: "sample" };
}

/** Cached per request: the page and its metadata share one lookup. */
export const getVenueByIdOrSlug = cache(getVenueByIdOrSlugUncached);

async function getVenueByIdOrSlugUncached(idOrSlug: string): Promise<{
  venue: VenueSummary | null;
  source: "database" | "sample";
}> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            idOrSlug
          );
        const query = supabase
          .from("venues")
          .select(
            `
            *,
            categories(slug, name),
            venue_images(public_url, is_primary, display_order),
            venue_resources(*),
            pricing_rules(*),
            operating_hours(*)
          `
          )
          .eq("approval_status", "APPROVED")
          .eq("is_active", true);

        const { data, error } = isUuid
          ? await query.eq("id", idOrSlug).maybeSingle()
          : await query.eq("slug", idOrSlug).maybeSingle();

        if (!error && data) {
          const images = (data.venue_images ?? [])
            .sort((a: { display_order: number }, b: { display_order: number }) => a.display_order - b.display_order)
            .map((img: { public_url: string }) => img.public_url);
          return {
            venue: {
              ...data,
              category_slug: data.categories?.slug ?? "other",
              category_name: data.categories?.name ?? "Entertainment",
              pricing_label: `₹${data.starting_price} onwards`,
              primary_image_url: images[0] ?? "/images/venues/turf.svg",
              images: images.length > 0 ? images : ["/images/venues/turf.svg"],
              amenities: [],
              resources: data.venue_resources ?? [],
              pricing_rules: data.pricing_rules ?? [],
              operating_hours: data.operating_hours ?? [],
              reviews: [],
            } as VenueSummary,
            source: "database",
          };
        }
      }
    } catch {
      // Fall through to sample check
    }
  }

  const sample =
    SAMPLE_CHENNAI_VENUES.find((v) => v.id === idOrSlug || v.slug === idOrSlug) ?? null;
  return { venue: sample, source: "sample" };
}
