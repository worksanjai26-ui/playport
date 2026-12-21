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
      className={`inline-flex items-center rounded-full bg-brand px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs ${className}`}
    >
      <span>{label}</span>
    </span>
  );
}
