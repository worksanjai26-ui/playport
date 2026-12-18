import {
  Dumbbell,
  Feather,
  Gamepad2,
  Goal,
  Sparkles,
  Target,
  Volleyball,
  Waves,
  type LucideIcon,
} from "lucide-react";

const SPORT_ICONS: Record<string, LucideIcon> = {
  turf: Goal,
  badminton: Feather,
  tennis: Volleyball,
  swimming: Waves,
  gym: Dumbbell,
  gaming: Gamepad2,
  bowling: Target,
};

/**
 * Orange sport label for the top-left corner of venue photos
 * (same style as the "E-sports & Recreation" pill; black text on orange).
 */
export function SportTag({
  slug,
  label,
  className = "",
}: {
  slug: string;
  label: string;
  className?: string;
}) {
  const Icon = SPORT_ICONS[slug] ?? Sparkles;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm ${className}`}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={2.25} />
      {label}
    </span>
  );
}
