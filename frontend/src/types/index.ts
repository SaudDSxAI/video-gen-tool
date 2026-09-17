export type User = { id: string; email: string; name: string | null };

export type SettingsOut = { has_api_key: boolean };

export type ClientItem = {
  id: string;
  name: string;
  logo_url: string | null;
  brand_colors: string[] | null;
  notes: string | null;
  created_at: string;
};

export type ImageGeneration = {
  id: string;
  prompt: string;
  enhanced_prompt: string | null;
  size: string;
  quality: string;
  background: string;
  output_format: string;
  count: number;
  file_urls: string[];
  cost_estimate: number;
  status: string;
  client_id: string | null;
  created_at: string;
};

export type VoiceTuning = {
  tone?: string | null;
  pace?: string | null;
  emotion?: string | null;
  style?: string | null;
};

export type VoicePart = {
  id: string;
  voiceover_id: string;
  order_index: number;
  text: string;
  voice: string;
  tuning: VoiceTuning;
  instructions: string | null;
  file_url: string | null;
  duration_seconds: number | null;
  cost_estimate: number;
  status: "pending" | "generated" | "failed";
  error_message: string | null;
};

export type Voiceover = {
  id: string;
  title: string;
  client_id: string | null;
  gap_ms: number;
  merged_file_url: string | null;
  merged_duration_seconds: number | null;
  status: "draft" | "merged";
  created_at: string;
  parts: VoicePart[];
};

export type VoicePreset = {
  id: string;
  name: string;
  voice: string;
  tuning: VoiceTuning;
  instructions: string | null;
};

export type LibraryItem = {
  id: string;
  kind: "prompt" | "script";
  title: string;
  content: string;
  client_id: string | null;
  created_at: string;
};

export type UsageSummary = {
  total_images: number;
  total_voice_parts: number;
  total_voiceovers: number;
  estimated_cost_total: number;
  estimated_cost_images: number;
  estimated_cost_voice: number;
  by_client: { client: string; images: number; voice_parts: number; cost: number }[];
};
