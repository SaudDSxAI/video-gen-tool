#!/bin/bash
# Makes studio_mcp/.venv (the MCP server's own Python) with a Python that has ready-made packages (3.12 first).
cd "$(dirname "$0")/.." || exit 1
pick() { for v in python3.12 python3.11 python3.13 python3.10; do command -v "$v" >/dev/null 2>&1 && { echo "$v"; return; }; done; echo python3; }
PY="$(pick)"
V=studio_mcp/.venv
if [ -x "$V/bin/python" ]; then
  ver="$("$V/bin/python" -c 'import sys;print(sys.version_info[1])')"
  if [ "$ver" -lt 10 ] || [ "$ver" -gt 13 ]; then mv "$V" "studio_mcp/.venv_unused_py3${ver}_$(date +%s)"; fi
fi
[ -x "$V/bin/python" ] || "$PY" -m venv "$V" || { echo "could not make $V"; exit 1; }
"$V/bin/python" -c "from mcp.server.fastmcp import FastMCP" 2>/dev/null && exit 0
echo "Installing the MCP package (first time only)..."
for try in 1 2 3; do
  "$V/bin/pip" install --progress-bar on --retries 5 --timeout 60 --only-binary=:all: "mcp>=1.2,<2" && exit 0
  echo "Download broke (try $try of 3), trying again..."; sleep 3
done
echo "pip install failed 3 times: check the internet connection, then run: bash studio_mcp/setup_env.sh"; exit 1
