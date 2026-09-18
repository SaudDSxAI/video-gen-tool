"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { ArrowLeft, Plus, Download, Combine, Loader2, Save, Mic } from "lucide-react";
import {
  useVoiceover, useAddPart, useUpdatePart, useDeletePart, useReorderParts,
  useGeneratePart, useMergeVoiceover, useVoicesList, usePresets, useCreatePreset, useUpdateVoiceover,
} from "@/hooks/use-voice";
import { PartCard } from "@/components/voice/part-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ApiError, fileUrl, triggerDownloadFromUrl } from "@/lib/api";
import { formatDuration } from "@/lib/utils";

export default function VoiceoverEditorPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();

  const { data: voiceover, isLoading } = useVoiceover(id);
  const { data: voicesData } = useVoicesList();
  const { data: presets } = usePresets();
  const addPart = useAddPart(id);
  const updatePart = useUpdatePart(id);
  const deletePart = useDeletePart(id);
  const reorder = useReorderParts(id);
  const generatePart = useGeneratePart(id);
  const merge = useMergeVoiceover(id);
  const updateVoiceover = useUpdateVoiceover(id);
  const createPreset = useCreatePreset();

  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState<string | null>(null);
  const [gapDraft, setGapDraft] = useState<number | null>(null);
  const [presetDialog, setPresetDialog] = useState<{ voice: string; instructions: string | null } | null>(null);
  const [presetName, setPresetName] = useState("");

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  if (isLoading || !voiceover) {
    return <p className="text-sm text-text-faint">Loading...</p>;
  }

  const voices = voicesData?.voices ?? [];
  const title = titleDraft ?? voiceover.title;
  const gapMs = gapDraft ?? voiceover.gap_ms;

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id || !voiceover) return;
    const oldIndex = voiceover.parts.findIndex((p) => p.id === active.id);
    const newIndex = voiceover.parts.findIndex((p) => p.id === over.id);
    const newOrder = arrayMove(voiceover.parts, oldIndex, newIndex).map((p) => p.id);
    reorder.mutate(newOrder);
  }

  async function handleGenerate(
    partId: string,
    overrides: { text: string; voice: string; instructions: string | null }
  ) {
    setGeneratingId(partId);
    try {
      await generatePart.mutateAsync({ partId, overrides });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Voice generation failed.");
    } finally {
      setGeneratingId(null);
    }
  }

  async function handleMerge() {
    try {
      await merge.mutateAsync("mp3");
      toast.success("Parts merged into one file.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not merge yet -- generate every part first.");
    }
  }

  async function handleDownloadMerged() {
    if (!voiceover?.merged_file_url) return;
    try {
      await triggerDownloadFromUrl(fileUrl(voiceover.merged_file_url), `${voiceover.title}.mp3`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Download failed.");
    }
  }

  const allGenerated = voiceover.parts.length > 0 && voiceover.parts.every((p) => p.status === "generated");

  return (
    <div className="flex flex-col gap-6 pb-16">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push("/voice")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <Input
            value={title}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={() => titleDraft && titleDraft !== voiceover.title && updateVoiceover.mutate({ title: titleDraft })}
            className="text-lg font-semibold border-none shadow-none bg-transparent px-0 h-auto focus-visible:ring-0"
          />
          <p className="text-[13px] text-text-faint">
            {voiceover.parts.length === 0
              ? "No blocks yet -- "
              : `${voiceover.parts.length} block${voiceover.parts.length === 1 ? "" : "s"} -- `}
            each has its own text, voice, and instructions
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {voiceover.parts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-6 py-10 text-center">
            <Mic className="h-6 w-6 mx-auto text-text-faint" />
            <p className="mt-3 text-sm text-text-muted">Add your first text block to get started.</p>
            <p className="text-[12px] text-text-faint">Every block is independent -- its own text, voice, and instructions.</p>
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={voiceover.parts.map((p) => p.id)} strategy={verticalListSortingStrategy}>
              <div className="flex flex-col gap-4">
                {voiceover.parts.map((part, i) => (
                  <PartCard
                    key={part.id}
                    part={part}
                    index={i}
                    voices={voices}
                    presets={presets}
                    generating={generatingId === part.id}
                    onGenerate={(overrides) => handleGenerate(part.id, overrides)}
                    onDelete={() => deletePart.mutate(part.id)}
                    onSaveAsPreset={(info) => {
                      setPresetDialog(info);
                      setPresetName("");
                    }}
                    onUpdate={(patch) => updatePart.mutate({ id: part.id, ...patch })}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        <Button
          variant="outline"
          className="self-start"
          onClick={() => addPart.mutate({ text: "", voice: voices[0] ?? "alloy" })}
        >
          <Plus className="h-4 w-4" /> Add block
        </Button>
      </div>

      {voiceover.parts.length > 0 && (
        <Card>
          <CardContent className="pt-5 flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <Label className="text-[13px] w-32 shrink-0">Gap between parts</Label>
              <Slider
                min={0} max={2000} step={50}
                value={[gapMs]}
                onValueChange={([v]) => setGapDraft(v)}
                onValueCommit={([v]) => updateVoiceover.mutate({ gap_ms: v })}
                className="max-w-xs"
              />
              <span className="text-[12px] text-text-faint w-14">{gapMs}ms</span>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <Button onClick={handleMerge} disabled={!allGenerated || merge.isPending}>
                {merge.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Combine className="h-4 w-4" />}
                Merge & prepare download
              </Button>
              {!allGenerated && (
                <span className="text-[12px] text-text-faint">Generate every part first.</span>
              )}
              {voiceover.merged_file_url && (
                <>
                  <Button variant="outline" onClick={handleDownloadMerged}>
                    <Download className="h-4 w-4" /> Download ({formatDuration(voiceover.merged_duration_seconds)})
                  </Button>
                  <audio controls src={fileUrl(voiceover.merged_file_url)} className="h-9" />
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={!!presetDialog} onOpenChange={(o) => !o && setPresetDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Save as preset</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label>Preset name</Label>
            <Input value={presetName} onChange={(e) => setPresetName(e.target.value)} placeholder="e.g. Calm Narrator" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPresetDialog(null)}>Cancel</Button>
            <Button
              disabled={!presetName.trim() || !presetDialog}
              onClick={async () => {
                if (!presetDialog) return;
                await createPreset.mutateAsync({
                  name: presetName, voice: presetDialog.voice, instructions: presetDialog.instructions,
                });
                toast.success("Preset saved.");
                setPresetDialog(null);
                setPresetName("");
              }}
            >
              <Save className="h-4 w-4" /> Save preset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
