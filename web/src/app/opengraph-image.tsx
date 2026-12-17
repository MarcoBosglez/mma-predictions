import { nextCard } from "@/lib/data";
import { previewImage, previewSize } from "@/lib/preview-image";

export const alt = "UFC predictions and picks from MMA Preds";
export const size = previewSize;
export const contentType = "image/png";

export default function Image() {
  return previewImage(nextCard.bouts[0], nextCard);
}
