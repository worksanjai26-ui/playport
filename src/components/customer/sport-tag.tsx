/**
 * Refined editorial category pill for venue photography — clean contrast
 * without cartoonish icons.
 */
export function SportTag({
  label,
  className = "",
}: {
  slug?: string;
  label: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#09090B]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-md shadow-xs ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-brand shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
