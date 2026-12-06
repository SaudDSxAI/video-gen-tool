#!/bin/bash
# Double-click me (Finder) to start or restart the video app. Same as running start.sh in Terminal.
# Do not start the app from a terminal inside an editor (Antigravity, VS Code): renders fail there.
cd "$(dirname "$0")" && bash start.sh
echo
echo "The video app is running (website: http://localhost:3010). You can close this window."
