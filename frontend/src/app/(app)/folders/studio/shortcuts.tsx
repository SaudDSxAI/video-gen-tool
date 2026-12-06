"use client";

import { X } from "lucide-react";

/* The Studio's keyboard shortcuts (press ? to show). Keep in step with keyRef in page.tsx. */
const GROUPS: { title: string; keys: [string, string][] }[] = [
  {
    title: "Play and move",
    keys: [
      ["Space", "Play / pause"],
      ["← / →", "One frame back / forward"],
      ["Shift + ← / →", "One second back / forward"],
      ["↑ / ↓", "Previous / next cut"],
      ["Home / End", "Start / end"],
      ["M", "Add or remove a marker"],
    ],
  },
  {
    title: "Edit",
    keys: [
      ["Ctrl/⌘ + B", "Split at the playhead"],
      ["Ctrl/⌘ + Shift + B", "Split every track"],
      ["Q / W", "Trim left / right to the playhead"],
      ["Delete", "Delete selected"],
      ["Ctrl/⌘ + C / V / D", "Copy / paste / duplicate"],
      ["Ctrl/⌘ + A", "Select everything"],
      ["Ctrl/⌘ + Z", "Undo"],
      ["Ctrl/⌘ + Shift + Z", "Redo"],
    ],
  },
  {
    title: "Timeline",
    keys: [
      ["A / B", "Select tool / split tool"],
      ["N", "Snapping on / off"],
      ["P", "Magnetic main track on / off"],
      ["Ctrl/⌘ + = / −", "Zoom in / out"],
      ["Shift + Z", "Fit the timeline"],
      ["Esc", "Clear selection, close menus"],
      ["?", "Show this list"],
    ],
  },
];

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div role="dialog" aria-label="Keyboard shortcuts" onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full max-w-2xl overflow-auto rounded-[10px] border border-border bg-bg-elevated p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-text">Keyboard shortcuts</h2>
          <button onClick={onClose} className="rounded p-1 text-text-muted hover:bg-white/10 hover:text-text" aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {GROUPS.map((g) => (
            <div key={g.title} className="flex flex-col gap-2">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-text-faint">{g.title}</p>
              {g.keys.map(([k, what]) => (
                <div key={k} className="flex flex-col gap-0.5">
                  <kbd className="w-fit rounded border border-border bg-bg px-1.5 py-0.5 font-mono text-[11.5px] text-text">{k}</kbd>
                  <span className="text-[12.5px] text-text-muted">{what}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
