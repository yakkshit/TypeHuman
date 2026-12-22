# TypeHuman (`.th`)

**A deterministic, high-level polyglot orchestration language built on top of TypeScript — designed as a safe, predictable bridge between Human intent, AI generation, and OS execution.**

> **Project Charter & AI Verification Spec:** Read [doc.md](./doc.md) before contributing or using an AI agent on this repository.

---

## Why TypeHuman?

- **Minimal, common-sense syntax:** No `var`/`let`/`const` confusion, no `==` vs `===`, no `null` vs `undefined`, no silent type coercion.
- **Proper math by default:** Exact `decimal` math for everyday logic; explicit `int`, `float`, and `tensor` primitives for systems and ML.
- **Polyglot without glue code:** One `.th` file orchestrates **Rust** (speed/OS), **Python** (ML via Apache Arrow), **Go** (services), and **TypeScript** (DX) through pluggable backend adapters.
- **Unforgeable human provenance:** `th sign` binds an external cryptographic key (Ed25519 / SSH / Passkey) to the normalized **AST hash**—so AI cannot forge a human signature, and any tamper immediately invalidates verification.
- **Capability-based OS security:** Sensitive file, network, and process access must be declared explicitly via `allow { ... }`.

---

## Repository Layout

```text
TypeHuman/
├── doc.md                 # Project Charter, Architecture & LLM Verification Checklist
├── packages/
│   └── thc/               # Phase 1 TypeHuman Compiler & CLI (`th`)
├── examples/
│   └── hello.th           # Minimal `.th` example
├── docs/                  # Next.js documentation site (GitHub Pages / Vercel ready)
├── .github/workflows/     # CI tests & automated docs deployment
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── SECURITY.md
└── LICENSE
```

---

## Quick Start (Phase 1 Skeleton)

```bash
# Install or run with npx / pip / Bun
npx typehuman examples/hello.th
pip install typehuman

# Or develop locally with Bun
bun install
bun run th --help
bun run th check examples/hello.th

# Verify everything and push to GitHub
bun run ship "your commit message"
```

## Documentation

The documentation site lives in [`docs/`](./docs) (Next.js App Router with static export for GitHub Pages).

```bash
cd docs
bun install
bun run dev
```

## License & Credits

Developed by **CedzLabs** · Maintained by **Yakkshit**.  
MIT — see [LICENSE](./LICENSE).
