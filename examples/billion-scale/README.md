# 1-Billion-Point Streaming ML & Weight Interpretability Demo

Why polyglot orchestration beats fighting a single language:
1. **Rust (`rust.run`)** streams **1,000,000,000** data points in `O(1)` RAM (no array OOM!).
2. **Python (`py.run`)** runs ML inference on the compact streamed features.
3. **TypeHuman (`.th`)** enforces `requires()` contracts and runs **`inspectWeights()`** so humans can see what each weight (`0.5754 -> "trend_slope"`) does and spot dead/prunable weights (`0.0002 -> DEAD`).

## Run End-to-End

```bash
th examples/billion-scale/main.th
```
