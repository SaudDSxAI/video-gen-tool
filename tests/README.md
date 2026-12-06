# Tests

Standard library only (no pytest needed). From the project folder:

```
python3 -m unittest discover -s tests -t tests -v
```

| File | What it checks |
|---|---|
| `test_voice.py` | script -> one line per sentence; silence trimming from the waveform (never inside speech); fixed gaps; TOTAL; word times stay inside their sentence and snap to real sound onsets; the real assembly with ffmpeg (skipped if ffmpeg is missing): trim margins, gaps, channel speed, voice.wav length = TOTAL, other plan.json keys kept |
| `test_plan_validation.py` | the checks before a render (TOTAL, voice_end, clips, keys the composition reads, voice.wav length, scene frames) and scenes following the voice (`voice_from`) |
| `test_checkout_commit.py` | checkout -> commit: undo point, timeline rev + 1, clips moving with their scene, conflict with a change in the app saves nothing, broken JSON refused |
| `test_timeline_and_library.py` | Studio timeline save (rev check, an unreadable file is kept, never replaced), New video never reuses a folder, the Studio's base render is never its own export |

Every test works in a temporary folder: no real video, plan.json or voice.wav is touched.
