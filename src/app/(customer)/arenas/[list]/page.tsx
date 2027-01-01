import { notFound } from "next/navigation";
import { ArenaList } from "@/components/customer/arena-list";
import { seeAllList, seeAllTitle } from "@/lib/see-all";
import { getCategories, searchVenues } from "@/services/venue.service";

type Props = { params: Promise<{ list: string }> };

export async function generateMetadata({ params }: Props) {
  return { title: seeAllTitle((await params).list) };
}

/** Every "See all" for arenas opens here: /arenas/turf, /arenas/all, /arenas/offers, /arenas/nearby. */
export default async function ArenasPage({ params }: Props) {
  const { list: slug } = await params;
  const [{ categories }, { venues }] = await Promise.all([getCategories(), searchVenues({})]);
  const list = seeAllList(slug, categories);
  if (!list) notFound();

  return <ArenaList key={slug} title={list.title} venues={venues.filter(list.keep)} startSort={list.sort} />;
}
