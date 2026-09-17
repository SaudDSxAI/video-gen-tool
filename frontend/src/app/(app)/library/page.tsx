"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, BookMarked, Trash2, Copy } from "lucide-react";
import { useLibrary, useCreateLibraryItem, useDeleteLibraryItem } from "@/hooks/use-library";
import { useClients } from "@/hooks/use-clients";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function LibraryPage() {
  const [kind, setKind] = useState<"prompt" | "script">("prompt");
  const { data: items, isLoading } = useLibrary(null, kind);
  const { data: clients } = useClients();
  const create = useCreateLibraryItem();
  const del = useDeleteLibraryItem();

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [clientId, setClientId] = useState("none");

  async function handleCreate() {
    if (!title.trim() || !content.trim()) return;
    try {
      await create.mutateAsync({
        kind, title: title.trim(), content: content.trim(),
        client_id: clientId === "none" ? null : clientId,
      });
      setOpen(false); setTitle(""); setContent(""); setClientId("none");
    } catch {
      toast.error("Could not save.");
    }
  }

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    toast.success("Copied.");
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-semibold text-text">Library</h1>
          <p className="text-sm text-text-muted mt-1">Prompts and scripts you use often.</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Save new</Button>
      </div>

      <Tabs value={kind} onValueChange={(v) => setKind(v as "prompt" | "script")}>
        <TabsList>
          <TabsTrigger value="prompt">Prompts</TabsTrigger>
          <TabsTrigger value="script">Scripts</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <p className="text-sm text-text-faint">Loading...</p>
      ) : !items?.length ? (
        <div className="flex flex-col items-center gap-2 py-16 text-text-faint">
          <BookMarked className="h-8 w-8" />
          <p className="text-sm">Nothing saved here yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="pt-5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm text-text">{item.title}</span>
                  <Badge variant="neutral">{item.kind}</Badge>
                </div>
                <p className="text-[13px] text-text-muted whitespace-pre-wrap line-clamp-4">{item.content}</p>
                <div className="flex justify-end gap-1 pt-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => copy(item.content)}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-danger" onClick={() => del.mutate(item.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Save to library</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-4">
            <Tabs value={kind} onValueChange={(v) => setKind(v as "prompt" | "script")}>
              <TabsList className="w-full">
                <TabsTrigger className="flex-1" value="prompt">Prompt</TabsTrigger>
                <TabsTrigger className="flex-1" value="script">Script</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="flex flex-col gap-1.5">
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Content</Label>
              <Textarea rows={5} value={content} onChange={(e) => setContent(e.target.value)} />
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
            <Button onClick={handleCreate} disabled={!title.trim() || !content.trim() || create.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
