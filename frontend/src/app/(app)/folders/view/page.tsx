"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Clapperboard, Download, Film, FileText, FolderOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { folderFileUrl, useVideoFolder } from "@/hooks/use-video-folders";
import { ApiError } from "@/lib/api";
import type { FolderFile, FolderVideo } from "@/types";

function size(n: number) {
  if (n > 1e9) return `${(n / 1e9).toFixed(1)} GB`;
  if (n > 1e6) return `${(n / 1e6).toFixed(1)} MB`;
  if (n > 1e3) return `${Math.round(n / 1e3)} KB`;
  return `${n} B`;
}

function FileRow({ f, base }: { f: FolderFile; base?: string }) {
  const shown = base && f.path.startsWith(base + "/") ? f.path.slice(base.length + 1) : f.name;
  return (
    <a href={folderFileUrl(f.path)} target="_blank" rel="noreferrer"
      className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-bg-subtle">
      <span className="truncate font-mono text-xs text-text">{shown}</span>
      <span className="shrink-0 text-xs text-text-muted">{size(f.size_bytes)}</span>
    </a>
  );
}

function VideoDetail({ v }: { v: FolderVideo }) {
  const versions = [...v.versions].reverse();
  const sub = (dir: string) => (v.files ?? []).filter((f) => f.path.startsWith(`${v.path}/${dir}/`));
  const groups: [string, FolderFile[]][] = [["assets", sub("assets")], ["jobs", sub("jobs")], ["work", sub("work")]];
  const main = versions[0]?.files.publish ?? versions[0]?.files.video ?? versions[0]?.files.preview;
  return (
    <div className="grid gap-6 md:h-[calc(100vh-9rem)] md:grid-cols-[auto_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)]">
      <div className="flex min-h-0 flex-col gap-3 md:w-[240px] xl:w-[270px]">
        {main ? (
          <video key={main.path} src={folderFileUrl(main.path)} poster={v.thumbnail ? folderFileUrl(v.thumbnail) : undefined} controls preload="metadata"
            className="aspect-[9/16] w-full shrink-0 rounded-xl bg-black object-contain" />
        ) : (
          <div className="flex aspect-[9/16] w-full items-center justify-center rounded-xl bg-bg-subtle text-sm text-text-muted">No render yet</div>
        )}
      </div>
      <div className="flex min-h-0 flex-col gap-4 md:overflow-y-auto md:pr-1">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-text">{v.title}</h1>
          <p className="mt-1 font-mono text-xs text-text-muted">videos/{v.path}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {v.channel && <Badge variant="neutral">{v.channel}</Badge>}
            {v.playlist && <Badge variant="neutral">Playlist: {v.playlist}</Badge>}
            {v.status && <Badge variant="neutral">{v.status}</Badge>}
            {v.remotion?.composition && <Badge variant="neutral">Remotion: {v.remotion.composition}</Badge>}
          </div>
        <Button asChild><Link href={`/folders/studio?path=${encodeURIComponent(v.path)}`}><Clapperboard /> Open studio</Link></Button>
        </div>
      </div>
      <Card>
        <CardContent className="flex flex-col gap-3 p-4">
          <h2 className="text-sm font-semibold text-text">Versions ({versions.length})</h2>
          {!versions.length && <p className="text-sm text-text-muted">No render yet.</p>}
          {versions.map((ver) => (
            <div key={ver.version} className="flex flex-col gap-1 border-t border-border pt-2 first:border-0 first:pt-0">
              <div className="flex items-center gap-2">
                <Badge>{ver.tag}</Badge>
                <span className="text-xs text-text-muted">{Object.keys(ver.files).join(", ")}</span>
              </div>
              {Object.entries(ver.files).map(([kind, f]) => (
                <a key={kind} href={folderFileUrl(f.path)} target="_blank" rel="noreferrer"
                  className="flex items-center justify-between gap-3 rounded-md px-2 py-1 text-sm hover:bg-bg-subtle">
                  <span className="flex items-center gap-2 truncate font-mono text-xs text-text">
                    {kind === "video" || kind === "publish" || kind === "preview" ? <Film className="h-3.5 w-3.5" /> : kind === "script" ? <FileText className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                    {f.name}
                  </span>
                  <span className="shrink-0 text-xs text-text-muted">{kind} · {size(f.size_bytes)}</span>
                </a>
              ))}
            </div>
          ))}
        </CardContent>
      </Card>
      {groups.map(([name, files]) => files.length ? (
        <Card key={name}>
          <CardContent className="flex flex-col gap-1 p-4">
            <h2 className="mb-1 text-sm font-semibold text-text">{name}/ ({files.length} files)</h2>
            {files.slice(0, 300).map((f) => <FileRow key={f.path} f={f} base={v.path} />)}
            {files.length > 300 && <p className="text-xs text-text-muted">…and {files.length - 300} more</p>}
          </CardContent>
        </Card>
      ) : null)}
      </div>
    </div>
  );
}

function FolderView() {
  const params = useSearchParams();
  const path = params.get("path");
  const { data, isLoading, error } = useVideoFolder(path);
  return (
    <div className="flex flex-col gap-4">
      <Button asChild variant="ghost" size="sm" className="self-start"><Link href="/folders/open"><ArrowLeft className="h-4 w-4" /> All folders</Link></Button>
      {isLoading ? <p className="text-sm text-text-muted">Loading...</p>
        : !data ? <p className="text-sm text-danger">{error instanceof ApiError && error.status !== 404 ? `Could not load this folder: ${error.message}` : "This folder was not found."}</p>
        : data.kind === "video" ? <VideoDetail v={data} />
        : (
          <div className="flex flex-col gap-4">
            <div>
              <h1 className="text-xl font-semibold text-text">{data.title}</h1>
              <p className="mt-1 font-mono text-xs text-text-muted">videos/{data.path} · playlist</p>
            </div>
            <Card>
              <CardContent className="flex flex-col gap-1 p-4">
                <h2 className="mb-1 text-sm font-semibold text-text">Videos ({data.videos.length})</h2>
                {data.videos.map((v) => (
                  <Link key={v.path} href={`/folders/view?path=${encodeURIComponent(v.path)}`}
                    className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-bg-subtle">
                    <span className="flex items-center gap-2 truncate text-text"><FolderOpen className="h-4 w-4 text-text-muted" />{v.title}</span>
                    <span className="shrink-0 text-xs text-text-muted">{v.latest_version ? `v${String(v.latest_version).padStart(2, "0")}` : "no render"}</span>
                  </Link>
                ))}
              </CardContent>
            </Card>
            {!!data.files?.length && (
              <Card>
                <CardContent className="flex flex-col gap-1 p-4">
                  <h2 className="mb-1 text-sm font-semibold text-text">Playlist files ({data.files.length})</h2>
                  {data.files.slice(0, 300).map((f) => <FileRow key={f.path} f={f} base={data.path} />)}
                </CardContent>
              </Card>
            )}
          </div>
        )}
    </div>
  );
}

export default function FolderViewPage() {
  return (
    <Suspense fallback={<p className="text-sm text-text-muted">Loading...</p>}>
      <FolderView />
    </Suspense>
  );
}
