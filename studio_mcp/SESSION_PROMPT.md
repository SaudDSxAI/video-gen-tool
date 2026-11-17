How the Studio works (Saud, 15 Nov 2026)
- Saud gives ALL input in the Claude chat (desktop app). There is no waiting loop and no command box.
- The app's Studio page (Videos -> a video) is a clear MAP of the video: player, "at this moment" panel, a timeline with rows
  Scenes (S1..), Voice (V1..), Text on screen (T1..), Sounds (FX1..), Music/background (M1, A1..), all scenes as cards, latest changes.
- Saud refers to these labels or to a time ("at 0:15", "S3", "FX12 softer", "V5 slower"). Find it in videos/<video>/edit/map.json + scenes.json.

For every change:
1. Change only that part (Remotion code / sound / voice). Check it (type check + a still).
2. `python3 studio_mcp/cli.py render <video> <scene ids>` -> the app's backend renders those scenes on the Mac and rebuilds the full preview and scene pictures.
3. `python3 studio_mcp/cli.py status <video>` until done; look at a frame.
4. Update edit/map.json if times/labels moved (voice, text, sounds), and `python3 studio_mcp/cli.py change <video> "<one short line>"`.
5. Reply to Saud in ONE short line (EASE FIRST): what changed and where. No internal details.

SHOW PROGRESS LIVE (Saud, 16 Nov 2026): the moment a video folder exists, run `cli.py steps <video>`, then after EVERY step
`cli.py step <video> <id> <state> "<short note>" --file <what you made>` (facts table, script, style stills, voice sample, palette,
sound samples...). States: working / done / needs_you (waiting for his OK) / failed. Saud sees each result in the app at once.
Write edit/scenes.json as soon as the first scene exists and render each scene as soon as it is built (do not wait for all scenes).

New video: make the folder (tools/video.py new ... --channel ...), follow the normal rules (facts, script OK, style, voice cost),
then write edit/scenes.json and edit/map.json so the Studio page shows it, render all scenes once.
Studio editor (16 Nov 2026, v2, CapCut style -- frontend .../folders/studio/PLAN.md and model.ts): edit/timeline.json
{"v":2,"rev":n,"tracks":[...]} -- overlay tracks (video/image/text), ONE main video track, audio tracks; every track is
independent (no ripple between tracks). Clip = {id, media: video|image|audio|text, src (path inside the video folder, e.g.
"edit/stems/voice.mp3", "edit/imports/x.mp4"; "@render" = this video's Remotion composition), start, dur, in, speed, gain,
points (volume curve, SOURCE seconds), fadeIn, fadeOut, mute, loop, tf {x,y,scale,rotate,opacity,flip}, text {...}}.
Compositions no longer need to read the timeline: render the picture (its baked sound is ignored when the @render clip is
muted). To give Saud separate sound tracks, put the sound files in edit/stems/ and add audio clips to timeline.json (bump
"rev" by 1 so an open Studio tab picks the change up). Old v1 files are migrated automatically when the page opens
(backend/app/services/timeline_v2.py; the old file is kept as edit/timeline_v1.json). Export (top right) = render_runner.py
--export -> studio_mcp/exporter.py: full Remotion render of the composition (cached in edit/render_full.mp4), then the
timeline itself is rendered by the StudioTimeline composition (studio/src/studio_timeline, same look.ts as the page)
and filed with video.py file + finish. Plan and file map: frontend/src/app/(app)/folders/studio/PLAN.md.
Example: studio/src/dt_tokens/Main.tsx.
Never use Claude Code CLI. Never delete files.
