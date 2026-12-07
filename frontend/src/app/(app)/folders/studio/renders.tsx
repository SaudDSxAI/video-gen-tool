"use client";

import { useEffect, useRef, useState } from "react";
import { History } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RenderEntry } from "@/hooks/use-edit";
import { STAGE_NAMES } from "@/lib/video-nav";

/* Top-bar status of the video project (2 Dec 2026): which stage it is at, what Saud approved,
   and every render (waiting, running, done, failed with the reason). */

const when = (s?: number) => (s ? new Date(s * 1000).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const TASKS: Record<string, string> = { resync: "Sync scenes and audio", voice: "Build the voice" };
const isTask = (r: RenderEntry) => !!r.kind?.startsWith("task:");
const what = (r: RenderEntry) =>
  r.kind === "export" ? "Export" : r.kind === "final" ? "Final video"
    : r.kind === "script" ? `Script: ${r.label || r.script || r.id}`
    : isTask(r) ? TASKS[r.kind!.slice(5)] ?? `App step: ${r.kind!.slice(5)}`
    : `Scenes ${(r.scenes ?? []).join(", ")}`;

export function ProjectStatus({ stage, looks, note, approvals, history }: {
  stage: string | null; looks?: string | null; note?: string | null; approvals: Record<string, { at: string }> | null; history: RenderEntry[];
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open]);
  // background app steps (resync, voice) show in the list, but don't turn the button into "Rendering…" / "Render failed"
  const renders = history.filter((r) => !isTask(r));
  const live = renders.find((r) => r.state === "rendering" || r.state === "waiting");
  const lastFailed = renders[0]?.state === "failed";
  const ok = Object.keys(approvals ?? {});
  return (
    <div ref={box} className="relative flex items-center gap-2">
      {(stage || note) && (
        <span className="rounded-[5px] border border-border px-2 py-0.5 text-[12px] text-text-muted"
          title={(ok.length ? `Approved: ${ok.join(", ")}` : "Nothing approved yet") + (note ? `\n${note} (the stage label is set by hand)` : "")}>
          Stage: <span className="text-text">{stage ? STAGE_NAMES[stage] ?? stage : "not set"}</span>
          {/* audit B2: what the files really show, when it differs from the label */}
          {note && looks && <span className="text-warning"> · files show: {looks}</span>}
        </span>
      )}
      <button onClick={() => setOpen((v) => !v)} title="Render history"
        className={cn("flex items-center gap-1 rounded-[5px] px-2 py-1 text-[12px] hover:bg-white/10",
          live ? "text-accent" : lastFailed ? "text-danger" : "text-text-muted")}>
        <History className="h-3.5 w-3.5" />
        {live ? (live.state === "rendering" ? "Rendering…" : "Waiting…") : lastFailed ? "Render failed" : "Renders"}
      </button>
      {open && (
        <div className="absolute right-0 top-8 z-50 w-[360px] rounded-[8px] border border-border bg-bg-elevated p-2 shadow-xl">
          <p className="px-2 pb-2 text-[12px] font-semibold text-text">Renders</p>
          {!history.length && <p className="px-2 pb-2 text-[12px] text-text-faint">No renders yet.</p>}
          <div className="flex max-h-[360px] flex-col gap-1 overflow-y-auto">
            {history.map((r) => (
              <div key={r.id} className="rounded-[6px] px-2 py-1.5 hover:bg-white/5">
                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="truncate text-text">{what(r)}</span>
                  <span className={cn("shrink-0 text-[11.5px]",
                    r.state === "done" ? "text-success" : r.state === "failed" ? "text-danger" : "text-accent")}>
                    {r.state === "done" ? `Done${r.seconds ? ` · ${Math.round(r.seconds)} s` : ""}` : r.state === "failed" ? "Failed" : r.state === "rendering" ? "Rendering…" : "Waiting"}
                  </span>
                </div>
                <p className="text-[11.5px] text-text-faint">{when(r.started ?? r.queued)}</p>
                {r.error && <p className="mt-1 line-clamp-3 break-words text-[11.5px] text-danger" title={r.error}>{r.error}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
