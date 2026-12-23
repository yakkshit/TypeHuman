# Security Policy & Audit Guide

Security and cryptographic provenance are core pillars of TypeHuman (`.th`).

## Capability Sandbox (`allow { ... }`)

Every `.th` program runs inside a capability-gated sandbox:
- `fs`: `false` by default; pass `true` or an allowlist path/glob (e.g. `fs: "./"`).
- `net`: `false` by default; required for `rest.get()` and `api.serve()`.
- `exec`: `false` by default; required for polyglot bridges (`py.run`, `rust.run`, `go.run`, `c.run`, `cpp.run`, etc.).

## Running the Security & Test Audit Locally

```bash
bun run build
bun test
bun pm untrusted
bun run th check examples/hello.th
```

## Independent Deployments

- **Standalone Binary**: `bun run compile` → `./bin/th <file.th>`
- **TypeScript / Next.js / Node**: `th build <file.th> --target=ts`
- **Signed Provenance**: `th keygen` → `th sign <file.th>` → `th verify <file.th>`

## Reporting a Vulnerability

If you discover a security vulnerability (especially around `allow { ... }` capability sandboxing, FFI/IPC boundaries, or `th sign` provenance verification), please **do not** open a public issue with exploit details.

Instead, report it privately via GitHub Security Advisories on `https://github.com/yakkshit/TypeHuman/security/advisories`.
