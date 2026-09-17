"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Mic, MicOff, Trash2 } from "lucide-react";
import { useVoiceovers, useCreateVoiceover, useDeleteVoiceover } from "@/hooks/use-voice";
import { useClients } from "@/hooks/use-clients";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate, formatDuration } from "@/lib/utils";

export default function VoicePage() {
  const router = useRouter();
  const { data: voiceovers, isLoading } = useVoiceovers();
  const { data: clients } = useClients();
  const create = useCreateVoiceover();
  const del = useDeleteVoiceover();

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [clientId, setClientId] = useState("none");

  async function handleCreate() {
    try {
      const voiceover = await create.mutateAsync({
        title: title.trim() || "Untitled voiceover",
        client_id: clientId === "none" ? null : clientId,
      });
      setOpen(false);
      setTitle("");
      router.push(`/voice/${voiceover.id}`);
    } catch {
      toast.error("Could not create voiceover.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text">Voice</h1>
          <p className="text-sm text-text-muted mt-1">Build a voiceover in parts, tune each one, merge into one file.</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New voiceover</Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-text-faint">Loading...</p>
      ) : !voiceovers?.length ? (
        <div className="flex flex-col items-center gap-2 py-16 text-text-faint">
          <MicOff className="h-8 w-8" />
          <p className="text-sm">No voiceovers yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {voiceovers.map((v) => (
            <Card key={v.id} className="group relative">
              <Link href={`/voice/${v.id}`} className="block">
                <CardContent className="pt-5 flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <Mic className="h-4 w-4 text-accent" />
                    <span className="font-medium text-text text-sm truncate">{v.title}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="neutral">{v.parts.length} part{v.parts.length === 1 ? "" : "s"}</Badge>
                    {v.status === "merged" ? (
                      <Badge variant="success">Merged -- {formatDuration(v.merged_duration_seconds)}</Badge>
                    ) : (
                      <Badge variant="neutral">Draft</Badge>
                    )}
                  </div>
                  <span className="text-[11px] text-text-faint">{formatDate(v.created_at)}</span>
                </CardContent>
              </Link>
              <Button
                variant="ghost" size="icon"
                className="absolute right-2 top-2 h-7 w-7 text-danger opacity-0 group-hover:opacity-100"
                onClick={(e) => { e.preventDefault(); del.mutate(v.id); }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New voiceover</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Product launch ad" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Client (optional)</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No client</SelectItem>
                  {clients?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={create.isPending}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
