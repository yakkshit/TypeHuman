# TypeHuman (`.th`)

**A deterministic, high-level polyglot orchestration language built on top of TypeScript — designed as a safe, predictable bridge between Human intent, AI generation, and OS execution.**

> **Project Charter & AI Verification Spec:** Read [doc.md](./doc.md) before contributing or using an AI agent on this repository.

> [!WARNING]
> **TypeHuman is in early beta (`v0.6.7`) and will evolve rapidly, with no backward-compatibility guarantee before `1.0`.** Some polyglot adapters and sandbox edge cases are still being hardened, and cryptography/provenance implementations are not yet third-party audited. **Do not use TypeHuman in mission-critical production systems yet** — try it in local tools, prototypes, benchmarks, and non-critical workflows, and report any bugs in [Issues](https://github.com/yakkshit/TypeHuman/issues).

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

### macOS `.dmg` Installers (CLI + VS Code / Cursor)

Download `TypeHuman-macos-arm64.dmg` (CLI) or `TypeHuman-VSCode-macos.dmg` (VS Code & Cursor extension) from [GitHub Releases](https://github.com/yakkshit/TypeHuman/releases/latest).

Because these community `.pkg`/`.dmg` builds are unsigned, **macOS Sequoia** may show `"Install TypeHuman.pkg" Not Opened`:
1. Click **Done** on the popup.
2. Open **System Settings → Privacy & Security → Security** and click **Open Anyway** next to the `.pkg`.
3. Follow the guided installer (**Continue → Read Me → Accept License → Install**).

*(Or run `xattr -dr com.apple.quarantine ~/Downloads/TypeHuman-macos-arm64.dmg` before opening, or use `npm install -g typehuman` for zero Gatekeeper warnings.)*

### Updating TypeHuman (1 Command)

```bash
# Update to the latest feature release
th update

# Update only to the latest security & bug-fix patch (same minor version)
th update --security
```

### Publishing a `.th` Package

TypeHuman packages can be distributed and consumed in three ways today:

1. **Publish to npm (recommended for JS/TS & Next.js consumers):**
   Compile your `.th` module to TypeScript or TSX, then publish it as a standard npm package:
   ```bash
   # Compile your .th entry file to TypeScript (or --target=tsx for React)
   th build mypkg.th --target=ts

   # Publish to npm (include the generated .th.ts/.js + .th source)
   npm publish --access public
   ```
   Consumers can then `npm install your-pkg` and import the compiled helpers directly.

2. **Share `.th` modules directly via `th.json` + `use`:**
   Initialize a manifest with `th init` (`th.json`), expose your `.th` entry file in a Git repository or npm tarball, and import it in another `.th` file with `use`:
   ```th
   use { calcTotal } from "./mypkg.th"
   ```

3. **Python / Polyglot consumers:**
   Include your `.th` source alongside a `pyproject.toml` or `requirements.txt` (`th run` / `py.import()` automatically manages `.th` Python dependencies).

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
