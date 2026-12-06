> ALLOWED (Saud, 2 Dec 2026): Seedance via WaveSpeed may be used for video clips. Always say the cost first (RULES section 13).


# Video model (Seedance via WaveSpeed): what we know (31 Oct 2026)

Status: back ON for tests. Parked code: backend/_removed/seedance.py. Test runner: videos/seedance-test/sd_run.py.
Key: WAVESPEED_API_KEY is in backend/.env (Saud will rotate it after the LearnDigit test video). NEVER print it in chat, logs or files.

## Facts checked with the API (31 Oct)
- Balance check: GET /api/v3/balance. After the test: $3.47 left.
- Latest model: bytedance/seedance-2.5/ (image-to-video, text-to-video, reference-to-video, video-extend, video-edit; "-turbo" variants are cheaper).
- Test: seedance-2.5/image-to-video-turbo, 4 s, 720p only (480p is rejected for 2.5; allowed 720p/1080p). Cost $0.72 for 4 s (about $0.18/s). generate_audio is ON by default: mute/remove it (we use our own voice and sounds).
- Older, cheaper: seedance-v1-pro-fast (about $0.012/s, 480p), seedance-2.0-fast turbo about $0.12/s (list price).
- Clip takes about 1-2 minutes. Poll /predictions/<id>/result. The Mac proxy BLOCKS downloading the output (403): do not bypass; give Saud the link and he saves it into the video folder.

## Lessons
- Saud disliked the test: a flat cartoon Arduino board with a camera push-in looks boring. Do NOT use the video model to animate flat diagrams.
- Use it for what drawings cannot do: realistic cinematic shots (macro circuit flyover, drone/robot scenes), transformations (real object -> our flat diagram), subtle moving backgrounds, consistent object across shots (reference-to-video).
- LearnDigit needs 100% accuracy: clips are atmosphere only. Facts (pins, wiring, numbers) come from our own animation. No hands doing tasks, no loose effect words (past clips invented hands, smoke).
- Always state the cost first. About $0.18 per second at 2.5 turbo 720p.
