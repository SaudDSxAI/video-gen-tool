# Channel identity: EASY GO

- Name / label shown in the app: **Easy Go**
- The Cowork named "Easy Go Manager" is the default worker for this channel (any Cowork can make Easy Go videos if Saud asks).
- Content so far: tech and science explainers, 30-60 s reels (9:16) and a few long videos (16:9): robots, neurons, self-driving, drones, computers, weed-spray robot, supervised vs unsupervised, microcontrollers, PUBG/AI in gaming.
- File prefix: none. Video folders: studio/<topic>/ (robot, neuron, computers, drone, selfdriving, weedbot, supunsup, mcu, gameai, gameai2). Remotion code: studio/src/<topic>/, assets: studio/public/<topic>/.
- Visual style: depends on the video. RULE (Saud, 13 Oct 2026): do NOT reuse the gaming HUD look for non-gaming topics and do not pick a style alone; propose 2-3 options as stills and let Saud choose. Use AI pictures (OpenAI images) where they add attraction. Ink illustration (older videos); HUD/game-engine look with cyan #35E6FF and amber #FF8F1F (gaming reels); clean AI-drawn boards (microcontroller video). Ask Saud if the style is not clear.
- Posting: 2 a day, around 12:00 and 19:00 audience time (to be tested with YouTube Studio data). Analysis review about 10 Nov 2026.
- Video log entries: see VIDEO_LOG.md (channel column).

- Voice: OpenAI cedar (Saud rejected ElevenLabs stock voices for Easy Go, 13 Oct 2026).

## Brand (what Easy Go uses; the Saud Ahmad channel must AVOID these)
- Colours: HUD gaming look = cyan #35E6FF (AI/machine) + amber #FF8F1F (people/doubt/warning) on near-black navy #06080D, white #F2F5F7, soft grey #9AA6B2. Older videos: Ink illustration palettes (Cobalt & lemon, Teal & tangerine).
- Fonts: Barlow Condensed 800 (big words), Oxanium 700 (labels), Share Tech Mono (tags); older videos: Montserrat 800, Space Grotesk, JetBrains Mono.
- Remotion look: HUD frame with corner brackets and chapter bar, glitch slices, Ken Burns pushes, segmented bars, block-highlight captions, scanlines. Code: src/gameai*/ (Parts.tsx, Scenes.tsx), src/kit/.
- Sound family: sci-fi HUD blips and hits: impact_soft_1, lock_snap_1-3, glitch_3, scan_beep_2, ui_pop_1-4, ui_confirm_2-4, ui_slide_in_1/3, switch_click_1, swish_fast_1/3, reveal_shimmer_1, magic_sparkle_2, error_buzz_1, scifi_interface_1, radar_ping_1, tick. Whoosh only 1-2 times.
- Music: tracks from the app's library; the gaming reels used one track (copied to public/gameai*/music.mp3). Note the track per video in VIDEO_LOG.md.

- UPDATE 20 Oct 2026 (Saud, wireless charging video): "cedar voice sucks, change it to adam". Easy Go voice for NEW videos = ElevenLabs Adam pNInz6obpgDQGcFmaJgB (eleven_v4, stability 0.6, similarity 0.75), same as the Relay video. Still ASK which voice each time, but offer Adam first and do not recommend cedar.

- UPDATE 26 Oct 2026 (Saud, Claude-coding video): Easy Go voice for NEW videos = ElevenLabs **Eric** cjVigY5qzO86Huf0OWal (smooth, calm, male; soft voice wanted, NOT Adam, no female). Model eleven_v4, stability 0.6, similarity 0.75. Picked from 5 samples (George, Brian, Will, Eric, Roger). Still confirm once per video, offer Eric first.
