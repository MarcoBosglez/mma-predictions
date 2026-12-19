import type { Metadata } from "next";
import { SearchPage } from "@/components/search/search-page";
import { search } from "@/lib/data";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return pageMeta("/search", locale, DICTIONARIES[locale].seo.search);
}

// /search?q=lopes opens with that name typed in, so a search can be shared.
export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  return <SearchPage index={search} initial={(Array.isArray(q) ? q[0] : q) ?? ""} />;
}
