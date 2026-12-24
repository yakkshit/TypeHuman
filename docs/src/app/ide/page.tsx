import type { Metadata } from "next";
import { Suspense } from "react";
import { TypeHumanIDE } from "@/components/TypeHumanIDE";

export const metadata: Metadata = {
  title: "In-Browser IDE",
  description:
    "3-pane TypeHuman (.th) in-browser IDE with virtual file explorer, live console, Knowledge Graph, complexity estimator, and polyglot plugins."
};

function IdeLoader() {
  return <TypeHumanIDE />;
}

export default function IdePage() {
  return (
    <main className="min-h-[calc(100vh-8rem)]">
      <Suspense fallback={<div className="p-8 font-mono text-xs text-muted-foreground">Loading IDE...</div>}>
        <IdeLoader />
      </Suspense>
    </main>
  );
}
