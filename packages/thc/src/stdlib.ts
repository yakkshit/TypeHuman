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
        ["-fsSL", "-A", "TypeHuman/0.6.6", url],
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
    }
  };
}
