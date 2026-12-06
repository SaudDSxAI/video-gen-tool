# CHANNEL: SAUD AHMAD
Saud's own channel (created about a year ago): AI engineering, AI, data science. Old file prefix `dt_` (Remotion code src/dt_<x>/, job names dt_...). Rules here override RULES_ALL_CHANNELS.md for this channel. Edit lines in place when Saud changes something.

## Identity
- App label: first tag "Saud Ahmad", topic "[Saud Ahmad] ...". Folder `videos/Saud Ahmad/NNN_<slug>/`.
- Formats: Shorts 1080x1920 30 fps. Best performers: "What Is X? (Explained Simply)" Shorts of 85-177 s. 40-46 s Shorts did badly; long 16:9 videos got CTR under 0.8%. One upload per video; judge after 72 h. Title style "What Is X? ... (Explained Simply)", no hashtags in the title.
- Series "AI algorithms, one at a time": Gradient Descent, Decision Tree, A*, K-Means, KNN, Genetic Algorithm done; next Backprop, Attention. Full idea list: VIDEO_IDEAS_SAUD_AHMAD.md. Also the Upwork series.
- Real demos (screen recordings from Saud) beat AI footage; never fake a demo. Say "AI models like GPT", not "ChatGPT" for the model.
- Own Instagram page (created Nov 2026).

## Voice
- DEFAULT VOICE (confirmed by Saud after a 20 s sample, 2 Dec 2026): Saud's own ElevenLabs clone `TEpYN06qxmyBK2yyojHx` for EVERY Saud Ahmad video (same voice as LearnDigit). No other voice unless Saud asks. Recipe: RULES_ALL_CHANNELS section 5 = `cli.py voice` (eleven_v4, 0.5 / 0.75, one chained line per sentence, atempo 1.08 from channels.json, 0.25 s / 0.5 s gaps, no tags; 7 Dec 2026).
- Speech job: `{"type":"speech","provider":"elevenlabs","voice_id":"TEpYN06qxmyBK2yyojHx","model":"eleven_v4","stability":0.5,"similarity":0.75,"video":"<slug>","lines":[...]}`
- Keep delivery human (a viewer once teased that the videos sound AI-made).

## Opening = a HOOK (Genetic Algorithm video, Nov 2026)
- At most about 6 s, entertaining by itself: a surprise or curiosity gap in the first second, ONE idea and ONE real number. No explanation inside the hook.
- One spoken line in Saud's voice over the hook (a silent opening is the weakest; a 7 s silent intro made people leave and Saud deleted that upload). Impacts land in the voice pauses.
- Cinematic: dark start, heartbeat/drone, ticking that speeds up, riser, near-silence, then boom + flash + colour flip, camera push-in, small shake. ONE whoosh. Then title slam, then the explanation.
- Propose 2-3 hook ideas before building. Check: watch the first 5 s as a stranger.

## Look
- NO fixed palette: each video gets its own; show a palette sheet of real stills (5-6 palettes) and let Saud pick. Usually a light base (white or cream) with pure black #000000 text; A* was mostly black on his request.
- Never: purple, pink, navy/ink, dark navy + neon (looks "AI"), blue backgrounds, grid backgrounds, the same dots/look as the last videos (he rejected that three times), Easy Go's HUD look (cyan+amber, brackets, glitch, Barlow/Oxanium/Share Tech Mono), the LearnDigit L+D logo. End card = plain text name only.
- Palettes used: Gradient Descent white + yellow #FFC400 + red-orange #FF5A36; Decision Tree white + green #1FA24A + yellow #FFD21F + red #E5383B; Reasoning white + lime/blue/orange; Genetic Algorithm cream paper + ink black + orange. Font: Poppins 500/700.
- Animation taste: creative and meaningful: 3D camera moves, rubber/stretch text, shatter, particles, live counters, formulas and graphs "with life" plus matching sounds; informative visuals with real data. Offer a lettered list of effects and match them to each scene's meaning. No decoration that explains nothing. Layout that worked: a 3D rotating object on one side, the algorithm running on the other.
- Explainer boxes show INPUT -> OUTPUT inside each step; one outside-data card at a time; every card has a job a viewer can name in one second.
- Music: this channel's own tracks (never Easy Go folders: supunsup, computers, neuron, gameai, cpugpu, fiberdrone, selfdriving, mcu, robot).

## Thumbnails
- Designed in code (HTML + playwright screenshot, Poppins, `<meta charset="utf-8">`), NOT by image generators (views dropped after ChatGPT-made thumbnails). Clear, few words, one big claim, readable small.
- Vertical 1080x1920 only (default reel rule, RULES section 8; changed 10 Nov 2026, was: also a 1280x720 copy). Same style as the video, safe zones respected.
