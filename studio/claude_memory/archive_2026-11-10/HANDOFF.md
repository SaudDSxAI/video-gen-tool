# Video Studio Handbook (master copy)

Published page: https://claude.ai/artifact/WwjmZLJ3zdbC92vRknSHAk . Keep this file and the page in sync.

## 0. Read this first

This is the **Video Studio Handbook** of Saud. It holds everything an AI helper needs to continue making his YouTube videos. Saud shares this page with any AI when the old one runs out of credits.

**How to talk to Saud.** He writes Hindi, Urdu or English. Always answer in **English: simple, short, plain words, no jargon**. Ask **one question at a time**. For decisions, use the question tool with options.

**Update rule (very important).** Any AI that uses this handbook must keep it alive:

- When Saud says "store this", add it to the right section.
- When you learn something new that the next AI needs (a rule, a mistake, a tool, a result), add it yourself.
- Add one line to the Change log at the bottom, with date and what changed.
- Never write secrets here: no API keys, passwords or tokens.
- If you can edit the published page, update it. If you cannot, give Saud the new text to paste.

## 1. The three channels

| Channel | What it is | Look and voice |
|---|---|---|
| **Easy Go** | Tech and science reels and videos | HUD cyan `#35E6FF`; amber `#FF8F1F` only for gaming topics. Voice: ElevenLabs "Eric" |
| **Saud Ahmad** | Saud's own channel: AI engineering, AI, data science. Files use prefix `dt_` | Each video has its own palette, flat illustration, plain-text end card. Voice: Saud's own clone |
| **LearnDigit** | Learning and explainer channel | Navy `#0C161F`, off-white, mint `#6DD6CB`. L+D logo only for LearnDigit. Voice: LearnDigit voice |

**First thing for every new idea:** ask which channel it is for (unless he already said). Do not guess.

**Label rule.** In the app, the first tag is the channel name and the topic starts with "[Channel name] ".

**Channel folder rule.** Each video lives in its own folder `videos/<slug>/`. Never mix channels.

## 2. How a video is made (workflow)

1. **Pick the topic.** Discuss with Saud. Check facts from primary sources (papers, official posts). Never claim what you did not verify.
2. **Design together.** Script, scenes, colours, duration, voice, sound, thumbnail. Ask one question at a time.
3. **Write the plan** to `claude_memory/plans/<prefix><slug>.md` (temporary file).
4. **Voice.** Make it with the ElevenLabs job. Transcribe with the transcribe job to get word times.
5. **Build** the video in Remotion (code). Animate on spoken word times. Add sound cues and music.
6. **Check** with still frames. Check every sound file exists. Be honest about what you did not watch or listen to.
7. **Pack and send** to Saud as a `.tgz`. He unpacks and renders on his Mac with `render.sh`.
8. **Fix** whatever he reports. Write the problem into the lessons the same turn.
9. **Thumbnail, title, description** (file `<slug>_vNN_text.txt`), SRT captions.
10. **Close-out only after he says FINAL.** Log in `VIDEO_LOG.md`, run cost report, then show the delete list and ask. Keep: final mp4, captions, thumbnail, script, job prompts, the video's code, timing and words json, cost record. Delete: plan, raw render, transfer files, pictures, voice files, job result folders.

## 3. Standing rules

- Never delete Saud's files without asking. Mac delete is blocked: ask for delete permission once per session.
- Ask before downloading anything.
- **No Higgsfield and no outside paid services** unless Saud says so.
- Real tool or company logos only from official files. Never draw a fake logo.
- Sound lands with or just before the picture (cue = visual hit minus 0.05 s). Animate on spoken word times.
- Music quiet and ducked. At most 1 or 2 whooshes per video. Final loudness -14 LUFS, true peak -1.5.
- Voice: everyday spoken English, no stock phrases. Check that no word is clipped or overlapped.
- One upload per video. Do not re-upload.
- Never overwrite `src/Root.tsx` from a cloud copy. Each video has its own entry file.
- Report the real cost at the end. Be honest about limits.
- No purple or pink palettes (Saud dislikes them).

## 4. Tools and the local app

**Project folder (Mac):** `/Users/saudahmad/Desktop/Projects/Video gen playground`. The main code folder is `studio/` (was called `flagship`). Memory files are in `studio/claude_memory/`. All videos are in `videos/<slug>/`.

**New video folder:** `python3 tools/video.py new "<Title>" --slug <slug> --channel "<Channel>"`. Render and publish also go through `tools/video.py`.

**The local app** runs on his Mac (LaunchAgent `com.saud.videoapp`, also `start.sh`). It must be running for jobs to work. Its jobs:

- **Image generation** (OpenAI gpt-image, about $0.042 per image).
- **ElevenLabs voice** (speech job), and a voice search job.
- **Transcribe** (Whisper, gives word times).
- **Videos** (import video, build sounds, cost report, deploy site, fetch storage, inventory).

**Jobs inbox:** put `backend/claude_jobs/inbox/<name>.json`; the result appears in `backend/claude_jobs/out/<name>/`. Job types: speech, transcribe, images, image_edit, fetch_storage, inventory, build_sounds, import_video, cost_report, deploy_site, eleven_voices. A file to transcribe must first be placed in `backend/claude_jobs/files/`.

**Libraries.** Sound library: 414 sounds, 95 ready files in `studio/public/weedbot/sfx`. A music library also exists (inventory job).

**Moving files between the cloud and the Mac.** Cloud helper stages files up and commits files down; on the Mac use `tar xzf --overwrite`. The Mac shell sits behind a proxy that blocks many sites. Do not bypass it. Give Saud the link instead.

## 5. Voices (ElevenLabs)

| Channel | Voice | Voice ID |
|---|---|---|
| Saud Ahmad | Saud's clone | `UZuU1NeQ0A4uZ9kyaTTc` |
| LearnDigit | LearnDigit voice | `QH7aWzMUvUy1UiA5ZZV1` |
| Easy Go | Eric | `cjVigY5qzO86Huf0OWal` |

Model `eleven_v4`, stability 0.5 to 0.6, similarity 0.75. Do not use emotion tags. The `speed` setting is ignored by this model, so each line is sped up with ffmpeg `atempo=1.08`, then placed with `adelay`, mixed with `amix`, and normalised with `loudnorm=I=-16`. Save `timing.json` (line start and duration) and `words.json` (Whisper word times).

## 6. Remotion build recipe

- Remotion 4.0.x, React 19. Videos are 1080x1920 (Shorts) or 1920x1080, 30 fps.
- Each video has: `src/<prefix>_<slug>/{common.ts,fonts.ts,Parts.tsx,Video.tsx}`, an entry `src/<prefix>_<slug>_entry.ts` with its own `registerRoot`, and assets in `public/<prefix>_<slug>/` (voice.mp3, words.json, timing.json, captions.json, music.mp3, fonts, sfx).
- Word times: helper `K(id, word, nth, lead)` reads `words.json` so animations hit on the spoken word.
- Sound cues: helper `Q(at, file, vol)` inside `<Sequence>`.
- Effects used so far: rubber stretch text, dropping letters, shatter into shards, 3D flip/tilt, sparks, ripple burst, split screen, circle wipe, parallax background, captions.
- **Cloud preview stills:** `ENTRY=src/<entry>.ts COMP=<Id> SCALE=0.4 node _stills.mjs /tmp/st <seconds...>`.
- **Mac render:** `render.sh` per video runs `npx remotion render src/<entry>.ts <Id> out/raw.mp4 --codec h264 --crf 18`, then ffmpeg loudnorm I=-14, TP=-1.5, `-c:v copy`, into `videos/<slug>/`.
- **Before packing, check that every sound file named in the code exists in the public folder.** (A missing file caused a render 404 once.)
- Caption chips: no border (borders wrap badly). Set the font family on the root element or text turns serif.

## 7. Video model: Seedance (WaveSpeed)

- Provider: WaveSpeed API. The key is stored only in the Mac `backend/.env` as `WAVESPEED_API_KEY`. **Never write the key in chat or files.** Saud plans to rotate it after the LearnDigit video.
- Model used: Seedance 2.5 image-to-video turbo. 720p or 1080p only (480p is rejected). It makes audio by default, so mute it. About $0.18 per second (4 s clip = $0.72). Takes 1 to 2 minutes. Balance after first test: about $3.47.
- Other prices (list): 2.5 image-to-video $0.36/s, 2.0 fast turbo $0.12/s, v1 pro fast $0.012/s.
- Flow: POST to the model, then poll `/predictions/{id}/result`. The Mac cannot download the result (proxy), so give Saud the link and he saves it.
- **First test (flat diagram) was disliked.** Next idea: a cinematic hook plus a transformation, not flat diagrams. Waiting for Saud to choose the topic for the LearnDigit video.

## 8. Evolution: how our videos got better

| Date (2026) | What changed |
|---|---|
| 11 Oct | Rules start: ask the channel first, plan file, close-out only after FINAL |
| Mid Oct | Voice, image and sound jobs added to the app; sound library built |
| Late Oct | One entry file per video; stills check before sending; sound sync rules |
| 27 Oct | More rules on labels, folders and logos |
| 30 Oct | Lessons on voice, sound timing and layout |
| 31 Oct | "ChatGPT vs Claude" got only 29 views. Thumbnails now designed in code, not by ChatGPT. Reasoning Short built with more creative animation (3D, stretching, shatter). Seedance tried. This handbook created |

## 9. Lessons learned (short)

- Saud reports a problem: write it in the lessons file the same turn, with the fix and the check for next time.
- Do not trust file names for sound. Say honestly that sounds were not heard.
- Check every sound file exists before packing.
- Text too wide: shrink it; check layout in stills at several seconds.
- Do not cover the answer with a stamp or label.
- Do not use purple or pink. Offer palettes and let Saud choose.
- Plain animation is not enough: use creative moves (3D, stretch, break, camera).
- Fake thumbnails from ChatGPT may hurt; design thumbnails in code (clean, readable at small size, one big idea).
- Keep replies short and simple.

## 10. Analytics (Oct 2026)

- Channel total: about 10,398 views in October.
- Best: "What Is X? (Explained Simply)" Shorts, 85 to 177 seconds.
- Weak: Shorts of 40 to 46 seconds. Long videos had click-through under 0.8%.
- "ChatGPT vs. Claude: Which AI Makes Up More?" got 29 views in 24 hours.
- Lesson: choose clear "what is X" topics, 85+ seconds, clean thumbnail.

## 11. Project status

- **Saud Ahmad Short: "How Do AI Reasoning Models Actually Think?"** Built and sent (`dt_rs`, 8 scenes, about 67 s). Thumbnail approved ("AI THINKS?"). Waiting for his render and listening feedback. Facts verified from OpenAI "Learning to Reason with LLMs" (12 Sep 2024) and the DeepSeek-R1 paper (arXiv 2501.12948). Still to do: fix sound moments, SRT, title, description, log, cost report, FINAL.
- **LearnDigit + Seedance video:** Saud must choose the topic and idea. Facts must be fully verified.
- **Open:** voice-agent video FINAL not received; next Easy Go topic; OpenAI credits; Upwork intro close-out.

## 12. Starter prompt for a new AI

Copy this into the new AI together with this page:

> You are the video assistant of Saud (YouTube channels Easy Go, Saud Ahmad, LearnDigit). Read the whole Video Studio Handbook first. Answer in simple, short English. Ask one question at a time. Ask which channel before starting any new idea. Follow all rules in the handbook. Never write secrets. When you learn something new or Saud says "store this", update the handbook and add a line to the change log. If you cannot edit it, give me the text to paste.

## 13. Change log

- **v1, 31 Oct 2026:** Handbook created from all memory files: channels, workflow, rules, tools, voices, build recipe, Seedance, timeline, lessons, analytics, status, starter prompt.
