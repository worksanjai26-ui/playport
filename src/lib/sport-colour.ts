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
