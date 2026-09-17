"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Palette, Save } from "lucide-react";
import { useClients, useUpdateClient } from "@/hooks/use-clients";
import { useImages } from "@/hooks/use-images";
import { useVoiceovers } from "@/hooks/use-voice";
import { useLibrary } from "@/hooks/use-library";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { fileUrl } from "@/lib/api";
import { formatDate } from "@/lib/utils";

export default function ClientDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: clients } = useClients();
  const client = clients?.find((c) => c.id === params.id);
  const updateClient = useUpdateClient();

  const { data: images } = useImages(params.id);
  const { data: voiceovers } = useVoiceovers(params.id);
  const { data: library } = useLibrary(params.id);

  const [notes, setNotes] = useState<string | null>(null);

  if (!client) return <p className="text-sm text-text-faint">Loading...</p>;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push("/clients")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-xl font-semibold text-text">{client.name}</h1>
        {!!client.brand_colors?.length && (
          <div className="flex items-center gap-1.5 ml-2">
            <Palette className="h-3.5 w-3.5 text-text-faint" />
            {client.brand_colors.map((color, i) => (
              <span key={i} className="h-4 w-4 rounded-full border border-border" style={{ background: color }} />
            ))}
          </div>
        )}
      </div>

      <Card>
        <CardHeader><CardTitle>Notes</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Textarea
            rows={3}
            value={notes ?? client.notes ?? ""}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Brand guidelines, tone of voice, links..."
          />
          <Button
            size="sm" className="self-start"
            disabled={notes === null || notes === client.notes}
            onClick={() => notes !== null && updateClient.mutate({ id: client.id, notes })}
          >
            <Save className="h-3.5 w-3.5" /> Save notes
          </Button>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-sm font-medium text-text-muted mb-3">Images ({images?.length ?? 0})</h2>
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 gap-2">
          {images?.slice(0, 12).map((img) => (
            img.file_urls[0] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={img.id} src={fileUrl(img.file_urls[0])} alt={img.prompt} className="aspect-square w-full rounded-lg object-cover border border-border" />
            )
          ))}
          {!images?.length && <p className="text-sm text-text-faint col-span-full">No images for this client yet.</p>}
        </div>
      </div>

      <div>
        <h2 className="text-sm font-medium text-text-muted mb-3">Voiceovers ({voiceovers?.length ?? 0})</h2>
        <div className="flex flex-col gap-2">
          {voiceovers?.map((v) => (
            <Card key={v.id}><CardContent className="py-3 flex items-center justify-between">
              <span className="text-sm text-text">{v.title}</span>
              <span className="text-[11px] text-text-faint">{formatDate(v.created_at)}</span>
            </CardContent></Card>
          ))}
          {!voiceovers?.length && <p className="text-sm text-text-faint">No voiceovers for this client yet.</p>}
        </div>
      </div>

      <div>
        <h2 className="text-sm font-medium text-text-muted mb-3">Library ({library?.length ?? 0})</h2>
        <div className="flex flex-col gap-2">
          {library?.map((item) => (
            <Card key={item.id}><CardContent className="py-3">
              <span className="text-sm text-text font-medium">{item.title}</span>
              <p className="text-[12px] text-text-muted line-clamp-1">{item.content}</p>
            </CardContent></Card>
          ))}
          {!library?.length && <p className="text-sm text-text-faint">No saved prompts or scripts for this client yet.</p>}
        </div>
      </div>
    </div>
  );
}
