"""Python wrapper and integration helpers for TypeHuman (.th)."""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any


def _find_th_command() -> list[str]:
    """Locate the `th` binary, local repo `bin/th`, or fallback to `npx @typehuman/thc`."""
    local_bin = Path.cwd() / "bin" / "th"
    if local_bin.exists():
        return [str(local_bin)]
    which_th = shutil.which("th")
    if which_th:
        return [which_th]
    which_npx = shutil.which("npx")
    if which_npx:
        return [which_npx, "--yes", "@typehuman/thc"]
    raise RuntimeError("TypeHuman CLI (`th`) not found. Install `@typehuman/thc` or build `bin/th`.")


def run(file_path: str | Path) -> str:
    """Compile and execute a `.th` file, returning stdout."""
    cmd = [*_find_th_command(), "run", str(file_path)]
    res = subprocess.run(cmd, check=True, capture_output=True, text=True)
    return res.stdout


def check(file_path: str | Path) -> str:
    """Validate a `.th` file and return check output."""
    cmd = [*_find_th_command(), "check", str(file_path)]
    res = subprocess.run(cmd, check=True, capture_output=True, text=True)
    return res.stdout


def graph(file_path: str | Path) -> dict[str, Any]:
    """Return the parsed Knowledge Graph JSON for a `.th` file."""
    cmd = [*_find_th_command(), "graph", str(file_path)]
    res = subprocess.run(cmd, check=True, capture_output=True, text=True)
    return json.loads(res.stdout)


def main() -> int:
    cmd = [*_find_th_command(), *sys.argv[1:]]
    return subprocess.call(cmd)
