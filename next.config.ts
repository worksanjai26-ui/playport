import type { NextConfig } from "next";

// Safety headers on every page (PageSpeed "Trust and safety"): no framing by
// other sites, a separate browsing context, and no MIME sniffing.
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

// NEXT_PUBLIC_ values are sent to every visitor, so stop the build if a secret key was pasted there.
if (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim().startsWith("sb_secret_")) {
  throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY holds a secret key. Use the publishable key instead.");
}

const nextConfig: NextConfig = {
  // The dev badge would sit on the floating tab bar.
  devIndicators: false,
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      // Fonts never change under the same name: phones keep them for a year.
      { source: "/fonts/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // Photos and logos: a week, then a quick check for a newer copy.
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
  experimental: {
    // Keep recently visited pages in the client cache so going back and
    // re-opening tabs is instant instead of reloading.
    staleTimes: { dynamic: 30, static: 300 },
  },
  images: {
    // Serve AVIF where the phone supports it (about half the size of JPEG), else WebP.
    formats: ["image/avif", "image/webp"],
    // Optimised images are cached for a month, so repeat visits don't re-encode them.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
