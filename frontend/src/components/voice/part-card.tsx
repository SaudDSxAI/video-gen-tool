"use client";

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Play, Pause, Trash2, Loader2, CheckCircle2, AlertCircle, Sparkles, Save } from "lucide-react";
import type { VoicePart, VoicePreset } from "@/types";
import { fileUrl } from "@/lib/api";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDuration, formatCurrency } from "@/lib/utils";

const TONE_OPTIONS = ["Neutral", "Warm", "Confident", "Playful", "Serious", "Friendly", "Dramatic"];
const PACE_OPTIONS = ["Slow", "Normal", "Fast", "Varies naturally"];
const EMOTION_OPTIONS = ["None", "Excited", "Calm", "Urgent", "Empathetic", "Inspiring"];

export function PartCard({
  part, index, voices, presets, onUpdate, onDelete, onGenerate, onSaveAsPreset, generating,
}: {
  part: VoicePart;
  index: number;
  voices: string[];
  presets?: VoicePreset[];
  onUpdate: (patch: Partial<{ text: string; voice: string; tuning: VoicePart["tuning"]; instructions: string | null }>) => void;
  onDelete: () => void;
  onGenerate: () => void;
  onSaveAsPreset: () => void;
  generating: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: part.id });
  const [playing, setPlaying] = useState(false);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);
  const [localText, setLocalText] = useState(part.text);
  const [localInstructions, setLocalInstructions] = useState(part.instructions ?? "");

  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };

  function togglePlay() {
    if (!part.file_url) return;
    if (audioEl) {
      if (playing) { audioEl.pause(); } else { audioEl.play(); }
      setPlaying(!playing);
      return;
    }
    const el = new Audio(fileUrl(part.file_url));
    el.onended = () => setPlaying(false);
    el.play();
    setAudioEl(el);
    setPlaying(true);
  }

  function applyPreset(presetId: string) {
    const preset = presets?.find((p) => p.id === presetId);
    if (!preset) return;
    onUpdate({ voice: preset.voice, tuning: preset.tuning, instructions: preset.instructions });
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-2xl border border-border bg-bg-elevated shadow-sm"
    >
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <button {...attributes} {...listeners} className="cursor-grab text-text-faint hover:text-text-muted touch-none">
          <GripVertical className="h-4 w-4" />
        </button>
        <span className="text-[13px] font-semibold text-text-muted">Part {index + 1}</span>
        {part.status === "generated" && <Badge variant="success"><CheckCircle2 className="h-3 w-3" /> Ready</Badge>}
        {part.status === "failed" && <Badge variant="danger"><AlertCircle className="h-3 w-3" /> Failed</Badge>}
        {part.duration_seconds != null && (
          <span className="text-[11px] text-text-faint">{formatDuration(part.duration_seconds)}</span>
        )}
        <span className="flex-1" />
        {presets && presets.length > 0 && (
          <Select onValueChange={applyPreset}>
            <SelectTrigger className="h-7 w-auto text-[12px] gap-1 px-2"><SelectValue placeholder="Apply preset" /></SelectTrigger>
            <SelectContent>
              {presets.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        <Button variant="ghost" size="icon" className="h-7 w-7 text-text-faint" title="Save this voice + tuning as a preset" onClick={onSaveAsPreset}>
          <Save className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-danger" onClick={onDelete}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="p-4 flex flex-col gap-3">
        <Textarea
          rows={3}
          value={localText}
          onChange={(e) => setLocalText(e.target.value)}
          onBlur={() => localText !== part.text && onUpdate({ text: localText })}
          placeholder="What should this part say?"
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="flex flex-col gap-1">
            <Label className="text-[11px]">Voice</Label>
            <Select value={part.voice} onValueChange={(v) => onUpdate({ voice: v })}>
              <SelectTrigger className="h-8 text-[12.5px]"><SelectValue /></SelectTrigger>
              <SelectContent>{voices.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-[11px]">Tone</Label>
            <Select value={part.tuning.tone ?? "__none"} onValueChange={(v) => onUpdate({ tuning: { ...part.tuning, tone: v === "__none" ? undefined : v } })}>
              <SelectTrigger className="h-8 text-[12.5px]"><SelectValue placeholder="Any" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none">Any</SelectItem>
                {TONE_OPTIONS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-[11px]">Pace</Label>
            <Select value={part.tuning.pace ?? "__none"} onValueChange={(v) => onUpdate({ tuning: { ...part.tuning, pace: v === "__none" ? undefined : v } })}>
              <SelectTrigger className="h-8 text-[12.5px]"><SelectValue placeholder="Any" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none">Any</SelectItem>
                {PACE_OPTIONS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-[11px]">Emotion</Label>
            <Select value={part.tuning.emotion ?? "__none"} onValueChange={(v) => onUpdate({ tuning: { ...part.tuning, emotion: v === "__none" ? undefined : v } })}>
              <SelectTrigger className="h-8 text-[12.5px]"><SelectValue placeholder="Any" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none">Any</SelectItem>
                {EMOTION_OPTIONS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <Label className="text-[11px]">How exactly should it be said? (optional)</Label>
          <Input
            value={localInstructions}
            onChange={(e) => setLocalInstructions(e.target.value)}
            onBlur={() => localInstructions !== (part.instructions ?? "") && onUpdate({ instructions: localInstructions || null })}
            placeholder="e.g. speak like a late-night radio host, pause before the last sentence"
          />
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button size="sm" onClick={onGenerate} disabled={generating || !localText.trim()}>
            {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {part.status === "generated" ? "Regenerate" : "Generate"}
          </Button>
          {part.file_url && (
            <Button size="sm" variant="outline" onClick={togglePlay}>
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? "Pause" : "Preview"}
            </Button>
          )}
          {part.cost_estimate > 0 && (
            <span className="text-[11px] text-text-faint ml-auto">{formatCurrency(part.cost_estimate)}</span>
          )}
        </div>
        {part.error_message && <p className="text-[12px] text-danger">{part.error_message}</p>}
      </div>
    </div>
  );
}
