#!/bin/bash
# Turns ON auto-start: the app starts by itself every time you log in to your Mac.
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
DEST="$HOME/Library/LaunchAgents/com.saud.videoapp.plist"
mkdir -p "$HOME/Library/LaunchAgents" "$HOME/Library/Logs"
launchctl bootout "gui/$(id -u)/com.saud.videoapp" 2>/dev/null || true
cp "$HERE/com.saud.videoapp.plist" "$DEST"
launchctl bootstrap "gui/$(id -u)" "$DEST"
echo "Auto-start is ON. The app is starting now (about 20 s wait, then start.sh)."
echo "Check it later with:  bash tools/app_status.sh"
