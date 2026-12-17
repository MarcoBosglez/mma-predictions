import { ImageResponse } from "next/og";
import { Mantis } from "@/components/ui/mantis";

// The icon when someone saves the site to their phone's home screen.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0e1730",
        }}
      >
        <Mantis size={136} />
      </div>
    ),
    size,
  );
}
