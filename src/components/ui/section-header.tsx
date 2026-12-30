import Link from "next/link";
import { ChevronRight } from "lucide-react";

const seeAll =
  "-my-2.5 inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-full text-[15px] font-medium text-zinc-600 hover:underline underline-offset-4 cursor-pointer";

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
      <h2 id={id} className="min-w-0 text-[22px]! font-bold leading-tight! tracking-[-0.02em]! text-black sm:text-[26px]!">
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
