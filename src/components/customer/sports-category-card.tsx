"use client";

import Image from "next/image";

export interface SportTile {
  id: string;
  label: string;
  categorySlug: string;
  searchHint?: string;
  imageUrl: string;
}

export const EXPLORE_SPORTS_TILES: SportTile[] = [
  { id: "all", label: "All Sports", categorySlug: "", imageUrl: "/images/athletes/runner-sprint.jpg" },
  { id: "football", label: "Football", categorySlug: "turf", searchHint: "Football", imageUrl: "/images/athletes/football-kick.jpg" },
  { id: "cricket", label: "Cricket", categorySlug: "turf", searchHint: "Cricket", imageUrl: "/images/athletes/turf-night.jpg" },
  { id: "badminton", label: "Badminton", categorySlug: "badminton", imageUrl: "/images/athletes/badminton-smash.jpg" },
  { id: "tennis", label: "Tennis", categorySlug: "tennis", imageUrl: "/images/athletes/tennis-action.jpg" },
  { id: "basketball", label: "Basketball", categorySlug: "other", searchHint: "Basketball", imageUrl: "/images/athletes/other-arena.jpg" },
  { id: "swimming", label: "Swimming", categorySlug: "swimming", imageUrl: "/images/athletes/swimmer-dive.jpg" },
  { id: "volleyball", label: "Volleyball", categorySlug: "turf", searchHint: "Volleyball", imageUrl: "/images/athletes/turf-night.jpg" },
  { id: "table-tennis", label: "Table Tennis", categorySlug: "other", searchHint: "Table Tennis", imageUrl: "/images/athletes/other-arena.jpg" },
  { id: "pickleball", label: "Pickleball", categorySlug: "tennis", searchHint: "Pickleball", imageUrl: "/images/athletes/tennis-action.jpg" },
  { id: "gaming", label: "E-sports", categorySlug: "gaming", imageUrl: "/images/athletes/gaming-arena.jpg" },
  { id: "gym", label: "Fitness & Gym", categorySlug: "gym", imageUrl: "/images/athletes/gym-strength.jpg" },
  { id: "bowling", label: "Bowling", categorySlug: "bowling", imageUrl: "/images/athletes/bowling-alley.jpg" },
];

export function SportsCategoryCard({
  tile,
  active,
  onSelect,
}: {
  tile: SportTile;
  active: boolean;
  onSelect: (tile: SportTile) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(tile)}
      className={`group relative flex w-28 shrink-0 flex-col overflow-hidden rounded-2xl border text-left transition-all cursor-pointer active:scale-95 ${
        active
          ? "border-[#FF5500] bg-[#09090B] text-white shadow-sm ring-1 ring-[#FF5500]"
          : "border-zinc-200 bg-white text-[#09090B] hover:border-[#FF5500]/70"
      }`}
    >
      <div className="relative h-16 w-full overflow-hidden bg-[#09090B]">
        <Image
          src={tile.imageUrl}
          alt={tile.label}
          fill
          sizes="112px"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
      </div>
      <div className="px-2.5 py-2">
        <span className="block truncate text-xs font-bold tracking-tight">
          {tile.label}
        </span>
      </div>
    </button>
  );
}
