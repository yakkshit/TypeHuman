import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TypeHuman (.th) — Documentation",
  description:
    "Deterministic polyglot orchestration language bridging Human intent, AI generation, and OS execution."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
