"use client";

import { useEffect, useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical, Trash2, Loader2, CheckCircle2, AlertCircle, Sparkles, MoreVertical, Save, BookmarkPlus,
} from "lucide-react";
import type { VoicePart, VoicePreset } from "@/types";
import { fileUrl } from "@/lib/api";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { formatDuration, formatCurrency } from "@/lib/utils";

// How long to wait after the user stops typing before saving a block's
// text/instructions in the background. Generate never waits on this --
// it always sends the live values straight from this block's own state.
const SAVE_DELAY_MS = 600;

export function PartCard({
  part, index, voices, presets, generating, onGenerate, onDelete, onSaveAsPreset, onUpdate,
}: {
  part: VoicePart;
  index: number;
  voices: string[];
  presets?: VoicePreset[];
  generating: boolean;
  onGenerate: (overrides: { text: string; voice: string; instructions: string | null }) => void;
  onDelete: () => void;
  onSaveAsPreset: (info: { voice: string; instructions: string | null }) => void;
  onUpdate: (patch: Partial<{ text: string; voice: string; tuning: VoicePart["tuning"]; instructions: string | null }>) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: part.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };

  // This block's own draft -- text, voice, and instructions typed here
  // never affect any other block, and only this block's Generate call
  // reads them.
  const [draftText, setDraftText] = useState(part.text);
  const [voice, setVoice] = useState(part.voice);
  const [draftInstructions, setDraftInstructions] = useState(part.instructions ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const textTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const instructionsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (textTimer.current) clearTimeout(textTimer.current);
      if (instructionsTimer.current) clearTimeout(instructionsTimer.current);
    };
  }, []);

  function handleTextChange(value: string) {
    setDraftText(value);
    if (textTimer.current) clearTimeout(textTimer.current);
    textTimer.current = setTimeout(() => onUpdate({ text: value }), SAVE_DELAY_MS);
  }

  function handleInstructionsChange(value: string) {
    setDraftInstructions(value);
    if (instructionsTimer.current) clearTimeout(instructionsTimer.current);
    instructionsTimer.current = setTimeout(() => onUpdate({ instructions: value || null }), SAVE_DELAY_MS);
  }

  function handleVoiceChange(value: string) {
    setVoice(value);
    onUpdate({ voice: value });
  }

  function applyPreset(preset: VoicePreset) {
    setVoice(preset.voice);
    setDraftInstructions(preset.instructions ?? "");
    onUpdate({ voice: preset.voice, instructions: preset.instructions, tuning: preset.tuning });
  }

  function handleGenerateClick() {
    // Send the live draft directly -- this is what makes Generate immune
    // to typing/blur timing instead of relying on a background save
    // having already finished.
    onGenerate({ text: draftText, voice, instructions: draftInstructions || null });
  }

  return (
    <div ref={setNodeRef} style={style} className="rounded-2xl border border-border bg-bg-elevated shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center gap-2.5 border-b border-border px-4 py-2.5">
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab text-text-faint hover:text-text-muted touch-none"
          aria-label="Drag to reorder"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <span className="text-[13px] font-semibold text-text">Part {index + 1}</span>
        {part.status === "generated" && (
          <Badge variant="success"><CheckCircle2 className="h-3 w-3" /> Ready</Badge>
        )}
        {part.status === "failed" && (
          <Badge variant="danger"><AlertCircle className="h-3 w-3" /> Failed</Badge>
        )}
        {part.duration_seconds != null && (
          <span className="text-[11px] text-text-faint">{formatDuration(part.duration_seconds)}</span>
        )}
        <span className="flex-1" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-text-faint">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => onSaveAsPreset({ voice, instructions: draftInstructions || null })}>
              <Save className="h-3.5 w-3.5" /> Save as preset
            </DropdownMenuItem>
            {presets && presets.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Apply preset</DropdownMenuLabel>
                {presets.map((p) => (
                  <DropdownMenuItem key={p.id} onSelect={() => applyPreset(p)}>
                    <BookmarkPlus className="h-3.5 w-3.5" /> {p.name}
                  </DropdownMenuItem>
                ))}
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => setConfirmDelete(true)}
              className="text-danger hover:bg-danger-soft focus:bg-danger-soft"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete part
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-1.5">
          <Label className="text-[11px] text-text-faint">Text</Label>
          <Textarea
            rows={3}
            value={draftText}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder="What should this part say?"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,180px)_1fr] gap-4">
          <div className="flex flex-col gap-1.5">
            <Label className="text-[11px] text-text-faint">Voice</Label>
            <Select value={voice} onValueChange={handleVoiceChange}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {voices.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-[11px] text-text-faint">Voice instructions (optional)</Label>
            <Textarea
              rows={2}
              value={draftInstructions}
              onChange={(e) => handleInstructionsChange(e.target.value)}
              placeholder="e.g. speak like a calm late-night radio host, pause before the last sentence"
              className="resize-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button size="sm" onClick={handleGenerateClick} disabled={generating || !draftText.trim()}>
            {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {part.status === "generated" ? "Regenerate" : "Generate"}
          </Button>
          {part.file_url && (
            <audio controls src={fileUrl(part.file_url)} className="h-9 max-w-[260px]" />
          )}
          {part.cost_estimate > 0 && (
            <span className="text-[11px] text-text-faint ml-auto">{formatCurrency(part.cost_estimate)}</span>
          )}
        </div>
        {part.error_message && <p className="text-[12px] text-danger">{part.error_message}</p>}
      </div>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Part {index + 1}?</DialogTitle>
            <DialogDescription>
              This removes its text, voice, and any generated audio. This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { setConfirmDelete(false); onDelete(); }}>
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
