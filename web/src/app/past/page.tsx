import type { Metadata } from "next";
import { PastList } from "@/components/past/past-list";
import { pastEvents } from "@/lib/data";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { title, intro } = DICTIONARIES[await getLocale()].past;
  return { title, description: intro };
}

export default function PastCards() {
  return <PastList events={pastEvents} />;
}
