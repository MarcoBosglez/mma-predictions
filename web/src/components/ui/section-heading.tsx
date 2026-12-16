export function SectionHeading({ title, meta }: { title: string; meta: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
      <h2 className="font-display text-[30px] leading-tight tracking-[.01em] uppercase">{title}</h2>
      <i aria-hidden="true" className="h-px min-w-6 flex-1 bg-line" />
      <span className="font-mono text-xs tracking-[.02em] text-ink2">{meta}</span>
    </div>
  );
}
