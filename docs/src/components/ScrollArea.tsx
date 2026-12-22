import React from "react";

interface ScrollAreaProps {
  children: React.ReactNode;
  className?: string;
  maxHeight?: string;
}

/**
 * Shadcn-inspired ScrollArea using OKLCH border/muted tokens.
 */
export function ScrollArea({
  children,
  className = "",
  maxHeight = "max-h-[420px]"
}: ScrollAreaProps) {
  return (
    <div
      className={`shadcn-scroll overflow-auto ${maxHeight} ${className}`}
    >
      {children}
    </div>
  );
}
