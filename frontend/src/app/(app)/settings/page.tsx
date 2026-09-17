"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Key, ShieldCheck } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { SettingsOut } from "@/types";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { data: settings } = useQuery<SettingsOut>({
    queryKey: ["settings"],
    queryFn: () => api.get<SettingsOut>("/settings"),
  });
  const [apiKey, setApiKey] = useState("");

  const save = useMutation({
    mutationFn: (key: string) => api.put<SettingsOut>("/settings", { openai_api_key: key }),
    onSuccess: () => {
      toast.success("Your OpenAI API key was saved.");
      setApiKey("");
      queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Could not save."),
  });

  const clear = useMutation({
    mutationFn: () => api.put<SettingsOut>("/settings", { openai_api_key: "" }),
    onSuccess: () => {
      toast.success("API key removed.");
      queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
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
            This key is used to generate your images and voiceovers. It is stored encrypted and never shown again after saving.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            {settings?.has_api_key ? (
              <Badge variant="success"><ShieldCheck className="h-3 w-3" /> A key is connected</Badge>
            ) : (
              <Badge variant="danger">No key connected yet</Badge>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="apikey">{settings?.has_api_key ? "Replace your key" : "Paste your key"}</Label>
            <Input
              id="apikey"
              type="password"
              placeholder="sk-..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </div>
        </CardContent>
        <CardFooter className="gap-2">
          <Button disabled={!apiKey || save.isPending} onClick={() => save.mutate(apiKey)}>
            {save.isPending ? "Saving..." : "Save key"}
          </Button>
          {settings?.has_api_key && (
            <Button variant="outline" disabled={clear.isPending} onClick={() => clear.mutate()}>
              Remove key
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
