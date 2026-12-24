# Changelog

All notable changes, new features, bug fixes, and documentation links for **TypeHuman (`.th`)**.

---

## [v0.6.8] — Unreleased (on `main`)

### What's New
- **`.thx` Components & Next.js / React Targets**:
  - Added `.thx` (TypeHuman + JSX) compilation to React `.tsx` (`th build HeroCard.thx`).
  - Added `--target=nextjs-api` for App Router `GET`/`POST` route handlers (`th build api.th --target=nextjs-api`).
  - Added `--target=react` and XSS-safe Tailwind `ui.*` helpers (`ui.page`, `ui.card`).
- **Native `.typehuman/pkgs/` Package Manager & Author Tooling**:
  - Added `th pkg init <name>` (scaffolds `th.json`, `index.th`, `test.th` with `"license": "MIT"` and `allow { fs: false, net: false, exec: false }`) and `th pkg check [dir]`.
  - Added `th add <dir>`, `th pkgs [--json]`, and `th remove <pkg>` with zero `postinstall` scripts, `th.lock.json` capability auditing, `DuplicatePackageError`, and `DuplicateFunctionError` guards.
- **`O(1)` AI Agent Skill (`th skill init`)**:
  - Added `th skill init` to install a compact `< 4 KB` `SKILL.md` into `.agents/skills/typehuman/SKILL.md` (also hosted at `https://typehuman.cedzlabs.com/skill.md`).
- **Runtime & Performance**:
  - `O(1)` closed-form `∑(a..b)` range optimization and function-scoped JIT VM execution.
  - In-process `bun:ffi` fast path for numeric `c.call()`.
- **Documentation**:
  - Added `/doc/Packages-and-AI-Skills`, updated `/doc/Updates-and-CLI`, `/llms.txt`, `README.md`, and `packages/thc/README.md`.

### Fixed
- Fixed `th skill init` path resolution when workspace directories contain spaces (`fileURLToPath(import.meta.url)`).
- Fixed `th pkg check` diagnostic handling and `bun.lock` CI sync.

### Links
- [Packages & AI Skills Docs](https://typehuman.cedzlabs.com/doc/Packages-and-AI-Skills)
- [AI Agent Skill (`skill.md`)](https://typehuman.cedzlabs.com/skill.md)
- [Benchmarks](https://typehuman.cedzlabs.com/benchmarks)
- [Full Diff (`v0.6.7..main`)](https://github.com/yakkshit/TypeHuman/compare/v0.6.7...main)

---

## [v0.6.7] — 2026-12-23

### What's New
- **TH DUNGEON (`/play`)**: Rebuilt `/play` as a 15-room retro puzzle-survival RPG with in-viewport terminal modals, keyboard controls, Drift Meter, Codex, zone biomes, and real `.th` interpreter feedback.
- **1B-Scale & AI-Era Benchmarks (`/benchmarks`)**: Added animated scroll benchmark charts, 4-stage compiler architecture diagram, and comparisons for TinyMuskBot, Tiny LLM, Data Science, and Web+MCP with Time & Space complexities.
- **IDE & Wiki Docs**: Added 3-pane `/ide`, live GitHub Wiki doc sync (`/doc/[slug]`), `coverage.json`, and 12+ new doc pages.

### Fixed
- Made semicolons optional in TH Dungeon and fixed IDE parser/plugin capability deduplication.

### Links
- [Benchmarks](https://typehuman.cedzlabs.com/benchmarks)
- [TH Dungeon (`/play`)](https://typehuman.cedzlabs.com/play)
- [Full Diff (`v0.6.6..v0.6.7`)](https://github.com/yakkshit/TypeHuman/compare/v0.6.6...v0.6.7)

---

## [v0.6.6] — 2026-12-22

### What's New
- **Self-Update & Version Management**: Added `th update` and `th update --security` for single-command CLI upgrades.
- **Polyglot & Data Structures**: Added Zig adapter (`zig.run`, `zig.call`, `zig.import`), visual safe pointers (`p -> target`), pipe operator (`|>`), `unless`, `when()`, injection-safe `db.query()`, `Tree`, `Graph`, `BTree`, `Queue`, and `List`.

### Fixed
- Fixed `th update` version reporting and CLI binary resolution.

### Links
- [Release `v0.6.6`](https://github.com/yakkshit/TypeHuman/releases/tag/v0.6.6)
- [Documentation](https://typehuman.cedzlabs.com/doc)
