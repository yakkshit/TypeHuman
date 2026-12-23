# TinyMuskBot — 7-Language Tiny GPT in TypeHuman (`.th`)

A complete polyglot AI project orchestrated from **one `.th` file** — combining **C**, **C++**, **Rust**, **Go**, **Python**, **TypeScript/Next.js**, and **TypeHuman (`.th`)**:

| Layer | Language | Role |
|---|---|---|
| Orchestrator & Web Fetch | **TypeHuman (`.th`)** | `rest.get()` fetches live Elon Musk & Sundar Pichai Wikipedia summaries inside `allow { net: true, exec: true, fs: "./" }` |
| Byte Tokenizer | **C (`c.run`)** | Fast ASCII/UTF-8 byte & token counting |
| Similarity Scorer | **C++20 (`cpp.run`)** | Native C++ bigram/vector scoring |
| Attention Math | **Rust (`rust.run`)** | Native Rust softmax / normalization kernel |
| Gateway Check | **Go (`go.run`)** | Concurrent worker pool readiness check |
| Tiny GPT Trainer/Chat | **Python (`py.run` + `.typehuman/venv`)** | CPU fine-tuning & chat with `SmolLM2-135M-Instruct` |
| Web UI Export | **TypeScript / Next.js (`--target=tsx`)** | `th build examples/tinymuskbot/main.th --target=tsx` |

## Run It

```bash
# 1. Run the 7-language data fetch + C/C++/Rust/Go + corpus prep pipeline
th examples/tinymuskbot/main.th

# 2. Chat interactively with TinyMuskBot (auto-installs transformers & torch in .typehuman/venv)
th examples/tinymuskbot/chat.th
```
