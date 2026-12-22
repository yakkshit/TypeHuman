# TypeHuman (`.th`) for VS Code, Cursor & Antigravity

**Developed by [CedzLabs](https://typehuman.cedzlabs.com) · Maintained by [Yakkshit](https://yakkshit.com).**

Official language support for **TypeHuman (`.th`)** — a deterministic, human-first orchestration language combining common-sense syntax, exact base-10 decimal math, capability-based OS sandboxing (`allow { ... }`), conflict-free polyglot bridges (`py.run`, `rust.run`, `go.run`, `php.run`), and cryptographic human provenance (`th sign`).

---

## Features

- **One-Click Run (`▶`):** Click the Play button in the editor title bar (or run **TypeHuman: Run Current `.th` File**) to execute `.th` files in the integrated terminal. Uses `th` if installed, or automatically falls back to `npx --yes typehuman`.
- **Syntax Highlighting:** Full highlighting for `.th` keywords (`allow`, `fn`, `test`, `use`, `from`, `return`, `none`), types (`int`, `float`, `decimal`, `str`, `bool`, `List`, `Queue`), comments, and Unicode math symbols.
- **Complexity-Aware Autocomplete:** Time & Space complexity hints (`O(1)`, `O(n)`, `O(d)`) for `dec`, `∑`, `∫`, `∂`, `√`, `dot`, `py.run`, `rust.run`, `os.readText`, and `trap.*`.
- **Math Symbol Snippets:** Type `sigma` → `∑`, `integral` → `∫`, `deriv` → `∂`, `sqrt` → `√`, `pi` → `π`.
- **Real-Time Diagnostics:** Live `th check` diagnostics on open and save, plus **TypeHuman: Explain & Check `.th` File** and **TypeHuman: Open TypeHuman Studio IDE**.

---

## Quick Start

Install the TypeHuman CLI (optional — the extension also auto-falls back to `npx`):

```bash
npm install -g typehuman
# or
pip install typehuman
```

Create `hello.th`:

```th
allow { fs: false, net: false }

fn area(r: float) -> float {
  return π * r * r
}

print("Area:", area(3))
```

Click **▶** in the top-right corner of the editor to run it.

---

## Links

- **Website & Docs:** https://typehuman.cedzlabs.com
- **Source Code:** https://github.com/yakkshit/TypeHuman
- **Maintainer:** https://yakkshit.com
- **Sponsor Open Source:** https://www.cedzlabs.com/open-source
