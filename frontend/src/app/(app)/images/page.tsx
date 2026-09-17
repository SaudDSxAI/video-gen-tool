"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Wand2, Download, Trash2, RefreshCw, ImageOff, Sparkles } from "lucide-react";
import { ApiError, fileUrl, triggerDownload } from "@/lib/api";
import { useImages, useGenerateImage, useDeleteImage, zipDownloadPath, imageDownloadPath, type GenerateImagePayload } from "@/hooks/use-images";
import { useClients } from "@/hooks/use-clients";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { formatCurrency, formatDate, cn } from "@/lib/utils";

const SIZES = [
  { value: "1024x1024", label: "Square (1024x1024)" },
  { value: "1024x1536", label: "Portrait (1024x1536)" },
  { value: "1536x1024", label: "Landscape (1536x1024)" },
];
const QUALITIES = [
  { value: "low", label: "Low -- fast & cheap" },
  { value: "medium", label: "Medium -- balanced" },
  { value: "high", label: "High -- best detail" },
];
const BACKGROUNDS = [
  { value: "opaque", label: "Solid background" },
  { value: "transparent", label: "Transparent background" },
];
const FORMATS = [
  { value: "png", label: "PNG" },
  { value: "jpeg", label: "JPEG" },
  { value: "webp", label: "WEBP" },
];
const COUNTS = [1, 2, 3, 4];

export default function ImagesPage() {
  const [prompt, setPrompt] = useState("");
  const [size, setSize] = useState("1024x1024");
  const [quality, setQuality] = useState("medium");
  const [background, setBackground] = useState("opaque");
  const [outputFormat, setOutputFormat] = useState("png");
  const [count, setCount] = useState(1);
  const [clientId, setClientId] = useState<string>("none");
  const [enhance, setEnhance] = useState(true);

  const { data: clients } = useClients();
  const { data: images, isLoading } = useImages();
  const generate = useGenerateImage();
  const del = useDeleteImage();

  function buildPayload(overridePrompt?: string): GenerateImagePayload {
    return {
      prompt: overridePrompt ?? prompt,
      size, quality, background, output_format: outputFormat, count,
      client_id: clientId === "none" ? null : clientId,
      enhance,
    };
  }

  async function handleGenerate() {
    if (!prompt.trim()) return;
    try {
      await generate.mutateAsync(buildPayload());
      toast.success("Image generated.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Generation failed.");
    }
  }

  async function handleRegenerate(p: string) {
    try {
      await generate.mutateAsync(buildPayload(p));
      toast.success("Regenerated.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Generation failed.");
    }
  }

  async function handleDownload(path: string, fallbackName: string) {
    try {
      await triggerDownload(path, fallbackName);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Download failed.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-text">Images</h1>
        <p className="text-sm text-text-muted mt-1">Describe what you want, tune the options, generate.</p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 pt-5">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prompt">Prompt</Label>
            <Textarea
              id="prompt"
              rows={3}
              placeholder="A clean, modern product shot of..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-[10px] border border-border bg-bg-subtle/60 px-3 py-2.5">
            <Sparkles className="h-4 w-4 text-accent mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="enhance" className="cursor-pointer">Auto-enhance prompt</Label>
                <Switch id="enhance" checked={enhance} onCheckedChange={setEnhance} />
              </div>
              <p className="text-[12px] text-text-faint mt-0.5">
                Even a short, basic prompt gets expanded into a detailed, professional-quality one before generating -- the same way ChatGPT does it.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="flex flex-col gap-1.5">
              <Label>Size</Label>
              <Select value={size} onValueChange={setSize}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{SIZES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Quality</Label>
              <Select value={quality} onValueChange={setQuality}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{QUALITIES.map((q) => <SelectItem key={q.value} value={q.value}>{q.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Background</Label>
              <Select value={background} onValueChange={setBackground}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{BACKGROUNDS.map((b) => <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Format</Label>
              <Select value={outputFormat} onValueChange={setOutputFormat}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{FORMATS.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>How many</Label>
              <Select value={String(count)} onValueChange={(v) => setCount(Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{COUNTS.map((c) => <SelectItem key={c} value={String(c)}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex flex-col gap-1.5 min-w-[200px]">
              <Label>Client (optional)</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No client</SelectItem>
                  {clients?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleGenerate} disabled={!prompt.trim() || generate.isPending} size="lg">
              <Wand2 className="h-4 w-4" />
              {generate.isPending ? "Generating..." : "Generate"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-sm font-medium text-text-muted mb-3">History</h2>
        {isLoading ? (
          <p className="text-sm text-text-faint">Loading...</p>
        ) : !images?.length ? (
          <div className="flex flex-col items-center gap-2 py-16 text-text-faint">
            <ImageOff className="h-8 w-8" />
            <p className="text-sm">Nothing generated yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {images.map((img) => {
              const multi = img.file_urls.length > 1;
              const downloadPath = multi ? zipDownloadPath(img.id) : imageDownloadPath(img.id, 0);
              const downloadName = multi ? `${img.prompt || "images"}.zip` : `${img.prompt || "image"}.${img.output_format}`;
              return (
                <Card key={img.id} className="overflow-hidden">
                  <div
                    className={cn(
                      "bg-bg-subtle",
                      multi ? "grid grid-cols-2 gap-0.5" : "flex items-center justify-center p-3"
                    )}
                  >
                    {img.file_urls.map((url, i) => (
                      <a
                        key={i}
                        href={fileUrl(url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open full size"
                        className={multi ? "block" : "block max-w-full"}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={fileUrl(url)}
                          alt={img.prompt}
                          className={cn(
                            multi
                              ? "aspect-square w-full object-cover"
                              : "max-h-[440px] max-w-full w-auto h-auto rounded-md"
                          )}
                        />
                      </a>
                    ))}
                  </div>
                  <CardContent className="pt-3 flex flex-col gap-2">
                    <p className="text-[13px] text-text line-clamp-2">{img.prompt}</p>
                    {img.enhanced_prompt && (
                      <details className="group">
                        <summary className="text-[11px] text-accent cursor-pointer select-none list-none flex items-center gap-1 [&::-webkit-details-marker]:hidden">
                          <Sparkles className="h-3 w-3" />
                          <span className="group-open:hidden">View expanded prompt</span>
                          <span className="hidden group-open:inline">Hide expanded prompt</span>
                        </summary>
                        <p className="text-[12px] text-text-muted mt-1.5 leading-relaxed">{img.enhanced_prompt}</p>
                      </details>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="neutral">{img.size}</Badge>
                      <Badge variant="neutral">{img.quality}</Badge>
                      <Badge variant="neutral">{formatCurrency(img.cost_estimate)}</Badge>
                      {img.status === "failed" && <Badge variant="danger">Failed</Badge>}
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-text-faint">{formatDate(img.created_at)}</span>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="Regenerate" onClick={() => handleRegenerate(img.prompt)}>
                          <RefreshCw className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          title={multi ? "Download all (zip)" : "Download"}
                          onClick={() => handleDownload(downloadPath, downloadName)}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-danger" title="Delete" onClick={() => del.mutate(img.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
