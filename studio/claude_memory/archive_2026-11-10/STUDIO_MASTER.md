# STUDIO MASTER (read this first in ANY new conversation)
Last updated: 2 Nov 2026. Owner: Saud. Keep this file alive: when you learn something new (a rule, a number, a mistake, a finished video) add it to the right section and add a line to the change log at the bottom. Never write secrets (API keys) here.
Mirror: the shared Handbook page https://claude.ai/artifact/WwjmZLJ3zdbC92vRknSHAk and HANDOFF.md (they hold the same story in longer form).

## 0. How to work with Saud
- He writes Hindi, Urdu or English. ALWAYS answer in English: simple, short, plain words. One question at a time (use the question tool with options; if he rejects it, follow his typed words).
- First thing for every new idea: ask which channel (Easy Go, Saud Ahmad, LearnDigit) unless he named it.
- Never delete his files without asking. Ask before downloading. No Higgsfield / outside paid services. Never print the WaveSpeed key (only in Mac backend/.env).
- Be honest: say when you only checked still frames and did not hear the sound.
- When he reports a problem: write it into LESSONS_LEARNED.md the same turn (fix + check), then fix the video.
- Order of work: topic -> verified facts -> script (his own script is followed as-is; only fix wrong facts) -> palette -> animation plan -> thumbnail in code -> voice -> Remotion build -> stills check -> pack -> he renders -> fixes -> title/description/SRT -> FINAL close-out (show delete list, ask).
- Teach the PROBLEM before the method. Start scripts directly with the definition. Simple words (8th to 10th grade).

## 0b. ONE VIDEO AT A TIME (Saud's rule, 2 Nov 2026)
- Work on ONE video per conversation. Remember only what belongs to the video we are making now, for the whole chat. Do not carry old videos' details around; if they are needed, read them from the files.
- Every decision for this video (script words, palette, voice speed, sounds, effects, thumbnail, fixes) goes into its plan file `plans/<prefix><slug>.md` the same turn he decides it. A new chat can then continue from that file alone.
- When Saud says "remember this for the channel" (e.g. "Saud Ahmad voice speed is X"), also write it into the channel card in this file.
- When the video is finished, ask Saud: "Is the video uploaded? Should I keep or clear this video's memory?" Do NOT clear anything until he answers. When he says clear: log it in VIDEO_LOG.md, show the delete list, delete the plan and temporary files only after his OK (see CLOSE-OUT), and drop the video's details from the conversation. Channel rules that are still useful stay in the channel cards.
- Goal: short focused chats, no confusion, fewer tokens.

## 0c. VIDEO FOLDERS BY CHANNEL (Saud's rule, 2 Nov 2026) -- never forget
- videos/Easy Go/, videos/Saud Ahmad/, videos/LearnDigit/. Every video goes into its channel folder as `NNN_<slug>` (next clean number; newest sorts last). Make it with `python3 tools/video.py new "<Title>" --channel "<Channel>"`.
- Raw renders go into the video's own work/ folder. Final, thumbnail, text file go in the numbered video folder.
- Current: Saud Ahmad 001-024 (024_decision-tree, 023_gradient-descent, 022_reasoning-short), Easy Go 001-050, LearnDigit 001-011.

## 0d. NEVER RENDER IN THE CLOUD (Saud's rule, 2 Nov 2026) -- never forget
- Claude must NEVER render a video in the cloud, not even a preview. The cloud is slow (2 cores).
- Claude only builds the code, checks stills, packs the project, and gives Saud the exact render commands. Saud renders on his own Mac.
- Every video: give a ready render.sh or Terminal commands (npx remotion render ... then ffmpeg loudnorm -14 LUFS).

## 0e. WHAT I CAN DO THROUGH THE APP (Saud's reminder, 3 Nov 2026) -- never forget, never make excuses
- The app (backend, claude_jobs inbox) already has Saud's keys in backend/.env. Through it I CAN: make images (OpenAI image jobs), make voice with ElevenLabs (speech jobs with provider elevenlabs, any voice_id, his clone UZuU1NeQ0A4uZ9kyaTTc or premade voices), transcribe, build sounds, import videos.
- NEVER tell Saud 'your ElevenLabs key is missing' for speech: speech works. Only the voice SEARCH job needs an extra permission (voices_read); do not use it. Test voices directly by voice_id instead.
- Do not make excuses; use the app first. The app starts and stops by itself; a job file in inbox is enough. Check out/<job>/status.json.
- Logo or files from a website: my fetch tool can be blocked; ask Saud to provide the file.

## 1. Channel cards
### Saud Ahmad (Saud's own channel; AI engineering, AI, data science; file prefix dt_)
- Voice: Saud's ElevenLabs clone `UZuU1NeQ0A4uZ9kyaTTc`, model eleven_v4, stability 0.5, similarity 0.75, no emotion tags.
- Look: NO fixed palette; each video gets its own (he picks). Always: white or light base, flat/clean, pure black #000000 text since Nov. NEVER purple, pink or navy/ink. Never Easy Go's cyan+amber HUD look. Never the LearnDigit L+D logo; end card = plain text name only.
- Recent palettes: Gradient Descent = white + yellow #FFC400 + red-orange #FF5A36, card #F5F6FA. Decision Tree = white + green #1FA24A + yellow #FFD21F + red #E5383B, lime #D9F5C5, pink #FFE1DF (football tactics board). Reasoning Short = white + lime/blue/orange. Older: Slate&Teal, Mint+Navy, Cream+Indigo, Sage&Terracotta, Sky&Tangerine.
- Font: Poppins 500/700 (Nov videos).
- Formats: Shorts 1080x1920 30 fps. Best performers: "What Is X? (Explained Simply)" Shorts of 85-177 s. 40-46 s Shorts did badly. Long 16:9 videos got CTR under 0.8%. One upload per video. Judge after 72 h. Title style: "What Is X? ... (Explained Simply)", no hashtags in title.
- Series now: "AI algorithms, one at a time": Gradient Descent (done), Decision Tree (done v1 short, v2 long), next K-Means, KNN, Backprop, Attention.
- Thumbnails: designed in code (HTML + playwright screenshot, Poppins, add <meta charset="utf-8">), clear, rich with some info, readable small. Not ChatGPT images (views dropped after those).
- Animation taste: creative and meaningful: 3D camera moves, rubber/stretch text, shatter, particles, live counters, formulas and graphs "with life" plus matching sounds. No decoration that explains nothing. Informative visuals (real data, real numbers).
### Easy Go (tech and science reels and long videos)
- Voice: ElevenLabs "Eric" `cjVigY5qzO86Huf0OWal` (eleven_v4, stability 0.6, similarity 0.75). (Older videos used OpenAI cedar, then Adam; Eric is the latest choice. Confirm once per video.)
- Look: depends on the video; propose 2-3 options as stills. Gaming/HUD: cyan #35E6FF + amber #FF8F1F on near-black #06080D, white #F2F5F7, grey #9AA6B2; fonts Barlow Condensed 800, Oxanium 700, Share Tech Mono; corner brackets, glitch, scanlines. Older: ink illustration (Cobalt & Lemon, Teal & Tangerine, Blueprint Lab, Field Manual). Do not reuse the gaming HUD look for non-gaming topics.
- Audience (Saud, 3 Nov 2026): GENERAL audience. Keep scripts simple and not technical, explain how things work at a high level, no jargon (no odometry/SLAM style words), and the whole script must be CONNECTED as one story, not a list of facts.
- Sounds: HUD blips (impact_soft_1, lock_snap_1-3, glitch_3, scan_beep_2, ui_pop_1-4, ui_confirm_2-4, ui_slide_in_1/3, switch_click_1, swish_fast_1/3, reveal_shimmer_1, magic_sparkle_2, tick). Whoosh 1-2 only.
- Posting: 2 a day around 12:00 and 19:00 audience time. Analysis review about 10 Nov 2026.
- Folders: studio/<topic>, no prefix.
### LearnDigit (learning/explainer channel; Digital Technology / AI education; Arduino, AI agent, computer, TinyML)
- Voice: official `QH7aWzMUvUy1UiA5ZZV1` (eleven_v4, 0.5, 0.75, no tags). Older: c6SfcYrb2t09NHXiT80T.
- Look: logo navy #0C161F, off-white #F0EFED, mint #6DD6CB / #79E1D2, L+D mark (only for LearnDigit). Videos used Marker Sketch, PCB green and copper, real logos only from official files.
- Rule: 100% verified accuracy before any video (source-checked script). Seedance (WaveSpeed) clips are atmosphere only, never facts.
- Seedance: 2.5 image-to-video turbo, 720p, about $0.18/s, mute its audio, balance about $3.47, key never printed. Do not animate flat diagrams with it; use for cinematic shots and transformations. First test disliked.
- Folder rule: make the folder with `python3 tools/video.py new "<Title>" --slug <slug> --channel "LearnDigit"`; render output name must equal `<slug>.mp4` exactly; check only ONE folder exists. Label in app: topic "[LearnDigit] ..." and first tag "LearnDigit". Never in the Easy Go tab.

## 2. Audio and build numbers (what we really use)
- Voice build: per-line ElevenLabs job, silence trim, ffmpeg atempo (1.08 for Decision Tree; 1.15 for Gradient Descent when time was tight), gap 0.2-0.3 s between lines, adelay + amix, loudnorm I=-16, then timing.json (start, dur) and words.json from the transcribe job (Whisper). Check every script word is in words.json. Final render loudnorm I=-14, TP=-1.5.
- Sound cues: cue time = visual hit minus 0.04-0.05 s. Each sfx clip capped about 1.1-1.3 s with fade out. Typical volumes: ui_pop 0.12-0.16, tick 0.25-0.3, switch_click 0.12, ui_confirm 0.16, swish 0.12-0.16, impact_soft 0.18-0.2, success_chime 0.10-0.12, rating_ding 0.10-0.14, magic_sparkle 0.10-0.14, data_blips 0.10-0.12, whistle 0.10, rain 0.16, cheer 0.15-0.17. Music about 0.09 base level (x0.6 under voice, x1.4 after voice), fades at the end. Whoosh max 1-2 per video.
- Sound files (public/<video>/sfx, length): ui_pop_1 0.23 s, ui_pop_2 0.24, ui_confirm_1 0.21, switch_click_1 0.29, tick 0.08, impact_soft_1 0.26, swish_fast_1 0.32, magic_sparkle_1 0.86, rating_ding_4 1.87, success_chime_1 2.4, data_blips_1 2.3. AVOID long alarm sounds: error_buzz_1 (1.9 s), power_up_2 (4.8 s), whoosh_hit_3 (3 s).
- Made by us (python/ffmpeg, in studio/public/dt_dt/sfx and dt_dt2/sfx): whistle.wav (2.9 kHz sine, 28 Hz vibrato, 0.5 s), rain.wav (pink noise band 1.5-7 kHz, 1 s), cheer.wav (pink noise band 1.4 kHz, 9 Hz tremolo, 1.2 s). The shared library has 95 ready files in studio/public/weedbot/sfx (414 buildable); no whistle/cheer in it.
- Captions (Shorts): Poppins 700, 58 px, black on white pill, top 1690 px, lines about 4-7 words from words.json. Keep content above y 1640.
- Camera (Decision Tree): CSS perspective 1900, slow rotateX/rotateY orbit (<= 5 deg), shake on impacts.
- Remotion 4 / React 19. Each video: src/<prefix>_<slug>/{common.ts,fonts.ts,Video.tsx}, own entry file, public/<prefix>_<slug>/, tsconfig. Word-time helper K(id, word, nth, lead); cue helper Q(at, file, vol). Never overwrite src/Root.tsx.
- Stills check: `ENTRY=src/<entry>.ts COMP=<Id> SCALE=0.4 node _stills.mjs /tmp/st <seconds...>` then contact sheet. Check every sound file named in the code exists in the video's sfx folder BEFORE packing.
- Pack: `tar czf` -> SendUserFile -> device_commit_files to videos/<slug>/ -> on the Mac `chmod -R u+w` the old folders, `tar xzf --overwrite` in flagship. Render with videos/<slug>/render.sh (npx remotion render ... --codec h264 --crf 18, then ffmpeg loudnorm -14, -c:v copy).
- Jobs: backend/claude_jobs/inbox/<name>.json -> out/<name>/ (speech, transcribe, images, image_edit, import_video, cost_report, ...). App must be running. Transcribe needs the mp3 in backend/claude_jobs/files/. Sound library, music library, 414 sounds.

## 3. Videos made (newest first)
- 1-2 Nov, Saud Ahmad: **Decision Tree** v2 (Saud's script, 141.7 s, real 10-day dataset, Gini gauge, weighted Gini 0.17/0.44/0.50, tree growth; dt_dt2, render_v2.sh; waiting for his render feedback). v1 (72 s, dt_dt) kept. Thumbnail, title, description not made yet. Plan: plans/dt_decision-tree.md.
- 1 Nov, Saud Ahmad: **Gradient Descent** Short (dt_gd, script v5, math verified, thumbnail v5 3D bowl, first fix round done; title "What Is Gradient Descent? How AI Learns (Explained Simply)").
- 31 Oct, Saud Ahmad: **How Do AI Reasoning Models Actually Think?** (dt_rs, about 67 s, thumbnail "AI THINKS?" approved; title/description made).
- 31 Oct: Seedance test for LearnDigit (disliked); LearnDigit "How Does a Computer Work?" (2 Nov: two-folder mistake, see lessons).
- Earlier Saud Ahmad: ChatGPT vs Claude (29 views), RAG types, vector DB, transformer, math for AI, unique ideas, MCP, RL, why AI makes things up, voice agents, prompt vs context.
- Earlier Easy Go and LearnDigit: see VIDEO_LOG.md (robot, neuron, microcontroller, PUBG AI teammate, FDE, CPU vs GPU, drones, induction, inverter, transformer; LearnDigit: AI Agent, Arduino series, I2C, TinyML, ESP32).

## 4. Open items (2 Nov 2026)
- Decision Tree v2: his feedback, thumbnail (code), title, description, SRT, plan -> FINAL later. Gradient Descent: feedback on fix round, SRT, VIDEO_LOG, cost report, FINAL. Reasoning short feedback/SRT/FINAL. LearnDigit Seedance video needs topic. ChatGPT-vs-Claude video, voice-agent FINAL, Easy Go next topic, OpenAI credits, Upwork intro.

## 5. Where the long details live (read when relevant)
SHARED_RULES.md (all rules, close-out, channel folder rule, logos), LESSONS_LEARNED.md (every mistake + check; READ before each video), CAPABILITIES_AND_ACCESS.md, IDENTITY_EASYGO.md, IDENTITY_CHANNEL2.md, VIDEO_LOG.md, VIDEO_MODEL_SEEDANCE.md, ANALYTICS_SAUD_AHMAD.md, plans/*.md (per-video plans), HANDOFF.md.

## 6. Change log
- 2 Nov 2026: videos/ split into 3 channel folders with numbers (section 0c); app code updated.
- 2 Nov 2026 (later): added section 0b, one video at a time, ask before clearing.
- 2 Nov 2026: file created from all memory files plus the Nov Decision Tree / Gradient Descent work (audio numbers, palettes, build recipe).
- 2 Nov 2026: added section 0d, NEVER render in the cloud; give Saud the render commands.
- 2 Nov 2026: A* video (videos/Saud Ahmad/025_astar, slug astar): final script v4 in plans/dt_a-star.md; voice job astar_voice waiting in inbox (needs app running). Colours: black/white/gray + green->yellow search.
- 3 Nov 2026: A* video v02 built: Saud's own script (plans/dt_a-star.md v6), voice says "A star" (ElevenLabs test: plain "A star" sounded right, "Ay star" not needed), 8 s silent search intro then voice, simpler step-by-step visuals, search notes (pentatonic, higher = closer to goal). Render: bash videos/Saud Ahmad/025_astar/render.sh -> astar_v02_final.mp4. Not yet watched.
- 3 Nov 2026: Easy Go audience rule added (general audience, simple, connected story). Robot vacuum video started: plans/easygo_robot-vacuum.md.
- 3 Nov 2026: added section 0e (what the app can do; no excuses). New side project: COTER Global (brother's Abu Dhabi HSE recruitment company) 30-60 s video, idea 1 'From Abu Dhabi to the World', big logo reveal at the end, UAE flag colours, voiceover; Saud will provide the logo.
- 3 Nov 2026: COTER Global video (client project, folder videos/Clients/001_coter-global). Voice chosen: ElevenLabs premade Daniel (onwK4e9ZLuTAKqWW03F9, eleven_multilingual_v2). Logo from Saud: /Users/saudahmad/Desktop/Projects/coter_global_agent/coter-global-agent/backend/assets/poster_logo.png (white C ring + sky-blue arrow on navy #16112F; traced to vector in src/coter/logoPaths.ts). Logo scene v01 built (10 s): particles form the ring, arrow flies in with impact, shine, then COTER / GLOBAL, tagline, UAE flag. Not rendered yet; Saud runs render_logo.sh.

## Rule (3 Nov 2026, Saud): ALWAYS USE THE NEWEST MODELS for upcoming videos on ALL channels
- Voice: ElevenLabs Eleven v4 (model id eleven_v4, launched 28 Sep 2026, most emotive, 90+ languages, inline tags allowed but NOT for plain narration: tags made lines breathy). Use it as the default for new voice jobs; keep multilingual_v2 only when Saud approved a voice made with it (COTER Daniel v2 approved) or when asked.
- Before each new video, check what the newest image / video / voice models are (web search) and use them unless Saud says otherwise. Say which model was used and the cost.
- Images: newest OpenAI image model available to the app. Video: newest Seedance (2.5 turbo at the moment, about $0.18/s, key in backend/.env, never print it).

- 10 Nov 2026: Video library rule - ONE folder per video, numbered versions (highest = upload, file ends _publish), old versions in old/, nothing deleted until FINAL, always answer Saud in English. See SHARED_RULES.md 'VIDEO FILES'. Tools: video.py render/finish/tidy/check/latest.
- 10 Nov 2026: Library tidied with Saud's approval: duplicates merged (dt-astar->025_astar, LearnDigit 009/010->008, 015->014, Saud Ahmad 019->013), _final files renamed to _vNN_publish, older versions moved to old/. Full undo log: videos/_migration/tidy_20261110.log. Nothing deleted.
