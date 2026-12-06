# CHANNEL: EASY GO
Rules here override RULES_ALL_CHANNELS.md for Easy Go. Edit lines in place when Saud changes something (START_HERE section 3).

## Identity
- Tech and science explainers for a GENERAL audience (3 Nov 2026): simple, not technical, how things work at a high level, no jargon (no "odometry", "SLAM"), the whole script is ONE connected story, not a list of facts.
- Formats: vertical reels/Shorts 1080x1920 30 fps under 3:00 (main format now); a few older long 16:9 videos.
- App label: first tag "Easy Go", topic "[Easy Go] ...". Folder `videos/Easy Go/NNN_<slug>/`.
- Default Cowork: "Easy Go Manager" (any Cowork may make Easy Go videos).
- Posting: 2 a day, about 12:00 and 19:00 audience time.

## Voice
- DEFAULT VOICE (confirmed by Saud after a 20 s sample, 2 Dec 2026): ElevenLabs **Eric** `cjVigY5qzO86Huf0OWal` for EVERY Easy Go video. No other voice unless Saud asks.
- EASY GO RECIPE = the Apple M6 video (Saud, 10 Nov 2026: "keep the rules of the recent videos"). This OVERRIDES the atempo 1.08 rule in RULES_ALL_CHANNELS section 5:
  - eleven_v4, stability 0.5, similarity 0.75, no emotion tags.
  - Paragraph clips (2-4 sentences, one idea each, e.g. 8 clips for a 3-minute reel), few commas, spoken style.
  - NORMAL SPEED: atempo 1.0 in channels.json (never above 1.04), no other filter. Voice only through `cli.py voice` (one line per sentence, edge-silence trim only, 0.25 s between sentences, 0.5 s between paragraphs; RULES section 5, 7 Dec 2026).
  - Send a short voice sample first (a few lines), then the full voice; Saud approves before the build.
  - Measure the real length with ffprobe. If it is over 3:00, shorten the SCRIPT (trim sentences, show Saud), never speed the voice up.
  - Word anchors: a picture starts at its word's start minus 0.15 s; captions up to 5 words, never across a sentence, top about 1335 px, 46 px.
- Speech job: `{"type":"speech","provider":"elevenlabs","voice_id":"cjVigY5qzO86Huf0OWal","model":"eleven_v4","stability":0.5,"similarity":0.75,"video":"<slug>","lines":[...]}`

## Look
- No fixed look: each video gets its own style; propose 2-3 options as stills, Saud picks.
- The gaming HUD look (cyan #35E6FF + amber #FF8F1F on near-black #06080D, white #F2F5F7, grey #9AA6B2; Barlow Condensed 800, Oxanium 700, Share Tech Mono; corner brackets, chapter bar, glitch, scanlines) is ONLY for gaming topics.
- Styles used so far: Ink illustration (Cobalt & Lemon, Teal & Tangerine, Blueprint Lab, Field Manual), clean AI-drawn boards (microcontrollers), 3D scenes (robot vacuum, weed robot), "Cobalt Paper" (Apple M6: cream #F6EFDD, navy ink #1B2A49, cobalt #2F5BEA, yellow #FFD23F, Poppins).
- Sounds: HUD blips family (impact_soft_1, lock_snap_1-3, glitch_3, scan_beep_2, ui_pop_1-4, ui_confirm_2-4, ui_slide_in_1/3, switch_click_1, swish_fast_1/3, reveal_shimmer_1, magic_sparkle_2, tick) for HUD-style videos; other videos get their own soft family (RULES section 7).
- Music: tracks from the app library, different from the other channels; note the track in VIDEO_LOG.

## Build habits from the recent videos (Apple M6, Nov 2026)
- Facts: verify every claim on the original pages (maker newsroom, test site tables); keep a "do not say" list in plan.md for claims the sources do not support.
- Style: show 2-3 complete styles as stills; Saud picked by letter (M6: style C "Cobalt Paper"). Simple 2D scenes with one clear diagram per idea, bars/charts with real numbers.
- Sounds: soft pops, ticks and clicks on visual hits; music about 0.075 in gaps and about 0.04 lower under speech; final -14 LUFS.
- Brands: names as plain text; no drawn logos or lookalikes (real logo files only per RULES section 9).

## Thumbnails
- Vertical 1080x1920 only (default reel rule, RULES section 8). AI art (app image job) for the picture plus text drawn in code is fine for Easy Go; it must be bold and attractive. Brand names as plain text; real logos only from official files (RULES section 9).

## Open items
- Apple M6 vs PC (053): waiting for Saud's render feedback; then SRT, VIDEO_LOG, cost report, FINAL. Voice was made with NO atempo (before the 10 Nov speed rule) and Saud approved it.
- Weed robot (052), robot vacuum (051): VIDEO_LOG entry, cost report, SRT, FINAL close-out.
