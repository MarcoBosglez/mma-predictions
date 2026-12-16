import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PastEventPage } from "@/components/past/past-event-page";
import { getPastEvent } from "@/lib/data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = getPastEvent((await params).id);
  return event ? { title: event.series ? `${event.series}: ${event.title}` : event.title } : {};
}

export default async function Page({ params }: Props) {
  const event = getPastEvent((await params).id);
  if (!event) notFound();
  return <PastEventPage event={event} />;
}
