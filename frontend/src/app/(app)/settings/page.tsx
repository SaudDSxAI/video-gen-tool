"use client";

import { useQuery } from "@tanstack/react-query";
import { Key, ShieldCheck, ShieldAlert } from "lucide-react";
import { api } from "@/lib/api";
import type { SettingsOut } from "@/types";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function SettingsPage() {
  const { data: settings } = useQuery<SettingsOut>({
    queryKey: ["settings"],
    queryFn: () => api.get<SettingsOut>("/settings"),
  });

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold text-text">Settings</h1>
        <p className="text-sm text-text-muted mt-1">Your account and connection to OpenAI.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Key className="h-4 w-4 text-accent" />
            <CardTitle>OpenAI API key</CardTitle>
          </div>
          <CardDescription>
            This key is used to generate your images and voiceovers. It is set once on the server
            (not here in the app), so there is nothing to paste or manage on this page.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            {settings?.has_api_key ? (
              <Badge variant="success"><ShieldCheck className="h-3 w-3" /> A key is connected</Badge>
            ) : (
              <Badge variant="danger"><ShieldAlert className="h-3 w-3" /> No key configured on the server yet</Badge>
            )}
          </div>
          {!settings?.has_api_key && (
            <p className="text-sm text-text-muted">
              Ask whoever manages the server to set the <code className="text-xs bg-surface-2 px-1 py-0.5 rounded">OPENAI_API_KEY</code> environment
              variable and restart the backend. Once that&apos;s done, this will switch to connected automatically.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
