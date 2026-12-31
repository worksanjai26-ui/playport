import { describe, expect, it } from "vitest";
import { calculateBookingPrice } from "@/services/pricing.service";
import {
  customerRegisterSchema,
  ownerRegisterSchema,
  loginSchema,
  createBookingSchema,
  createCommunityPostSchema,
  createCommentSchema,
  sendMessageSchema,
  updateProfileSchema,
} from "@/lib/validations";
import {
  getHomeFeedItems,
  getCommunityFeed,
  getConversationsForUser,
} from "@/services/social.service";
import { haversineDistanceKm } from "@/lib/location/chennai";
import type { PricingRule } from "@/types";

describe("Pricing Service", () => {
  const turfRule: PricingRule = {
    id: "33333333-3333-4333-8333-333333333101",
    venue_id: "11111111-1111-4111-8111-111111111101",
    resource_id: null,
    name: "Turf Hourly",
    pricing_model: "HOURLY",
    base_price: 1200,
    peak_hour_price: 1600,
    off_peak_price: 1000,
    weekend_price: 1700,
    special_day_price: null,
    peak_start_time: "18:00",
    peak_end_time: "22:00",
    min_duration_minutes: 60,
    max_duration_minutes: 240,
    currency: "INR",
    is_active: true,
  };

  it("calculates weekday peak-hour rate and commission snapshot in IST", () => {
    // 2026-12-09 is a Wednesday; 19:00 IST = 13:30 UTC
    const startAt = new Date("2026-12-09T13:30:00Z");
    const endAt = new Date("2026-12-09T15:30:00Z");

    const breakdown = calculateBookingPrice({
      rule: turfRule,
      startAt,
      endAt,
      participantCount: 10,
      commissionPercent: 10,
      convenienceFeeFlat: 25,
      gstPercent: 18,
    });

    expect(breakdown.is_peak).toBe(true);
    expect(breakdown.unit_price).toBe(1600);
    expect(breakdown.base_amount).toBe(3200);
    expect(breakdown.fees_amount).toBe(29.5);
    expect(breakdown.total_amount).toBe(3229.5);
    expect(breakdown.platform_commission_amount).toBe(320);
    expect(breakdown.owner_earnings_amount).toBe(2880);
  });

  it("calculates PER_PERSON swimming session pricing correctly", () => {
    const swimRule: PricingRule = {
      ...turfRule,
      pricing_model: "PER_PERSON",
      base_price: 350,
      peak_hour_price: null,
      off_peak_price: null,
      weekend_price: null,
    };

    const startAt = new Date("2026-12-09T04:30:00Z"); // 10:00 AM IST
    const endAt = new Date("2026-12-09T05:30:00Z");
    const breakdown = calculateBookingPrice({
      rule: swimRule,
      startAt,
      endAt,
      participantCount: 3,
    });

    expect(breakdown.base_amount).toBe(1050);
    expect(breakdown.quantity).toBe(3);
  });
});

describe("Zod Auth & Booking Validations", () => {
  it("rejects mismatched customer passwords", () => {
    const res = customerRegisterSchema.safeParse({
      fullName: "Arjun Nair",
      email: "arjun@example.com",
      phone: "9840111223",
      password: "Password123",
      confirmPassword: "Password999",
    });
    expect(res.success).toBe(false);
  });

  it("asks for an email and a password at sign-in without revealing password rules", () => {
    expect(
      loginSchema.safeParse({ email: "not-an-email", password: "Password1" }).success
    ).toBe(false);
    expect(
      loginSchema.safeParse({ email: "user@playport.in", password: "" }).success
    ).toBe(false);
    const empty = loginSchema.safeParse({ email: "", password: "" });
    expect(empty.success ? {} : empty.error.flatten().fieldErrors).toMatchObject({
      email: ["Enter email", "Enter a valid email"],
      password: ["Enter password"],
    });
    // A short password goes to the server, which answers "Incorrect email or password."
    expect(
      loginSchema.safeParse({ email: "user@playport.in", password: "short" }).success
    ).toBe(true);
    expect(
      loginSchema.safeParse({ email: "user@playport.in", password: "Password1" }).success
    ).toBe(true);
  });

  it("validates owner registration with confirmPassword and normalized phone", () => {
    const bad = ownerRegisterSchema.safeParse({
      fullName: "Karthik S",
      email: "karthik@turf.in",
      phone: "9840111223",
      password: "Password123",
      confirmPassword: "Mismatch123",
      businessName: "Marina Kickoff LLP",
    });
    expect(bad.success).toBe(false);

    const good = ownerRegisterSchema.safeParse({
      fullName: "Karthik S",
      email: "karthik@turf.in",
      phone: "+91 98401-11223",
      password: "Password123",
      confirmPassword: "Password123",
      businessName: "Marina Kickoff LLP",
    });
    expect(good.success).toBe(true);
    if (good.success) {
      expect(good.data.phone).toBe("9840111223");
    }
  });

  it("validates booking creation payload", () => {
    const res = createBookingSchema.safeParse({
      venueId: "11111111-1111-4111-8111-111111111101",
      resourceId: "22222222-2222-4222-8222-222222222101",
      pricingRuleId: "33333333-3333-4333-8333-333333333101",
      startAt: "2026-12-10T12:30:00.000Z",
      endAt: "2026-12-10T13:30:00.000Z",
      participantCount: 6,
      idempotencyKey: "req-12345678",
    });
    expect(res.success).toBe(true);
  });
});

describe("Chennai Spatial Distance Helper", () => {
  it("computes realistic distance between Velachery and Adyar", () => {
    const km = haversineDistanceKm(12.9756, 80.2212, 13.0012, 80.2565);
    expect(km).toBeGreaterThan(3);
    expect(km).toBeLessThan(7);
  });
});

describe("Mobile Social, Messaging & Profile Validations", () => {
  it("requires a photo on every highlight and validates comments", () => {
    expect(
      createCommunityPostSchema.safeParse({
        postType: "POST",
        mediaUrl: "/images/athletes/football-kick.jpg",
        mediaType: "IMAGE",
        caption: "Floodlit 7v7 strike!",
        hashtags: ["PlayPort", "ChennaiFootball"],
        sportCategory: "Football",
      }).success
    ).toBe(true);

    expect(
      createCommunityPostSchema.safeParse({
        postType: "POST",
        mediaType: "NONE",
        caption: "Looking for 2 badminton players at Anna Nagar tomorrow morning.",
        hashtags: ["Badminton"],
        sportCategory: "Badminton",
      }).success
    ).toBe(false);

    expect(
      createCommentSchema.safeParse({ postId: "post-1", body: "   " }).success
    ).toBe(false);
  });

  it("validates messaging and profile update schemas", () => {
    expect(
      sendMessageSchema.safeParse({ conversationId: "conv-1", body: "" }).success
    ).toBe(false);
    expect(
      sendMessageSchema.safeParse({
        conversationId: "conv-1",
        body: "See you on Court 2 at 8 PM!",
      }).success
    ).toBe(true);

    expect(
      updateProfileSchema.safeParse({
        username: "bad user!",
        bio: "hello",
      }).success
    ).toBe(false);
    expect(
      updateProfileSchema.safeParse({
        username: "arjun.striker",
        bio: "Velachery 7v7 regular",
        location: "Chennai, India",
        favoriteSports: ["Football", "Badminton"],
        preferredLocations: ["Velachery", "OMR"],
      }).success
    ).toBe(true);
  });

  it("keeps Arena conversations separated from Personal DMs and serves photo highlights only", async () => {
    const [{ items }, { posts }, arenaInbox, dmInbox] = await Promise.all([
      getHomeFeedItems(),
      getCommunityFeed({ postType: "POST" }),
      getConversationsForUser(undefined, "ARENA"),
      getConversationsForUser(undefined, "DIRECT"),
    ]);

    expect(items.some((i) => i.kind === "SPONSORED_AD")).toBe(true);
    expect(items.some((i) => i.kind === "OFFER")).toBe(true);
    expect(items.some((i) => i.kind === "SPORTS_UPDATE")).toBe(true);
    expect(posts.every((p) => p.post_type === "POST")).toBe(true);
    expect(posts.some((p) => p.media_type === "IMAGE")).toBe(true);
    expect(posts.every((p) => p.media_type === "IMAGE" && p.media_url)).toBe(true);
    expect(arenaInbox.conversations.every((c) => c.kind === "ARENA")).toBe(true);
    expect(dmInbox.conversations.every((c) => c.kind === "DIRECT")).toBe(true);
  });
});
