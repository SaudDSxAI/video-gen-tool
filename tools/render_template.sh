#!/bin/bash
# TEMPLATE for every video's render.sh. Copy it into the video's folder and fill the 3 values.
# VIDEO = the path inside videos/ ("Saud Ahmad/033_my-slug"): exact even when two channels have the same folder name.
VIDEO="Channel/NNN_your-slug"; ENTRY="src/x_entry.ts"; COMP="CompId"
# the project folder = the nearest parent folder that has tools/video.py (works for any channel or playlist depth)
ROOT="$(cd "$(dirname "$0")" && pwd)"
while [ ! -f "$ROOT/tools/video.py" ] && [ "$ROOT" != "/" ]; do ROOT="$(dirname "$ROOT")"; done
cd "$ROOT" || exit 1
python3 tools/video.py render "$VIDEO" --entry "$ENTRY" --comp "$COMP" -- --codec h264 --crf 18 --gl=angle --concurrency 4 && \
python3 tools/video.py finish "$VIDEO"
# Result: ONE folder, newest number at the top, *_publish.mp4 = the file to upload, older versions in old/ (never deleted).
