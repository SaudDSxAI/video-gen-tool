# ROADMAP: new tools to add (agreed idea list, 23 Oct 2026)
Status: PLANNING ONLY. Saud wants to talk and define all tasks first. Do NOT build anything until he says to start.

## Chosen so far
1. Title and keyword research: search what people look for before picking a topic, so topics are not guesses.
2. Auto-start for the app: make start.sh (ports 8010/3010) start on its own so claude jobs always run.

## Other ideas (not chosen yet)
- Animated captions burned into every video (we already have word times).
- Thumbnails in the video's own style and colours.
- Upload and scheduling to YouTube/Instagram (Saud approves each post first).
- Weekly analytics review (Easy Go export in Downloads) to choose topics, hooks, lengths.
- Hindi/Urdu versions with his cloned voice.
- Automatic final check (silence, clipped words, volume jumps, length limit).
- Backups (git or cloud copy) of scripts, code, voice files.

## Task: make videos sound less "AI" (added 23 Oct 2026, from Saud)
Reason: viewers comment that the videos feel AI. Saud thinks the main problems are the script wording and that everything is "too clear" (too tidy and perfect). Reinforcement Learning is already POSTED (do not rebuild it). Apply from the NEXT video on.
- Script: write the way Saud speaks. Short sentences, contractions, a few "so" / "okay" openers. Mix long and short lines, leave a thought a little unfinished sometimes.
- Add Saud's own opinion or a small personal story in each video ("I tried this myself and...").
- Avoid stock AI phrases: "Imagine...", "The key idea is simple", "That's <topic>", fixed hook-steps-"Follow for more" pattern.
- Voice: less perfect and less even. Uneven pauses and speed (no fixed gap between lines), maybe record some lines himself.
- Visuals: vary the style per video, fewer glossy AI pictures, more drawn/real elements, maybe his face or real screen recordings.
- Before writing each script, check these points and show the script first for approval as usual.
- Ask Saud for example comments (video + exact words) to see what they point at.
- Music/sounds with ElevenLabs (Music API, sound effects): Saud already has a paid account; check that the plan covers the API and read the music terms for YouTube use. Not the cause of the AI feeling; low priority.

## Task: render speed (added 23 Oct 2026, from Saud)
Problem: renders on Saud's Mac are too slow. Example: induction video (113 s) took 342.6 s (about 5.7 min); RL (about 130 s) is similar.
To define together before building: where the time goes (heavy effects, blurs/shadows, image sizes, concurrency setting), options such as Remotion concurrency/GPU flags, lighter scene effects, smaller pictures, render chunks in parallel, or rendering in the cloud. Ask Saud what render time he would be happy with.

## Task: better Remotion graphics (added 23 Oct 2026, chosen by Saud: items 2, 3, 4, 6, 7)
Planning only. Define the details together before building.
- 2. Moving camera: slow push-ins, pans, big-to-tiny zooms (like induction hob -> atoms).
- 3. More natural motion: staggered arrivals, small overshoot, nothing perfectly still, layers at different speeds for depth.
- 4. Hand-made texture: paper grain, rough hand-drawn outlines, soft shadows (breaks the "perfect computer" look).
- 6. 3D scenes with Three.js (@remotion/three): rotating chips, magnets, boards. Most work and slower renders, so test render time first (see render speed task).
- 7. Different style per video: new layout, colours and animation rhythm each time, not one template.
- NOT chosen: more drawn graphics replacing AI pictures (1), real screen recordings/face (5), Lottie/Rive (8). Can revisit.
Link: the "less AI" task and the render speed task.

## Task: new graphics tools outside Remotion (added 23 Oct 2026, chosen by Saud: these three)
Planning only. Test small before using in a real video. Check render time each time (see render speed task).
1. Three.js scenes in Remotion (@remotion/three) + free CC0 3D models (Kenney, Quaternius, KayKit, Poly Haven; Smithsonian/NASA need licence check; CC-BY models need credit) + react-postprocessing (bloom, depth of field, film grain/noise, vignette). Needs Chromium option gl: "angle". Speed effect unknown, measure.
2. Blender (free): render high-quality 3D (chips, magnets, circuits) once, export with transparent background (video or PNG frames), place in Remotion as a clip. Should render faster than live 3D. (Based on general knowledge; no guide found in the search.)
3. Manim (free, Python): math/science animation (equations, graphs, neural networks, loss curves, gradient descent, attention). Best for the Saud Ahmad channel. Separate slow render, add the clips into the video.
Not chosen: Skia, Lottie, Rive, GSAP/Anime.js (Remotion's own spring/easing covers most of it).

## Task: "Post manually" helper in the app (added 23 Oct 2026, asked by Saud)
Why: Saud posts manually (he does not like the automatic upload used for Easy Go). Finding the right Chrome profile, channel and video takes too long.
Facts: the app is a Next.js website (frontend, port 3010), not Electron, so YouTube Studio cannot be embedded inside it (YouTube blocks being framed). The app already has an API upload for one connected channel (publish-options.tsx, videos/[id]/page.tsx, posted-chips.tsx). Saud uses a DIFFERENT CHROME PROFILE for each of his 3 channels (Easy Go, Saud Ahmad, LearnDigit).
Plan (draft, details still to agree):
- On each video page: a "Post manually" box with a channel picker (3 channels).
- One click opens the YouTube Studio upload page in the right Chrome profile (backend runs locally on his Mac, e.g. macOS: open -na "Google Chrome" --args --profile-directory="<profile>" "<url>"). Saud maps each channel to a Chrome profile once (the app can read the profile list from Chrome's Local State file to show a dropdown). Possibly also the channel ID for a direct Studio link.
- Beside it: title, description and tags with copy buttons; thumbnail download (if one exists); button to show the mp4 in Finder (or download) for drag and drop.
- Saud presses publish himself. Nothing is posted automatically.
- Limit: Studio cannot be pre-filled from a link, so he pastes title/description.
- DECIDED (yes): an "I posted it" button that marks the video as posted on that channel and saves the YouTube link (posted-chips already exist).
Do not build until Saud says start.
