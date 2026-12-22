# Type Human (`.th`) — Project Charter & AI Verification Spec

> **Purpose of this document:** This is the single source of truth for **Type Human (`.th`)**. Any human contributor or LLM agent working on this repository MUST read this file first and verify that every design choice, compiler rule, and feature aligns with the goals, constraints, and guarantees below.

---

## 1. What Is the Reason We Are Building This?

Modern software development is broken by **cognitive overload, ecosystem fragmentation, and context loss**:

1. **Humans are forced to learn language trivia instead of solving problems:**
   - Students and builders already learning math, physics, and communication are burdened with `var`/`let`/`const`, `==` vs `===`, `null` vs `undefined`, broken floating-point math (`0.1 + 0.2 !== 0.3`), manual memory/lifetimes, and inconsistent standard libraries.
2. **No single language covers the full stack cleanly:**
   - **TypeScript/JS** has great DX and AI compatibility, but is slow for CPU/OS work and weak for ML.
   - **Python** owns ML/AI, but suffers from packaging/CUDA hell, GIL bottlenecks, and runtime type errors.
   - **Rust / Go** deliver speed, concurrency, and OS safety, but add steep learning curves or glue-code overhead.
3. **Context loss breaks both Humans and AI:**
   - When logic, types, build configs (`Cargo.toml`, `pyproject.toml`, `package.json`), and OS permissions are scattered across multiple languages, humans lose track of the system and AI models hallucinate or generate insecure, brittle glue code.

**The Core Mission:** Create a high-level, open-source language (`.th`) and deterministic compiler/orchestrator that acts as a **safe, predictable bridge between Human intent, AI generation, and OS execution**—eliminating silly language traps while letting one `.th` file harness Rust speed, Python ML, Go services, and TS simplicity.

---

## 2. Why This Solution, and Why Not Something Else?

### Why not use raw English / natural language directly?
- Natural language is **ambiguous**. Two people (or two LLM runs) interpret the same sentence differently, leading to non-deterministic builds and silent bugs.
- **Our model:** `Human (English / any language) → AI generates strict .th → Deterministic .th Compiler + Knowledge Graph verifies & runs it.`

### Why not build a brand-new standalone language from scratch with its own package ecosystem?
- New languages fail because they lack libraries (`npm`, `pip`, `cargo`).
- **Our model:** `.th` is a **Polyglot Orchestration Language** on top of a minimal, clean TypeScript-like syntax. It compiles to a typed **`.th` IR (Intermediate Representation)** and routes workloads to pluggable **Backend Adapters** (starting with **Rust** for speed/OS and **Python** for ML via Apache Arrow zero-copy IPC, followed by **Go** and **TS**).

### Why not just use TypeScript, Python, or Rust directly?
- **Pure TypeScript** cannot do native parallel OS/CPU work or Python ML without heavy manual FFI/microservice boilerplate.
- **Pure Python** cannot guarantee static safety, exact default math, or safe OS sandboxing.
- **Pure Rust** imposes lifetimes and the borrow checker on beginners and slows down rapid prototyping.
- **`.th`** keeps the **minimal common-sense syntax** (`x = 10` with compiler-inferred immutability, exact `decimal` math by default, one `==`, one `none`, `allow { ... }` capability security) and shifts complexity from the human's memory into the **Compiler + IDE Suggestor (LSP)** (which surfaces plain-English docs and Time/Space complexity in autocomplete).

---

## 3. What Is the Guarantee That This Solution Will Work?

There is no magic guarantee for a "single binary that solves every problem with zero tradeoffs." Instead, `.th` guarantees success through **proven engineering boundaries and strict scoping**:

1. **Deterministic Compilation (No AI Inside the Compiler):**
   - The `.th` compiler (`thc`) is 100% deterministic. Given the same `.th` file, it always produces the same IR, Knowledge Graph, and executable artifacts.
2. **Scoped Polyglot Architecture (Not Naive 1:1 Transpilation):**
   - Instead of trying to compile dynamic Python C-extensions into Rust (impossible in general), `.th` uses explicit, well-tested IPC/FFI boundaries (e.g., `napi-rs` for Rust, managed `uv` + Apache Arrow shared memory for Python) with unified source maps so errors always trace back to the exact `.th` line.
3. **Elimination of Known Language Traps by Construction:**
   - Every rule in Section 4 is enforced at compile time—preventing entire classes of JS/PHP/Python bugs before code ever runs.
4. **Built-in Knowledge Graph & Trace Debugger:**
   - Every build emits a deterministic **Code-to-Execution Knowledge Graph** (`Source Line → AST/IR → Target Adapter → OS Permissions → Data Flow`), guaranteeing that neither humans nor AI lose context as the project grows.
5. **Phased Delivery (Avoid Boiling the Ocean):**
   - **Phase 1:** Core `.th` parser/type-checker + Rust/Node runner + source-mapped errors.
   - **Phase 2:** Managed Python ML bridge (Apache Arrow) + exact `decimal`/`tensor` math + `allow { ... }` OS sandbox.
   - **Phase 3:** Built-in Knowledge Graph (`th graph`) + cross-language Trace Debugger (`th debug`) + Smart LSP (Time/Space complexity hints).
   - **Phase 4:** Next.js documentation & interactive browser playground hosted on GitHub, plus Go/additional adapters.

---

## 4. Cryptographic Human Signatures & Provenance (Zero-Error Verification)

To ensure reviewers and merge gates always know **who wrote** and **who verified** every critical block—and so an AI **cannot** forge a human's signature—`.th` builds provenance directly into the compiler and Knowledge Graph:

1. **Unforgeable Hardware/Keychain Signing (Why AI Cannot Fake It):**
   - Plain text comments (e.g., `// written by human`) are insecure because any LLM can generate them.
   - Instead, `.th` signs the **normalized AST hash** (logic + types + `allow { ... }` permissions) of a file or function using a human's **Ed25519 / SSH key / OS Passkey (TouchID/YubiKey)** stored *outside* the AI's context.
   - Because the private key never touches the prompt or repo, an AI cannot generate a valid signature.
2. **AST-Bound Tamper Detection:**
   - Signatures live in a `.th.sig` lockfile (or `@signed(...)` metadata) tied to the exact **AST hash**.
   - If an AI (or anyone else) edits even a single operator, type, or permission inside a signed block, the AST hash breaks and the compiler immediately downgrades the block to **`UNVERIFIED`**.
3. **Three Clear Provenance States (Shown in IDE, Knowledge Graph & PR Checks):**
   - `HUMAN_VERIFIED` — Authored or audited by a human and cryptographically signed against the current AST hash.
   - `AI_ASSISTED_VERIFIED` — Drafted by AI, then reviewed and signed by a human (`th sign <file|fn>`).
   - `AI_UNVERIFIED` — Generated or modified by AI without a human signature. **Blocked by default** from merging in CI (`th verify --strict`) and from executing sensitive OS `allow { ... }` capabilities in production.
4. **Creative & Practical Developer Experience:**
   - **Merge/PR Clarity:** `th diff` and the Knowledge Graph visually highlight *only* `AI_UNVERIFIED` blocks for the reviewer, saving hours during code review.
   - **Whitespace-Safe:** Because signing hashes the normalized AST rather than raw bytes, auto-formatting never breaks a human's signature.

---

## 5. LLM & Contributor Verification Checklist

**Instructions for any LLM reviewing or extending this project:**
Before proposing code, architecture, or PRs, verify every item below. If a change violates any rule, **reject or redesign it**.

- [ ] **No Legacy Traps:** Did we avoid introducing `var`/`let`/`const` splits, `==` vs `===`, `null` vs `undefined`, silent type coercion (`"5" + 1`), or floating-point surprises (`0.1 + 0.2 !== 0.3`)?
- [ ] **Minimal Cognitive Load:** Can a beginner understand the syntax using basic common sense and math, without memorizing Rust lifetimes or C++ boilerplate?
- [ ] **Editor-First Discoverability:** Are new stdlib functions/primitives annotated with plain-English descriptions and Time/Space complexity metadata for the LSP dropdown?
- [ ] **Deterministic Compiler:** Is the compiler 100% deterministic (zero LLM calls during `th build` / `th run`)?
- [ ] **Security by Default:** Does any OS, filesystem, network, or subprocess action require explicit `allow { ... }` capability permissions?
- [ ] **No Context Loss:** Does the change preserve/update the compiler's Knowledge Graph and source-map traceability back to `.th` source lines?
- [ ] **Zero-Copy / Low-Overhead Bridges:** Are cross-language calls (TS ↔ Rust ↔ Python ↔ Go) using typed contracts / Arrow IPC rather than slow untyped JSON dumps on hot paths?
- [ ] **Phase Discipline:** Does this work fit the current phase without blocking v0.1 delivery?
- [ ] **Unforgeable Human Provenance:** Are signatures cryptographically bound to the normalized AST hash (via external key/passkey), never plain-text comments that an AI could spoof?
- [ ] **Merge & Execution Gate:** Does `th verify` / CI flag `AI_UNVERIFIED` blocks and block unsigned sensitive `allow { ... }` OS capabilities?
