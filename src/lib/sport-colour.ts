import type { CSSProperties } from "react";

/** The colour sprinkled behind each sport's arenas. */
const COLOURS: Record<string, string> = {
  turf: "#16a34a",
  swimming: "#0891b2",
  badminton: "#eab308",
  tennis: "#65a30d",
  gym: "#dc2626",
  gaming: "#7c3aed",
  bowling: "#db2777",
};

export function sportColour(slug: string) {
  return COLOURS[slug] ?? "#2563eb";
}

/** A tile of randomly thrown sprinkles. Seeded, so the server and the browser draw the same ones. */
function sprinkleTile(colour: string, size: number, count: number, seed: number) {
  let s = seed;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let shapes = "";
  for (let i = 0; i < count; i++) {
    const x = Math.round(8 + random() * (size - 16));
    const y = Math.round(8 + random() * (size - 16));
    const opacity = (0.16 + random() * 0.2).toFixed(2);
    shapes +=
      random() < 0.55
        ? `<circle cx="${x}" cy="${y}" r="${(1.2 + random() * 2.3).toFixed(1)}" opacity="${opacity}"/>`
        : `<rect x="${x - 4}" y="${y - 1}" width="${Math.round(5 + random() * 5)}" height="2.5" rx="1.25" transform="rotate(${Math.round(random() * 180)} ${x} ${y})" opacity="${opacity}"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" fill="${colour}">${shapes}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Style for a `.sport-sprinkle` element. Two tiles of different sizes, so no repeat shows. */
export function sportSprinkle(slug: string): CSSProperties {
  const colour = sportColour(slug);
  const seed = [...slug].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 100000;
  return {
    "--sport": colour,
    "--sprinkle-a": sprinkleTile(colour, 431, 16, seed + 1),
    "--sprinkle-b": sprinkleTile(colour, 587, 18, seed + 99),
  } as CSSProperties;
}
