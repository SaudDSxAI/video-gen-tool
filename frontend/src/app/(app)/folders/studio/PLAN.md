# Studio editor: CapCut parity plan

Goal: the Studio page looks and works like CapCut desktop. Every track is independent.
Preview and export use the SAME look code (look.ts), so what you see is what gets rendered.

## Files
- model.ts   timeline v2 (tracks, clips, keyframes, animations, transitions, adjust, crop, mask...). SHARED.
- look.ts    timeline + time -> styles (renderPlan). Catalogs: animations, transitions, filters, effects, blends. SHARED.
- fonts.ts   fonts from studio/public. SHARED.
- engine.ts  player clock; syncs every <video>/<audio>.
- stage.tsx  the player canvas (draws renderPlan), drag / scale / rotate handles.
- left-panel.tsx, inspector.tsx, page.tsx  CapCut UI.
- Export: studio_mcp/exporter.py copies the SHARED files into studio/src/studio_timeline/shared/ and renders
  studio/src/studio_timeline_entry.ts (StudioTimeline) with Remotion; plain ffmpeg builder is the fallback.

## Done (16 Nov 2026)
Phase 1: independent tracks, import / drag anywhere / "+" at playhead, new tracks on drop, track lock / hide / mute,
split, delete left/right, duplicate, copy/paste, freeze frame, magnet, snapping, zoom, rev-guarded autosave, export.
Phase 2: CapCut dark look (cyan accent, Player panel with HH:MM:SS:FF timecode, Ratio menu, full screen);
left tabs Media / Audio (music + sound effects library, imported) / Text (12 templates) / Stickers (emoji) /
Effects (16) / Transitions (15) / Captions (from the voice timing) / Filters (16) / Adjustment layer / Progress;
inspector tabs Video (transform with keyframes, mirror/flip/rotate, fit/fill, blend modes, opacity, crop, mask,
transition, reverse) / Audio (volume dB + keyframes, fades, loop, normalize loudness, enhance voice, reduce noise,
extract audio) / Voice changer (9) / Speed / Animation (in, out, combo) / Adjust (filter + 9 sliders) / Text
(font, weight, size, colour, italic, underline, caps, align, spacing, line height, wrap, stroke, background, shadow);
project Details: ratio, canvas background (black / colour / blur), frame rate;
timeline: select / split mode, multi-select (shift / cmd click, box select, Cmd+A), group move, right-click menu,
split all tracks (Cmd+Shift+B), markers (M), keyframe diamonds, transition marks, record voiceover;
preview: click to select, drag to move, corner handles to scale, top handle to rotate;
Export dialog: resolution 480p-4K, 24-60 fps, quality; progress in the top bar.

## Later
Speed curves, chroma key / remove background, stabilize, auto captions for any audio (speech-to-text),
beat detection, keyframe easing curves, compound clips / groups, templates.
