# Changelog

All notable changes, new features, bug fixes, and documentation links for **TypeHuman (`.th`)**.

---

## [v0.6.13] — 2026-12-25

### Fixed
- **Windows Start Menu & Desktop App Shortcuts (`scripts/typehuman-installer.iss`)**:
  - Added `[Icons]` and `[Tasks]` to `TypeHuman-Setup-x64.exe` so **TypeHuman Studio IDE**, **TypeHuman REPL**, and **Uninstall TypeHuman** appear in Windows Start Menu / Applications (and optional Desktop shortcut) with the TypeHuman icon.

### Links
- [Release `v0.6.13`](https://github.com/yakkshit/TypeHuman/releases/tag/v0.6.13)
- [Full Diff (`v0.6.12..v0.6.13`)](https://github.com/yakkshit/TypeHuman/compare/v0.6.12...v0.6.13)

---

## [v0.6.12] — 2026-12-25

### What's New & Fixed
- **Guided Windows Installer (`TypeHuman-Setup-x64.exe`, `#39`)**:
  - Built an Inno Setup Windows installer (`scripts/typehuman-installer.iss`) with MIT License acceptance, `%LOCALAPPDATA%\Programs\TypeHuman\bin` installation, automatic User `PATH` setup, and uninstaller.
- **Custom TypeHuman Icon & PE Metadata (`#39`)**:
  - Generated `scripts/typehuman.ico` from `packages/vscode-typehuman/icon.png` and embedded it + `CedzLabs` metadata into both `th-windows-x64.exe` and `TypeHuman-Setup-x64.exe` (replacing the default Bun logo).
- **Website Download Cards**: Updated `docs/src/app/page.tsx` and `docs/src/components/InstallTabs.tsx` to feature `TypeHuman-Setup-x64.exe`.

### Links
- [Release `v0.6.12`](https://github.com/yakkshit/TypeHuman/releases/tag/v0.6.12)
- [Full Diff (`v0.6.11..v0.6.12`)](https://github.com/yakkshit/TypeHuman/compare/v0.6.11...v0.6.12)

---

## [v0.6.11] — 2026-12-24

### What's New
- **Native Windows `.exe` Compiler Binary (`th-windows-x64.exe`, `#38`)**:
  - Added `windows-latest` (`th-windows-x64.exe`) standalone binary compilation, SHA-256 checksum, and build provenance attestation to `.github/workflows/release.yml`.
  - Updated the Windows install cards and tabs on `typehuman.cedzlabs.com` with direct `th-windows-x64.exe` download links and PowerShell install instructions.

### Links
- [Release `v0.6.11`](https://github.com/yakkshit/TypeHuman/releases/tag/v0.6.11)
- [Full Diff (`v0.6.10..v0.6.11`)](https://github.com/yakkshit/TypeHuman/compare/v0.6.10...v0.6.11)

---

## [v0.6.10] — 2026-12-24

### Fixed (Space & Time Compilation Efficiency across All Languages, `#36`)
- **Zero Dead Source Clutter (`Rust`, `Go`, `Zig`, `C`, `C++`, `C-FFI`)**: Removed temporary `.rs`, `.go`, `.zig`, `.c`, `.cpp` source files immediately after compilation (`finally { fs.rmSync(srcPath) }`), cutting `.th-cache` disk usage in half and doubling binary cache capacity.
- **Bounded `.th-cache/c-ffi` & `.th-cache/dotnet`**: Added `pruneCacheDir()` to `tryCallCNativeFfi` and `runDotnet` so compiled shared libraries and `.csx` scripts no longer leak disk space.
- **`O(1)` Zig Cache Hits**: Moved `pruneCacheDir()` inside the cache-miss branch in `runZig` (avoiding `O(N log N)` `readdirSync`/`statSync`/`sort` on every cached call).
- **Avoid Redundant `.csx` Disk Writes**: `runDotnet` now skips `fs.writeFileSync` when the SHA-256 cached `.csx` already exists.
- **Recursive Cache Pruning**: Updated `pruneCacheDir()` with `recursive: true` so macOS `.dSYM` / compiler subdirectories are cleanly removed.

### Links
- [Release `v0.6.10`](https://github.com/yakkshit/TypeHuman/releases/tag/v0.6.10)
- [Full Diff (`v0.6.9..v0.6.10`)](https://github.com/yakkshit/TypeHuman/compare/v0.6.9...v0.6.10)

---

## [v0.6.9] — 2026-12-24

### What's New
- **VS Code / Cursor Extension (`.vsix`) `.thx` & Feature Upgrade (`#34`)**:
  - Full `.thx` JSX tag/attribute/expression syntax highlighting in `typehuman.tmLanguage.json`.
  - Added `TypeHuman: Build .th / .thx File`, `TypeHuman: Check Package`, and `TypeHuman: Install AI Skill` commands + `.thx` Run button.
  - Added IntelliSense snippets & badges for `zig.run`, `c.call`, `ui.page`, `requires`, `needs`, `parallel`, `memo`, `BTree`, `->`, and `|>`.
- **CLI & Build Enhancements (`#35`)**:
  - Added `th releases [version]` (and `th changelog`) backed by bundled `CHANGELOG.md`.
  - Added `--out-dir=<dir>` and `--out-file=<path>` to `th build` to keep compiled `.tsx`/`.ts` separate from `.thx`/`.th` sources.
  - `--target=nextjs-api` now emits `route.ts` directly for Next.js App Router.

### Fixed
- Fixed `.thx` shorthand execution (`th <file.thx>`), Studio IDE `.thx` file discovery/export, `compileToTsxComponent("*.thx")` component naming, and `.thx` import resolution in `preprocessor.ts` (`#35`).

### Links
- [Release `v0.6.9`](https://github.com/yakkshit/TypeHuman/releases/tag/v0.6.9)
- [Packages & AI Skills Docs](https://typehuman.cedzlabs.com/doc/Packages-and-AI-Skills)
- [Full Diff (`v0.6.8..v0.6.9`)](https://github.com/yakkshit/TypeHuman/compare/v0.6.8...v0.6.9)

---

## [v0.6.8] — 2026-12-24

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
- [Full Diff (`v0.6.7..v0.6.8`)](https://github.com/yakkshit/TypeHuman/compare/v0.6.7...v0.6.8)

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
