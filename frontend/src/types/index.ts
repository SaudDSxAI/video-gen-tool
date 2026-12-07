export type User = { id: string; email: string; name: string | null };

export type SettingsOut = { has_api_key: boolean; has_elevenlabs_key: boolean; storage: "s3" | "local" };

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
  total_videos: number;
  estimated_cost_total: number;
  estimated_cost_images: number;
  estimated_cost_voice: number;
  estimated_cost_videos: number;
  by_client: { client: string; images: number; voice_parts: number; videos: number; cost: number }[];
};

export type MediaKind = "image" | "audio" | "video";

export type MediaAsset = {
  id: string;
  kind: MediaKind;
  filename: string;
  url: string | null;
  mime_type: string;
  size_bytes: number;
  duration_seconds: number | null;
  width: number | null;
  height: number | null;
  client_id: string | null;
  created_at: string;
  music_tags?: MusicTags | null;
  analysis_status?: "pending" | "running" | "done" | "failed" | null;
  credit?: string | null;
};

/** Labels made by listening to a song (backend services/music_tags.py). */
export type MusicTags = {
  tempo: "slow" | "medium" | "fast";
  bpm: number | null;
  energy: "low" | "medium" | "high";
  brightness: "warm/dark" | "balanced" | "bright";
  key: string;
  moods: string[];
  vocals: "vocals" | "instrumental" | "unknown";
  good_for: string[];
  summary: string;
  edited?: boolean;
};

export type SceneInput = {
  source: "generated" | "media";
  image_id?: string;
  index?: number;
  media_id?: string;
  duration?: number | null;
};

export type AudioInput = {
  source: "voiceover" | "media";
  voiceover_id?: string;
  media_id?: string;
};

export type VideoStatus = "draft" | "queued" | "rendering" | "awaiting_clips" | "ready" | "failed";
export type YouTubePrivacy = "private" | "unlisted" | "public";

export type Video = {
  channel?: string | null;
  id: string;
  title: string;
  client_id: string | null;
  source_type: "assembled" | "uploaded";
  topic: string | null;
  script_text: string | null;
  status: VideoStatus;
  progress_percent: number;
  progress_text: string | null;
  error_message: string | null;
  file_url: string | null;
  thumbnail_url: string | null;
  audio_url: string | null;
  duration_seconds: number | null;
  width: number | null;
  height: number | null;
  size_bytes: number | null;
  cost_estimate: number;
  captions_enabled: boolean;
  animated: boolean;
  drawing?: boolean;
  social_posts?: Partial<Record<"instagram" | "facebook" | "tiktok", SocialPost>> | null;
  posted?: Partial<Record<PostPlatform, boolean>> | null; // marks set by hand when a video is posted
  reels_caption?: string | null;
  stats?: Record<string, { views?: number | null; likes?: number | null; comments?: number | null; url?: string | null }> | null;
  stats_updated_at?: string | null;
  writing_notes?: WritingNotes | null;
  music_url: string | null;
  music_start: number;
  music_end: number | null;
  music_volume: number;
  scenes: { image_url: string | null; duration: number | null; clip_url?: string | null; clip_to?: number | null; covered_by?: number | null }[];
  meta_title: string | null;
  meta_description: string | null;
  meta_tags: string[] | null;
  youtube_privacy: YouTubePrivacy;
  youtube_status: "none" | "uploading" | "uploaded" | "failed";
  youtube_video_id: string | null;
  youtube_url: string | null;
  youtube_error: string | null;
  youtube_uploaded_at: string | null;
  youtube_upload_count: number;
  only_on_this_computer: boolean;
  folder?: string | null; // this video's folder inside videos/ (see /folders)
  warnings: string[];
  created_at: string;
};

export type MusicInput = { media_id: string; start: number; end?: number | null; volume: number };

export type SocialPost = { status?: "uploading" | "uploaded" | "failed"; url?: string | null; error?: string | null; at?: string; stage?: string | null };
export type SocialPlatform = "instagram" | "facebook" | "tiktok";
export type PostPlatform = "youtube" | "instagram" | "facebook" | "tiktok";
export type TikTokStatus = { configured: boolean; connected: boolean; display_name: string | null };
export type MetaStatus = { configured: boolean; connected: boolean; page_name: string | null; ig_username: string | null };

export type YouTubeStatus = {
  configured: boolean;
  connected: boolean;
  channel_title: string | null;
  channel_id: string | null;
  uploads_today: number;
  daily_upload_limit: number;
};

export type AgentPlan = {
  topic: string;
  seconds: number;
  parts: number;
  style: string;
  image_quality: "low" | "medium" | "high";
  voice: string;
  voice_energy: "calm" | "normal" | "energetic" | "hyper";
  voice_speed: number;
  music_id: string | null;
  music_name: string | null;
  music_labels?: string | null;
  music_volume: number;
  palette: string;
  language: string;
  captions: boolean;
  write_youtube_text: boolean;
  own_video?: boolean;
  audience: string;
  reasons: string[];
  repeat_note: string | null;
  repeats: TopicItem[];
  facts: FactSheet | null;
};

export type FactSheet = {
  core_answer: string;
  key_facts: string[];
  misconceptions: string[];
  must_keep: string[];
  uncertain: string[];
  examples?: string[];
  owner_points?: string[];
};

export type WritingNotes = {
  brief: string | null;
  facts: FactSheet | null;
  editor_fixed: string[];
  final_check: string[];
  unsure_claims: string[];
};

export type TopicItem = {
  topic: string;
  times_made: number;
  last_made_at: string;
  uploaded_to_youtube: boolean;
  video_id: string;
  exact?: boolean;
};


/* ---------- video folders (the project's videos/ folder) ---------- */
export interface FolderFile {
  name: string;
  path: string; // relative to videos/
  size_bytes: number;
  modified: string;
}

export interface FolderVersion {
  version: number;
  tag: string; // "v03"
  files: Record<string, FolderFile>; // video | publish | preview | thumbnail | poster | script | captions ...
}

export interface FolderVideo {
  slug: string;
  path: string;
  title: string;
  channel: string | null;
  playlist: string | null;
  status: string | null;
  episode?: number | null;
  app_video_ids: string[];
  remotion?: { entry?: string; composition?: string } | null;
  latest_version: number | null;
  versions: FolderVersion[];
  thumbnail: string | null;
  video: string | null;
  script: string | null;
  asset_count: number;
  updated?: string | null;
  created?: string | null;
  files?: FolderFile[];
  notes?: string | null;
  description?: string | null;
  /** project stage from video.json (topic … done) */
  stage?: string | null;
  /** what the files on disk show ("scenes rendered", "ready to upload" …), audit B2 */
  looks?: string | null;
  /** set when the stage label and the files disagree: "marked build, looks: ready to upload" */
  stage_note?: string | null;
  /** what the app is doing with it: final render / export status and scene renders */
  work?: FolderWork | null;
}

export interface FolderWork {
  final?: { state?: string | null; step?: string | null; progress?: number | null; error?: string | null; at?: number | null };
  scenes?: "rendering" | "failed";
  studio?: boolean;
  /** a script job of the app's queue for this video (3D / parts renders; audit H) */
  script?: { state?: string | null; label?: string | null; seconds?: number | null; error?: string | null; at?: number | null };
}

export interface SystemStatus {
  ok: boolean;
  problems: { level: "error" | "warning"; text: string; fix: string }[];
  claude_listening: boolean;
  queue: { jobs_waiting: number; renders_waiting: number; rendering: number };
  script_running?: { name?: string | null; label?: string | null; video?: string | null; seconds?: number | null } | null;
}

export interface FolderPlaylist {
  slug: string;
  path: string;
  title: string;
  channel: string | null;
  description?: string | null;
  videos: FolderVideo[];
  asset_count?: number;
  files?: FolderFile[];
}

export interface VideoLibrary {
  files_base: string;
  playlists: FolderPlaylist[];
  videos: FolderVideo[];
}
