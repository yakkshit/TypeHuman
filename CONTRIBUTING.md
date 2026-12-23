# Contributing to TypeHuman (`.th`)

You don't need to read the entire language spec to contribute. Pick a path below and ship in 5 minutes.

## 1. Quick Local Setup

```bash
git clone https://github.com/yakkshit/TypeHuman.git
cd TypeHuman
bun install
bun run build && bun test
```

## 2. Add a Language Adapter (in ~20 Lines)

Want to add **Zig**, **Ruby**, **Lua**, **Java**, or **Elixir**?

1. Open [`packages/thc/src/adapters.ts`](packages/thc/src/adapters.ts).
2. Add a runner function and register it with `registerAdapter(...)`:
   ```ts
   registerAdapter({
     name: "zig",
     description: "Native Zig adapter (zig run)",
     run: (code, _input, ctx) => runZig(code, ctx.cacheRoot)
   });
   ```
3. Add a unit test in [`packages/thc/test/checker.test.ts`](packages/thc/test/checker.test.ts) and run `bun test`.
4. Open a PR to `main` (every PR runs `pr-merge-gate` CI automatically).

## 3. Add a Production Demo

1. Create `examples/<demo-name>/main.th` and `examples/<demo-name>/README.md`.
2. Run it end-to-end:
   ```bash
   bun run compile
   ./bin/th examples/<demo-name>/main.th
   ./bin/th check examples/<demo-name>/main.th
   ```

## 4. Governance: AI Multiplies Maintainers, Never Replaces Them

- **AI Assists:** Triage issues, draft tests, suggest patches, and scan for bugs.
- **Humans Own:** Merge decisions, security accountability, roadmap calls, and final judgment.
- That matches TypeHuman’s core design: **AI stays a tool, never the owner.**

We are actively inviting **1–2 early human co-maintainers** to own:
- **Polyglot Adapters & Packaging** (`packages/thc/src/adapters.ts`, `th.lock.json`)
- **Security Sandbox & Audits** (`allow { fs, net, exec }`, Ed25519 provenance, `@typehuman/honeypot`)
- **Independent Deployments & Docs** (Docker/Vercel/GitHub Pages, `docs/`)

Comment on any `good first issue` or open a PR to join!

## Pull Request Checklist

- [ ] `bun run build` passes
- [ ] `bun test` passes (zero skipped/failing tests)
- [ ] Added tests for any compiler, adapter, or sandbox change
- [ ] Follows the [Code of Conduct](./CODE_OF_CONDUCT.md)
