import { execFileSync } from "node:child_process";
import http from "node:http";
import { CapabilityManifest } from "./preprocessor.js";
import { CapabilityError } from "./sandbox.js";

export class ContractError extends Error {
  constructor(kind: "requires" | "ensures", message: string) {
    super(`ContractError [${kind}]: ${message}`);
    this.name = "ContractError";
  }
}

/**
 * Runtime-enforced precondition inspired by Design-by-Contract.
 */
export function requires(condition: unknown, message = "Precondition failed"): void {
  if (!condition) {
    throw new ContractError("requires", message);
  }
}

/**
 * Runtime-enforced postcondition that validates and returns `value`.
 */
export function ensures<T>(
  value: T,
  check: boolean | ((v: T) => boolean),
  message = "Postcondition failed"
): T {
  const ok = typeof check === "function" ? check(value) : Boolean(check);
  if (!ok) {
    throw new ContractError("ensures", message);
  }
  return value;
}

/**
 * Per-function capability declaration (`needs("net")`, `needs("fs")`, `needs("exec")`)
 * inspired by typed effect systems. Verifies the capability is granted by `allow { ... }`.
 */
export function createNeedsRuntime(capabilities: CapabilityManifest) {
  return (...caps: Array<"fs" | "net" | "exec">) => {
    for (const cap of caps) {
      if (!capabilities[cap]) {
        throw new CapabilityError(
          cap,
          `needs("${cap}") denied: add \`allow { ${cap}: true }\` to permit this function.`
        );
      }
    }
  };
}

/**
 * O(1) amortized FIFO Queue for TypeHuman (.th).
 */
export class ThQueue<T> {
  private items: T[] = [];
  private head = 0;

  enqueue(value: T): void {
    this.items.push(value);
  }

  dequeue(): T | null {
    if (this.head >= this.items.length) return null;
    const val = this.items[this.head];
    this.head++;
    if (this.head > 64 && this.head * 2 >= this.items.length) {
      this.items = this.items.slice(this.head);
      this.head = 0;
    }
    return val;
  }

  peek(): T | null {
    return this.head < this.items.length ? this.items[this.head] : null;
  }

  size(): number {
    return this.items.length - this.head;
  }
}

export function createQueue<T>(initial: T[] = []): ThQueue<T> {
  const q = new ThQueue<T>();
  for (const item of initial) q.enqueue(item);
  return q;
}

export function createList<T>(initial: T[] = []) {
  const arr = [...initial];
  return {
    push: (v: T) => arr.push(v),
    append: (v: T) => arr.push(v),
    pop: () => (arr.length ? arr.pop()! : null),
    get: (i: number) => (i >= 0 && i < arr.length ? arr[i] : null),
    size: () => arr.length,
    toArray: () => [...arr],
    map: <U>(fn: (v: T, i: number) => U) => arr.map(fn),
    filter: (fn: (v: T, i: number) => boolean) => arr.filter(fn)
  };
}

export interface RouteEntry {
  method: string;
  path: string;
  handler: (req: { body: unknown; query: Record<string, string> }) => unknown;
}

export interface McpToolEntry {
  name: string;
  description: string;
  handler: (args: Record<string, unknown>) => unknown;
}

/**
 * Creates REST API (`api.route`, `api.serve`) and MCP (`mcp.tool`, `mcp.list`)
 * runtime helpers gated by `allow { net: true }`.
 */
export function createWebAndMcpRuntime(capabilities: CapabilityManifest) {
  const routes: RouteEntry[] = [];
  const tools = new Map<string, McpToolEntry>();

  const api = {
    route(
      method: string,
      routePath: string,
      handler: (req: { body: unknown; query: Record<string, string> }) => unknown
    ) {
      routes.push({ method: method.toUpperCase(), path: routePath, handler });
    },
    routes: () => routes.map((r) => `${r.method} ${r.path}`),
    serve(port = 3000) {
      if (!capabilities.net) {
        throw new CapabilityError(
          "net",
          "Network server is disabled. Add `allow { net: true }` to run `api.serve()`."
        );
      }
      const server = http.createServer((req, res) => {
        const url = new URL(req.url ?? "/", `http://localhost:${port}`);
        const match = routes.find(
          (r) => r.method === (req.method ?? "GET").toUpperCase() && r.path === url.pathname
        );
        if (!match) {
          res.writeHead(404, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Not found" }));
          return;
        }
        const chunks: Buffer[] = [];
        req.on("data", (c) => chunks.push(c));
        req.on("end", () => {
          const rawBody = Buffer.concat(chunks).toString("utf8");
          let body: unknown = null;
          try {
            body = rawBody ? JSON.parse(rawBody) : null;
          } catch {
            body = rawBody;
          }
          const query = Object.fromEntries(url.searchParams.entries());
          try {
            const out = match.handler({ body, query });
            if (typeof out === "string" && /^\s*(<!doctype|<html)/i.test(out)) {
              res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
              res.end(out);
            } else if (out && typeof out === "object" && "html" in out && typeof (out as { html: unknown }).html === "string") {
              res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
              res.end((out as { html: string }).html);
            } else {
              res.writeHead(200, { "Content-Type": "application/json" });
              res.end(JSON.stringify(out));
            }
          } catch (err) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
          }
        });
      });
      server.listen(port);
      return server;
    }
  };

  const mcp = {
    tool(
      name: string,
      description: string,
      handler: (args: Record<string, unknown>) => unknown
    ) {
      tools.set(name, { name, description, handler });
    },
    list: () =>
      Array.from(tools.values()).map((t) => ({
        name: t.name,
        description: t.description
      })),
    call(name: string, args: Record<string, unknown> = {}) {
      const t = tools.get(name);
      if (!t) throw new Error(`MCP tool not found: ${name}`);
      return t.handler(args);
    }
  };

  return { api, mcp };
}

export function createRestClient(capabilities: CapabilityManifest) {
  return {
    get(url: string): unknown {
      if (!capabilities.net) {
        throw new CapabilityError(
          "net",
          "Network access is disabled. Add `allow { net: true }` to call `rest.get()`."
        );
      }
      const out = execFileSync(
        "curl",
        ["-fsSL", "-A", "TypeHuman/0.6.10", url],
        { encoding: "utf8", timeout: 15000 }
      );
      const trimmed = out.trim();
      if (!trimmed) return null;
      try {
        return JSON.parse(trimmed);
      } catch {
        return trimmed;
      }
    }
  };
}

export function createJsonRuntime() {
  return {
    parse: (text: string): unknown => {
      if (typeof text !== "string") {
        throw new TypeError("json.parse(text) expects a JSON string.");
      }
      return JSON.parse(text);
    },
    stringify: (value: unknown, pretty = false): string =>
      JSON.stringify(value, null, pretty ? 2 : undefined),
    pretty: (value: unknown): string => JSON.stringify(value, null, 2)
  };
}

export interface ThTreeNode<T> {
  value: T;
  children: ThTreeNode<T>[];
  addChild: (childOrVal: T | ThTreeNode<T>) => ThTreeNode<T>;
  bfs: () => T[];
  dfs: () => T[];
  render: () => string;
}

export function createTree<T>(value: T): ThTreeNode<T> {
  const node: ThTreeNode<T> = {
    value,
    children: [],
    addChild(childOrVal: T | ThTreeNode<T>): ThTreeNode<T> {
      const child =
        childOrVal && typeof childOrVal === "object" && "children" in childOrVal
          ? (childOrVal as ThTreeNode<T>)
          : createTree(childOrVal as T);
      node.children.push(child);
      return child;
    },
    bfs(): T[] {
      const out: T[] = [];
      const q = [node];
      while (q.length > 0) {
        const cur = q.shift()!;
        out.push(cur.value);
        for (const c of cur.children) q.push(c);
      }
      return out;
    },
    dfs(): T[] {
      const out: T[] = [];
      const visit = (n: typeof node) => {
        out.push(n.value);
        for (const c of n.children) visit(c);
      };
      visit(node);
      return out;
    },
    render(): string {
      const renderRec = (n: ThTreeNode<T>, prefix = "", isTail = true): string[] => {
        const lines = [`${prefix}${isTail ? "└── " : "├── "}${String(n.value)}`];
        const nextPrefix = `${prefix}${isTail ? "    " : "│   "}`;
        n.children.forEach((c, idx) => {
          lines.push(...renderRec(c, nextPrefix, idx === n.children.length - 1));
        });
        return lines;
      };
      return renderRec(node).join("\n");
    }
  };
  return node;
}

export function createGraph(directed = false) {
  const adj = new Map<string, Array<{ to: string; weight: number }>>();
  const ensure = (n: string) => {
    if (!adj.has(n)) adj.set(n, []);
  };
  return {
    addEdge(u: string, v: string, weight = 1) {
      ensure(u);
      ensure(v);
      adj.get(u)!.push({ to: v, weight });
      if (!directed) adj.get(v)!.push({ to: u, weight });
    },
    neighbors: (u: string) => (adj.get(u) ?? []).map((e) => e.to),
    bfs(start: string): string[] {
      if (!adj.has(start)) return [];
      const seen = new Set<string>([start]);
      const q = [start];
      const out: string[] = [];
      while (q.length > 0) {
        const cur = q.shift()!;
        out.push(cur);
        for (const edge of adj.get(cur) ?? []) {
          if (!seen.has(edge.to)) {
            seen.add(edge.to);
            q.push(edge.to);
          }
        }
      }
      return out;
    },
    shortestPath(start: string, end: string): string[] | null {
      if (!adj.has(start) || !adj.has(end)) return null;
      const prev = new Map<string, string | null>([[start, null]]);
      const q = [start];
      while (q.length > 0) {
        const cur = q.shift()!;
        if (cur === end) {
          const pathOut: string[] = [];
          let step: string | null = end;
          while (step !== null) {
            pathOut.unshift(step);
            step = prev.get(step) ?? null;
          }
          return pathOut;
        }
        for (const edge of adj.get(cur) ?? []) {
          if (!prev.has(edge.to)) {
            prev.set(edge.to, cur);
            q.push(edge.to);
          }
        }
      }
      return null;
    },
    render(): string {
      const lines: string[] = [];
      const arrow = directed ? "──▶" : "───";
      for (const [node, edges] of adj.entries()) {
        if (edges.length === 0) {
          lines.push(`[${node}]`);
        } else {
          const targets = edges.map((e) => `${arrow} ${e.to}`).join(", ");
          lines.push(`[${node}] ${targets}`);
        }
      }
      return lines.join("\n");
    }
  };
}

export interface TableOptions {
  offset?: number;
  limit?: number;
  columns?: string[];
  maxCellWidth?: number;
}

/**
 * Formats an array of objects or values as a clean, bounded terminal table.
 * Supports `offset` (e.g., jumping to row 255) and `limit` so huge datasets never flood stdout.
 */
export function formatTable(
  rows: unknown[],
  opts: TableOptions = {},
  logFn: (line: string) => void = console.log
): string {
  if (!Array.isArray(rows) || rows.length === 0) {
    const empty = "(empty table: 0 rows)";
    logFn(empty);
    return empty;
  }
  const offset = Math.max(0, Math.floor(opts.offset ?? 0));
  const limit = Math.max(1, Math.floor(opts.limit ?? 10));
  const maxW = Math.max(8, Math.floor(opts.maxCellWidth ?? 28));
  const slice = rows.slice(offset, offset + limit);

  if (slice.length === 0) {
    const msg = `(no rows in range ${offset + 1}..${offset + limit}; total rows: ${rows.length})`;
    logFn(msg);
    return msg;
  }

  const normalized = slice.map((r, i) => {
    const base =
      r && typeof r === "object" && !Array.isArray(r)
        ? (r as Record<string, unknown>)
        : { value: r };
    return { "#": offset + i + 1, ...base };
  });

  const cols =
    opts.columns && opts.columns.length > 0
      ? ["#", ...opts.columns.filter((c) => c !== "#")]
      : Array.from(
          normalized.reduce((set, row) => {
            for (const k of Object.keys(row)) set.add(k);
            return set;
          }, new Set<string>())
        );

  const cellStr = (v: unknown): string => {
    if (v === null || v === undefined) return "none";
    const s = typeof v === "object" ? JSON.stringify(v) : String(v);
    return s.length > maxW ? `${s.slice(0, maxW - 1)}…` : s;
  };

  const widths = cols.map((c) =>
    Math.max(c.length, ...normalized.map((r) => cellStr((r as Record<string, unknown>)[c]).length))
  );
  const sep = (l: string, m: string, r: string) =>
    `${l}${widths.map((w) => "─".repeat(w + 2)).join(m)}${r}`;
  const fmtRow = (vals: string[]) =>
    `│ ${vals.map((v, i) => v.padEnd(widths[i])).join(" │ ")} │`;

  const lines = [
    sep("┌", "┬", "┐"),
    fmtRow(cols),
    sep("├", "┼", "┤"),
    ...normalized.map((r) =>
      fmtRow(cols.map((c) => cellStr((r as Record<string, unknown>)[c])))
    ),
    sep("└", "┴", "┘")
  ];
  const remaining = rows.length - (offset + slice.length);
  if (offset > 0 || remaining > 0) {
    lines.push(
      `Showing rows ${offset + 1}–${offset + slice.length} of ${rows.length}`
    );
  }
  const out = lines.join("\n");
  logFn(out);
  return out;
}

/**
 * Bounded recursion/execution tracer. Logs only the first `maxSteps` steps
 * when `enabled` (e.g. `th debug`) so billion-iteration loops never flood stdout.
 */
export function createTracer(
  enabled: boolean,
  maxSteps = 15,
  logFn: (line: string) => void = console.log
) {
  let count = 0;
  let skippedNotified = false;
  return (label: string, ...args: unknown[]) => {
    count++;
    if (!enabled) return;
    if (count <= maxSteps) {
      const formatted = args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(", ");
      logFn(`  ↳ [${count}] ${label}(${formatted})`);
    } else if (!skippedNotified) {
      skippedNotified = true;
      logFn(`  ... (trace capped at ${maxSteps} steps to keep terminal fast)`);
    }
  };
}

/**
 * Memoizes any deterministic `.th` function so exponential recursion runs in O(n).
 */
export function memo<T extends (...args: any[]) => any>(fn: T): T {
  const cache = new Map<string, ReturnType<T>>();
  return ((...args: Parameters<T>): ReturnType<T> => {
    const key = JSON.stringify(args);
    if (cache.has(key)) return cache.get(key)!;
    const val = fn(...args);
    if (cache.size < 10_000) cache.set(key, val);
    return val;
  }) as T;
}

export function stop(message = "Stopped"): never {
  throw new Error(message);
}

export function time<T>(
  label: string,
  fn: () => T,
  logFn: (line: string) => void = console.log
): T {
  const t0 = performance.now();
  const res = fn();
  logFn(`⏱️ ${label} took ${(performance.now() - t0).toFixed(2)}ms`);
  return res;
}

/**
 * Reactive cell: triggers `onChange(newVal, oldVal)` whenever `.set(val)` updates it.
 * Example: `bal = watch(10, (v) => { if (v < 5) alertLow(v) })`
 */
export function createWatch<T>(
  initialValue: T,
  onChange: (newVal: T, oldVal: T) => void
) {
  let current = initialValue;
  return {
    get: () => current,
    get value() {
      return current;
    },
    set(next: T): T {
      const prev = current;
      current = next;
      if (next !== prev) onChange(next, prev);
      return current;
    }
  };
}

/**
 * Balanced Search Tree (B-Tree) with visual ASCII rendering (`render()`).
 */
export function createBTree(minDegree = 2) {
  const t = Math.max(2, Math.floor(minDegree));
  interface BNode {
    keys: number[];
    children: BNode[];
    leaf: boolean;
  }
  let root: BNode = { keys: [], children: [], leaf: true };

  function splitChild(parent: BNode, i: number) {
    const y = parent.children[i];
    const z: BNode = { keys: y.keys.splice(t), children: [], leaf: y.leaf };
    const mid = y.keys.pop()!;
    if (!y.leaf) z.children = y.children.splice(t);
    parent.children.splice(i + 1, 0, z);
    parent.keys.splice(i, 0, mid);
  }

  function insertNonFull(node: BNode, k: number) {
    let i = node.keys.length - 1;
    if (node.leaf) {
      while (i >= 0 && k < node.keys[i]) i--;
      node.keys.splice(i + 1, 0, k);
    } else {
      while (i >= 0 && k < node.keys[i]) i--;
      i++;
      if (node.children[i].keys.length === 2 * t - 1) {
        splitChild(node, i);
        if (k > node.keys[i]) i++;
      }
      insertNonFull(node.children[i], k);
    }
  }

  function searchNode(node: BNode, k: number): boolean {
    let i = 0;
    while (i < node.keys.length && k > node.keys[i]) i++;
    if (i < node.keys.length && node.keys[i] === k) return true;
    return node.leaf ? false : searchNode(node.children[i], k);
  }

  function collectInOrder(node: BNode, out: number[]) {
    for (let i = 0; i < node.keys.length; i++) {
      if (!node.leaf) collectInOrder(node.children[i], out);
      out.push(node.keys[i]);
    }
    if (!node.leaf) collectInOrder(node.children[node.keys.length], out);
  }

  function renderNode(node: BNode, prefix = "", isTail = true): string[] {
    const lines = [`${prefix}${isTail ? "└── " : "├── "}[${node.keys.join(" | ")}]`];
    const nextPrefix = `${prefix}${isTail ? "    " : "│   "}`;
    node.children.forEach((c, idx) => {
      lines.push(...renderNode(c, nextPrefix, idx === node.children.length - 1));
    });
    return lines;
  }

  return {
    insert(k: number) {
      if (root.keys.length === 2 * t - 1) {
        const s: BNode = { keys: [], children: [root], leaf: false };
        root = s;
        splitChild(s, 0);
      }
      insertNonFull(root, k);
    },
    search: (k: number) => searchNode(root, k),
    inOrder: () => {
      const out: number[] = [];
      collectInOrder(root, out);
      return out;
    },
    render: () => renderNode(root).join("\n")
  };
}

/**
 * Runs independent tasks concurrently and returns their results in order.
 */
export async function runParallel<T extends readonly (() => unknown)[]>(
  tasks: T
): Promise<unknown[]> {
  return Promise.all(tasks.map((fn) => Promise.resolve().then(fn)));
}

/**
 * Inspects model weights with optional human-readable labels, flags dead/prunable
 * weights (|w| < deadThreshold), and ranks the most influential weights.
 */
export function inspectWeights(
  weights: number[],
  labels: string[] = [],
  deadThreshold = 0.01
) {
  if (!Array.isArray(weights) || weights.length === 0) {
    throw new TypeError("inspectWeights() expects a non-empty number array.");
  }
  const deadIndices: number[] = [];
  let sumSq = 0;
  const entries = weights.map((w, i) => {
    const abs = Math.abs(w);
    sumSq += w * w;
    if (abs < deadThreshold) deadIndices.push(i);
    return {
      index: i,
      label: labels[i] ?? `w[${i}]`,
      weight: w,
      abs,
      status: abs < deadThreshold ? "DEAD (prunable)" : "ACTIVE"
    };
  });
  const topInfluential = [...entries].sort((a, b) => b.abs - a.abs).slice(0, 5);
  return {
    total: weights.length,
    activeCount: weights.length - deadIndices.length,
    deadCount: deadIndices.length,
    sparsityPct: Number(((deadIndices.length / weights.length) * 100).toFixed(1)),
    l2Norm: Number(Math.sqrt(sumSq).toFixed(4)),
    deadIndices,
    topInfluential
  };
}

/**
 * Memory-safe visual pointer (`p -> target`) wrapper with `.value` / `.deref()`.
 */
export function createPointer<T>(getter: () => T, targetName: string) {
  return {
    target: targetName,
    deref: () => getter(),
    get value() {
      return getter();
    },
    toString: () => `-> ${targetName}`
  };
}

/**
 * Clean switch-free pattern matcher:
 * `when(status, [[200, "ok"], [404, "missing"]], "error")`
 * Supports predicate functions or exact values.
 */
export function whenMatch<T, R>(
  value: T,
  cases: Array<[T | ((v: T) => boolean), R | ((v: T) => R)]>,
  fallback?: R | ((v: T) => R)
): R | undefined {
  for (const [pattern, out] of cases) {
    const matched =
      typeof pattern === "function" ? (pattern as (v: T) => boolean)(value) : value === pattern;
    if (matched) {
      return typeof out === "function" ? (out as (v: T) => R)(value) : out;
    }
  }
  return typeof fallback === "function" ? (fallback as (v: T) => R)(value) : fallback;
}

/**
 * Injection-safe parameterized SQL query builder (`db.query(sql, params)`).
 * Rejects unsafe string-interpolated queries that omit `?` placeholders when params exist.
 */
export function createDbRuntime() {
  return {
    query(sqlText: string, params: unknown[] = []) {
      if (typeof sqlText !== "string" || !sqlText.trim()) {
        throw new TypeError("db.query(sql, params) requires a non-empty SQL string.");
      }
      if (/\$\{[^}]+\}/.test(sqlText)) {
        throw new Error(
          "SecurityError [SQL_INJECTION]: Use `?` placeholders + params array instead of `${...}` interpolation."
        );
      }
      const placeholderCount = (sqlText.match(/\?/g) ?? []).length;
      if (params.length !== placeholderCount) {
        throw new Error(
          `Parameter count mismatch in db.query(): expected ${placeholderCount} params for '?', got ${params.length}.`
        );
      }
      return {
        sql: sqlText.trim(),
        params: [...params],
        parameterized: true
      };
    }
  };
}

/**
 * XSS-safe native .th UI & Tailwind Web Component helpers (`ui.page`, `ui.card`, `ui.button`).
 */
export function createUiRuntime() {
  const escapeHtml = (input: unknown): string =>
    String(input ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  return {
    escape: escapeHtml,
    card(title: string, body: string, className = "rounded-xl border border-zinc-800 bg-zinc-950 p-6 text-zinc-100") {
      return `<section class="${escapeHtml(className)}"><h2 class="text-lg font-semibold">${escapeHtml(title)}</h2><p class="mt-2 text-sm text-zinc-400">${escapeHtml(body)}</p></section>`;
    },
    button(label: string, className = "rounded-md bg-cyan-400 px-4 py-2 text-sm font-semibold text-zinc-950") {
      return `<button type="button" class="${escapeHtml(className)}">${escapeHtml(label)}</button>`;
    },
    page(title: string, contentHtml: string, bodyClass = "min-h-screen bg-zinc-950 text-zinc-100 p-8") {
      return `<!doctype html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${escapeHtml(title)}</title><script src="https://cdn.tailwindcss.com"></script></head><body class="${escapeHtml(bodyClass)}">${contentHtml}</body></html>`;
    }
  };
}
