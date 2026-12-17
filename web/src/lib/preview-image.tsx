// The picture that shows when someone shares a link: two names and the model's chances.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { Mantis } from "@/components/ui/mantis";
import type { Bout } from "@/lib/data";
import { readBout } from "@/lib/derive";
import { longDate } from "@/lib/format";
import { SITE_NAME } from "@/lib/site";

export const previewSize = { width: 1200, height: 630 };

export async function previewImage(bout: Bout, event: { series?: string; title: string; date: string }) {
  const anton = await readFile(join(process.cwd(), "assets/Anton-Regular.ttf"));
  const { model } = readBout(bout);
  const names = `${bout.red.lastName} vs ${bout.blue.lastName}`.toUpperCase();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "#0e1730",
          color: "#f3e8d2",
          fontFamily: "Anton",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 44 }}>
          <span style={{ color: "#3ddc97" }}>UFC PREDICTIONS & PICKS</span>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Mantis size={84} />
            <span>{SITE_NAME.toUpperCase()}</span>
          </div>
        </div>
        {/* Sized by name length, so both names stay on one line. */}
        <div style={{ display: "flex", fontSize: Math.min(150, 2150 / names.length) }}>{names}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {model && (
            <div style={{ display: "flex", alignItems: "center", gap: 28, fontSize: 60 }}>
              <span style={{ color: model.side === "red" ? "#ff8a1f" : "#b9a88c" }}>{`${model.red}%`}</span>
              <div style={{ display: "flex", flex: 1, height: 34, borderRadius: 17, overflow: "hidden", gap: 6 }}>
                <div style={{ width: `${model.red}%`, background: "#ff8a1f", opacity: model.side === "red" ? 1 : 0.35 }} />
                <div style={{ flex: 1, background: "#ff8a1f", opacity: model.side === "red" ? 0.35 : 1 }} />
              </div>
              <span style={{ color: model.side === "red" ? "#b9a88c" : "#ff8a1f" }}>{`${model.blue}%`}</span>
            </div>
          )}
          <span style={{ fontSize: 34, color: "#b9a88c" }}>
            {`${event.series ?? event.title} · ${longDate(event.date, "en")}`.toUpperCase()}
          </span>
        </div>
      </div>
    ),
    { ...previewSize, fonts: [{ name: "Anton", data: anton, weight: 400, style: "normal" }] },
  );
}
