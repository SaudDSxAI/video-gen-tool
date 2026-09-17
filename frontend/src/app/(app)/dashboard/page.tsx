"use client";

import Link from "next/link";
import { ImageIcon, Mic, Users, ArrowRight } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useImages } from "@/hooks/use-images";
import { useVoiceovers } from "@/hooks/use-voice";
import { useUsage } from "@/hooks/use-usage";
import { Card, CardContent } from "@/components/ui/card";
import { fileUrl } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: images } = useImages();
  const { data: voiceovers } = useVoiceovers();
  const { data: usage } = useUsage();

  const firstName = user?.name?.split(" ")[0] || user?.email?.split("@")[0];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-xl font-semibold text-text">Welcome back{firstName ? `, ${firstName}` : ""}</h1>
        <p className="text-sm text-text-muted mt-1">Here&apos;s what&apos;s happening in your studio.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <QuickAction href="/images" icon={ImageIcon} title="Generate an image" desc="Prompt, size, style" />
        <QuickAction href="/voice" icon={Mic} title="Build a voiceover" desc="Multi-part, tuned per voice" />
        <QuickAction href="/clients" icon={Users} title="Manage clients" desc="Keep work organized" />
      </div>

      {usage && (
        <div className="grid grid-cols-3 gap-4">
          <MiniStat label="Images" value={String(usage.total_images)} />
          <MiniStat label="Voice parts" value={String(usage.total_voice_parts)} />
          <MiniStat label="Est. cost" value={formatCurrency(usage.estimated_cost_total)} />
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-text-muted">Recent images</h2>
          <Link href="/images" className="text-[12px] text-accent flex items-center gap-1 hover:underline">
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {images?.slice(0, 6).map((img) => (
            img.file_urls[0] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={img.id} src={fileUrl(img.file_urls[0])} alt={img.prompt} className="aspect-square w-full rounded-lg object-cover border border-border" />
            )
          ))}
          {!images?.length && <p className="text-sm text-text-faint col-span-full">Nothing generated yet.</p>}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-text-muted">Recent voiceovers</h2>
          <Link href="/voice" className="text-[12px] text-accent flex items-center gap-1 hover:underline">
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="flex flex-col gap-2">
          {voiceovers?.slice(0, 5).map((v) => (
            <Link key={v.id} href={`/voice/${v.id}`}>
              <Card>
                <CardContent className="py-3 flex items-center justify-between">
                  <span className="text-sm text-text">{v.title}</span>
                  <span className="text-[11px] text-text-faint">{formatDate(v.created_at)}</span>
                </CardContent>
              </Card>
            </Link>
          ))}
          {!voiceovers?.length && <p className="text-sm text-text-faint">Nothing built yet.</p>}
        </div>
      </div>
    </div>
  );
}

function QuickAction({ href, icon: Icon, title, desc }: { href: string; icon: typeof ImageIcon; title: string; desc: string }) {
  return (
    <Link href={href}>
      <Card className="transition-colors hover:border-accent/40">
        <CardContent className="pt-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-medium text-text">{title}</p>
            <p className="text-[12px] text-text-muted">{desc}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <p className="text-lg font-semibold text-text">{value}</p>
        <p className="text-[12px] text-text-muted">{label}</p>
      </CardContent>
    </Card>
  );
}
