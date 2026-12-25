import Link from "next/link";
import { ChevronRight } from "lucide-react";

const seeAll =
  "inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-md text-sm font-semibold text-black hover:underline underline-offset-4 cursor-pointer";

/** A section's title, and "See all" when there is more. */
export function SectionHeader({
  title,
  id,
  href,
  onSeeAll,
}: {
  title: string;
  id?: string;
  href?: string;
  onSeeAll?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="min-w-0 text-lg font-bold tracking-tight text-black sm:text-xl">
        {title}
      </h2>
      {href ? (
        <Link href={href} className={seeAll}>
          See all <ChevronRight className="h-4 w-4 text-zinc-500" />
        </Link>
      ) : onSeeAll ? (
        <button type="button" onClick={onSeeAll} className={seeAll}>
          See all <ChevronRight className="h-4 w-4 text-zinc-500" />
        </button>
      ) : null}
    </div>
  );
}
