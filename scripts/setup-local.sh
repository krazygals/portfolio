#!/usr/bin/env bash
# Local develop environment setup for Pronoia (Node equivalent of a venv).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "==> Pronoia local develop setup"
echo "    project: $ROOT"

if command -v nvm >/dev/null 2>&1; then
  # shellcheck disable=SC1091
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
  nvm install
  nvm use
elif [ -f .nvmrc ]; then
  WANT="$(tr -d '[:space:]' < .nvmrc)"
  HAVE="$(node -v 2>/dev/null | sed 's/^v//' || true)"
  if [ -z "$HAVE" ] || [[ "$HAVE" != "$WANT"* ]]; then
    echo "!! Node $WANT.x recommended (found: ${HAVE:-none}). Install via nvm or https://nodejs.org"
  fi
fi

echo "==> Installing dependencies into ./node_modules"
if [ -f package-lock.json ]; then
  npm ci
else
  npm install
fi

if [ ! -f .env ]; then
  cp .env.example .env
  echo "==> Created .env from .env.example"
else
  echo "==> .env already exists (left unchanged)"
fi

echo
echo "Local develop environment ready."
echo "  npm run develop   # hot reload at http://127.0.0.1:4321"
echo "  npm run build     # production build"
echo "  npm run preview   # serve dist/"
