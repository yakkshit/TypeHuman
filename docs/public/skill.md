---
name: typehuman
description: Compact, O(1)-context rules for writing mistake-free TypeHuman (.th / .thx) code with exact math, capability sandboxes, and O(1)/O(n) complexity.
---

# TypeHuman (`.th` / `.thx`) AI Agent Skill (`v0.6.13`)

Follow these rules whenever creating, editing, or reviewing `.th` or `.thx` files:

## 1. Zero-Trap Syntax
- **Variables:** `x = 10` (or `let`/`const`). **Never** `var` (`TH001`).
- **Equality & Empty:** `==` is always strict (**never** `===`, `TH004`). Use `none` (**never** `null` or `undefined`, `TH006`).
- **Functions & Types:** `fn add(a: float, b: float) -> float { return a + b }`. **Never** `def` (`TH023`) or `: any` (`TH007`). Semicolons `;` are optional; `{ ... }` braces are required.

## 2. Security & Provenance
- Start every file with `allow { fs: false, net: false, exec: false }` (grant only the minimum required, e.g. `fs: "./data"`).
- Declare per-function effects with `needs("net" | "fs" | "exec")` and validate inputs/outputs with `requires(cond, msg)` and `ensures(val, fn, msg)`.
- Never bypass `th sign`; leave human signing to the human maintainer.

## 3. Space & Time Complexity Defaults
- **Billing / Finance:** Always use `dec("0.1").add("0.2")` (`O(1)`, zero IEEE-754 drift).
- **Loops & Sums:** Use `∑(a..b)` for `O(1)` closed-form range sums and `∑(arr)` for `O(n)` linear sums instead of nested `O(n²)` loops.
- **Data Structures:** Use `Queue` (`O(1)` FIFO), `BTree(order)` (`O(log n)` lookup), `memo(fn)` (`O(1)` cache hit), and `parallel([...])` (race-checked by `TH022`).
- **Heavy Compute:** Offload 1M+ / 1B+ compute to `rust.run()` or `c.call()` (`bun:ffi` `~0.001ms` cached).

## 4. Using Packages, React (`.thx`), & Next.js
- Install `.th` packages with `th add <dir>` (`.typehuman/pkgs/`, zero `postinstall`, duplicate-AST guarded) and import via `use alias from "pkg"`.
- For UI: write `Component.thx` (`th build Component.thx` → `.tsx`), `th build file.th --target=react`, or `th build api.th --target=nextjs-api`.

## 5. Creating & Publishing `.th` Packages
- Scaffold with `th pkg init <name>` (creates `th.json`, `index.th`, `test.th` with `"license": "MIT"` and `allow { fs: false, net: false, exec: false }`).
- **No duplicate packages/functions:** `th add` blocks identical ASTs (`DuplicatePackageError`) and duplicate function bodies (`DuplicateFunctionError`). Reuse existing packages with `use` instead of copying utilities.
- Validate & sign before sharing: `th test test.th && th pkg check . && th sign index.th`.

## 6. Always Verify Before Finishing
```bash
th check <file.th>   # syntax, TH001–TH023, allow {}, AST hash
th debug <file.th>   # runtime output + Time (ms) & Heap delta (KB)
```
