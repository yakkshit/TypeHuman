export function BrandLogo({ size = "md" }: { size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-6 w-6 text-[11px]" : "h-7 w-7 text-xs";
  const text = size === "sm" ? "text-sm" : "text-base";

  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight text-foreground">
      <span
        className={`flex ${box} items-center justify-center rounded-md border border-border bg-card font-mono font-semibold text-card-foreground shadow-xs`}
      >
        .th
      </span>
      <span className={text}>TypeHuman</span>
    </span>
  );
}
