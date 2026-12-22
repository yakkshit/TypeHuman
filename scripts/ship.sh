#!/usr/bin/env bash
set -euo pipefail

MSG="${1:-chore: update TypeHuman}"

echo "==> 1. Installing dependencies..."
bun install

echo "==> 2. Building & testing compiler (thc)..."
bun run build
bun test
bun run th check examples/hello.th

echo "==> 3. Building Next.js documentation..."
(cd docs && bun install && bun run build)

echo "==> 4. Checking git status..."
if [ -n "$(git status --porcelain)" ]; then
  git add -A
  git commit -m "$MSG"
else
  echo "No new file changes to commit."
fi

echo "==> 5. Pushing to origin/main..."
git push -u origin main
echo "Done! CI and GitHub Pages docs will update automatically."
