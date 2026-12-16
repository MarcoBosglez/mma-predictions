import { cn } from "@/lib/utils";

// A toggle in a group of choices (fight tabs, chart view).
export function PillButton({
  on,
  small = false,
  onClick,
  children,
}: {
  on: boolean;
  small?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "ui-label inline-flex items-center gap-2 rounded-pill border transition-colors",
        small ? "h-[30px] px-3 text-[12.5px]" : "h-[38px] px-4 text-sm",
        on
          ? "border-accent bg-accent text-accent-ink shadow-[0_6px_18px_rgba(255,106,19,.25)]"
          : "border-line bg-panel hover:bg-panel2",
      )}
    >
      {children}
    </button>
  );
}
