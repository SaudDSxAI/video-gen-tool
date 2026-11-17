#!/bin/bash
# A* test clip: render on your Mac
cd "$(dirname "$0")"
mkdir -p out
npx remotion render src/dt_astar_entry.ts DtAStar out/dt_astar_raw.mp4 --codec h264 --crf 18 && \
ffmpeg -y -i out/dt_astar_raw.mp4 -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k out/dt_astar.mp4 && \
echo "DONE: $(pwd)/out/dt_astar.mp4" && open out/dt_astar.mp4
