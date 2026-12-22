# `typehuman` (PyPI)

[![PyPI](https://img.shields.io/pypi/v/typehuman)](https://pypi.org/project/typehuman/)
[![npm](https://img.shields.io/npm/v/typehuman)](https://www.npmjs.com/package/typehuman)

Python integration for **TypeHuman (`.th`)** — run, validate, and inspect `.th` files directly from Python.

- **Docs & Playground:** https://yakkshit.github.io/TypeHuman
- **GitHub:** https://github.com/yakkshit/TypeHuman
- **CLI / npm:** https://www.npmjs.com/package/typehuman

## Install

```bash
pip install typehuman
```

## Usage

```python
import typehuman

# Run a .th file
print(typehuman.run("examples/hello.th"))

# Validate syntax & AST hash
print(typehuman.check("examples/hello.th"))

# Inspect Knowledge Graph (functions, Time/Space complexity, bridges)
graph = typehuman.graph("examples/hello.th")
print(graph["nodes"])
```

Developed by **CedzLabs** · Maintained by **Yakkshit** · MIT License.
