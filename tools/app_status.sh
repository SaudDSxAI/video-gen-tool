#!/bin/bash
# Shows if the app is running and if the claude jobs inbox is moving.
cd "$(dirname "$0")/.."
up(){ curl -s -o /dev/null -m 3 -w "%{http_code}" "$1" 2>/dev/null; }
b=$(up http://localhost:8010/docs); f=$(up http://localhost:3010)
[ "$b" = "200" ] && echo "Backend  (8010): RUNNING" || echo "Backend  (8010): NOT running ($b)"
[[ "$f" =~ ^(200|307|308)$ ]] && echo "Frontend (3010): RUNNING" || echo "Frontend (3010): NOT running ($f)"
n=$(ls backend/claude_jobs/inbox 2>/dev/null | wc -l | tr -d ' ')
echo "Jobs waiting in inbox: $n"
launchctl print "gui/$(id -u)/com.saud.videoapp" >/dev/null 2>&1 && echo "Auto-start: ON" || echo "Auto-start: OFF"
echo "Auto-start log (last lines):"; tail -5 "$HOME/Library/Logs/videoapp-autostart.log" 2>/dev/null || echo "  (no log yet)"
