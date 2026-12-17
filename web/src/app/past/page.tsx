import type { Metadata } from "next";
import { PastList } from "@/components/past/past-list";
import { pastEvents } from "@/lib/data";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return pageMeta("/past", locale, DICTIONARIES[locale].seo.past);
}

export default function PastCards() {
  return <PastList events={pastEvents} />;
}
