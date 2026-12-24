import type { Metadata } from "next";
import Link from "next/link";
import { Geist_Mono, Inter_Tight, Instrument_Serif } from "next/font/google";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { BrandLogo } from "@/components/BrandLogo";
import { DocsAssistant } from "@/components/DocsAssistant";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap"
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap"
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-serif",
  display: "swap"
});

export const metadata: Metadata = {
  metadataBase: new URL("https://typehuman.cedzlabs.com"),
  title: {
    default: "TypeHuman (.th) — Deterministic Polyglot Language",
    template: "%s · TypeHuman (.th)"
  },
  description:
    "Deterministic polyglot orchestration language bridging Human intent, AI generation, and OS execution with Rust, Python, Go, exact math, and Ed25519 provenance. Developed by CedzLabs.",
  keywords: [
    "TypeHuman",
    ".th",
    "programming language",
    "TypeScript",
    "Rust",
    "Python ML",
    "Go",
    "polyglot compiler",
    "CedzLabs",
    "Yakkshit"
  ],
  authors: [{ name: "Yakkshit" }, { name: "CedzLabs" }],
  openGraph: {
    title: "TypeHuman (.th) — Deterministic Polyglot Language",
    description:
      "Write once in .th, orchestrate Python ML + Rust + Go, and verify human provenance.",
    url: "https://typehuman.cedzlabs.com",
    siteName: "TypeHuman",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "TypeHuman (.th) — Deterministic Polyglot Language",
    description:
      "Write once in .th, orchestrate Python ML + Rust + Go, and verify human provenance."
  },
  icons: {
    icon: "/icon.svg"
  },
  robots: {
    index: true,
    follow: true
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark scroll-smooth ${interTight.variable} ${geistMono.variable} ${instrumentSerif.variable}`}
    >
      <head>
        <meta httpEquiv="Content-Security-Policy" content="upgrade-insecure-requests" />
        <script
          dangerouslySetInnerHTML={{
            __html: `if(typeof window!=="undefined"&&window.location.protocol==="http:"&&window.location.hostname!=="localhost"&&window.location.hostname!=="127.0.0.1"){window.location.replace("https:"+window.location.href.substring(5));}`
          }}
        />
      </head>
      <body className="min-h-screen bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <AnnouncementBar />
        <Navbar />
        <div id="main-content">{children}</div>
        <footer className="border-t border-border py-12 text-xs text-muted-foreground">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 grid gap-8 sm:grid-cols-3">
            <div className="space-y-2">
              <BrandLogo size="sm" />
              <p className="leading-relaxed">
                Open-source deterministic polyglot language bridging Human
                intent, AI generation, and OS execution.
              </p>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-foreground">Learn &amp; Build</div>
              <ul className="space-y-1.5">
                <li><Link href="/doc" className="hover:text-foreground">Step-by-Step Docs (/doc)</Link></li>
                <li><Link href="/playground" className="hover:text-foreground">Interactive Playground</Link></li>
                <li><Link href="/llm" className="hover:text-foreground">LLM &amp; Agent Spec (/llm)</Link></li>
                <li><Link href="/#ide" className="hover:text-foreground">macOS &amp; Linux IDE</Link></li>
              </ul>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-foreground">Community &amp; Governance</div>
              <ul className="space-y-1.5">
                <li><a href="https://github.com/yakkshit/TypeHuman/blob/main/CONTRIBUTING.md" target="_blank" rel="noreferrer" className="hover:text-foreground">Contributing Guide</a></li>
                <li><a href="https://github.com/yakkshit/TypeHuman/blob/main/doc.md" target="_blank" rel="noreferrer" className="hover:text-foreground">Project Charter (doc.md)</a></li>
                <li><a href="https://github.com/yakkshit/TypeHuman/blob/main/SECURITY.md" target="_blank" rel="noreferrer" className="hover:text-foreground">Security Policy</a></li>
                <li><a href="https://github.com/yakkshit/TypeHuman/blob/main/CODE_OF_CONDUCT.md" target="_blank" rel="noreferrer" className="hover:text-foreground">Code of Conduct</a></li>
                <li><a href="https://www.cedzlabs.com/open-source" target="_blank" rel="noreferrer" className="font-medium text-foreground hover:opacity-80">Donate / Sponsor Open Source</a></li>
                <li><a href="https://github.com/yakkshit/TypeHuman/issues" target="_blank" rel="noreferrer" className="hover:text-foreground">GitHub Issues</a></li>
              </ul>
            </div>
          </div>
          <div className="mx-auto mt-8 max-w-6xl border-t border-border px-4 pt-6 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>MIT License · Developed by CedzLabs · Maintained by Yakkshit</span>
            <span>Zero Legacy Traps · AST Provenance</span>
          </div>
        </footer>
        <DocsAssistant />
      </body>
    </html>
  );
}
