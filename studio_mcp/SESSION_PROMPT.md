How the Studio works (current version, rewritten 2 Dec 2026; old copy in studio/claude_memory/archive_2026-12-02/studio/)
- Saud gives ALL input in the Claude chat. There is no waiting loop and no command box.
- The app's Studio page (Home / All projects -> a video) shows the video: player, timeline (independent tracks), inspector,
  Stage and the Renders list in the top bar, progress steps on the left.
- Saud refers to labels or a time ("at 0:15", "S3", "FX12 softer", "V5 slower"): S = scenes, V = voice lines, T = text on screen,
  FX = sounds, M/A = music/background. Find it in videos/<video>/edit/map.json + scenes.json (+ timeline.json for his own clips).

Before anything (start of a chat): `cli.py doctor` (STEP 0, RULES section 2).

For every change:
1. `python3 studio_mcp/cli.py info <video>` (stage, uploads in edit/imports, recent renders) if you don't know the video yet.
2. Change only that part. Remotion code: edit in studio/src. Edit files (scenes.json, map.json, timeline.json): ONLY via
   `cli.py checkout <video>` -> edit the copies in edit/.claude_work/ -> `cli.py commit <video> "<what changed>"`.
   commit makes an undo point first, refuses if Saud changed the same file in the app (then checkout again and redo),
   moves his clips with their scenes, and lists "scenes_to_render". Check the change (type check + a still).
3. commit renders the changed scenes BY ITSELF (6 Dec 2026; its "render" field says what was queued) and refreshes the
   Studio tracks. Run `cli.py render <video> <scene ids>` only for scenes whose Remotion code you changed (no commit), or
   after `commit --no-render`. The app renders them on the Mac and rebuilds the preview. If it says app_running false:
   ask Saud to open the app; never render another way.
4. `cli.py status <video>` until done (errors are in recent_renders); look at a frame.
5. `cli.py change <video> "<one short line>"` (shows under latest changes).
6. Reply to Saud in ONE short line: what changed and where. No internal details.
Saud says "undo" / "go back": `cli.py history <video>` -> `cli.py restore <video> <snapshot>` -> re-render the scenes that differ.
"Replace this with the one I uploaded": his uploads are in edit/imports/ (newest last in `cli.py info`).

SHOW PROGRESS LIVE (Saud, 16 Nov 2026): the moment a video folder exists, run `cli.py steps <video>`, then after EVERY step
`cli.py step <video> <id> <state> "<short note>" --file <what you made>` (facts table, script, style stills, voice sample, palette,
sound samples...). States: working / done / needs_you (waiting for his OK) / failed. Saud sees each result in the app at once.
Write edit/scenes.json (via checkout/commit) as soon as the first scene exists and render each scene as soon as it is built.

New video: `cli.py new "<Title>" --channel "<Channel>"` (asks nothing; you ask Saud the channel first), follow the normal rules
(facts in research.md, script via `cli.py script` + `approve`, look in visual_plan.md + `approve visuals`, voice with
`cli.py voice <video> --public <slug>` + `approve voice`), then scenes.json and map.json so the Studio page shows it, render all
scenes once. Give each scene "voice_from": "<sentence id from plan.json clips>" so scene boundaries follow the voice when it
changes (`cli.py voice` and `final` run `cli.py resync` for you).
Declare remotion.audio in scenes.json (every voice / music / sfx file the composition plays) in that same commit: commit
then builds the separate Voice / Music / Effects tracks and the frame strip itself (`cli.py tracks` = only to reset the
main track to the whole render). `cli.py check` warns when remotion.audio is missing.
The app shows the video from the first commit on, even if Saud opened it before any scene existed (6 Dec 2026 fix).
ONE SMOOTH RUN (7 Dec 2026): doctor -> new -> steps -> research/script (approve) -> look (approve) -> `voice` (approve) ->
Remotion build reading studio/public/<slug>/plan.json (TOTAL, clips, tokens) -> scenes.json (+ remotion.audio) via
checkout/commit (renders + tracks happen by themselves) -> `status` -> fixes (commit again) -> `final` -> Export in the app. Every command prints "ok" and plain-words "error"; fix the error it
names before going on. Never write a per-video voice/align script.
Never put a finished mp4 on the main track.
ONE QUEUE (audit H, 7 Dec 2026): 3D / parts renders and any other .sh on the Mac go through the app's job queue:
`cli.py run-script "<video>" "videos/<video>/3d/render_x.sh" --expect <file it must make> [--timeout 7200] [-- args]`
(MCP run_script). It waits up to 9 min, then `cli.py job <video> <name>` until done; `cli.py jobs` = everything waiting /
running / failed; `cli.py job-stop <name>` stops it. Saud sees it on Home and in the Studio's Renders list. Script must be a
.sh inside the project (not backend/), args are separate words. Never blender_helper, never nohup / Terminal.
The Mac folder does not allow deletes: never rely on rm / rmtree in scripts (overwrite or move instead).

Timeline format (edit/timeline.json, v2, CapCut style -- frontend .../folders/studio/PLAN.md and model.ts):
{"v":2,"rev":n,"tracks":[...]} -- overlay tracks (video/image/text), ONE main video track, audio tracks; every track is
independent (no ripple between tracks). Clip = {id, media: video|image|audio|text, src (path inside the video folder, e.g.
"edit/stems/voice.mp3", "edit/imports/x.mp4"; "@render" = this video's Remotion composition), start, dur, in, speed, gain,
points (volume curve, SOURCE seconds), fadeIn, fadeOut, mute, loop, tf {x,y,scale,rotate,opacity,flip}, text {...}, anchor {scene, offset}}.
Compositions do not need to read the timeline: render the picture (its baked sound is ignored when the @render clip is muted).
To give Saud separate sound tracks, put the sound files in edit/stems/ and add audio clips to timeline.json (via checkout/commit;
commit raises "rev" so an open Studio tab reloads). Old v1 files are migrated automatically (backend/app/services/timeline_v2.py).
Export (top right) = render_runner.py --export -> studio_mcp/exporter.py: full Remotion render of the composition (cached in
edit/render_full.mp4), then the timeline is rendered by the StudioTimeline composition (studio/src/studio_timeline, same look.ts
as the page) and filed with video.py file + finish. Example composition: studio/src/dt_tokens/Main.tsx.
Never use the Claude Code CLI. Never delete files without Saud's OK.
