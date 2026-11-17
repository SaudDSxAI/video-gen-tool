/**
 * How the picture looks at time t -- the ONE place that turns the timeline into styles.
 * Used by the browser preview (stage.tsx) and by the export (studio/src/studio_timeline, via a copy made at export
 * time), so what you see while editing is what gets rendered. SHARED FILE: only import ./model and ./fonts here.
 *
 * renderPlan(tl, t, k) -> a bottom-up list of items. "media" / "text" items are layers; a "wrap" item (effect, filter or
 * adjustment layer) applies to EVERYTHING listed before it, like CapCut's effect / filter / adjustment tracks.
 * k = screen pixels per canvas pixel (1 in the export).
 */
import type { CSSProperties } from "react";
import { type Adjust, type Clip, type Timeline, type Track, RENDER, clamp, end, filePos, kfValue, nextAdjacent, prevAdjacent } from "./model";
import { fontStack } from "./fonts";

type CSS = CSSProperties;

// ---------------------------------------------------------------- catalogs (names shown in the app)
export const ANIM_IN: [string, string][] = [
  ["fade", "Fade in"], ["zoom_in", "Zoom in"], ["zoom_out", "Zoom out"], ["slide_left", "Slide left"], ["slide_right", "Slide right"],
  ["slide_up", "Slide up"], ["slide_down", "Slide down"], ["rotate", "Rotate"], ["spin", "Spin"], ["bounce", "Bounce"], ["blur", "Blur in"],
];
export const ANIM_OUT: [string, string][] = [
  ["fade", "Fade out"], ["zoom_in", "Zoom in"], ["zoom_out", "Zoom out"], ["slide_left", "Slide left"], ["slide_right", "Slide right"],
  ["slide_up", "Slide up"], ["slide_down", "Slide down"], ["rotate", "Rotate"], ["spin", "Spin"], ["blur", "Blur out"],
];
export const ANIM_LOOP: [string, string][] = [
  ["pulse", "Pulse"], ["swing", "Swing"], ["shake", "Shake"], ["float", "Float"], ["flicker", "Flicker"], ["spin_slow", "Rotate"], ["zoom_slow", "Slow zoom"],
];
export const TEXT_ANIM_IN: [string, string][] = [["typewriter", "Typewriter"], ...ANIM_IN];
export const TRANSITIONS: [string, string][] = [
  ["dissolve", "Dissolve"], ["fade_black", "Fade to black"], ["fade_white", "Flash white"], ["slide_left", "Slide left"],
  ["slide_right", "Slide right"], ["slide_up", "Slide up"], ["slide_down", "Slide down"], ["wipe_left", "Wipe left"],
  ["wipe_right", "Wipe right"], ["wipe_down", "Wipe down"], ["circle", "Circle"], ["zoom_in", "Zoom in"], ["zoom_out", "Zoom out"],
  ["blur", "Blur"], ["spin", "Spin"],
];
export const FILTERS: { name: string; adj: Adjust; css?: string }[] = [
  { name: "Vivid", adj: { saturation: 0.5, contrast: 0.2 } },
  { name: "Bright", adj: { brightness: 0.22, exposure: 0.1 } },
  { name: "Warm", adj: { temperature: 0.6, saturation: 0.1 } },
  { name: "Cool", adj: { temperature: -0.6 } },
  { name: "Sunset", adj: { temperature: 0.8, saturation: 0.3, hue: -8 } },
  { name: "Teal & Orange", adj: { temperature: 0.3, saturation: 0.3, contrast: 0.2 } },
  { name: "Pastel", adj: { saturation: -0.3, brightness: 0.15, fade: 0.3 } },
  { name: "Fade", adj: { fade: 0.5, saturation: -0.2 } },
  { name: "Film", adj: { contrast: 0.15, saturation: -0.15, fade: 0.2, vignette: 0.3 } },
  { name: "Vintage", adj: { contrast: -0.1, fade: 0.3, vignette: 0.4 }, css: "sepia(0.4)" },
  { name: "Moody", adj: { brightness: -0.2, saturation: -0.3, temperature: -0.3, vignette: 0.3 } },
  { name: "Dramatic", adj: { contrast: 0.45, saturation: -0.25, brightness: -0.1, vignette: 0.5 } },
  { name: "Sepia", adj: {}, css: "sepia(0.85)" },
  { name: "B&W", adj: { contrast: 0.2 }, css: "grayscale(1)" },
  { name: "Noir", adj: { contrast: 0.6, brightness: -0.1, vignette: 0.6 }, css: "grayscale(1)" },
  { name: "Mono", adj: {}, css: "grayscale(1)" },
];
export const EFFECTS: [string, string][] = [
  ["shake", "Shake"], ["zoom_pulse", "Zoom pulse"], ["flash", "Flash"], ["strobe", "Strobe"], ["glitch", "Glitch"], ["rgb_split", "RGB split"],
  ["blur", "Blur"], ["dreamy", "Dreamy glow"], ["vignette", "Vignette"], ["grain", "Film grain"], ["old_film", "Old film"],
  ["bw", "Black & white"], ["neon", "Neon"], ["letterbox", "Letterbox"], ["fade_black", "Fade to black"], ["fade_from_black", "Fade from black"],
];
export const BLENDS: [string, string][] = [
  ["normal", "Normal"], ["multiply", "Multiply"], ["screen", "Screen"], ["overlay", "Overlay"], ["darken", "Darken"], ["lighten", "Lighten"],
  ["color-dodge", "Color dodge"], ["color-burn", "Color burn"], ["hard-light", "Hard light"], ["soft-light", "Soft light"], ["difference", "Difference"],
];
export const ADJ_KEYS: [keyof Adjust, string, number, number][] = [
  ["brightness", "Brightness", -1, 1], ["contrast", "Contrast", -1, 1], ["saturation", "Saturation", -1, 1], ["exposure", "Exposure", -1, 1],
  ["temperature", "Temperature", -1, 1], ["hue", "Hue", -180, 180], ["fade", "Fade", 0, 1], ["vignette", "Vignette", 0, 1], ["blur", "Blur", 0, 1],
];

// ---------------------------------------------------------------- helpers
export const cssColor = (c?: string) => {
  if (!c) return undefined;
  const [hex, a] = c.split("@");
  if (!a || !/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};
const easeOut = (p: number) => 1 - Math.pow(1 - clamp(p, 0, 1), 3);
const easeOutBack = (p: number) => { const c1 = 1.70158, c3 = c1 + 1, x = clamp(p, 0, 1) - 1; return 1 + c3 * x * x * x + c1 * x * x; };
const pos = (x: number) => Math.max(0, x);

/** adjust values (+ extra css) -> a CSS filter string and an optional vignette overlay. */
export function adjCss(adj: Adjust | undefined, amount = 1, extra = "", k = 1): { filter: string; vignette: number; fade: number } {
  const a = adj ?? {};
  const v = (x?: number) => (x ?? 0) * amount;
  const parts: string[] = [];
  const br = 1 + v(a.brightness) * 0.6 + v(a.exposure) * 0.5 + v(a.fade) * 0.08;
  if (Math.abs(br - 1) > 1e-3) parts.push(`brightness(${br.toFixed(3)})`);
  const co = 1 + v(a.contrast) * 0.8 - v(a.fade) * 0.35;
  if (Math.abs(co - 1) > 1e-3) parts.push(`contrast(${co.toFixed(3)})`);
  const tp = v(a.temperature);
  const sa = 1 + v(a.saturation) + Math.abs(tp) * 0.15;
  if (Math.abs(sa - 1) > 1e-3) parts.push(`saturate(${Math.max(0, sa).toFixed(3)})`);
  if (tp > 0) parts.push(`sepia(${(tp * 0.35).toFixed(3)})`);
  const hue = v(a.hue) + (tp < 0 ? tp * -18 : 0);
  if (Math.abs(hue) > 0.1) parts.push(`hue-rotate(${hue.toFixed(1)}deg)`);
  if (v(a.blur) > 0) parts.push(`blur(${(v(a.blur) * 24 * k).toFixed(2)}px)`);
  if (extra) {
    const m = amount < 1 ? extra.replace(/\(([\d.]+)\)/g, (_s, n) => `(${(Number(n) * amount).toFixed(3)})`) : extra;
    parts.push(m);
  }
  return { filter: parts.join(" "), vignette: clamp(v(a.vignette), 0, 1), fade: clamp(v(a.fade), 0, 1) };
}
export const vignetteCss = (v: number): CSS => ({ position: "absolute", inset: 0, pointerEvents: "none", background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,${(0.85 * v).toFixed(3)}) 100%)` });

/** clip animation (in / out / loop) at time t -> extra transform / opacity / blur, and the share of text shown. */
export function animAt(c: Clip, t: number, W: number, H: number) {
  const r = { dx: 0, dy: 0, s: 1, rot: 0, op: 1, blur: 0, chars: 1 };
  const tau = t - c.start;
  const apply = (type: string, p: number) => {   // p: 0 = fully out, 1 = fully in
    const e = easeOut(p);
    switch (type) {
      case "fade": r.op *= e; break;
      case "zoom_in": r.s *= 0.5 + 0.5 * e; r.op *= e; break;
      case "zoom_out": r.s *= 1.6 - 0.6 * e; r.op *= e; break;
      case "slide_left": r.dx += (1 - e) * W * 0.6; r.op *= e; break;
      case "slide_right": r.dx -= (1 - e) * W * 0.6; r.op *= e; break;
      case "slide_up": r.dy += (1 - e) * H * 0.35; r.op *= e; break;
      case "slide_down": r.dy -= (1 - e) * H * 0.35; r.op *= e; break;
      case "rotate": r.rot += (1 - e) * -90; r.s *= 0.6 + 0.4 * e; r.op *= e; break;
      case "spin": r.rot += (1 - e) * 360; r.s *= Math.max(0.001, e); break;
      case "bounce": r.s *= Math.max(0.001, easeOutBack(p)); r.op *= clamp(p * 3, 0, 1); break;
      case "blur": r.blur += (1 - e) * 30; r.op *= e; break;
      case "typewriter": r.chars = clamp(p, 0, 1); break;
    }
  };
  const a = c.anim;
  if (a?.in && a.in.dur > 0 && tau < a.in.dur) apply(a.in.type, tau / a.in.dur);
  if (a?.out && a.out.dur > 0 && tau > c.dur - a.out.dur) apply(a.out.type === "typewriter" ? "fade" : a.out.type, (c.dur - tau) / a.out.dur);
  if (a?.loop) {
    const P = Math.max(0.2, a.loop.dur || 1), w = (2 * Math.PI * tau) / P;
    switch (a.loop.type) {
      case "pulse": r.s *= 1 + 0.06 * Math.sin(w); break;
      case "swing": r.rot += 7 * Math.sin(w); break;
      case "shake": r.dx += Math.sin(tau * 47) * 10; r.dy += Math.cos(tau * 39) * 8; break;
      case "float": r.dy += Math.sin(w) * 22; break;
      case "flicker": r.op *= 0.7 + 0.3 * (Math.sin(tau * 31) > 0 ? 1 : 0.4); break;
      case "spin_slow": r.rot += (tau / P) * 360; break;
      case "zoom_slow": r.s *= 1 + 0.15 * (tau / Math.max(0.1, c.dur)); break;
    }
  }
  return r;
}

/** transition look for one side of a junction. role "out" = the clip that ends, "in" = the clip that starts; p 0..1. */
function transAt(type: string, role: "in" | "out", p: number, W: number, H: number) {
  const r = { dx: 0, dy: 0, s: 1, rot: 0, op: 1, blur: 0, bright: 1, clip: "" };
  const e = easeOut(p), o = role === "out";
  switch (type) {
    case "dissolve": if (!o) r.op = e; break;
    case "fade_black": r.op = o ? clamp(1 - 2 * p, 0, 1) : clamp(2 * p - 1, 0, 1); break;
    case "fade_white": r.bright = 1 + 4 * (o ? clamp(2 * p, 0, 1) : clamp(2 - 2 * p, 0, 1)); if (o && p > 0.5) r.op = 0; if (!o && p < 0.5) r.op = 0; break;
    case "slide_left": r.dx = o ? -e * W : (1 - e) * W; break;
    case "slide_right": r.dx = o ? e * W : -(1 - e) * W; break;
    case "slide_up": r.dy = o ? -e * H : (1 - e) * H; break;
    case "slide_down": r.dy = o ? e * H : -(1 - e) * H; break;
    case "wipe_left": if (!o) r.clip = `inset(0 0 0 ${((1 - e) * 100).toFixed(2)}%)`; break;
    case "wipe_right": if (!o) r.clip = `inset(0 ${((1 - e) * 100).toFixed(2)}% 0 0)`; break;
    case "wipe_down": if (!o) r.clip = `inset(0 0 ${((1 - e) * 100).toFixed(2)}% 0)`; break;
    case "circle": if (!o) r.clip = `circle(${(e * 75).toFixed(2)}% at 50% 50%)`; break;
    case "zoom_in": if (o) { r.s = 1 + e * 0.6; r.op = 1 - e; } else { r.s = 0.7 + 0.3 * e; r.op = e; } break;
    case "zoom_out": if (o) { r.s = 1 - 0.4 * e; r.op = 1 - e; } else { r.s = 1.5 - 0.5 * e; r.op = e; } break;
    case "blur": if (o) { r.blur = e * 40; r.op = 1 - clamp(2 * p - 1, 0, 1); } else { r.blur = (1 - e) * 40; r.op = clamp(2 * p, 0, 1); } break;
    case "spin": if (o) { r.rot = e * 180; r.s = Math.max(0.001, 1 - e); } else { r.rot = -(1 - e) * 180; r.s = Math.max(0.001, e); } break;
  }
  return r;
}

/** where a clip is drawn: its own range, widened into neighbouring transitions as far as its source allows. */
export function drawWindow(tr: Track, c: Clip): [number, number] {
  let w0 = c.start, w1 = end(c);
  const sp = c.speed ?? 1, timed = c.media === "video";
  const prev = prevAdjacent(tr, c);
  if (prev?.trans && prev.trans.dur > 0) {
    const avail = timed && !c.loop ? (c.in ?? 0) / sp : Infinity;
    w0 = c.start - Math.min(prev.trans.dur / 2, avail);
  }
  const next = nextAdjacent(tr, c);
  if (c.trans && c.trans.dur > 0 && next) {
    const avail = timed && !c.loop && c.srcDur ? (c.srcDur - ((c.in ?? 0) + c.dur * sp)) / sp : Infinity;
    w1 = end(c) + Math.min(c.trans.dur / 2, Math.max(0, avail));
  }
  return [w0, w1];
}

export type PlanItem =
  | { kind: "media"; clip: Clip; track: Track; key: string; srcT: number; box: CSS; inner: CSS; bg?: boolean }
  | { kind: "text"; clip: Clip; track: Track; key: string; box: CSS; textStyle: CSS; content: string }
  | { kind: "wrap"; clip: Clip; key: string; style: CSS; overlays: CSS[] }
  | { kind: "fill"; key: string; style: CSS };

/** text styles for a text clip (or a sticker) in screen pixels. */
export function textCss(c: Clip, k: number): CSS {
  if (c.media === "sticker") return { fontSize: (c.text?.size ?? 220) * k, lineHeight: 1, whiteSpace: "pre" };
  const s = c.text ?? { text: "" };
  const size = (s.size ?? 72) * k;
  const css: CSS = {
    fontFamily: fontStack(s.font), fontSize: size, fontWeight: s.weight ?? (s.bold ? 800 : 600), fontStyle: s.italic ? "italic" : "normal",
    textDecoration: s.underline ? "underline" : "none", color: cssColor(s.color) ?? "#fff", textAlign: s.align ?? "center",
    letterSpacing: (s.spacing ?? 0) * k, lineHeight: s.lineHeight ?? 1.2, textTransform: s.upper ? "uppercase" : "none",
    whiteSpace: "pre-wrap", wordBreak: "break-word",
  };
  if (s.width) css.width = s.width * k;
  if (s.bg) { css.background = cssColor(s.bg); css.padding = `${(size * 0.18).toFixed(1)}px ${(size * 0.32).toFixed(1)}px`; css.borderRadius = (s.radius ?? 8) * k; }
  if (s.stroke && s.stroke.width > 0) { css.WebkitTextStroke = `${(s.stroke.width * 2 * k).toFixed(2)}px ${cssColor(s.stroke.color)}`; css.paintOrder = "stroke fill"; }
  if (s.shadow) css.textShadow = `${(s.shadow.x * k).toFixed(1)}px ${(s.shadow.y * k).toFixed(1)}px ${(s.shadow.blur * k).toFixed(1)}px ${cssColor(s.shadow.color)}`;
  return css;
}

/** effect layer look at local time tau. Returns wrapper style + overlays. */
function effectAt(name: string, tau: number, i: number, speed: number, dur: number, k: number): { style: CSS; overlays: CSS[] } {
  const st: CSS = {}, ov: CSS[] = [];
  const T = tau * (speed || 1);
  const full: CSS = { position: "absolute", inset: 0, pointerEvents: "none" };
  switch (name) {
    case "shake": st.transform = `translate(${(Math.sin(T * 53) * 14 * i * k).toFixed(2)}px, ${(Math.cos(T * 41) * 12 * i * k).toFixed(2)}px)`; break;
    case "zoom_pulse": st.transform = `scale(${(1 + 0.08 * i * (0.5 + 0.5 * Math.sin(T * Math.PI * 4))).toFixed(4)})`; break;
    case "flash": ov.push({ ...full, background: "#fff", opacity: i * pos(1 - ((T % 0.8) / 0.25)) }); break;
    case "strobe": ov.push({ ...full, background: "#000", opacity: Math.floor(T * 12) % 2 ? 0.85 * i : 0 }); break;
    case "glitch": {
      const j = Math.floor(T * 14), on = (j * 7919) % 5 < 2;
      const off = (on ? 10 : 3) * i * k;
      st.filter = `drop-shadow(${off.toFixed(1)}px 0 0 rgba(255,0,60,0.8)) drop-shadow(${(-off).toFixed(1)}px 0 0 rgba(0,240,255,0.8))`;
      if (on) st.transform = `translateX(${(((j * 31) % 9) - 4) * 4 * i * k}px)`;
      break;
    }
    case "rgb_split": { const off = 6 * i * k; st.filter = `drop-shadow(${off}px 0 0 rgba(255,0,60,0.7)) drop-shadow(${-off}px 0 0 rgba(0,240,255,0.7))`; break; }
    case "blur": st.filter = `blur(${(14 * i * k).toFixed(2)}px)`; break;
    case "dreamy": st.filter = `brightness(${1 + 0.1 * i}) contrast(${1 - 0.12 * i}) saturate(${1 + 0.25 * i})`; ov.push({ ...full, background: "radial-gradient(ellipse at center, rgba(255,255,255,0.25), rgba(255,255,255,0) 70%)", opacity: i, mixBlendMode: "screen" }); break;
    case "vignette": ov.push(vignetteCss(i)); break;
    case "grain": ov.push({ ...full, opacity: 0.35 * i, mixBlendMode: "overlay", backgroundImage: grain(Math.floor(T * 24) % 6), backgroundSize: `${256 * k}px ${256 * k}px` }); break;
    case "old_film": st.filter = `sepia(${0.6 * i}) contrast(${1 + 0.1 * i})`; ov.push({ ...full, opacity: 0.35 * i, mixBlendMode: "overlay", backgroundImage: grain(Math.floor(T * 24) % 6), backgroundSize: `${256 * k}px ${256 * k}px` }, vignetteCss(0.5 * i)); break;
    case "bw": st.filter = `grayscale(${i})`; break;
    case "neon": st.filter = `saturate(${1 + 1.5 * i}) contrast(${1 + 0.3 * i}) hue-rotate(${(T * 60 * i) % 360}deg)`; break;
    case "letterbox": { const h = `${(12 * i).toFixed(2)}%`; ov.push({ position: "absolute", left: 0, right: 0, top: 0, height: h, background: "#000" }, { position: "absolute", left: 0, right: 0, bottom: 0, height: h, background: "#000" }); break; }
    case "fade_black": ov.push({ ...full, background: "#000", opacity: clamp(tau / Math.max(0.1, dur), 0, 1) * i }); break;
    case "fade_from_black": ov.push({ ...full, background: "#000", opacity: clamp(1 - tau / Math.max(0.1, dur), 0, 1) * i }); break;
  }
  return { style: st, overlays: ov };
}
const grainCache: string[] = [];
function grain(seed: number) {
  if (!grainCache[seed]) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='${seed + 1}' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>`;
    grainCache[seed] = `url("data:image/svg+xml;utf8,${svg}")`;
  }
  return grainCache[seed];
}

/** the size (canvas px) a picture / video takes when fitted inside the canvas. */
function fitted(c: Clip, W: number, H: number) {
  const mw = c.mw || W, mh = c.mh || H;
  const a = mw / mh;
  return a > W / H ? { bw: W, bh: W / a } : { bw: H * a, bh: H };
}

function maskCss(m: NonNullable<Clip["mask"]>): CSS {
  const cx = (m.x ?? 0.5) * 100, cy = (m.y ?? 0.5) * 100, w = (m.w ?? 0.6) * 100, h = (m.h ?? 0.6) * 100;
  const f = Math.max(0.01, (m.feather ?? 0) * 30);
  const [inn, out] = m.invert ? ["transparent", "black"] : ["black", "transparent"];
  let img = "", comp = false;
  if (m.shape === "circle") img = `radial-gradient(ellipse ${w / 2}% ${h / 2}% at ${cx}% ${cy}%, ${inn} ${Math.max(0, 100 - f * 2)}%, ${out} 100%)`;
  else if (m.shape === "split") img = `linear-gradient(${(m.angle ?? 0) + 90}deg, ${inn} ${cx - f}%, ${out} ${cx + f}%)`;
  else if (m.shape === "stripe") img = `linear-gradient(180deg, ${out} ${cy - h / 2 - f}%, ${inn} ${cy - h / 2}%, ${inn} ${cy + h / 2}%, ${out} ${cy + h / 2 + f}%)`;
  else {
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
    img = `linear-gradient(90deg, ${out} ${x0 - f}%, ${inn} ${x0}%, ${inn} ${x1}%, ${out} ${x1 + f}%), linear-gradient(180deg, ${out} ${y0 - f}%, ${inn} ${y0}%, ${inn} ${y1}%, ${out} ${y1 + f}%)`;
    comp = !m.invert;
  }
  const css: CSS = { WebkitMaskImage: img, maskImage: img, WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat" };
  if (comp) { css.WebkitMaskComposite = "source-in"; css.maskComposite = "intersect"; }
  return css;
}

/** Everything drawn at time t, bottom-up. */
export function renderPlan(tl: Timeline, t: number, k: number): PlanItem[] {
  const W = tl.width ?? 1080, H = tl.height ?? 1920;
  const out: PlanItem[] = [];
  const visual = tl.tracks.filter((x) => x.kind === "video").reverse();   // main first, then upwards
  const main = visual.find((x) => x.main);

  // canvas background
  const bg = tl.bg ?? { type: "black" };
  out.push({ kind: "fill", key: "bg", style: { position: "absolute", inset: 0, background: bg.type === "color" ? (bg.color ?? "#000") : "#000" } });
  if (bg.type === "blur" && main && !main.hidden) {
    const c = main.clips.find((x) => t >= x.start && t < end(x));
    if (c && (c.media === "video" || c.media === "image")) {
      out.push({ kind: "media", clip: c, track: main, key: `bg-${c.id}`, bg: true, srcT: clamp(filePos(c, t), 0, Math.max(0, (c.srcDur ?? 1e9) - 0.04)),
        box: { position: "absolute", inset: 0, overflow: "hidden" },
        inner: { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.15)", filter: `blur(${((bg.blur ?? 0.6) * 60 * k).toFixed(1)}px)` } });
    }
  }

  for (const tr of visual) {
    if (tr.hidden) continue;
    for (const c of tr.clips) {
      const [w0, w1] = drawWindow(tr, c);
      if (t < w0 || t >= w1) continue;
      const tau = t - c.start;
      if (c.media === "effect" || c.media === "filter" || c.media === "adjust") {
        if (t < c.start || t >= end(c)) continue;
        let style: CSS = {}, overlays: CSS[] = [];
        if (c.media === "effect" && c.effect) ({ style, overlays } = effectAt(c.effect.name, tau, c.effect.intensity ?? 1, c.effect.speed ?? 1, c.dur, k));
        else {
          const fdef = c.media === "filter" ? FILTERS.find((f) => f.name === c.filter?.name) : undefined;
          const a = adjCss(c.media === "filter" ? fdef?.adj : c.adj, c.media === "filter" ? (c.filter?.amount ?? 1) : 1, fdef?.css ?? "", k);
          if (a.filter) style.filter = a.filter;
          if (a.vignette > 0) overlays = [vignetteCss(a.vignette)];
        }
        out.push({ kind: "wrap", clip: c, key: c.id, style, overlays });
        continue;
      }
      // transform: base + keyframes + animation + transition
      const tf = c.tf ?? {};
      const x = kfValue(c, "x", t, tf.x ?? 0), y = kfValue(c, "y", t, tf.y ?? 0);
      const sc = kfValue(c, "scale", t, tf.scale ?? 1), rot = kfValue(c, "rotate", t, tf.rotate ?? 0);
      let op = kfValue(c, "opacity", t, tf.opacity ?? 1);
      const an = animAt(c, Math.max(c.start, Math.min(t, end(c) - 1e-3)), W, H);
      let dx = an.dx, dy = an.dy, s2 = an.s, r2 = an.rot, blur = an.blur, bright = 1, clip = "";
      op *= an.op;
      const prev = prevAdjacent(tr, c);
      if (prev?.trans && prev.trans.dur > 0 && t < c.start + prev.trans.dur / 2) {
        const d = prev.trans.dur, p = (t - (c.start - d / 2)) / d;
        const tr2 = transAt(prev.trans.type, "in", p, W, H);
        dx += tr2.dx; dy += tr2.dy; s2 *= tr2.s; r2 += tr2.rot; op *= tr2.op; blur += tr2.blur; bright *= tr2.bright; clip = tr2.clip;
      }
      if (c.trans && c.trans.dur > 0 && t >= end(c) - c.trans.dur / 2 && nextAdjacent(tr, c)) {
        const d = c.trans.dur, p = (t - (end(c) - d / 2)) / d;
        const tr2 = transAt(c.trans.type, "out", p, W, H);
        dx += tr2.dx; dy += tr2.dy; s2 *= tr2.s; r2 += tr2.rot; op *= tr2.op; blur += tr2.blur; bright *= tr2.bright; if (tr2.clip) clip = tr2.clip;
      }
      const filters: string[] = [];
      if (c.adj || c.filter) {
        const fdef = c.filter ? FILTERS.find((f) => f.name === c.filter!.name) : undefined;
        const adj = { ...(fdef?.adj ?? {}) } as Adjust;
        if (c.adj) for (const [kk, vv] of Object.entries(c.adj) as [keyof Adjust, number][]) adj[kk] = (fdef ? (adj[kk] ?? 0) * (c.filter?.amount ?? 1) : 0) + vv;
        const a = adjCss(adj, 1, fdef?.css ?? "", k);
        if (a.filter) filters.push(a.filter);
      }
      if (blur > 0.05) filters.push(`blur(${(blur * k).toFixed(2)}px)`);
      if (bright !== 1) filters.push(`brightness(${bright.toFixed(3)})`);
      const flip = `${tf.flip ? -1 : 1}`, flipV = `${tf.flipV ? -1 : 1}`;
      const transform = `translate(-50%, -50%) rotate(${(rot + r2).toFixed(3)}deg) scale(${(sc * s2 * Number(flip)).toFixed(4)}, ${(sc * s2 * Number(flipV)).toFixed(4)})`;
      const base: CSS = {
        position: "absolute", left: `${50 + ((x + dx) / W) * 100}%`, top: `${50 + ((y + dy) / H) * 100}%`, transform,
        opacity: clamp(op, 0, 1), mixBlendMode: (c.blend && c.blend !== "normal" ? c.blend : undefined) as CSS["mixBlendMode"],
      };
      if (filters.length) base.filter = filters.join(" ");
      if (clip) base.clipPath = clip;
      if (c.mask) Object.assign(base, maskCss(c.mask));

      if (c.media === "text" || c.media === "sticker") {
        const content = c.media === "sticker" ? (c.sticker ?? "⭐") : (c.text?.text ?? "");
        const n = Math.ceil(content.length * an.chars);
        out.push({ kind: "text", clip: c, track: tr, key: c.id, box: base, textStyle: textCss(c, k), content: n >= content.length ? content : content.slice(0, n) });
        continue;
      }
      const { bw, bh } = fitted(c, W, H);
      const cr = c.crop ?? { l: 0, t: 0, r: 0, b: 0 };
      const cw = bw * Math.max(0.02, 1 - cr.l - cr.r), ch = bh * Math.max(0.02, 1 - cr.t - cr.b);
      const box: CSS = { ...base, width: `${(cw / W) * 100}%`, height: `${(ch / H) * 100}%`, overflow: "hidden" };
      const inner: CSS = {
        position: "absolute", width: `${(bw / cw) * 100}%`, height: `${(bh / ch) * 100}%`,
        left: `${(-cr.l * bw / cw) * 100}%`, top: `${(-cr.t * bh / ch) * 100}%`, objectFit: "fill", maxWidth: "none",
      };
      const srcT = c.media === "video" ? clamp(filePos(c, t), 0, Math.max(0, (c.srcDur ?? 1e9) - 0.04)) : 0;
      out.push({ kind: "media", clip: c, track: tr, key: c.id, srcT, box, inner });
    }
  }
  return out;
}

/** the URL key a media item plays from (the @render composition or a file inside the video folder). */
export const isRender = (c: Clip) => c.src === RENDER;
