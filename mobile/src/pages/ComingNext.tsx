// Temporary screen until the matching Figma frame is built.
export function ComingNext({ title, note }: { title: string; note: string }) {
  return (
    <div className="flex flex-col gap-3 px-5">
      <h1 className="text-[34px] leading-[1.05] font-semibold tracking-[-1.02px] text-ink">{title}</h1>
      <p className="text-sm text-dim">{note}</p>
    </div>
  );
}
