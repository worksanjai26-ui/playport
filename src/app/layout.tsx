import type { Metadata, Viewport } from "next";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/poppins/800.css";
import "./globals.css";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";

export const metadata: Metadata = {
  title: {
    default: "PlayPort — Discover & Book Sports & Entertainment Arenas",
    template: "%s · PlayPort",
  },
  description:
    "Discover and book floodlit football turfs, BWF badminton courts, strength gyms, swimming pools, esports arenas, and bowling alleys across India.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // One theme colour (updated by the theme toggle) so the phone's dark mode doesn't pick it.
  themeColor: "#FAFAFA",
  // Tells phone browsers the site handles dark mode itself, so they don't force-darken it.
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body
        className="min-h-full flex flex-col bg-background text-black overflow-x-clip"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
