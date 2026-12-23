# Verified Contracts & Native C++ Interop (No `--unproved`)

Instead of porting millions of lines of C++ with `--unproved` (turning off safety & proofs), TypeHuman (`.th`) lets you:
1. **Keep existing C++20 & Rust libraries** via `cpp.import(...)` and `rust.call(...)`.
2. **Enforce live `requires()` / `ensures()` contracts** with zero `--unproved` escape hatch.
3. **Require human Ed25519 sign-off** (`th sign` / `th explain`) so `AI_UNVERIFIED` code is flagged before merge.

## Run End-to-End

```bash
th examples/rattle-contracts/main.th
th test examples/rattle-contracts/main.th
th explain examples/rattle-contracts/main.th
```
