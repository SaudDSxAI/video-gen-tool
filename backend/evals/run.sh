#!/bin/bash
# Usage: evals/run.sh <run-name> [extra args]. Copies the current code to a scratch folder and runs one round of steps.
B="$(cd "$(dirname "$0")/.." && pwd)"
S="$HOME/work/app_test/backend"
mkdir -p "$S" && rsync -a --delete --exclude node_modules --exclude __pycache__ --exclude '*.db' --exclude .env --exclude .venv --exclude evals --exclude 'test_*.py' "$B/app/" "$S/app/"
export OPENAI_API_KEY="$(grep '^OPENAI_API_KEY=' "$B/.env" | cut -d= -f2- | tr -d "\"' ")"
export DATABASE_URL="sqlite+aiosqlite:///$HOME/work/eval.db" JWT_SECRET=eval-secret
cd "$S" && python3 "$B/evals/run_eval.py" --run "$@"
