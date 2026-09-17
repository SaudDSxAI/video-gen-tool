"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Plus, Users, Trash2, Palette } from "lucide-react";
import { useClients, useCreateClient, useDeleteClient } from "@/hooks/use-clients";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

export default function ClientsPage() {
  const { data: clients, isLoading } = useClients();
  const create = useCreateClient();
  const del = useDeleteClient();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [colors, setColors] = useState("");
  const [notes, setNotes] = useState("");

  async function handleCreate() {
    if (!name.trim()) return;
    try {
      await create.mutateAsync({
        name: name.trim(),
        brand_colors: colors.split(",").map((c) => c.trim()).filter(Boolean),
        notes: notes.trim() || undefined,
      });
      setOpen(false);
      setName(""); setColors(""); setNotes("");
      toast.success("Client added.");
    } catch {
      toast.error("Could not add client.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text">Clients</h1>
          <p className="text-sm text-text-muted mt-1">Keep each client&apos;s images, voiceovers and notes together.</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New client</Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-text-faint">Loading...</p>
      ) : !clients?.length ? (
        <div className="flex flex-col items-center gap-2 py-16 text-text-faint">
          <Users className="h-8 w-8" />
          <p className="text-sm">No clients yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {clients.map((c) => (
            <Card key={c.id} className="group relative">
              <Link href={`/clients/${c.id}`}>
                <CardContent className="pt-5 flex flex-col gap-2">
                  <span className="font-medium text-text text-sm">{c.name}</span>
                  {!!c.brand_colors?.length && (
                    <div className="flex items-center gap-1.5">
                      <Palette className="h-3 w-3 text-text-faint" />
                      <div className="flex gap-1">
                        {c.brand_colors.map((color, i) => (
                          <span key={i} className="h-3.5 w-3.5 rounded-full border border-border" style={{ background: color }} />
                        ))}
                      </div>
                    </div>
                  )}
                  {c.notes && <p className="text-[12px] text-text-muted line-clamp-2">{c.notes}</p>}
                </CardContent>
              </Link>
              <Button
                variant="ghost" size="icon"
                className="absolute right-2 top-2 h-7 w-7 text-danger opacity-0 group-hover:opacity-100"
                onClick={(e) => { e.preventDefault(); del.mutate(c.id); }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New client</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Corp" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Brand colors (comma separated hex, optional)</Label>
              <Input value={colors} onChange={(e) => setColors(e.target.value)} placeholder="#111111, #f5f5f5" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Notes (optional)</Label>
              <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!name.trim() || create.isPending}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
