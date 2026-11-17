#!/bin/bash
# Turns OFF auto-start. The app keeps running until you restart; start.sh still works by hand.
launchctl bootout "gui/$(id -u)/com.saud.videoapp" 2>/dev/null || true
rm -f "$HOME/Library/LaunchAgents/com.saud.videoapp.plist"
echo "Auto-start is OFF."
