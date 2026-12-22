# Contributing to TypeHuman (`.th`)

Thank you for helping build TypeHuman!

## Before You Start

1. Read [doc.md](./doc.md) — especially **Section 5 (Verification Checklist)**.
2. Keep the language **simple for humans** and **deterministic for compilers**. Never introduce legacy JS/PHP traps (`var`/`let`/`const` splits, `==` vs `===`, silent type coercion).

## Development Setup

```bash
git clone https://github.com/yakkshit/TypeHuman.git
cd TypeHuman
bun install
bun test
```

## Pull Request Rules

- Every PR should include tests for any compiler or CLI changes.
- Verify that `bun run build` and `bun test` pass locally.
- Follow the [Code of Conduct](./CODE_OF_CONDUCT.md).
