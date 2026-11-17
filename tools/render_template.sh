#!/bin/bash
# TEMPLATE for every video's render.sh. Copy it into the video's folder and fill the 3 values.
SLUG="your-slug"; ENTRY="src/x_entry.ts"; COMP="CompId"
cd "/Users/saudahmad/Desktop/Projects/Video gen playground" || exit 1
python3 tools/video.py render "$SLUG" --entry "$ENTRY" --comp "$COMP" -- --codec h264 --crf 18 --gl=angle --concurrency 4 && \
python3 tools/video.py finish "$SLUG"
# Result: ONE folder, newest number at the top, *_publish.mp4 = the file to upload, older versions in old/ (never deleted).
