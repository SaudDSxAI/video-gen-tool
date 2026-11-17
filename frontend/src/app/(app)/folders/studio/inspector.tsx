"use client";
/** CapCut-style right panel: the selected clip's settings in tabs, with keyframe diamonds; or the project details. */
import { useState } from "react";
import { Diamond, FlipHorizontal2, FlipVertical2, Loader2, RotateCcw, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type Adjust, type Anim, type Clip, type KfProp, type Mask, type Timeline, type Track, clamp, dbOf, duration, gainOf, kfValue, r3,
} from "./model";
import { ADJ_KEYS, ANIM_IN, ANIM_LOOP, ANIM_OUT, BLENDS, EFFECTS, FILTERS, TEXT_ANIM_IN, TRANSITIONS } from "./look";
import { FONTS } from "./fonts";
import { fmtTC } from "./media";

type Edit = (f: (c: Clip) => Clip, key?: string) => void;
export type ClipOps = {
  reverse: (c: Clip) => void; extractAudio: (c: Clip) => void; normalize: (c: Clip) => void;
  audioFx: (c: Clip, fx: string[]) => void; busy: string | null;
};

// ---------------------------------------------------------------- small controls
function Section({ title, onReset, children, right }: { title: string; onReset?: () => void; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="border-b border-border py-3">
      <div className="mb-2.5 flex items-center justify-between">
        <p className="text-[12px] font-semibold text-text">{title}</p>
        <div className="flex items-center gap-2">{right}{onReset && <button onClick={onReset} title="Reset" className="text-text-faint hover:text-text"><RotateCcw className="h-3.5 w-3.5" /></button>}</div>
      </div>
      <div className="flex flex-col gap-2.5">{children}</div>
    </div>
  );
}
function Slider({ label, value, min, max, step = 1, unit = "", onChange, disabled, kf }: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void; disabled?: boolean; kf?: React.ReactNode;
}) {
  const dec = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  return (
    <div className={cn("grid grid-cols-[70px_1fr_58px_16px] items-center gap-2", disabled && "opacity-40")}>
      <span className="truncate text-[11.5px] text-text-muted">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className="cc-range" />
      <div className="flex items-center rounded-[4px] bg-white/[0.06] pr-1">
        <input type="number" min={min} max={max} step={step} value={Number(value.toFixed(dec))} disabled={disabled}
          onChange={(e) => { const v = Number(e.target.value); if (!Number.isNaN(v)) onChange(clamp(v, min, max)); }}
          className="w-full min-w-0 bg-transparent px-1 py-0.5 text-right font-mono text-[11px] text-text outline-none" />
        {unit && <span className="text-[10px] text-text-faint">{unit}</span>}
      </div>
      <span className="flex items-center justify-center">{kf}</span>
    </div>
  );
}
function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between text-[11.5px] text-text-muted">
      {label}
      <button onClick={() => onChange(!on)} className={cn("relative h-4 w-7 rounded-full transition", on ? "bg-accent" : "bg-white/15")}>
        <span className={cn("absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all", on ? "left-3.5" : "left-0.5")} />
      </button>
    </div>
  );
}
function Select({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div className="grid grid-cols-[70px_1fr] items-center gap-2">
      <span className="text-[11.5px] text-text-muted">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="rounded-[4px] bg-white/[0.06] px-1.5 py-1 text-[11.5px] text-text outline-none">
        {options.map(([k, l]) => <option key={k} value={k} className="bg-[#222]">{l}</option>)}
      </select>
    </div>
  );
}
function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="grid grid-cols-[70px_1fr] items-center gap-2">
      <span className="text-[11.5px] text-text-muted">{label}</span>
      <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#ffffff"} onChange={(e) => onChange(e.target.value)} className="h-6 w-12 cursor-pointer rounded border border-border bg-transparent" />
    </div>
  );
}
function Grid({ items, value, onPick, none = true }: { items: [string, string][]; value?: string; onPick: (k: string | null) => void; none?: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {none && <button onClick={() => onPick(null)} className={cn("rounded-[4px] px-1 py-2 text-[10.5px]", !value ? "bg-accent/20 text-accent ring-1 ring-accent" : "bg-white/[0.05] text-text-muted hover:bg-white/10")}>None</button>}
      {items.map(([k, l]) => (
        <button key={k} onClick={() => onPick(k)} className={cn("truncate rounded-[4px] px-1 py-2 text-[10.5px]", value === k ? "bg-accent/20 text-accent ring-1 ring-accent" : "bg-white/[0.05] text-text-muted hover:bg-white/10")}>{l}</button>
      ))}
    </div>
  );
}

/** keyframe diamond for one property: filled = keyframe at the playhead, outlined = keyframes elsewhere. */
function useKf(c: Clip, t: number, fps: number, edit: Edit) {
  const tau = r3(t - c.start);
  const inside = t >= c.start && t <= c.start + c.dur;
  const at = (p: KfProp) => (c.kf?.[p] ?? []).findIndex((k) => Math.abs(k.t - tau) < 0.5 / fps);
  const diamond = (p: KfProp, cur: number) => {
    const has = (c.kf?.[p]?.length ?? 0) > 0, here = at(p) >= 0;
    return (
      <button disabled={!inside} title={here ? "Remove keyframe" : "Add keyframe at the playhead"}
        onClick={() => edit((x) => {
          const list = [...(x.kf?.[p] ?? [])];
          const i = list.findIndex((k) => Math.abs(k.t - tau) < 0.5 / fps);
          if (i >= 0) list.splice(i, 1); else list.push({ t: tau, v: cur });
          const kf = { ...(x.kf ?? {}), [p]: list.sort((a, b) => a.t - b.t) };
          if (!list.length) delete kf[p];
          return { ...x, kf };
        })}
        className={cn("disabled:opacity-30", here ? "text-accent" : has ? "text-accent/60" : "text-text-faint hover:text-text")}>
        <Diamond className="h-3 w-3" fill={here ? "currentColor" : "none"} />
      </button>
    );
  };
  /** set a value: with keyframes on that property -> keyframe at the playhead, else the plain value. */
  const set = (p: KfProp, v: number, plain: (x: Clip, v: number) => Clip, key: string) => edit((x) => {
    const list = x.kf?.[p];
    if (list?.length && inside) {
      const l2 = [...list];
      const i = l2.findIndex((k) => Math.abs(k.t - tau) < 0.5 / fps);
      if (i >= 0) l2[i] = { t: l2[i].t, v }; else l2.push({ t: tau, v });
      return { ...x, kf: { ...(x.kf ?? {}), [p]: l2.sort((a, b) => a.t - b.t) } };
    }
    return plain(x, v);
  }, key);
  const val = (p: KfProp, base: number) => kfValue(c, p, Math.min(Math.max(t, c.start), c.start + c.dur), base);
  return { diamond, set, val };
}

// ---------------------------------------------------------------- tab contents
function PictureTab({ c, edit, W, H, t, fps, nextAdj, ops }: { c: Clip; edit: Edit; W: number; H: number; t: number; fps: number; nextAdj: boolean; ops: ClipOps }) {
  const tf = c.tf ?? {};
  const K = useKf(c, t, fps, edit);
  const setTf = (p: Partial<NonNullable<Clip["tf"]>>, key: string) => edit((x) => ({ ...x, tf: { ...(x.tf ?? {}), ...p } }), key);
  const scale = K.val("scale", tf.scale ?? 1), x = K.val("x", tf.x ?? 0), y = K.val("y", tf.y ?? 0), rot = K.val("rotate", tf.rotate ?? 0), op = K.val("opacity", tf.opacity ?? 1);
  const isMedia = c.media === "video" || c.media === "image";
  const crop = c.crop ?? { l: 0, t: 0, r: 0, b: 0 };
  const mask = c.mask;
  const setMask = (m: Partial<Mask> | null) => edit((xx) => ({ ...xx, mask: m === null ? undefined : { ...(xx.mask ?? { shape: "circle" }), ...m } as Mask }), "mask");
  return (
    <>
      <Section title="Transform" onReset={() => edit((xx) => ({ ...xx, tf: { opacity: xx.tf?.opacity }, kf: xx.kf?.volume ? { volume: xx.kf.volume } : undefined }))}>
        <Slider label="Scale" value={Math.round(scale * 100)} min={1} max={500} unit="%" kf={K.diamond("scale", scale)} onChange={(v) => K.set("scale", v / 100, (xx, vv) => ({ ...xx, tf: { ...(xx.tf ?? {}), scale: vv } }), "scale")} />
        <Slider label="Position X" value={Math.round(x)} min={-W * 2} max={W * 2} kf={K.diamond("x", x)} onChange={(v) => K.set("x", v, (xx, vv) => ({ ...xx, tf: { ...(xx.tf ?? {}), x: vv } }), "x")} />
        <Slider label="Position Y" value={Math.round(y)} min={-H * 2} max={H * 2} kf={K.diamond("y", y)} onChange={(v) => K.set("y", v, (xx, vv) => ({ ...xx, tf: { ...(xx.tf ?? {}), y: vv } }), "y")} />
        <Slider label="Rotate" value={Math.round(rot)} min={-360} max={360} unit="°" kf={K.diamond("rotate", rot)} onChange={(v) => K.set("rotate", v, (xx, vv) => ({ ...xx, tf: { ...(xx.tf ?? {}), rotate: vv } }), "rot")} />
        <div className="flex gap-1.5">
          <button onClick={() => setTf({ flip: !tf.flip }, "flip")} className={cn("flex flex-1 items-center justify-center gap-1 rounded-[4px] px-2 py-1.5 text-[11px]", tf.flip ? "bg-accent/20 text-accent" : "bg-white/[0.06] text-text-muted")}><FlipHorizontal2 className="h-3.5 w-3.5" /> Mirror</button>
          <button onClick={() => setTf({ flipV: !tf.flipV }, "flipv")} className={cn("flex flex-1 items-center justify-center gap-1 rounded-[4px] px-2 py-1.5 text-[11px]", tf.flipV ? "bg-accent/20 text-accent" : "bg-white/[0.06] text-text-muted")}><FlipVertical2 className="h-3.5 w-3.5" /> Flip</button>
          <button onClick={() => setTf({ rotate: ((((tf.rotate ?? 0) + 90) + 180) % 360) - 180 }, "rot90")} className="flex flex-1 items-center justify-center gap-1 rounded-[4px] bg-white/[0.06] px-2 py-1.5 text-[11px] text-text-muted"><RotateCw className="h-3.5 w-3.5" /> 90°</button>
        </div>
        {isMedia && (
          <div className="flex gap-1.5">
            {[["Fit", 1], ["Fill", Math.max(W / ((c.mw || W) / (c.mh || H) * H), (c.mw || W) / (c.mh || H) * H / W, 1)]].map(([l, s]) => (
              <button key={l as string} onClick={() => edit((xx) => ({ ...xx, tf: { ...(xx.tf ?? {}), scale: s as number, x: 0, y: 0 } }))} className="flex-1 rounded-[4px] bg-white/[0.06] py-1 text-[11px] text-text-muted hover:text-text">{l as string}</button>
            ))}
          </div>
        )}
      </Section>
      <Section title="Blend" onReset={() => edit((xx) => ({ ...xx, blend: undefined, tf: { ...(xx.tf ?? {}), opacity: 1 } }))}>
        <Select label="Mode" value={c.blend ?? "normal"} options={BLENDS} onChange={(v) => edit((xx) => ({ ...xx, blend: v === "normal" ? undefined : v }))} />
        <Slider label="Opacity" value={Math.round(op * 100)} min={0} max={100} unit="%" kf={K.diamond("opacity", op)} onChange={(v) => K.set("opacity", v / 100, (xx, vv) => ({ ...xx, tf: { ...(xx.tf ?? {}), opacity: vv } }), "op")} />
      </Section>
      {isMedia && (
        <Section title="Crop" onReset={() => edit((xx) => ({ ...xx, crop: undefined }))}>
          {(["l", "r", "t", "b"] as const).map((s) => (
            <Slider key={s} label={{ l: "Left", r: "Right", t: "Top", b: "Bottom" }[s]} value={Math.round(crop[s] * 100)} min={0} max={90} unit="%"
              onChange={(v) => edit((xx) => ({ ...xx, crop: { ...(xx.crop ?? { l: 0, t: 0, r: 0, b: 0 }), [s]: v / 100 } }), `crop${s}`)} />
          ))}
        </Section>
      )}
      <Section title="Mask" onReset={() => setMask(null)}>
        <Grid items={[["circle", "Circle"], ["rect", "Rectangle"], ["split", "Split"], ["stripe", "Stripe"]]} value={mask?.shape} onPick={(k) => setMask(k ? { shape: k as Mask["shape"] } : null)} />
        {mask && (
          <>
            <Slider label="Center X" value={Math.round((mask.x ?? 0.5) * 100)} min={0} max={100} unit="%" onChange={(v) => setMask({ x: v / 100 })} />
            <Slider label="Center Y" value={Math.round((mask.y ?? 0.5) * 100)} min={0} max={100} unit="%" onChange={(v) => setMask({ y: v / 100 })} />
            {mask.shape !== "split" && <Slider label="Width" value={Math.round((mask.w ?? 0.6) * 100)} min={2} max={200} unit="%" onChange={(v) => setMask({ w: v / 100 })} />}
            {mask.shape !== "split" && <Slider label="Height" value={Math.round((mask.h ?? 0.6) * 100)} min={2} max={200} unit="%" onChange={(v) => setMask({ h: v / 100 })} />}
            {mask.shape === "split" && <Slider label="Angle" value={mask.angle ?? 0} min={-180} max={180} unit="°" onChange={(v) => setMask({ angle: v })} />}
            <Slider label="Feather" value={Math.round((mask.feather ?? 0) * 100)} min={0} max={100} unit="%" onChange={(v) => setMask({ feather: v / 100 })} />
            <Toggle label="Invert" on={!!mask.invert} onChange={(v) => setMask({ invert: v })} />
          </>
        )}
      </Section>
      {nextAdj && (
        <Section title="Transition to next clip" onReset={() => edit((xx) => ({ ...xx, trans: undefined }))}>
          <Select label="Type" value={c.trans?.type ?? ""} options={[["", "None"], ...TRANSITIONS]} onChange={(v) => edit((xx) => ({ ...xx, trans: v ? { type: v, dur: xx.trans?.dur ?? 0.5 } : undefined }))} />
          {c.trans && <Slider label="Duration" value={c.trans.dur} min={0.1} max={3} step={0.1} unit="s" onChange={(v) => edit((xx) => ({ ...xx, trans: { ...(xx.trans as Anim), dur: v } }), "tdur")} />}
        </Section>
      )}
      {c.media === "video" && (
        <Section title="Tools">
          <Toggle label="Reverse" on={!!c.fx?.includes("reverse")} onChange={() => ops.reverse(c)} />
          {ops.busy && <p className="flex items-center gap-1.5 text-[11px] text-text-faint"><Loader2 className="h-3 w-3 animate-spin" /> {ops.busy}</p>}
        </Section>
      )}
    </>
  );
}

function SoundTab({ c, edit, t, fps, ops, isVideo }: { c: Clip; edit: Edit; t: number; fps: number; ops: ClipOps; isVideo: boolean }) {
  const K = useKf(c, t, fps, edit);
  const g = K.val("volume", c.gain ?? 1);
  const maxFade = Math.max(0.1, Math.min(10, c.dur / 2));
  const fx = c.fx ?? [];
  return (
    <>
      <Section title="Basic" onReset={() => edit((x) => ({ ...x, gain: 1, points: undefined, mute: false, kf: x.kf ? { ...x.kf, volume: undefined } : undefined }))}>
        <Slider label="Volume" value={Math.round(dbOf(g) * 10) / 10} min={-60} max={12} step={0.1} unit="dB" disabled={!!c.mute} kf={K.diamond("volume", g)}
          onChange={(v) => K.set("volume", r3(gainOf(v)), (x, vv) => ({ ...x, gain: vv, points: undefined }), "vol")} />
        {c.points?.length && !c.kf?.volume?.length ? <p className="text-[10.5px] leading-snug text-text-faint">This clip has a fine volume curve (set by Claude). Moving the slider replaces it with one level.</p> : null}
        <Toggle label="Mute" on={!!c.mute} onChange={(v) => edit((x) => ({ ...x, mute: v }))} />
        <Slider label="Fade in" value={c.fadeIn ?? 0} min={0} max={maxFade} step={0.1} unit="s" onChange={(v) => edit((x) => ({ ...x, fadeIn: v }), "fi")} />
        <Slider label="Fade out" value={c.fadeOut ?? 0} min={0} max={maxFade} step={0.1} unit="s" onChange={(v) => edit((x) => ({ ...x, fadeOut: v }), "fo")} />
        {c.media === "audio" && <Toggle label="Loop" on={!!c.loop} onChange={(v) => edit((x) => ({ ...x, loop: v }))} />}
      </Section>
      <Section title="Enhance">
        <button onClick={() => ops.normalize(c)} disabled={!!ops.busy} className="rounded-[4px] bg-white/[0.06] py-1.5 text-[11.5px] text-text hover:bg-white/10 disabled:opacity-40">Normalize loudness</button>
        {c.media === "audio" && (
          <>
            <Toggle label="Enhance voice" on={fx.includes("enhance")} onChange={(v) => ops.audioFx(c, v ? [...fx.filter((x) => x !== "enhance"), "enhance"] : fx.filter((x) => x !== "enhance"))} />
            <Toggle label="Reduce noise" on={fx.includes("denoise")} onChange={(v) => ops.audioFx(c, v ? [...fx.filter((x) => x !== "denoise"), "denoise"] : fx.filter((x) => x !== "denoise"))} />
          </>
        )}
        {isVideo && <button onClick={() => ops.extractAudio(c)} disabled={!!ops.busy} className="rounded-[4px] bg-white/[0.06] py-1.5 text-[11.5px] text-text hover:bg-white/10 disabled:opacity-40">Extract audio</button>}
        {ops.busy && <p className="flex items-center gap-1.5 text-[11px] text-text-faint"><Loader2 className="h-3 w-3 animate-spin" /> {ops.busy}</p>}
      </Section>
    </>
  );
}

const VOICES: [string, string][] = [["deep", "Deep"], ["high", "High"], ["chipmunk", "Chipmunk"], ["robot", "Robot"], ["echo", "Echo"], ["radio", "Radio"], ["megaphone", "Megaphone"], ["telephone", "Telephone"], ["cave", "Cave"]];
function VoiceTab({ c, ops }: { c: Clip; ops: ClipOps }) {
  const fx = c.fx ?? [];
  const cur = fx.find((x) => VOICES.some(([k]) => k === x));
  return (
    <Section title="Voice changer">
      <Grid items={VOICES} value={cur} onPick={(k) => ops.audioFx(c, [...fx.filter((x) => !VOICES.some(([v]) => v === x)), ...(k ? [k] : [])])} />
      {ops.busy && <p className="flex items-center gap-1.5 text-[11px] text-text-faint"><Loader2 className="h-3 w-3 animate-spin" /> {ops.busy}</p>}
    </Section>
  );
}

function SpeedTab({ c, edit }: { c: Clip; edit: Edit }) {
  const sp = c.speed ?? 1;
  const setSpeed = (ns: number) => edit((x) => ({ ...x, speed: r3(ns), dur: r3((x.dur * (x.speed ?? 1)) / ns) }), "speed");
  return (
    <Section title="Normal speed" onReset={() => setSpeed(1)}>
      <div className="grid grid-cols-[70px_1fr_58px_16px] items-center gap-2">
        <span className="text-[11.5px] text-text-muted">Speed</span>
        <input type="range" min={-1} max={2} step={0.01} value={Math.log10(sp)} onChange={(e) => setSpeed(Math.max(0.1, Math.round(Math.pow(10, Number(e.target.value)) * 10) / 10))} className="cc-range" />
        <span className="text-right font-mono text-[11px] text-text">{sp.toFixed(1)}x</span><span />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {[0.25, 0.5, 1, 1.5, 2, 3, 5].map((s) => (
          <button key={s} onClick={() => setSpeed(s)} className={cn("rounded-[4px] px-2 py-0.5 font-mono text-[11px]", Math.abs(sp - s) < 0.01 ? "bg-accent/20 text-accent" : "bg-white/[0.06] text-text-muted")}>{s}x</button>
        ))}
      </div>
      <p className="font-mono text-[11px] text-text-faint">Duration {fmtTC(c.dur)}</p>
    </Section>
  );
}

function AnimTab({ c, edit, text }: { c: Clip; edit: Edit; text: boolean }) {
  const [which, setWhich] = useState<"in" | "out" | "loop">("in");
  const a = c.anim?.[which];
  const items = which === "in" ? (text ? TEXT_ANIM_IN : ANIM_IN) : which === "out" ? ANIM_OUT : ANIM_LOOP;
  const setA = (v: Anim | undefined) => edit((x) => ({ ...x, anim: { ...(x.anim ?? {}), [which]: v, ...(which === "loop" && v ? { in: undefined, out: undefined } : {}), ...(which !== "loop" && v ? { loop: undefined } : {}) } }), `anim-${which}`);
  return (
    <div className="py-3">
      <div className="mb-3 flex rounded-[5px] bg-white/[0.05] p-0.5">
        {(["in", "out", "loop"] as const).map((w) => (
          <button key={w} onClick={() => setWhich(w)} className={cn("flex-1 rounded-[4px] py-1 text-[11.5px]", which === w ? "bg-white/10 text-text" : "text-text-faint")}>{w === "in" ? "In" : w === "out" ? "Out" : "Combo"}</button>
        ))}
      </div>
      <Grid items={items} value={a?.type} onPick={(k) => setA(k ? { type: k, dur: a?.dur ?? (which === "loop" ? 1 : Math.min(0.6, c.dur / 2)) } : undefined)} />
      {a && (
        <div className="mt-3">
          <Slider label={which === "loop" ? "Speed" : "Duration"} value={a.dur} min={0.1} max={which === "loop" ? 5 : Math.max(0.2, c.dur)} step={0.1} unit="s" onChange={(v) => setA({ ...a, dur: v })} />
        </div>
      )}
    </div>
  );
}

function AdjustTab({ c, edit, layer }: { c: Clip; edit: Edit; layer?: boolean }) {
  const adj = c.adj ?? {};
  return (
    <>
      {!layer && (
        <Section title="Filter" onReset={() => edit((x) => ({ ...x, filter: undefined }))}>
          <Select label="Filter" value={c.filter?.name ?? ""} options={[["", "None"], ...FILTERS.map((f) => [f.name, f.name] as [string, string])]} onChange={(v) => edit((x) => ({ ...x, filter: v ? { name: v, amount: x.filter?.amount ?? 1 } : undefined }))} />
          {c.filter && <Slider label="Strength" value={Math.round(c.filter.amount * 100)} min={0} max={100} unit="%" onChange={(v) => edit((x) => ({ ...x, filter: { ...(x.filter as { name: string; amount: number }), amount: v / 100 } }), "famt")} />}
        </Section>
      )}
      <Section title="Adjust" onReset={() => edit((x) => ({ ...x, adj: undefined }))}>
        {ADJ_KEYS.map(([k, l, lo, hi]) => (
          <Slider key={k} label={l} value={Math.round((adj[k] ?? 0) * (k === "hue" ? 1 : 100))} min={k === "hue" ? lo : lo * 100} max={k === "hue" ? hi : hi * 100}
            onChange={(v) => edit((x) => ({ ...x, adj: { ...(x.adj ?? {}), [k]: k === "hue" ? v : v / 100 } as Adjust }), `adj-${k}`)} />
        ))}
      </Section>
    </>
  );
}

function TextTab({ c, edit }: { c: Clip; edit: Edit }) {
  const s = c.text ?? { text: "" };
  const set = (p: Partial<NonNullable<Clip["text"]>>, key?: string) => edit((x) => ({ ...x, text: { ...(x.text ?? { text: "" }), ...p } }), key);
  const [bgCol, bgAlpha] = (s.bg ?? "").split("@");
  const font = FONTS.find((f) => f.family === (s.font ?? "Arial"));
  const weights = font?.files ? font.files.map((f) => f.weight) : [400, 700];
  return (
    <>
      <Section title="Text">
        <textarea value={s.text} onChange={(e) => set({ text: e.target.value }, "txt")} rows={3}
          className="w-full resize-y rounded-[4px] bg-white/[0.06] p-2 text-[12.5px] text-text outline-none focus:ring-1 focus:ring-accent" />
        <Select label="Font" value={s.font ?? "Arial"} options={FONTS.map((f) => [f.family, f.family])} onChange={(v) => set({ font: v, weight: undefined })} />
        <Select label="Weight" value={String(s.weight ?? (s.bold ? 800 : 600))} options={[...new Set([...weights, 600, 800])].sort().map((w) => [String(w), String(w)])} onChange={(v) => set({ weight: Number(v) })} />
        <Slider label="Size" value={s.size ?? 72} min={10} max={400} onChange={(v) => set({ size: v }, "size")} />
        <Color label="Colour" value={(s.color ?? "#ffffff").split("@")[0]} onChange={(v) => set({ color: v }, "col")} />
        <div className="flex gap-1.5">
          {([["italic", "I"], ["underline", "U"], ["upper", "AA"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => set({ [k]: !s[k] })} className={cn("flex-1 rounded-[4px] py-1 text-[12px]", s[k] ? "bg-accent/20 text-accent" : "bg-white/[0.06] text-text-muted", k === "italic" && "italic", k === "underline" && "underline")}>{l}</button>
          ))}
          {(["left", "center", "right"] as const).map((al) => (
            <button key={al} onClick={() => set({ align: al })} className={cn("flex-1 rounded-[4px] py-1 text-[11px]", (s.align ?? "center") === al ? "bg-accent/20 text-accent" : "bg-white/[0.06] text-text-muted")}>{al[0].toUpperCase()}</button>
          ))}
        </div>
        <Slider label="Spacing" value={s.spacing ?? 0} min={-10} max={60} onChange={(v) => set({ spacing: v }, "sp")} />
        <Slider label="Line height" value={s.lineHeight ?? 1.2} min={0.6} max={3} step={0.05} onChange={(v) => set({ lineHeight: v }, "lh")} />
        <Slider label="Wrap width" value={s.width ?? 0} min={0} max={2000} onChange={(v) => set({ width: v || undefined }, "ww")} />
      </Section>
      <Section title="Stroke" onReset={() => set({ stroke: undefined })} right={<ToggleMini on={!!s.stroke} onChange={(v) => set({ stroke: v ? { color: "#000000", width: 4 } : undefined })} />}>
        {s.stroke && <><Color label="Colour" value={s.stroke.color} onChange={(v) => set({ stroke: { ...s.stroke!, color: v } }, "stc")} />
          <Slider label="Width" value={s.stroke.width} min={0} max={30} step={0.5} onChange={(v) => set({ stroke: { ...s.stroke!, width: v } }, "stw")} /></>}
      </Section>
      <Section title="Background" onReset={() => set({ bg: undefined })} right={<ToggleMini on={!!s.bg} onChange={(v) => set({ bg: v ? "#000000@0.6" : undefined })} />}>
        {s.bg && <><Color label="Colour" value={bgCol || "#000000"} onChange={(v) => set({ bg: `${v}@${bgAlpha ?? "1"}` }, "bgc")} />
          <Slider label="Opacity" value={Math.round(Number(bgAlpha ?? 1) * 100)} min={0} max={100} unit="%" onChange={(v) => set({ bg: `${bgCol || "#000000"}@${v / 100}` }, "bga")} />
          <Slider label="Round" value={s.radius ?? 8} min={0} max={80} onChange={(v) => set({ radius: v }, "rad")} /></>}
      </Section>
      <Section title="Shadow" onReset={() => set({ shadow: undefined })} right={<ToggleMini on={!!s.shadow} onChange={(v) => set({ shadow: v ? { color: "#000000@0.7", blur: 8, x: 4, y: 6 } : undefined })} />}>
        {s.shadow && <><Color label="Colour" value={s.shadow.color.split("@")[0]} onChange={(v) => set({ shadow: { ...s.shadow!, color: `${v}@${s.shadow!.color.split("@")[1] ?? "0.7"}` } }, "shc")} />
          <Slider label="Blur" value={s.shadow.blur} min={0} max={80} onChange={(v) => set({ shadow: { ...s.shadow!, blur: v } }, "shb")} />
          <Slider label="Distance X" value={s.shadow.x} min={-60} max={60} onChange={(v) => set({ shadow: { ...s.shadow!, x: v } }, "shx")} />
          <Slider label="Distance Y" value={s.shadow.y} min={-60} max={60} onChange={(v) => set({ shadow: { ...s.shadow!, y: v } }, "shy")} /></>}
      </Section>
    </>
  );
}
function ToggleMini({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} className={cn("relative h-4 w-7 rounded-full transition", on ? "bg-accent" : "bg-white/15")}>
      <span className={cn("absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all", on ? "left-3.5" : "left-0.5")} />
    </button>
  );
}

function EffectTab({ c, edit }: { c: Clip; edit: Edit }) {
  const e = c.effect ?? { name: "shake", intensity: 1 };
  return (
    <Section title="Effect">
      <Select label="Effect" value={e.name} options={EFFECTS} onChange={(v) => edit((x) => ({ ...x, effect: { ...e, name: v }, name: EFFECTS.find(([k]) => k === v)?.[1] }))} />
      <Slider label="Strength" value={Math.round((e.intensity ?? 1) * 100)} min={0} max={100} unit="%" onChange={(v) => edit((x) => ({ ...x, effect: { ...e, intensity: v / 100 } }), "ei")} />
      <Slider label="Speed" value={e.speed ?? 1} min={0.1} max={4} step={0.1} unit="x" onChange={(v) => edit((x) => ({ ...x, effect: { ...e, speed: v } }), "es")} />
    </Section>
  );
}
function FilterLayerTab({ c, edit }: { c: Clip; edit: Edit }) {
  const f = c.filter ?? { name: "Vivid", amount: 1 };
  return (
    <Section title="Filter">
      <Select label="Filter" value={f.name} options={FILTERS.map((x) => [x.name, x.name])} onChange={(v) => edit((x) => ({ ...x, filter: { ...f, name: v }, name: v }))} />
      <Slider label="Strength" value={Math.round(f.amount * 100)} min={0} max={100} unit="%" onChange={(v) => edit((x) => ({ ...x, filter: { ...f, amount: v / 100 } }), "fa")} />
    </Section>
  );
}

// ---------------------------------------------------------------- the panel
export function Inspector({ clip, track, tl, t, edit, setTl, title, ops, nextAdj, exportState }: {
  clip: Clip | null; track: Track | null; tl: Timeline; t: number; edit: Edit; setTl: (f: (tl: Timeline) => Timeline) => void; title: string;
  ops: ClipOps; nextAdj: boolean;
  exportState: { state: string; step?: string; error?: string; file?: string } | null;
}) {
  const W = tl.width ?? 1080, H = tl.height ?? 1920, fps = tl.fps ?? 30;
  const [tabPick, setTab] = useState<string>("");
  if (!clip || !track) {
    const bg = tl.bg ?? { type: "black" };
    const ratios: [string, number, number][] = [["9:16", 1080, 1920], ["16:9", 1920, 1080], ["1:1", 1080, 1080], ["4:5", 1080, 1350], ["3:4", 1080, 1440], ["4:3", 1440, 1080], ["21:9", 2520, 1080]];
    return (
      <aside className="flex w-[300px] shrink-0 flex-col overflow-y-auto border-l border-border bg-bg-elevated px-4">
        <div className="border-b border-border py-3"><p className="text-[13px] font-semibold text-text">Details</p></div>
        <dl className="grid grid-cols-[86px_1fr] gap-y-2 border-b border-border py-3 text-[11.5px]">
          <dt className="text-text-faint">Name</dt><dd className="truncate text-text">{title}</dd>
          <dt className="text-text-faint">Resolution</dt><dd className="font-mono text-text">{W}×{H}</dd>
          <dt className="text-text-faint">Frame rate</dt><dd className="font-mono text-text">{fps} fps</dd>
          <dt className="text-text-faint">Duration</dt><dd className="font-mono text-text">{fmtTC(duration(tl), fps)}</dd>
        </dl>
        <Section title="Ratio">
          <div className="grid grid-cols-4 gap-1.5">
            {ratios.map(([l, w, h]) => (
              <button key={l} onClick={() => setTl((x) => ({ ...x, width: w, height: h }))} className={cn("rounded-[4px] py-1.5 text-[11px]", W === w && H === h ? "bg-accent/20 text-accent" : "bg-white/[0.06] text-text-muted")}>{l}</button>
            ))}
          </div>
        </Section>
        <Section title="Canvas background">
          <Grid none={false} items={[["black", "Black"], ["color", "Colour"], ["blur", "Blur"]]} value={bg.type} onPick={(k) => setTl((x) => ({ ...x, bg: { ...(x.bg ?? {}), type: (k ?? "black") as "black" } }))} />
          {bg.type === "color" && <Color label="Colour" value={bg.color ?? "#000000"} onChange={(v) => setTl((x) => ({ ...x, bg: { ...(x.bg ?? { type: "color" }), color: v } }))} />}
          {bg.type === "blur" && <Slider label="Blur" value={Math.round((bg.blur ?? 0.6) * 100)} min={5} max={100} unit="%" onChange={(v) => setTl((x) => ({ ...x, bg: { ...(x.bg ?? { type: "blur" }), blur: v / 100 } }))} />}
        </Section>
        <Section title="Frame rate">
          <div className="grid grid-cols-4 gap-1.5">
            {[24, 25, 30, 60].map((f) => <button key={f} onClick={() => setTl((x) => ({ ...x, fps: f }))} className={cn("rounded-[4px] py-1.5 font-mono text-[11px]", fps === f ? "bg-accent/20 text-accent" : "bg-white/[0.06] text-text-muted")}>{f}</button>)}
          </div>
        </Section>
        {exportState && (
          <div className="mt-3 rounded-[6px] bg-white/[0.04] p-3 text-[11.5px]">
            <p className="font-semibold text-text">Last export</p>
            <p className={cn("mt-1 break-words", exportState.state === "failed" ? "text-danger" : "text-text-muted")}>
              {exportState.state === "done" ? `Done. ${exportState.file ?? ""}` : exportState.state === "failed" ? exportState.error : exportState.step ?? exportState.state}
            </p>
          </div>
        )}
      </aside>
    );
  }
  const m = clip.media;
  const tabs = m === "video" ? ["Video", "Audio", "Speed", "Animation", "Adjust"]
    : m === "image" ? ["Video", "Animation", "Adjust"]
    : m === "audio" ? ["Audio", "Voice changer", "Speed"]
    : m === "text" ? ["Text", "Video", "Animation"]
    : m === "sticker" ? ["Sticker", "Animation"]
    : m === "effect" ? ["Effect"] : m === "filter" ? ["Filter"] : ["Adjust"];
  const tab = tabs.includes(tabPick) ? tabPick : tabs[0];
  return (
    <aside className="flex w-[300px] shrink-0 flex-col overflow-hidden border-l border-border bg-bg-elevated">
      <div className="flex shrink-0 overflow-x-auto border-b border-border">
        {tabs.map((x) => (
          <button key={x} onClick={() => setTab(x)} className={cn("relative shrink-0 px-3 py-2.5 text-[12px]", tab === x ? "font-medium text-text" : "text-text-faint hover:text-text-muted")}>
            {x}{tab === x && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded bg-accent" />}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4">
        {track.locked && <p className="pt-3 text-[11px] text-warning">This track is locked. Unlock it on the timeline to change its clips.</p>}
        {(tab === "Video") && <PictureTab c={clip} edit={edit} W={W} H={H} t={t} fps={fps} nextAdj={nextAdj && (m === "video" || m === "image")} ops={ops} />}
        {tab === "Audio" && <SoundTab c={clip} edit={edit} t={t} fps={fps} ops={ops} isVideo={m === "video"} />}
        {tab === "Voice changer" && <VoiceTab c={clip} ops={ops} />}
        {tab === "Speed" && <SpeedTab c={clip} edit={edit} />}
        {tab === "Animation" && <AnimTab c={clip} edit={edit} text={m === "text"} />}
        {tab === "Adjust" && <AdjustTab c={clip} edit={edit} layer={m === "adjust"} />}
        {tab === "Text" && <TextTab c={clip} edit={edit} />}
        {tab === "Sticker" && (
          <>
            <Section title="Sticker"><Slider label="Size" value={clip.text?.size ?? 220} min={20} max={1200} onChange={(v) => edit((x) => ({ ...x, text: { ...(x.text ?? { text: "" }), size: v } }), "ss")} /></Section>
            <PictureTab c={clip} edit={edit} W={W} H={H} t={t} fps={fps} nextAdj={false} ops={ops} />
          </>
        )}
        {tab === "Effect" && <EffectTab c={clip} edit={edit} />}
        {tab === "Filter" && <FilterLayerTab c={clip} edit={edit} />}
      </div>
    </aside>
  );
}
