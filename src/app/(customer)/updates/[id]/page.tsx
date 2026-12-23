import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Clock, MapPin } from "lucide-react";
import { BackButton } from "@/components/common/back-button";
import { Badge } from "@/components/ui/badge";
import { getHomeFeedItems } from "@/services/social.service";
import { getViewer } from "@/services/viewer.service";
import { feedHref, feedLabel } from "@/lib/feed-link";

/** One Latest update (or ad / offer) on its own page, with the full story and its action. */
export default async function UpdatePage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { realUserId }] = await Promise.all([params, getViewer()]);
  const { items } = await getHomeFeedItems(realUserId);
  const item = items.find((i) => i.id === id);
  if (!item) notFound();

  const date = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(item.created_at));
  const more = items.filter((i) => i.kind === item.kind && i.id !== item.id).slice(0, 3);

  return (
    <article className="mx-auto max-w-2xl px-4 pt-3 pb-10 sm:px-6 sm:pt-6">
      <BackButton fallback="/" />

      <div className="relative mt-3 aspect-[16/10] overflow-hidden rounded-2xl bg-zinc-100">
        <Image src={item.image_url} alt={item.title} fill priority sizes="(max-width: 672px) 100vw, 672px" className="object-cover" />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {item.sport_tag && <Badge variant="default">{item.sport_tag}</Badge>}
        <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600">
          <Clock className="h-3.5 w-3.5 text-brand" /> {date} • {item.city}
        </span>
      </div>

      <h1 className="mt-2 text-2xl font-bold leading-tight text-black">{item.title}</h1>
      {item.subtitle && <p className="mt-1 text-sm font-medium text-zinc-600">{item.subtitle}</p>}
      <p className="prose-width mt-4 whitespace-pre-line text-[15px] leading-relaxed text-zinc-800">{item.description}</p>

      {item.promo_code && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-tint px-4 py-2 text-sm font-semibold text-black">
          Use code <span className="font-extrabold tracking-wide text-brand">{item.promo_code}</span>
        </p>
      )}

      {item.venue_slug && item.venue_name && (
        <Link
          href={`/venues/${item.venue_slug}`}
          className="tactile mt-6 flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-4"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white">
            <MapPin className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-black">{item.venue_name}</span>
            <span className="block text-xs text-zinc-600">See photos, prices and open slots</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-black" />
        </Link>
      )}

      <Link
        href={feedHref(item)}
        className="tactile mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-sm font-bold text-white"
      >
        {feedLabel(item)} <ArrowRight className="h-4 w-4" />
      </Link>

      {more.length > 0 && (
        <section className="mt-10" aria-labelledby="more-heading">
          <h2 id="more-heading" className="text-base font-bold text-black">More updates</h2>
          <ul className="mt-3 space-y-3">
            {more.map((m) => (
              <li key={m.id}>
                <Link href={`/updates/${m.id}`} className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-3">
                  <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                    <Image src={m.image_url} alt="" fill sizes="80px" className="object-cover" />
                  </span>
                  <span className="line-clamp-2 min-w-0 flex-1 text-sm font-bold text-black">{m.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
