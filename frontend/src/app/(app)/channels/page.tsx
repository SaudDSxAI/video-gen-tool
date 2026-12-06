"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

/* Channel settings (2 Dec 2026): each channel's defaults for new videos -- size, length and ElevenLabs voice.
   Saved in studio/claude_memory/channels.json; changing one channel never touches the others.
   The written rules (tone, look, audience) stay in the channel's rules file; ask Claude to change those. */

type Channel = { name: string; settings: Record<string, unknown>; rules: string | null; rules_file: string | null };

const FIELDS: { key: string; label: string; hint?: string; type?: "number" | "text" }[] = [
  { key: "voice_name", label: "Voice name" },
  { key: "voice_id", label: "ElevenLabs voice ID" },
  { key: "tts", label: "Voice provider", hint: "elevenlabs (default) or openai" },
  { key: "tts_model", label: "Voice model", hint: "e.g. eleven_v4" },
  { key: "stability", label: "Stability", type: "number" },
  { key: "similarity", label: "Similarity", type: "number" },
  { key: "atempo", label: "Voice speed-up", hint: "1.0 = normal, 1.08 = 8% faster", type: "number" },
  { key: "width", label: "Width (px)", type: "number" },
  { key: "height", label: "Height (px)", type: "number" },
  { key: "fps", label: "Frames per second", type: "number" },
  { key: "max_seconds", label: "Max length (seconds)", type: "number" },
];

function ChannelCard({ ch, onSaved }: { ch: Channel; onSaved: () => void }) {
  const init = () => Object.fromEntries(FIELDS.map((f) => [f.key, ch.settings[f.key] == null ? "" : String(ch.settings[f.key])]));
  const [vals, setVals] = useState<Record<string, string>>(init);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const general = ch.name === "General";
  // numbers compare by value, so "1.0" typed and 1 saved count as the same (otherwise Save stayed lit after saving)
  const same = (f: (typeof FIELDS)[number], typed: string, saved: unknown) => {
    const s = saved == null ? "" : String(saved);
    if (f.type === "number" && typed.trim() !== "" && s !== "" && !Number.isNaN(Number(typed))) return Number(typed) === Number(s);
    return typed.trim() === s;
  };
  const dirty = FIELDS.some((f) => !same(f, vals[f.key], ch.settings[f.key]));

  const save = async () => {
    setBusy(true); setMsg(null);
    try {
      await api.put(`/settings/channels/${encodeURIComponent(ch.name)}`, vals);
      setMsg({ ok: true, text: "Saved. New videos of this channel use these settings." });
      onSaved();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof ApiError ? e.message : "Could not save." });
    } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-col gap-4 rounded-[12px] border border-border bg-bg-elevated p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[17px] font-semibold text-text">{ch.name}</h2>
        {ch.rules_file && <span className="font-mono text-[11.5px] text-text-faint">{ch.rules_file}</span>}
      </div>
      {general && (
        <p className="text-[13.5px] text-text-muted">
          For videos outside the 3 channels. You give the instructions for each one; Claude asks for anything you leave out.
          Values set here are only used as suggestions.
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FIELDS.map((f) => (
          <div key={f.key} className="flex flex-col gap-1.5">
            <Label htmlFor={`${ch.name}-${f.key}`}>{f.label}</Label>
            <Input id={`${ch.name}-${f.key}`} value={vals[f.key]} inputMode={f.type === "number" ? "decimal" : undefined}
              placeholder={f.hint ?? ""} onChange={(e) => setVals((v) => ({ ...v, [f.key]: e.target.value }))} />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => void save()} disabled={!dirty || busy}>{busy ? "Saving…" : "Save"}</Button>
        {dirty && <Button variant="ghost" onClick={() => { setVals(init()); setMsg(null); }}>Undo changes</Button>}
        {msg && <span className={cn("text-[13px]", msg.ok ? "text-success" : "text-danger")}>{msg.text}</span>}
        {ch.rules && (
          <button onClick={() => setShowRules((s) => !s)} className="ml-auto text-[13px] text-text-muted underline-offset-2 hover:text-text hover:underline">
            {showRules ? "Hide rules" : "Show written rules"}
          </button>
        )}
      </div>
      {showRules && ch.rules && (
        <div className="flex flex-col gap-2">
          <p className="text-[12.5px] text-text-faint">To change these rules, tell Claude in the chat (e.g. &quot;for LearnDigit, from now on …&quot;).</p>
          <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-[8px] border border-border bg-bg p-4 font-sans text-[13px] leading-relaxed text-text">{ch.rules}</pre>
        </div>
      )}
    </div>
  );
}

export default function ChannelsPage() {
  const [data, setData] = useState<Channel[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = () => api.get<{ channels: Channel[] }>("/settings/channels")
    .then((d) => { setData(d.channels); setErr(null); })
    .catch((e) => setErr(e instanceof ApiError ? e.message : "Could not load channels."));
  useEffect(() => { void load(); }, []);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-8">
      <PageHeader title="Channels" subtitle="Default size, length and voice for each channel's new videos. You can still change them for any single video." />
      {err && <p className="text-[14px] text-danger">{err}</p>}
      {!data && !err && <p className="text-[14px] text-text-muted">Loading…</p>}
      {data?.map((ch) => <ChannelCard key={ch.name} ch={ch} onSaved={() => void load()} />)}
    </div>
  );
}
