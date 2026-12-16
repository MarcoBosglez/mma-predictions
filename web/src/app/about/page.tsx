import type { Metadata } from "next";
import { AboutPage } from "@/components/about/about-page";
import { accuracy, numbers } from "@/lib/data";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: DICTIONARIES[await getLocale()].nav.about };
}

export default function About() {
  return <AboutPage numbers={numbers} tested={accuracy.tested} />;
}
