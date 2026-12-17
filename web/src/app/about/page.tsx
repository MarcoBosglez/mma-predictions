import type { Metadata } from "next";
import { AboutPage } from "@/components/about/about-page";
import { accuracy, numbers } from "@/lib/data";
import { thousands } from "@/lib/format";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const label = DICTIONARIES[locale].seo.about(thousands(numbers.trained_on), thousands(accuracy.tested.n));
  return pageMeta("/about", locale, label);
}

export default function About() {
  return <AboutPage numbers={numbers} tested={accuracy.tested} />;
}
