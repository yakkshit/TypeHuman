# `typehuman`

[![npm](https://img.shields.io/npm/v/typehuman)](https://www.npmjs.com/package/typehuman)
[![PyPI](https://img.shields.io/pypi/v/typehuman)](https://pypi.org/project/typehuman/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/yakkshit/TypeHuman/blob/main/LICENSE)

The core compiler, AST-hash provenance signer, Knowledge Graph generator, and polyglot runner for **TypeHuman (`.th`)**.

- **Docs & Playground:** https://typehuman.cedzlabs.com
- **GitHub:** https://github.com/yakkshit/TypeHuman
- **Python (`pip`):** https://pypi.org/project/typehuman/

## Install & Run

```bash
# Run directly with npx
npx typehuman examples/hello.th

# Or install globally
npm install -g typehuman
th hello.th
```

## Core Commands

- `th <file.th>` — Compile and run a `.th` file
- `th test <file.th>` — Run built-in `test "..." { assert(...) }` blocks
- `th check <file.th>` — Validate syntax rules & AST hash (`--json` supported)
- `th debug <file.th>` — Run with Time & Space (heap delta) trace
- `th graph <file.th>` — Emit deterministic Knowledge Graph JSON
- `th adapters` — List installed polyglot adapters (`py`, `rust`, `go`, `zig`, `c`, `cpp`, `php`, `r`, `csharp`)
- `th pkg init <name>` / `th pkg check [dir]` — Scaffold and validate a `.th` package (`th.json`, `index.th`, `test.th`)
- `th add <dir>` / `th pkgs` / `th remove <pkg>` — Install/list/remove `.th` packages in `.typehuman/pkgs/` (zero `postinstall`, duplicate-guarded)
- `th skill init` — Install compact `< 4 KB` `O(1)`-context AI `SKILL.md` into `.agents/skills/typehuman/`
- `th keygen` / `th sign` / `th verify` — Passphrase-encrypted Ed25519 human provenance

Developed by **CedzLabs** · Maintained by **Yakkshit** · MIT License.
