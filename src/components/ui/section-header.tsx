import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

const seeAll =
  "inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-full bg-brand-tint px-3.5 text-xs font-bold text-brand hover:bg-brand hover:text-white transition-colors cursor-pointer";

/** A section's title with an orange marker, and "See all" when there is more. */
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
      <div className="flex min-w-0 items-center gap-2.5">
        <span aria-hidden className="h-6 w-1.5 shrink-0 rounded-full bg-brand" />
        <Reveal as="h2" className="text-xl font-extrabold tracking-tight text-black sm:text-2xl">
          <span id={id}>{title}</span>
        </Reveal>
      </div>
      {href ? (
        <Link href={href} className={seeAll}>
          See all <ChevronRight className="h-4 w-4" />
        </Link>
      ) : onSeeAll ? (
        <button type="button" onClick={onSeeAll} className={seeAll}>
          See all <ChevronRight className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
