# IMPLEMENTATION PLAN for ROADMAP.md (written 23 Oct 2026)
How to use: do ONE step at a time, in order. After each step: test it, tell Saud in simple English, tick it here ([x]), and wait for his OK before the next step. Never break the running app: back up every file before editing (copy to <file>.bak_<date>). Never overwrite flagship/src/Root.tsx. Ask before installing anything big (Blender, Manim) or spending money.

---------------------------------------------------------------
## PHASE 1: Auto-start the app  (small, ~1 session)
Goal: the app (start.sh, backend 8010, frontend 3010) runs on its own after the Mac starts, so claude jobs always work.
- [x] 1.1 Read start.sh and check how it stops/starts (it already does a clean restart).
- [x] 1.2 (files in tools/autostart: plist, install.sh, uninstall.sh; waiting for Saud to run install.sh) Write a macOS LaunchAgent file (~/Library/LaunchAgents/com.saud.videoapp.plist) that runs start.sh at login. Logs go to logs/. NOTE: ~/Library is outside the connected folders, so Saud either connects that folder or runs ONE copy command I give him.
- [x] 1.3 Add tools/app_status.sh: shows if 8010/3010 are up and if the jobs inbox is moving.
- [ ] 1.4 Test: Saud logs out/in (or restarts), I drop a tiny job (inventory) and see it finish.
- [x] 1.5 Write how to turn it off (launchctl unload) in CAPABILITIES_AND_ACCESS.md.

## PHASE 2 (built 23 Oct: backend/app/routers/manual_post.py, backend/manual_post_channels.json, frontend components/videos/manual-post-card.tsx + components/settings/channels-card.tsx; backups *.bak_20261023; waiting for Saud's test): "Post manually" helper in the app  (main feature, ~2 sessions)
Goal: from a video page, one click opens the right Chrome profile on YouTube Studio upload, with everything ready to copy. Saud publishes himself.
Backend (backend/):
- [x] 2.1 Read the existing YouTube code (upload, youtube status, posted chips, video model) so I reuse names and styles.
- [x] 2.2 New settings table/JSON "channels": for Easy Go, Saud Ahmad, LearnDigit store chrome_profile_dir, channel_id (optional), studio_url.
- [x] 2.3 Endpoint GET /chrome-profiles: reads ~/Library/Application Support/Google/Chrome/Local State and returns profile folder + display name (names only, nothing else).
- [x] 2.4 Endpoint POST /videos/{id}/open-studio {channel}: runs: open -na "Google Chrome" --args --profile-directory="<dir>" "<studio upload url>". Studio URL: https://studio.youtube.com/channel/<id>/videos/upload?d=ud if channel_id is set, else https://www.youtube.com/upload.
- [x] 2.5 Endpoint POST /videos/{id}/reveal-file: opens Finder on the final mp4 (open -R <file>).
- [x] 2.6 Thumbnail: video gets a thumbnail field; endpoint to upload/replace one; serve it for download.
- [x] 2.7 Endpoint POST /videos/{id}/mark-posted {channel, url}: saves posted status + YouTube link (reuse posted chips data).
Frontend (frontend/src):
- [x] 2.8 Settings page: "Channels" card. For each of the 3 channels pick a Chrome profile (dropdown from 2.3) and optional channel ID. Save.
- [x] 2.9 Video page: "Post manually" card:
      channel picker (default = channel from the video's first tag) -> "Open YouTube Studio" button;
      title, description, tags each with a Copy button (use existing generated text; button to generate if empty);
      thumbnail: preview + download + add/replace;
      "Show video file in Finder" button;
      "I posted it" button -> asks for the YouTube link -> marks posted on that channel.
- [~] 2.10 (renamed card to 'YouTube automatic upload', kept below the new card) Keep the old automatic upload but move it under "Automatic upload (advanced)" so it is not in the way.
- [ ] 2.11 Test with a real video on each of the 3 channels: right profile opens, copy works, Finder opens, mark posted shows the chip + link. Saud tries it once himself.
- [ ] 2.12 Update context.md / CAPABILITIES_AND_ACCESS.md.

## PHASE 3: Render speed  (~1 session, test only, no quality loss)
Goal: much shorter renders. Baseline: induction 113 s video = 342.6 s render.
- [ ] 3.1 Ask Saud his target time for a 2-min video.
- [ ] 3.2 Saud runs `npx remotion benchmark` once (I give the one-line command) to find the best --concurrency for his Mac.
- [ ] 3.3 Render one existing video with --log=verbose and find the slowest scenes.
- [ ] 3.4 Fix the known slow things in our code: drop-shadow / box-shadow / blur filters (Card, Badge, Robot), big PNG images -> JPEG at the right size, useMemo for heavy maths (maze, paths).
- [ ] 3.5 Put the best concurrency + jpeg settings into tools/video.py render.
- [ ] 3.6 Re-render the same video, compare time and look (stills side by side). Write numbers in LESSONS_LEARNED.md.
- [ ] 3.7 Only if still too slow: compare cloud render options (cost first, ask Saud).

## PHASE 4: Less "AI" feeling: rules  (~short, no code)
- [ ] 4.1 Ask Saud for 5-10 real comments (video + words).
- [ ] 4.2 Write a "Natural script" rule section into SHARED_RULES.md: spoken style, contractions, mixed sentence length, his opinion/story, banned stock phrases list, no fixed hook-steps-follow pattern.
- [ ] 4.3 Voice: change build_voice so gaps between lines vary (e.g. 0.3-0.9 s by meaning), not fixed; test one sample with Saud's clone and let him listen.
- [ ] 4.4 Make a short checklist I run before showing any script.

## PHASE 5: Graphics toolkit inside Remotion  (items 2, 3, 4, 7; ~2 sessions)
Goal: a shared library so every video gets camera moves, natural motion and texture without rewriting.
- [ ] 5.1 Create studio/src/kit/ (shared, not tied to one video).
- [ ] 5.2 Camera: <Camera> wrapper with push-in, pan, and zoom-to-point (big-to-tiny like the induction zoom).
- [ ] 5.3 Motion helpers: stagger(), overshoot spring presets, idle drift/float so nothing is fully still, parallax layers.
- [ ] 5.4 Texture: paper grain overlay (pre-made image, not a live filter, for speed), rough hand-drawn stroke helper (wobbly SVG paths), soft shadow as images.
- [ ] 5.5 Style presets: 4-5 ready "looks" (colours, fonts, stroke style, motion rhythm). Each new video picks a different one (style per video). Record which video used which in VIDEO_LOG.
- [ ] 5.6 Demo comp "KitDemo" (~10 s) showing all of it; render stills + time it; Saud approves the look.

## PHASE 6: 3D tests (Three.js, Blender)  (~2 sessions)
- [ ] 6.1 Three.js: install @remotion/three + three + @react-three/fiber + postprocessing (same Remotion version). Set Chromium gl "angle".
- [ ] 6.2 Download 1-2 CC0 models (Kenney / Quaternius / Poly Haven) — ask Saud first (download rule). Keep licence note next to each model.
- [ ] 6.3 5-second test: rotating object, camera push, grain + depth of field. Measure render time.
- [ ] 6.4 Blender: ask Saud to install (free). Make one simple object scene, render with transparent background (ProRes 4444 or PNG frames), place in Remotion. Compare look and render time with 6.3.
- [ ] 6.5 Decide with Saud which to use for which kind of shot. Write it in SHARED_RULES.md.

## PHASE 7: Manim test (Saud Ahmad channel)  (~1 session)
- [ ] 7.1 Ask before installing (pip install manim, needs ffmpeg + LaTeX for equations; check on his Mac first).
- [ ] 7.2 10-second test in our colours: loss curve going down + gradient descent ball, OR a small neural network lighting up.
- [ ] 7.3 Export as video (transparent if possible) and place it in a Remotion scene. Time it.
- [ ] 7.4 Saud decides if we use it for AI videos.

## PHASE 8: Title and keyword research  (~1 session)
- [ ] 8.1 Define with Saud: topics, titles, or both (open question).
- [ ] 8.2 Tool: for a topic, collect YouTube autosuggest phrases + Google Trends direction + what top Shorts use in titles; show 5 title options with reasons.
- [ ] 8.3 Use his own YouTube Studio export (Easy Go folder in Downloads) to see which past topics/lengths worked.
- [ ] 8.4 Make it a step at the start of every new video.

## PHASE 9: Low priority / later
- [ ] ElevenLabs Music + sound effects: confirm his plan covers the API, read the music terms for YouTube, test one track for one video.
- [ ] Captions (word-by-word, Remotion createTikTokStyleCaptions) — not chosen yet, ask later.
- [ ] Backups (git) — not chosen yet, ask later.

## Still open with Saud
- Phase 3: target render time.
- Phase 4: example comments.
- Phase 8: topics, titles, or both.

### Phase 2 changes (25 Oct 2026, asked by Saud)
- Videos list: smaller cards (2-6 per row, max-h-48). Video page player 240px wide (was 320).
- "Open YouTube Studio" now also: puts the video in "<project>/To Post/" (hard link, readable title name, entries older than 14 days removed; originals untouched), copies its path to the clipboard, and shows it in Finder. Mac file window remembers that folder, so "Select files" opens there.
- Easy Go note: Easy Go is not its own Chrome profile; pick the profile it lives in and set the Easy Go channel ID (UC...).
