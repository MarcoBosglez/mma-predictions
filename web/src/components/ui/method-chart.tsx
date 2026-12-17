"use client";

import { useLocale } from "@/components/providers/locale-provider";
import type { AnyBout } from "@/lib/data";
import { readMethods, WIN_METHODS, type Side } from "@/lib/derive";
import { cn } from "@/lib/utils";

// Bars are read by length, so every fight uses the same scale: a full
// half is 60%, more than any single result gets.
const FULL = 60;

function Half({ side, pct, top }: { side: Side; pct: number; top: boolean }) {
  return (
    <span className={cn("flex items-center gap-2", side === "blue" && "flex-row-reverse")}>
      <span
        className={cn("w-9 font-mono text-xs", side === "blue" && "text-right", top ? "font-bold text-model" : "text-ink2")}
      >
        {pct}%
      </span>
      <span aria-hidden="true" className="relative h-[9px] flex-1 rounded-pill bg-track">
        <span
          className={cn("absolute inset-y-0 rounded-pill", side === "red" ? "right-0" : "left-0", top ? "bg-model" : "bg-model/40")}
          style={{ width: `${Math.min(100, (pct / FULL) * 100)}%` }}
        />
      </span>
    </span>
  );
}

// Each fighter's chance of winning by KO/TKO, submission or decision. The
// bars grow from the middle toward their corner; the likeliest is solid.
export function MethodChart({ bout, className }: { bout: AnyBout; className?: string }) {
  const { t } = useLocale();
  const methods = readMethods(bout);
  if (!methods) return null;

  const { likeliest, decision } = methods;
  const names = { red: bout.red.lastName, blue: bout.blue.lastName };
  const isTop = (side: Side, method: string) => likeliest.side === side && likeliest.method === method;

  return (
    <div className={className}>
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-[13px]">
        <span className="kicker text-[11px] text-ink2">{t.methods.title}</span>
        <span>
          <b>{t.methods.likeliest(names[likeliest.side], t.methods.by[likeliest.method], likeliest.pct)}</b>
          <span className="text-ink2"> · {t.methods.decision(decision)}</span>
        </span>
      </p>
      <table className="mt-2 w-full table-fixed">
        <colgroup>
          <col />
          <col className="w-[96px] tablet:w-[110px]" />
          <col />
        </colgroup>
        <thead className="sr-only">
          <tr>
            <th scope="col">{names.red}</th>
            <th scope="col">{t.methods.title}</th>
            <th scope="col">{names.blue}</th>
          </tr>
        </thead>
        <tbody>
          {WIN_METHODS.map((method) => (
            <tr key={method}>
              <td className="py-[3px]">
                <Half side="red" pct={methods.red[method]} top={isTop("red", method)} />
              </td>
              <th
                scope="row"
                className="text-center font-ui text-[11px] font-bold tracking-[.08em] uppercase"
              >
                {t.methods[method]}
              </th>
              <td className="py-[3px]">
                <Half side="blue" pct={methods.blue[method]} top={isTop("blue", method)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
