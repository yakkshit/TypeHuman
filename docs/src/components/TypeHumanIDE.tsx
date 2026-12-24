"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Code2,
  Cpu,
  Download,
  FilePlus,
  FolderOpen,
  Lightbulb,
  Network,
  Play,
  Plug,
  Save,
  Share2,
  Sparkles,
  Terminal,
  Trash2,
  AlertTriangle
} from "lucide-react";

interface VirtualFile {
  name: string;
  content: string;
  dirty?: boolean;
}

interface Diagnostic {
  line: number;
  severity: "error" | "warning" | "info";
  code: string;
  message: string;
  fixLabel?: string;
  applyFix?: (src: string) => string;
}

interface IdePlugin {
  id: string;
  name: string;
  desc: string;
  enabled: boolean;
  docSlug: string;
}

const DEFAULT_FILES: VirtualFile[] = [
  {
    name: "hello.th",
    content: `allow { fs: false, net: false }

fn momentum(mass: float, velocity: float) -> float {
  return mass * velocity
}

p = momentum(10, 4.5)
total = ∑([1, 2, 3, 4])
print("Momentum:", p)
print("Sum ∑([1,2,3,4]):", total)`
  },
  {
    name: "fintech_ledger.th",
    content: `allow { fs: false, net: false }

fn charge(price: decimal, qty: int) -> decimal {
  requires(qty > 0, "Quantity must be positive")
  subtotal = dec(price).mul(qty)
  tax = subtotal.mul("0.0825")
  return subtotal.add(tax)
}

print("0.1 + 0.2 =", dec("0.1").add("0.2").toString())
print("Total:", charge("29.99", 2).toString())`
  },
  {
    name: "vega_nav.th",
    content: `allow { exec: true, net: false, fs: "./" }

pose = [[1, 0], [0, 1]]
delta = [[2, 1], [1, 2]]
nextPose = matrix.mul(pose, delta)
print("VEGA next pose:", json.pretty(nextPose))`
  }
];

const DEFAULT_PLUGINS: IdePlugin[] = [
  { id: "py", name: "Python Bridge", desc: "Enables py.run() & py.import() in .th", enabled: true, docSlug: "Polyglot-and-Use" },
  { id: "rust", name: "Rust Bridge", desc: "Native rust.call() & rust.run() acceleration", enabled: true, docSlug: "Polyglot-and-Use" },
  { id: "go", name: "Go Bridge", desc: "Concurrent go.import() & go.call() workers", enabled: false, docSlug: "Polyglot-and-Use" },
  { id: "php", name: "PHP Bridge", desc: "Legacy php.call() & php.run() interop", enabled: false, docSlug: "Polyglot-and-Use" },
  { id: "cpp", name: "C / C++20 Bridge", desc: "Zero-overhead c.call() & cpp.import()", enabled: false, docSlug: "Polyglot-and-Use" },
  { id: "mcp", name: "MCP Tools", desc: "Expose mcp.tool() schemas to AI agents", enabled: true, docSlug: "Lists-Queues-REST-and-MCP" },
  { id: "api", name: "REST API", desc: "Mock api.route() & api.serve() in browser", enabled: true, docSlug: "Lists-Queues-REST-and-MCP" },
  { id: "snippets", name: "Snippet Library", desc: "Community & VEGA templates", enabled: true, docSlug: "First-Program" }
];

const COMPLETIONS = [
  { label: "allow { fs: false, net: false }", detail: "Capability sandbox" },
  { label: "fn double(n: float) -> float {\n  return n * 2\n}", detail: "Typed function" },
  { label: 'print(dec("0.1").add("0.2").toString())', detail: "Exact base-10 decimal" },
  { label: "print(matrix.mul([[1, 2], [3, 4]], [[5, 6], [7, 8]]))", detail: "Matrix multiply" },
  { label: 'qty = 2\nrequires(qty > 0, "Qty must be positive")', detail: "Precondition contract" },
  { label: 'print(py.run("return 42", {}))', detail: "Python bridge" },
  { label: 'print(rust.call("i64::abs", -7))', detail: "Rust bridge" },
  { label: 'mcp.tool("quote", "Exact quote", (args) => ({ ok: true }))', detail: "MCP tool" }
];

function transpileForBrowser(code: string): string {
  return code
    .replace(/^\s*allow\s*\{[\s\S]*?\}\s*/gm, "")
    .replace(/\bfn\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*(?:->\s*[a-zA-Z_<>\[\]]+)?\s*\{/g, (_, name, params) => {
      const cleanParams = params
        .split(",")
        .map((p: string) => p.trim().split(":")[0].trim())
        .filter(Boolean)
        .join(", ");
      return `function ${name}(${cleanParams}) {`;
    })
    .replace(/π/g, "Math.PI")
    .replace(/∑\s*\(/g, "__sum(")
    .replace(/√\s*\(/g, "Math.sqrt(")
    .replace(/≠/g, "!=")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=");
}

function analyzeDiagnostics(
  src: string,
  enabledPlugins: Record<string, boolean>,
  onEnablePlugin?: (id: string) => void
): Diagnostic[] {
  const diags: Diagnostic[] = [];
  const lines = src.split(/\r?\n/);

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    if (/\bvar\b/.test(line)) {
      diags.push({
        line: lineNum,
        severity: "error",
        code: "TH001",
        message: "var is banned. Use direct assignment (x = 10).",
        fixLabel: "Remove var",
        applyFix: (s) => s.replace(/\bvar\s+/g, "")
      });
    }
    if (/===/.test(line)) {
      diags.push({
        line: lineNum,
        severity: "error",
        code: "TH004",
        message: "Use == instead of === (equality is always strict).",
        fixLabel: "Replace === with ==",
        applyFix: (s) => s.replace(/===/g, "==")
      });
    }
    if (/\bnull\b/.test(line)) {
      diags.push({
        line: lineNum,
        severity: "error",
        code: "TH006",
        message: "Use none instead of null.",
        fixLabel: "Replace null with none",
        applyFix: (s) => s.replace(/\bnull\b/g, "none")
      });
    }
    if (/:\s*any\b/.test(line)) {
      diags.push({
        line: lineNum,
        severity: "error",
        code: "TH007",
        message: "any is banned for deterministic builds."
      });
    }
    if (/os\.(readText|writeText)/.test(line) && !/fs\s*:\s*(true|["'])/.test(src)) {
      diags.push({
        line: lineNum,
        severity: "warning",
        code: "TH020",
        message: "os.readText/writeText requires allow { fs: true }.",
        fixLabel: 'Add allow { fs: "./" }',
        applyFix: (s) => (/allow\s*\{/.test(s) ? s.replace(/fs\s*:\s*false/, 'fs: "./"') : `allow { fs: "./", net: false }\n\n${s}`)
      });
    }

    const pluginChecks: Array<[RegExp, string, string]> = [
      [/\bpy\.(run|import|call)\b/, "py", "Python Bridge"],
      [/\brust\.(run|import|call)\b/, "rust", "Rust Bridge"],
      [/\bgo\.(run|import|call)\b/, "go", "Go Bridge"],
      [/\bphp\.(run|import|call)\b/, "php", "PHP Bridge"],
      [/\b(c|cpp)\.(run|import|call)\b/, "cpp", "C / C++20 Bridge"],
      [/\bmcp\.tool\b/, "mcp", "MCP Tools"],
      [/\bapi\.(route|serve)\b/, "api", "REST API"]
    ];
    for (const [re, pid, pname] of pluginChecks) {
      if (re.test(line) && !enabledPlugins[pid]) {
        diags.push({
          line: lineNum,
          severity: "warning",
          code: "TH021",
          message: `${pname} plugin is disabled.`,
          fixLabel: `Enable ${pname}`,
          applyFix: (s) => {
            onEnablePlugin?.(pid);
            return s;
          }
        });
      }
    }
  });

  // Same parser check as the in-browser runner so lint & runtime never disagree
  try {
    new Function(transpileForBrowser(src));
  } catch (err) {
    diags.push({
      line: 1,
      severity: "error",
      code: "TH_SYNTAX",
      message: err instanceof Error ? err.message : String(err)
    });
  }

  return diags;
}

function createMiniDecimal(val: string | number) {
  const toScaled = (v: string | number) => Math.round(Number(v) * 1e9);
  const current = toScaled(val);
  return {
    add: (other: string | number) => createMiniDecimal((current + toScaled(other)) / 1e9),
    sub: (other: string | number) => createMiniDecimal((current - toScaled(other)) / 1e9),
    mul: (other: string | number) => createMiniDecimal((current * Number(other)) / 1e9),
    gt: (other: string | number) => current > toScaled(other),
    eq: (other: string | number) => current === toScaled(other),
    toString: () => String(current / 1e9)
  };
}

function executeInBrowser(code: string): { logs: string[]; error: string | null; ms: number } {
  const start = performance.now();
  const logs: string[] = [];

  try {
    const cleaned = transpileForBrowser(code);

    const env = {
      print: (...args: unknown[]) => {
        logs.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" "));
      },
      dec: (v: string | number) => createMiniDecimal(v),
      requires: (cond: boolean, msg: string) => {
        if (!cond) throw new Error(`ContractError: ${msg}`);
      },
      ensures: (val: unknown, check: (v: unknown) => boolean, msg: string) => {
        if (!check(val)) throw new Error(`ContractError: ${msg}`);
        return val;
      },
      __sum: (arr: number[]) => arr.reduce((a, b) => a + b, 0),
      matrix: {
        mul: (a: number[][], b: number[][]) =>
          a.map((row) => b[0].map((_, j) => row.reduce((acc, v, k) => acc + v * b[k][j], 0))),
        add: (a: number[][], b: number[][]) => a.map((r, i) => r.map((v, j) => v + b[i][j]))
      },
      json: {
        parse: (s: string) => JSON.parse(s),
        pretty: (v: unknown) => JSON.stringify(v, null, 2)
      },
      py: {
        run: () => "[browser sim] py.run() — run locally with `th` for native Python",
        import: (mod: string) =>
          new Proxy(
            {},
            {
              get: (_, prop: string) => (...args: unknown[]) => {
                logs.push(`[browser sim] py.import("${mod}").${prop}(${args.map((a) => JSON.stringify(a)).join(", ")})`);
                return `[py:${mod}.${prop}]`;
              }
            }
          ),
        call: (fnName: string, ...args: unknown[]) => {
          logs.push(`[browser sim] py.call("${fnName}", ${args.map((a) => JSON.stringify(a)).join(", ")})`);
          return `[py:${fnName}]`;
        },
        require: (pkgs: string[]) => {
          logs.push(`[browser sim] py.require(${JSON.stringify(pkgs)}) — run locally with \`th\` to auto-install into .typehuman/venv`);
        }
      },
      rust: {
        call: (_fn: string, val: number) => Math.abs(Number(val ?? 0)),
        run: () => "[browser sim] rust.run() — run locally with `th` for native Rust"
      },
      go: {
        import: (mod: string) =>
          new Proxy({}, { get: (_, prop: string) => () => `[go:${mod}.${prop}]` }),
        call: (fnName: string) => `[go:${fnName}]`,
        run: () => "[browser sim] go.run()"
      },
      c: {
        import: (mod: string) =>
          new Proxy({}, { get: (_, prop: string) => () => `[c:${mod}.${prop}]` }),
        call: (fnName: string) => `[c:${fnName}]`,
        run: () => "[browser sim] c.run()"
      },
      api: {
        route: (method: string, routePath: string) => {
          logs.push(`[browser sim] Registered ${method} ${routePath}`);
        },
        serve: (port: number) => {
          logs.push(`[browser sim] Mock HTTP server listening on :${port} — run locally with \`th\` for real HTTP`);
        }
      },
      mcp: {
        tool: (name: string, desc: string) => {
          logs.push(`[browser sim] Registered MCP tool "${name}": ${desc}`);
        }
      },
      os: {
        readText: (p: string) => `[browser sim] os.readText("${p}")`,
        writeText: (p: string) => {
          logs.push(`[browser sim] os.writeText("${p}")`);
        }
      },
      rest: {
        get: (url: string) => ({ ok: true, url, note: "simulated in browser" })
      }
    };

    const fn = new Function(...Object.keys(env), cleaned);
    fn(...Object.values(env));
    return { logs, error: null, ms: Number((performance.now() - start).toFixed(2)) };
  } catch (err) {
    return {
      logs,
      error: err instanceof Error ? err.message : String(err),
      ms: Number((performance.now() - start).toFixed(2))
    };
  }
}

export function TypeHumanIDE({
  initialCode,
  initialFileName
}: {
  initialCode?: string;
  initialFileName?: string;
}) {
  const [files, setFiles] = useState<VirtualFile[]>(DEFAULT_FILES);
  const [activeFileName, setActiveFileName] = useState<string>(DEFAULT_FILES[0].name);
  const [leftTab, setLeftTab] = useState<"files" | "plugins">("files");
  const [rightTab, setRightTab] = useState<"console" | "graph" | "complexity" | "ast">("console");
  const [mobilePane, setMobilePane] = useState<"files" | "editor" | "live" | "plugins">("editor");
  const [plugins, setPlugins] = useState<IdePlugin[]>(DEFAULT_PLUGINS);
  const [runResult, setRunResult] = useState<{ logs: string[]; error: string | null; ms: number } | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qCode = params.get("code");
      const qName = params.get("name");
      if (qCode) {
        const name = qName || "example.th";
        setFiles((prev) => {
          const exists = prev.some((f) => f.name === name);
          if (exists) {
            return prev.map((f) => (f.name === name ? { ...f, content: qCode, dirty: true } : f));
          }
          return [{ name, content: qCode, dirty: true }, ...prev];
        });
        setActiveFileName(name);
        return;
      }

      const saved = window.localStorage.getItem("th-ide-files");
      if (saved) {
        const parsed = JSON.parse(saved) as VirtualFile[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setFiles(parsed);
          setActiveFileName(parsed[0].name);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      const name = initialFileName || "shared.th";
      setFiles((prev) => {
        const exists = prev.some((f) => f.name === name);
        if (exists) {
          return prev.map((f) => (f.name === name ? { ...f, content: initialCode, dirty: true } : f));
        }
        return [{ name, content: initialCode, dirty: true }, ...prev];
      });
      setActiveFileName(name);
    }
  }, [initialCode, initialFileName]);

  const activeFile = files.find((f) => f.name === activeFileName) ?? files[0];
  const enabledPlugins = useMemo(
    () => Object.fromEntries(plugins.map((p) => [p.id, p.enabled])),
    [plugins]
  );
  const diagnostics = useMemo(
    () =>
      analyzeDiagnostics(activeFile.content, enabledPlugins, (pid) =>
        setPlugins((prev) => prev.map((p) => (p.id === pid ? { ...p, enabled: true } : p)))
      ),
    [activeFile.content, enabledPlugins]
  );

  const astSummary = useMemo(() => {
    const fns = Array.from(activeFile.content.matchAll(/\bfn\s+([a-zA-Z_]\w*)/g)).map((m) => m[1]);
    const bridges = Array.from(
      new Set(Array.from(activeFile.content.matchAll(/\b(py|rust|go|c|cpp|php|r|dotnet|zig)\./g)).map((m) => m[1]))
    );
    const fsAllowed = /fs\s*:\s*(true|["'])/.test(activeFile.content);
    const netAllowed = /net\s*:\s*true/.test(activeFile.content);
    const execAllowed = /exec\s*:\s*true/.test(activeFile.content);
    return { fns, bridges, capabilities: { fs: fsAllowed, net: netAllowed, exec: execAllowed } };
  }, [activeFile.content]);

  const complexityList = useMemo(() => {
    const lines = activeFile.content.split(/\r?\n/);
    let loopDepth = 0;
    let maxDepth = 0;
    for (const l of lines) {
      if (/\b(for|while|repeat)\b/.test(l)) {
        loopDepth++;
        if (loopDepth > maxDepth) maxDepth = loopDepth;
      }
      if (l.includes("}") && loopDepth > 0) loopDepth--;
    }
    const overall = maxDepth >= 2 ? "O(n²)" : maxDepth === 1 ? "O(n)" : "O(1)";
    return [
      { name: activeFile.name, time: overall, space: "O(1) stack" },
      ...astSummary.fns.map((fn) => ({ name: `${fn}()`, time: overall, space: "O(1)" }))
    ];
  }, [activeFile.content, activeFile.name, astSummary.fns]);

  function updateActiveContent(next: string) {
    setFiles((prev) =>
      prev.map((f) => (f.name === activeFile.name ? { ...f, content: next, dirty: true } : f))
    );
  }

  function saveAll() {
    const clean = files.map((f) => ({ ...f, dirty: false }));
    setFiles(clean);
    try {
      window.localStorage.setItem("th-ide-files", JSON.stringify(clean));
    } catch {
      // ignore
    }
  }

  function handleRun() {
    const res = executeInBrowser(activeFile.content);
    setRunResult(res);
    setRightTab("console");
  }

  function createNewFile() {
    const idx = files.length + 1;
    const name = `script_${idx}.th`;
    const nextFile: VirtualFile = {
      name,
      content: `allow { fs: false, net: false }\n\nprint("Hello from ${name}")`,
      dirty: true
    };
    setFiles((prev) => [...prev, nextFile]);
    setActiveFileName(name);
  }

  function deleteFile(name: string) {
    if (files.length <= 1) return;
    const remaining = files.filter((f) => f.name !== name);
    setFiles(remaining);
    if (activeFileName === name) setActiveFileName(remaining[0].name);
  }

  function sharePermalink() {
    const url = `${window.location.origin}/ide?name=${encodeURIComponent(activeFile.name)}&code=${encodeURIComponent(activeFile.content)}`;
    navigator.clipboard?.writeText(url);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 1800);
  }

  function downloadFile() {
    const blob = new Blob([activeFile.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeFile.name;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6">
      {/* Top IDE Toolbar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2">
        <div className="flex items-center gap-2 overflow-x-auto">
          <span className="font-mono text-xs font-semibold text-primary">TypeHuman IDE</span>
          <div className="flex items-center gap-1">
            {files.map((f) => (
              <button
                key={f.name}
                type="button"
                onClick={() => setActiveFileName(f.name)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-xs transition-colors ${
                  f.name === activeFile.name
                    ? "bg-accent text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{f.name}</span>
                {f.dirty && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleRun}
            aria-label="Run program"
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Play className="h-3.5 w-3.5" />
            Run
          </button>
          <button
            type="button"
            onClick={saveAll}
            aria-label="Save workspace"
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground hover:bg-accent"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Save</span>
          </button>
          <button
            type="button"
            onClick={sharePermalink}
            aria-label="Share permalink"
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground hover:bg-accent"
          >
            {copiedShare ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{copiedShare ? "Copied URL" : "Share"}</span>
          </button>
          <button
            type="button"
            onClick={downloadFile}
            aria-label="Download .th file"
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground hover:bg-accent"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download</span>
          </button>
        </div>
      </div>

      {/* Mobile Bottom-style Pane Switcher */}
      <div className="mb-3 grid grid-cols-4 gap-1 rounded-lg border border-border bg-card p-1 lg:hidden">
        {(
          [
            { id: "files", label: "Files" },
            { id: "editor", label: "Editor" },
            { id: "live", label: "Live" },
            { id: "plugins", label: "Plugins" }
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setMobilePane(tab.id);
              if (tab.id === "files") setLeftTab("files");
              if (tab.id === "plugins") setLeftTab("plugins");
            }}
            className={`rounded-md py-1.5 font-mono text-xs ${
              mobilePane === tab.id ? "bg-primary text-primary-foreground font-semibold" : "text-muted-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3-Pane IDE Grid */}
      <div className="grid gap-3 lg:grid-cols-12">
        {/* Left Pane: Explorer & Plugins */}
        <aside
          className={`${
            mobilePane === "files" || mobilePane === "plugins" ? "block" : "hidden"
          } lg:block lg:col-span-3 rounded-xl border border-border bg-card p-3`}
        >
          <div className="mb-3 flex items-center gap-1 border-b border-border pb-2">
            <button
              type="button"
              onClick={() => setLeftTab("files")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                leftTab === "files" ? "bg-accent text-foreground" : "text-muted-foreground"
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Files
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("plugins")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                leftTab === "plugins" ? "bg-accent text-foreground" : "text-muted-foreground"
              }`}
            >
              <Plug className="h-3.5 w-3.5" />
              Plugins
            </button>
          </div>

          {leftTab === "files" ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                <span>project/</span>
                <button
                  type="button"
                  onClick={createNewFile}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-foreground hover:bg-accent"
                >
                  <FilePlus className="h-3.5 w-3.5" />
                  New
                </button>
              </div>
              <ul className="space-y-1">
                {files.map((f) => (
                  <li
                    key={f.name}
                    className={`flex items-center justify-between rounded-md px-2 py-1.5 font-mono text-xs ${
                      f.name === activeFile.name ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFileName(f.name);
                        setMobilePane("editor");
                      }}
                      className="flex-1 text-left truncate"
                    >
                      {f.name}
                    </button>
                    {files.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Delete ${f.name}`}
                        onClick={() => deleteFile(f.name)}
                        className="ml-2 text-muted-foreground hover:text-foreground"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>

              <div className="mt-4 border-t border-border pt-3">
                <div className="mb-2 px-1 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Quick Snippets
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {COMPLETIONS.slice(0, 5).map((c) => (
                    <button
                      key={c.detail}
                      type="button"
                      onClick={() => {
                        if (c.detail === "Capability sandbox" && /^\s*allow\s*\{/m.test(activeFile.content)) {
                          return;
                        }
                        updateActiveContent(`${activeFile.content}\n${c.label}`);
                      }}
                      className="rounded border border-border bg-background px-2 py-1 font-mono text-[10px] text-muted-foreground hover:text-foreground"
                      title={c.detail}
                    >
                      + {c.detail}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2 max-h-[480px] overflow-y-auto shadcn-scroll pr-1">
              {plugins.map((p) => (
                <div key={p.id} className="rounded-lg border border-border bg-background p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">{p.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setPlugins((prev) =>
                          prev.map((item) => (item.id === p.id ? { ...item, enabled: !item.enabled } : item))
                        )
                      }
                      className={`rounded px-2 py-0.5 font-mono text-[10px] ${
                        p.enabled ? "bg-emerald-500/15 text-emerald-400" : "border border-border text-muted-foreground"
                      }`}
                    >
                      {p.enabled ? "Connected" : "Enable"}
                    </button>
                  </div>
                  <p className="text-[11px] text-muted-foreground">{p.desc}</p>
                  <Link href={`/doc/${p.docSlug}`} className="inline-block font-mono text-[10px] text-primary hover:underline">
                    Docs →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Center Pane: Editor + Diagnostics */}
        <section
          className={`${
            mobilePane === "editor" ? "block" : "hidden"
          } lg:block lg:col-span-5 flex flex-col rounded-xl border border-border bg-card overflow-hidden`}
        >
          <div className="flex items-center justify-between border-b border-border bg-muted/40 px-3 py-2 text-xs font-mono text-muted-foreground">
            <span>{activeFile.name}</span>
            <span>{activeFile.content.split(/\r?\n/).length} lines</span>
          </div>

          <textarea
            aria-label="TypeHuman code editor"
            value={activeFile.content}
            onChange={(e) => updateActiveContent(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                handleRun();
              } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                saveAll();
              }
            }}
            spellCheck={false}
            className="min-h-[380px] w-full flex-1 resize-none bg-background p-4 font-mono text-xs leading-relaxed text-foreground outline-none sm:text-[13px]"
          />

          {/* Diagnostics / Quick Fix Bar */}
          <div className="border-t border-border bg-muted/30 p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
              <span>Problems ({diagnostics.length})</span>
              <span>⌘↵ Run · ⌘S Save</span>
            </div>
            {diagnostics.length === 0 ? (
              <div className="text-xs font-mono text-emerald-400">
                ✓ Zero lint or capability issues
              </div>
            ) : (
              <ul className="space-y-1.5">
                {diagnostics.map((d, idx) => (
                  <li
                    key={`${d.code}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span className="font-mono text-[11px] text-foreground">
                        L{d.line} [{d.code}]: {d.message}
                      </span>
                    </div>
                    {d.fixLabel && d.applyFix && (
                      <button
                        type="button"
                        onClick={() => updateActiveContent(d.applyFix!(activeFile.content))}
                        className="inline-flex items-center gap-1 rounded bg-primary px-2 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground"
                      >
                        <Lightbulb className="h-3 w-3" />
                        {d.fixLabel}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Right Pane: Live Console / Knowledge Graph / Complexity / AST */}
        <aside
          className={`${
            mobilePane === "live" ? "block" : "hidden"
          } lg:block lg:col-span-4 rounded-xl border border-border bg-card p-3 flex flex-col`}
        >
          <div className="mb-3 flex flex-wrap items-center gap-1 border-b border-border pb-2">
            {(
              [
                { id: "console", label: "Console", icon: Terminal },
                { id: "graph", label: "Graph", icon: Network },
                { id: "complexity", label: "Complexity", icon: Cpu },
                { id: "ast", label: "AST", icon: Code2 }
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRightTab(tab.id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                    rightTab === tab.id ? "bg-accent text-foreground" : "text-muted-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 min-h-[340px]" aria-live="polite">
            {rightTab === "console" && (
              <div className="h-full rounded-lg border border-border bg-background p-3 font-mono text-xs space-y-2">
                <div className="rounded border border-border/60 bg-card/60 px-2.5 py-1.5 text-[10px] text-muted-foreground">
                  Browser Sandbox Mode: <code>py</code>/<code>rust</code>/<code>api</code>/<code>os</code> calls are simulated here. For native execution, run{" "}
                  <code className="text-foreground">th {activeFile.name}</code> locally in Terminal or VS Code.
                </div>
                {!runResult ? (
                  <p className="text-muted-foreground">
                    Click <strong>Run</strong> (or press ⌘↵) to execute {activeFile.name} in-browser.
                  </p>
                ) : (
                  <>
                    <div className="text-[11px] text-muted-foreground">
                      Executed in {runResult.ms}ms
                    </div>
                    {runResult.logs.map((line, idx) => (
                      <div key={idx} className="text-emerald-400">
                        {line}
                      </div>
                    ))}
                    {runResult.error && (
                      <div className="text-amber-400">Error: {runResult.error}</div>
                    )}
                  </>
                )}
              </div>
            )}

            {rightTab === "graph" && (
              <div className="rounded-lg border border-border bg-background p-4 space-y-3 text-xs">
                <div className="font-mono text-[11px] text-muted-foreground">
                  Live Knowledge Graph
                </div>
                <div className="space-y-2">
                  <div className="rounded-md border border-primary/40 bg-card p-2.5 font-mono text-foreground">
                    file:{activeFile.name}
                  </div>
                  <div className="pl-4 border-l border-border space-y-2">
                    <div className="rounded-md border border-border bg-card p-2 font-mono text-[11px] text-muted-foreground">
                      sandbox: fs={String(astSummary.capabilities.fs)}, net={String(astSummary.capabilities.net)}, exec={String(astSummary.capabilities.exec)}
                    </div>
                    {astSummary.fns.map((fn) => (
                      <div key={fn} className="rounded-md border border-border bg-card p-2 font-mono text-[11px] text-foreground">
                        fn:{fn}()
                      </div>
                    ))}
                    {astSummary.bridges.map((b) => (
                      <div key={b} className="rounded-md border border-emerald-500/30 bg-card p-2 font-mono text-[11px] text-emerald-400">
                        bridge:{b}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {rightTab === "complexity" && (
              <div className="space-y-2 rounded-lg border border-border bg-background p-3">
                <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Static Complexity Estimate
                </div>
                {complexityList.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between rounded border border-border bg-card px-3 py-2 font-mono text-xs"
                  >
                    <span className="text-foreground">{item.name}</span>
                    <span
                      className={
                        item.time === "O(n²)"
                          ? "text-amber-400"
                          : item.time === "O(n)"
                            ? "text-primary"
                            : "text-emerald-400"
                      }
                    >
                      {item.time} · {item.space}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {rightTab === "ast" && (
              <pre className="shadcn-scroll max-h-[380px] overflow-auto rounded-lg border border-border bg-background p-3 font-mono text-[11px] text-foreground">
                {JSON.stringify({ file: activeFile.name, ...astSummary }, null, 2)}
              </pre>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
