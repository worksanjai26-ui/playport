import { SAMPLE_CHENNAI_VENUES } from "@/lib/sample-data";
import { SAMPLE_SOCIAL_PROFILES } from "@/lib/social-sample-data";
import { MORE_PROFILES } from "@/lib/sample-chats";
import { gameName, istDate } from "@/lib/games";
import type { Game } from "@/types";

/** Open games to show while Supabase isn't set up. Each is on the next such weekday, so none is ever in the past. */
const PLAN: { key: string; venue: string; sport: string; day: number; hour: number; hours: number; spots: number; cost: number; note: string; players: string[] }[] = [
  { key: "football", venue: "marina-kickoff-turf-velachery", sport: "Football", day: 0, hour: 18, hours: 1, spots: 10, cost: 1700, note: "Friendly 5-a-side. All levels welcome.", players: ["user-imran", "user-karthik", "user-praveen", "user-dinesh", "user-suresh", "user-nisha", "user-fathima", "user-sanjana"] },
  { key: "cricket", venue: "marina-kickoff-turf-velachery", sport: "Cricket", day: 6, hour: 7, hours: 2, spots: 12, cost: 3400, note: "Tennis ball box cricket. We have two bats.", players: ["user-karthik", "user-imran", "user-dinesh", "user-suresh", "user-praveen"] },
  { key: "badminton", venue: "anna-nagar-shuttle-pavilion", sport: "Badminton", day: 2, hour: 19, hours: 1, spots: 4, cost: 600, note: "Doubles. Bring your own racket.", players: ["user-kavya", "user-anitha", "user-nisha"] },
  { key: "bowling", venue: SAMPLE_CHENNAI_VENUES.find((v) => v.category_slug === "bowling")?.slug ?? "", sport: "Bowling", day: 5, hour: 20, hours: 1, spots: 6, cost: 2700, note: "", players: ["user-suresh", "user-divya"] },
];

export function sampleGames(now = Date.now()): Game[] {
  const people = [...SAMPLE_SOCIAL_PROFILES, ...MORE_PROFILES];
  return PLAN.flatMap((p) => {
    const venue = SAMPLE_CHENNAI_VENUES.find((v) => v.slug === p.venue);
    if (!venue) return [];
    const days = Array.from({ length: 8 }, (_, i) => istDate(i, now));
    const at = (date: string) => `${date}T${String(p.hour).padStart(2, "0")}:00:00+05:30`;
    const date = days.find((d) => new Date(`${d}T00:00:00Z`).getUTCDay() === p.day && new Date(at(d)).getTime() > now);
    if (!date) return [];
    const start_at = new Date(at(date)).toISOString();
    const id = `sample-${p.key}-${date}`;
    return [
      {
        id,
        chat_id: `chat-${id}`,
        chat_name: gameName(p.sport, start_at),
        host_id: p.players[0],
        venue: { id: venue.id, slug: venue.slug, name: venue.name, locality: venue.locality, primary_image_url: venue.primary_image_url },
        sport: p.sport,
        start_at,
        hours: p.hours,
        spots: p.spots,
        total_cost: p.cost,
        note: p.note,
        status: "OPEN" as const,
        booking_id: null,
        players: p.players.flatMap((pid) => {
          const who = people.find((x) => x.id === pid);
          return who ? [{ id: who.id, name: who.full_name, username: who.username, avatar_url: who.avatar_url }] : [];
        }),
      },
    ];
  });
}
