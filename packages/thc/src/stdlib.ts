import http from "node:http";
import { CapabilityManifest } from "./preprocessor.js";
import { CapabilityError } from "./sandbox.js";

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
          const out = match.handler({ body, query });
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify(out));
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
