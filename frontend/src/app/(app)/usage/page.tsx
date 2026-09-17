"use client";

import { useUsage } from "@/hooks/use-usage";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { ImageIcon, Mic, Combine, DollarSign } from "lucide-react";

export default function UsagePage() {
  const { data, isLoading } = useUsage();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-text">Usage</h1>
        <p className="text-sm text-text-muted mt-1">Rough estimates -- check OpenAI&apos;s own billing page for exact charges.</p>
      </div>

      {isLoading || !data ? (
        <p className="text-sm text-text-faint">Loading...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={ImageIcon} label="Images generated" value={String(data.total_images)} />
            <StatCard icon={Mic} label="Voice parts generated" value={String(data.total_voice_parts)} />
            <StatCard icon={Combine} label="Voiceovers" value={String(data.total_voiceovers)} />
            <StatCard icon={DollarSign} label="Estimated total cost" value={formatCurrency(data.estimated_cost_total)} accent />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Cost breakdown</CardTitle>
              <CardDescription>Images vs. voice, and by client.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-text-muted">Images</span>
                <span className="font-medium text-text">{formatCurrency(data.estimated_cost_images)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-text-muted">Voice</span>
                <span className="font-medium text-text">{formatCurrency(data.estimated_cost_voice)}</span>
              </div>

              {data.by_client.length > 0 && (
                <div className="border-t border-border pt-4 flex flex-col gap-2.5">
                  <span className="text-[13px] font-medium text-text-muted">By client</span>
                  {data.by_client.map((row) => (
                    <div key={row.client} className="flex items-center justify-between text-sm">
                      <span className="text-text">{row.client}</span>
                      <span className="text-text-faint text-[12px]">
                        {row.images} images &middot; {row.voice_parts} voice parts &middot; {formatCurrency(row.cost)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, accent }: { icon: typeof ImageIcon; label: string; value: string; accent?: boolean }) {
  return (
    <Card>
      <CardContent className="pt-5 flex flex-col gap-2">
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${accent ? "bg-accent text-accent-foreground" : "bg-bg-subtle text-text-muted"}`}>
          <Icon className="h-4 w-4" />
        </div>
        <span className="text-xl font-semibold text-text">{value}</span>
        <span className="text-[12px] text-text-muted">{label}</span>
      </CardContent>
    </Card>
  );
}
