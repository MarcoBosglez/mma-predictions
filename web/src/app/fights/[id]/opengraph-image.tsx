import { notFound } from "next/navigation";
import { getFight } from "@/lib/data";
import { previewImage, previewSize } from "@/lib/preview-image";

export const alt = "UFC prediction from MMA Preds";
export const size = previewSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const fight = getFight((await params).id);
  if (!fight) notFound();
  return previewImage(fight.bout, fight.event);
}
