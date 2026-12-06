"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Film, FolderOpen, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, ApiError } from "@/lib/api";
import { folderFileUrl, useVideoLibrary } from "@/hooks/use-video-folders";
import { CHANNELS, num, recentPaths, studioHref } from "@/lib/video-nav";
import type { FolderVideo } from "@/types";

function RecentCard({ v }: { v: FolderVideo }) {
  const n = num(v);
  return (
    <Link href={studioHref(v.path)} className="group flex w-[120px] shrink-0 flex-col gap-2 sm:w-[136px]">
      <div className="relative aspect-[9/16] overflow-hidden rounded-[10px] border border-border bg-bg-subtle transition-colors group-hover:border-border-strong">
        {v.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={folderFileUrl(v.thumbnail)} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center"><Film className="h-5 w-5 text-text-faint" /></div>
        )}
      </div>
      <div className="min-w-0">
        <p className="line-clamp-2 text-[13.5px] font-medium leading-snug text-text">{v.title}</p>
        <p className="mt-0.5 truncate font-mono text-[11px] text-text-faint">{v.channel ?? "—"}{n ? ` · ${n}` : ""}</p>
      </div>
    </Link>
  );
}

function NewProjectDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [channel, setChannel] = useState<string>(CHANNELS[0]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const close = (v: boolean) => {
    onOpenChange(v);
    if (!v) { setTitle(""); setChannel(CHANNELS[0]); setErr(null); setBusy(false); }
  };

  async function create() {
    if (!title.trim() || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await api.post<{ path: string }>("/video-folders/new", { title: title.trim(), channel });
      onOpenChange(false);
      router.push(studioHref(res.path));
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Could not create the project.");
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New project</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="np-title">Title</Label>
            <Input id="np-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="What's this video about?" onKeyDown={(e) => { if (e.key === "Enter") create(); }} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Channel</Label>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CHANNELS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <p className="text-[13.5px] text-text-faint">
            Creates an empty project and opens it in Studio, ready to import your own clips — or just tell Claude in the
            chat what you want and it will build the whole thing (script, voice, music, visuals) for you here.
          </p>
          {err && <p className="text-[13.5px] text-danger">{err}</p>}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => close(false)}>Cancel</Button>
          <Button onClick={create} disabled={!title.trim() || busy}>{busy ? "Creating…" : "Create"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function Launcher() {
  const { data } = useVideoLibrary();
  const [newOpen, setNewOpen] = useState(false);

  const byPath = useMemo(() => {
    const vids = [...(data?.playlists ?? []).flatMap((p) => p.videos), ...(data?.videos ?? [])];
    const m = new Map<string, FolderVideo>();
    for (const v of vids) if (!m.has(v.path)) m.set(v.path, v);
    return m;
  }, [data]);
  const [recents, setRecents] = useState<FolderVideo[]>([]);
  useEffect(() => {
    if (!data) return;
    setRecents(recentPaths().map((p) => byPath.get(p)).filter((v): v is FolderVideo => !!v).slice(0, 10));
  }, [data, byPath]);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-1 pt-6 text-center">
        <span className="tally mx-auto" aria-hidden />
        <h1 className="mt-3 text-[28px] font-semibold tracking-[-0.02em] text-text">Studio</h1>
        <p className="text-[14.5px] text-text-muted">Start something new, or pick up where you left off.</p>
      </div>

      <div className="mx-auto grid w-full max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
        <button onClick={() => setNewOpen(true)}
          className="group flex flex-col items-start gap-3 rounded-2xl border border-border bg-bg-elevated p-5 text-left transition-colors hover:border-border-strong">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-text text-bg"><Plus className="h-5 w-5" /></span>
          <div>
            <p className="text-[15px] font-semibold text-text">New project</p>
            <p className="mt-0.5 text-[14px] text-text-muted">Import your own clips, or ask Claude to build one for you.</p>
          </div>
        </button>
        <Link href="/folders/open"
          className="group flex flex-col items-start gap-3 rounded-2xl border border-border bg-bg-elevated p-5 text-left transition-colors hover:border-border-strong">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-bg-subtle text-text"><FolderOpen className="h-5 w-5" /></span>
          <div>
            <p className="text-[15px] font-semibold text-text">Open project</p>
            <p className="mt-0.5 text-[14px] text-text-muted">Browse every video you have made across all channels.</p>
          </div>
        </Link>
      </div>

      {recents.length > 0 && (
        <div className="mx-auto flex w-full max-w-xl flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-medium uppercase tracking-[0.08em] text-text-faint">Recent</h2>
            <Link href="/folders/open" className="text-[13.5px] text-text-muted hover:text-text">See all</Link>
          </div>
          <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
            {recents.map((v) => <RecentCard key={v.path} v={v} />)}
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-md items-start gap-2.5 rounded-xl border border-border bg-bg-subtle p-4 text-[14px] text-text-muted">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-text-faint" />
        <p>Tell Claude in the chat what video you want — it will write the script, generate the voice and visuals, and the
          finished project will show up here, fully editable.</p>
      </div>

      <NewProjectDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  );
}
