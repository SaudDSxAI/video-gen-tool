#!/usr/bin/env bash
#
# start.sh -- kills anything left running from a previous run, then starts
# the backend and frontend fresh. Safe to run over and over: every run is
# a clean restart.
#
# Usage:
#   ./start.sh          (recommended)
#   bash start.sh        (also fine)
#   sh start.sh           (also fine -- this re-launches itself under bash)
#
# Optional environment variables:
#   BACKEND_PORT   (default 8010)
#   FRONTEND_PORT  (default 3010)

# Re-launch under bash if we weren't started that way (e.g. "sh start.sh").
# Without this, running it as "sh start.sh" uses a stricter mode where a
# missing file can silently kill the whole script.
if [ -z "${BASH_VERSION:-}" ]; then
  exec bash "$0" "$@"
fi

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
RUN_DIR="$SCRIPT_DIR/.run"
LOG_DIR="$SCRIPT_DIR/logs"
BACKEND_PORT="${BACKEND_PORT:-8010}"
FRONTEND_PORT="${FRONTEND_PORT:-3010}"

BACKEND_PID_FILE="$RUN_DIR/backend.pid"
FRONTEND_PID_FILE="$RUN_DIR/frontend.pid"

mkdir -p "$RUN_DIR" "$LOG_DIR"

echo "== Video Gen Studio =="
echo ""

# ---------------------------------------------------------------------------
# 1. Stop whatever is already running -- both by the PID files this script
#    writes, and (as a safety net) by whatever is bound to the ports we
#    need, in case something was started outside this script or a PID
#    file went stale.
# ---------------------------------------------------------------------------

stop_by_pidfile() {
  local pid_file="$1" label="$2" pid
  if [[ -f "$pid_file" ]]; then
    pid="$(cat "$pid_file" 2>/dev/null || true)"
    if [[ -n "${pid:-}" ]] && kill -0 "$pid" 2>/dev/null; then
      echo "Stopping previous $label (pid $pid)..."
      kill "$pid" 2>/dev/null || true
      for _ in $(seq 1 10); do
        kill -0 "$pid" 2>/dev/null || break
        sleep 0.5
      done
      kill -9 "$pid" 2>/dev/null || true
    fi
    rm -f "$pid_file"
  fi
}

stop_by_port() {
  local port="$1" label="$2" pids
  command -v lsof >/dev/null 2>&1 || return 0
  pids="$(lsof -ti tcp:"$port" 2>/dev/null || true)"
  if [[ -n "$pids" ]]; then
    echo "Stopping process(es) already using port $port ($label)..."
    kill $pids 2>/dev/null || true
    sleep 1
    pids="$(lsof -ti tcp:"$port" 2>/dev/null || true)"
    [[ -n "$pids" ]] && kill -9 $pids 2>/dev/null || true
  fi
}

stop_by_pidfile "$BACKEND_PID_FILE" "backend"
stop_by_pidfile "$FRONTEND_PID_FILE" "frontend"
stop_by_port "$BACKEND_PORT" "backend"
stop_by_port "$FRONTEND_PORT" "frontend"

# ---------------------------------------------------------------------------
# 2. Backend
# ---------------------------------------------------------------------------

echo ""
echo "-- Backend --"
cd "$BACKEND_DIR" || exit 1

# Prefer a well-established Python version over whatever "python3" happens
# to point at -- a brand-new Python release (like 3.14) often doesn't have
# ready-made installs yet for some packages, which forces a slow, fragile
# compile from source that can fail. This also matches the Python version
# the app runs on once deployed (see backend/Dockerfile).
pick_python() {
  for v in python3.12 python3.11 python3.13 python3.10; do
    if command -v "$v" >/dev/null 2>&1; then
      echo "$v"
      return 0
    fi
  done
  echo "python3"
}
PYTHON_BIN="$(pick_python)"
echo "Using $PYTHON_BIN ($("$PYTHON_BIN" --version 2>&1))"

USE_VENV=1
if [[ -d ".venv" ]] && [[ ! -f ".venv/bin/activate" ]]; then
  echo "Found an incomplete Python environment from an earlier run -- rebuilding it..."
  rm -rf .venv
fi
if [[ ! -d ".venv" ]]; then
  echo "Setting up a Python environment..."
  if ! "$PYTHON_BIN" -m venv .venv >/tmp/vgp_venv_err.log 2>&1; then
    echo "Could not create a virtual environment on this machine -- installing packages for your user account instead."
    rm -rf .venv
  fi
fi
[[ -f ".venv/bin/activate" ]] || USE_VENV=0

if [[ "$USE_VENV" == "1" ]]; then
  # shellcheck disable=SC1091
  source .venv/bin/activate
fi

DEPS_MARKER="$RUN_DIR/.backend_deps_installed"
if [[ ! -f "$DEPS_MARKER" ]] || [[ requirements.txt -nt "$DEPS_MARKER" ]]; then
  echo "Installing backend dependencies (first run only, can take a minute)..."
  if [[ "$USE_VENV" == "1" ]]; then
    if pip install --quiet -r requirements.txt; then
      touch "$DEPS_MARKER"
    else
      echo "Backend dependency install failed -- see the error above. Fix that and run start.sh again."
      exit 1
    fi
  else
    if "$PYTHON_BIN" -m pip install --quiet --user --break-system-packages -r requirements.txt; then
      touch "$DEPS_MARKER"
    else
      echo "Backend dependency install failed -- see the error above. Fix that and run start.sh again."
      exit 1
    fi
  fi
fi

# Video render engine (Remotion, in studio/). Optional for starting the app: if anything here fails, the app
# still starts, but scene renders / exports fail until it is installed (cli.py doctor reports it).
REMOTION_DIR="$SCRIPT_DIR/studio"
if [[ -f "$REMOTION_DIR/package.json" ]]; then
  if command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1; then
    REMOTION_MARKER="$RUN_DIR/.studio_deps_installed"
    if [[ ! -d "$REMOTION_DIR/node_modules" ]] || [[ ! -f "$REMOTION_MARKER" ]] || [[ "$REMOTION_DIR/package.json" -nt "$REMOTION_MARKER" ]]; then
      echo "Installing the video render engine in studio/ (first run only, a few minutes)..."
      if (cd "$REMOTION_DIR" && npm install --no-audit --no-fund --loglevel=error && npx remotion browser ensure >/dev/null 2>&1); then
        touch "$REMOTION_MARKER"
      else
        echo "The video render engine could not be installed (the app still starts; renders will fail). Run start.sh again to retry."
      fi
    fi
  else
    echo "Node.js was not found, so videos cannot be rendered. Install Node.js 20 or newer, then run start.sh again."
  fi
fi

if [[ ! -f ".env" ]]; then
  # Never copy .env.example here: it is for a hosted deploy (Postgres URL, ENV=production) and breaks a local start.
  echo "No backend/.env yet -- creating a local one. Add your OPENAI_API_KEY and ELEVENLABS_API_KEY to backend/.env."
  JWT_RANDOM="$(openssl rand -hex 32 2>/dev/null || "$PYTHON_BIN" -c 'import secrets; print(secrets.token_hex(32))')"
  OLD_UMASK="$(umask)"
  umask 077
  cat > .env <<EOF
ENV=development
DATABASE_URL=sqlite+aiosqlite:///./local_dev.db
FRONTEND_URL=http://localhost:$FRONTEND_PORT
JWT_SECRET=$JWT_RANDOM
OPENAI_API_KEY=
ELEVENLABS_API_KEY=
EOF
  umask "$OLD_UMASK"
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

echo "Updating the database..."
if [[ "$USE_VENV" == "1" ]]; then
  alembic upgrade head
else
  "$PYTHON_BIN" -m alembic upgrade head
fi

echo "Starting backend on port $BACKEND_PORT..."
if [[ "$USE_VENV" == "1" ]]; then
  nohup uvicorn app.main:app --host 0.0.0.0 --port "$BACKEND_PORT" --reload --reload-dir app < /dev/null > "$LOG_DIR/backend.log" 2>&1 &
else
  nohup "$PYTHON_BIN" -m uvicorn app.main:app --host 0.0.0.0 --port "$BACKEND_PORT" --reload --reload-dir app < /dev/null > "$LOG_DIR/backend.log" 2>&1 &
fi
echo $! > "$BACKEND_PID_FILE"

[[ "$USE_VENV" == "1" ]] && deactivate 2>/dev/null

# ---------------------------------------------------------------------------
# 3. Frontend
# ---------------------------------------------------------------------------

echo ""
echo "-- Frontend --"
cd "$FRONTEND_DIR" || exit 1

NODE_PLATFORM_MARKER="node_modules/.vgp_platform"
CURRENT_PLATFORM="$(uname -s)-$(uname -m)"
if [[ -d "node_modules" ]] && { [[ ! -f "$NODE_PLATFORM_MARKER" ]] || [[ "$(cat "$NODE_PLATFORM_MARKER" 2>/dev/null)" != "$CURRENT_PLATFORM" ]]; }; then
  echo "Frontend dependencies here were installed for a different machine -- reinstalling for this one..."
  rm -rf node_modules
fi
if [[ ! -d "node_modules" ]]; then
  echo "Installing frontend dependencies (first run only, can take a few minutes)..."
  npm install
  echo "$CURRENT_PLATFORM" > "$NODE_PLATFORM_MARKER"
fi

if [[ ! -f ".env.local" ]]; then
  echo "NEXT_PUBLIC_API_URL=http://localhost:$BACKEND_PORT" > .env.local
fi

echo "Starting frontend on port $FRONTEND_PORT..."
nohup npm run dev -- --port "$FRONTEND_PORT" < /dev/null > "$LOG_DIR/frontend.log" 2>&1 &
echo $! > "$FRONTEND_PID_FILE"

cd "$SCRIPT_DIR" || exit 1

# ---------------------------------------------------------------------------
# 4. Done
# ---------------------------------------------------------------------------

sleep 2
echo ""
echo "Backend:   http://localhost:$BACKEND_PORT   (logs: logs/backend.log)"
echo "Frontend:  http://localhost:$FRONTEND_PORT  (logs: logs/frontend.log)"
echo ""
echo "Open the frontend URL in your browser. Run this script again any time"
echo "to restart everything cleanly -- it will stop what's already running first."
