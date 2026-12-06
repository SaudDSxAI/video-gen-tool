"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { folderFileUrl } from "@/hooks/use-video-folders";
import type { ProgressStep } from "@/hooks/use-edit";

/* Live progress of a video: every step Claude works on, with what it made (stills, sound samples, script)
   shown at once, so nothing has to wait for the finished video. */

const kindOf = (p: string) => {
  const x = p.toLowerCase();
  if (/\.(png|jpe?g|webp|gif)$/.test(x)) return "image";
  if (/\.(mp3|wav|m4a|ogg)$/.test(x)) return "audio";
  if (/\.(mp4|mov|webm)$/.test(x)) return "video";
  if (/\.(md|txt|json|srt)$/.test(x)) return "text";
  return "file";
};

function TextFile({ path }: { path: string }) {
  const [txt, setTxt] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    setTxt(null);
    fetch(folderFileUrl(path))
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
      .then((x) => { if (on) setTxt(x); })
      .catch(() => { if (on) setTxt("(could not open)"); });
    return () => { on = false; };
  }, [path]);
  return <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-[8px] border border-border bg-bg p-4 font-sans text-[13.5px] leading-relaxed text-text">{txt ?? "…"}</pre>;
}

const dot = (s: ProgressStep["state"]) =>
  s === "done" ? "border-text bg-text text-bg" :
  s === "working" ? "border-accent text-accent" :
  s === "needs_you" ? "border-accent bg-accent text-white" :
  s === "failed" ? "border-danger text-danger" : "border-border text-text-faint";

export function Progress({ steps, compact = false }: { steps: ProgressStep[]; compact?: boolean }) {
  const current = steps.find((s) => s.state === "needs_you") ?? steps.find((s) => s.state === "working") ?? [...steps].reverse().find((s) => s.state === "done");
  const [pick, setPick] = useState<string | null>(null);
  const [open, setOpen] = useState(!compact);
  const shown = steps.find((s) => s.id === pick) ?? current;
  if (!steps.length) return null;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-1 overflow-x-auto pb-1">
        {steps.map((s, i) => (
          <button key={s.id} onClick={() => { setPick(s.id); setOpen(true); }} className="group flex min-w-[92px] flex-1 flex-col items-center gap-1.5">
            <div className="flex w-full items-center">
              <span className={cn("h-px flex-1", i === 0 ? "opacity-0" : steps[i - 1].state === "done" ? "bg-text" : "bg-border")} />
              <span className={cn("flex h-6 w-6 items-center justify-center rounded-full border-2 text-[11px] font-semibold", dot(s.state), shown?.id === s.id && "ring-2 ring-border-strong ring-offset-2 ring-offset-bg")}>
                {s.state === "done" ? <Check className="h-3 w-3" /> : s.state === "working" ? <span className="live-dot h-2 w-2 rounded-full bg-accent" /> : i + 1}
              </span>
              <span className={cn("h-px flex-1", i === steps.length - 1 ? "opacity-0" : s.state === "done" ? "bg-text" : "bg-border")} />
            </div>
            <span className={cn("text-center text-[12.5px] leading-tight", s.state === "waiting" ? "text-text-faint" : "text-text")}>{s.name}</span>
            {s.state === "needs_you" && <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent">needs you</span>}
            {s.state === "working" && <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-text-muted">working</span>}
          </button>
        ))}
      </div>
      {open && shown && (shown.note || shown.files?.length) && (
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[14px] text-text"><span className="font-semibold">{shown.name}</span>{shown.note ? <span className="text-text-muted"> · {shown.note}</span> : null}</p>
            {compact && <button className="text-[13px] text-text-faint hover:text-text" onClick={() => setOpen(false)}>hide</button>}
          </div>
          {!!shown.files?.length && (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {shown.files.map((f) => {
                const k = kindOf(f.path);
                return (
                  <div key={f.path} className={cn("flex flex-col gap-1.5", k === "text" && "sm:col-span-2 xl:col-span-3")}>
                    {k === "image" && <a href={folderFileUrl(f.path)} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={folderFileUrl(f.path)} alt="" className="w-full rounded-[8px] border border-border" /></a>}
                    {k === "audio" && <audio controls src={folderFileUrl(f.path)} className="w-full" />}
                    {k === "video" && <video controls src={folderFileUrl(f.path)} className="max-h-[420px] rounded-[8px] border border-border bg-black" />}
                    {k === "text" && <TextFile path={f.path} />}
                    {k === "file" && <a className="text-[14px] text-text underline" href={folderFileUrl(f.path)} target="_blank" rel="noreferrer">open</a>}
                    <span className="truncate font-mono text-[12px] text-text-faint">{f.label ?? f.path.split("/").pop()}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Vertical list of steps for the left panel of the Studio (click one to see what was made). */
export function StepsRail({ steps, pick, onPick }: { steps: ProgressStep[]; pick: string | null; onPick: (id: string) => void }) {
  return (
    <div className="flex flex-col">
      {steps.map((s, i) => (
        <button key={s.id} onClick={() => onPick(s.id)}
          className={cn("group flex items-center gap-3 rounded-[8px] px-2 py-1.5 text-left hover:bg-bg-subtle", pick === s.id && "bg-bg-subtle")}>
          <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-semibold", dot(s.state))}>
            {s.state === "done" ? <Check className="h-3 w-3" /> : s.state === "working" ? <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent" /> : i + 1}
          </span>
          <span className={cn("flex-1 truncate text-[14px]", s.state === "waiting" ? "text-text-faint" : "text-text")}>{s.name}</span>
          {s.state === "needs_you" && <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-accent">you</span>}
          {s.state === "working" && <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-text-muted">…</span>}
        </button>
      ))}
    </div>
  );
}

/** What one step made: note + files (text, pictures, sounds, clips). */
export function StepDetail({ step, big = false }: { step: ProgressStep | undefined; big?: boolean }) {
  if (!step) return null;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[14px] text-text"><span className="font-semibold">{step.name}</span>{step.note ? <span className="text-text-muted"> · {step.note}</span> : null}</p>
      {!step.files?.length && <p className="text-[13px] text-text-faint">Nothing to show for this step yet.</p>}
      <div className={cn("grid gap-3", big ? "sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-1")}>
        {(step.files ?? []).map((f) => {
          const k = kindOf(f.path);
          return (
            <div key={f.path} className={cn("flex min-w-0 flex-col gap-1", big && k === "text" && "sm:col-span-2 xl:col-span-3")}>
              {k === "image" && <a href={folderFileUrl(f.path)} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={folderFileUrl(f.path)} alt="" className="w-full rounded-[8px] border border-border" /></a>}
              {k === "audio" && <audio controls src={folderFileUrl(f.path)} className="w-full" />}
              {k === "video" && <video controls src={folderFileUrl(f.path)} className="max-h-[360px] rounded-[8px] border border-border bg-black" />}
              {k === "text" && (big ? <TextFile path={f.path} /> : <a href={folderFileUrl(f.path)} target="_blank" rel="noreferrer" className="truncate rounded-[6px] border border-border px-2 py-1.5 text-[13px] text-text hover:bg-bg-subtle">📄 {f.label ?? f.path.split("/").pop()}</a>)}
              {k === "file" && <a className="text-[13px] text-text underline" href={folderFileUrl(f.path)} target="_blank" rel="noreferrer">open</a>}
              {k !== "text" && <span className="truncate font-mono text-[11px] text-text-faint">{f.label ?? f.path.split("/").pop()}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
