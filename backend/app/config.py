"""
All settings come from environment variables (set in Railway's dashboard
for production, or a local .env file for development). Nothing here should
be hardcoded per-environment.
"""
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # App
    ENV: str = "development"
    FRONTEND_URL: str = "http://localhost:3010"   # the app's frontend port (start.sh); CORS also allows 127.0.0.1:3010

    # Database. Railway provides DATABASE_URL for its Postgres add-on.
    # Falls back to a local SQLite file for development.
    DATABASE_URL: str = "sqlite+aiosqlite:///./local_dev.db"

    # Auth
    JWT_SECRET: str = "dev-only-change-me"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24 * 14  # 14 days

    # The one OpenAI key the whole app uses for every image and voice
    # generation. Set this in the backend's environment variables (Railway
    # Variables tab, or backend/.env locally). Required for real use.
    OPENAI_API_KEY: str | None = None

    # Optional: ElevenLabs key, only for voice jobs that use a cloned voice ("provider": "elevenlabs").
    # Put it in backend/.env yourself; never paste it in chat.
    ELEVENLABS_API_KEY: str | None = None

    # File storage (S3-compatible). If not set, files are kept on local disk
    # under ./storage -- fine for local dev, NOT durable on Railway.
    S3_ENDPOINT_URL: str | None = None
    S3_REGION: str = "auto"
    S3_BUCKET: str | None = None
    S3_ACCESS_KEY_ID: str | None = None
    S3_SECRET_ACCESS_KEY: str | None = None
    S3_PUBLIC_URL_BASE: str | None = None  # e.g. custom CDN domain, if any

    # YouTube (Google) login. Created once in Google Cloud Console -- see deploy_guide.md.
    GOOGLE_CLIENT_ID: str | None = None
    GOOGLE_CLIENT_SECRET: str | None = None
    # Must exactly match an "Authorized redirect URI" of the Google OAuth client.
    YOUTUBE_REDIRECT_URI: str = "http://localhost:8000/youtube/callback"
    # Tell YouTube the video contains realistic AI-made content. Stylised
    # illustrations/anime usually don't need this; turn on for realistic scenes.
    YOUTUBE_AI_DISCLOSURE: bool = False

    # WhatsApp control (WhatsApp Agent Platform). Leave the token empty to keep this switched off.
    # Only ONE program may read the WhatsApp messages with a token: stop any other WhatsApp agent first.
    WHATSAPP_TOKEN: str | None = None
    WHATSAPP_ALLOWED_NUMBER: str | None = None       # only this number may control the tool, e.g. +923462936273
    WHATSAPP_BOT_NUMBER: str | None = None           # the bot's own WhatsApp number (optional): the stats page Retry button opens that chat directly
    WHATSAPP_PAIR_CODE: str | None = None            # send "PAIR <code>" once from your WhatsApp to connect your chat
    WHATSAPP_API_BASE: str = "https://api.whatsapp.com/agent/v1"

    # Instagram + Facebook Reels (Meta app). Leave META_APP_ID empty to keep this off.
    META_APP_ID: str | None = None
    META_APP_SECRET: str | None = None
    META_REDIRECT_URI: str = "http://localhost:8000/meta/callback"
    META_GRAPH_VERSION: str = "v23.0"
    META_LOGIN_CONFIG_ID: str | None = None
    META_INSIGHTS: bool = False      # true after adding instagram_manage_insights + read_insights to the Meta app (views, reach)          # only if Meta asks for a "Facebook Login for Business" configuration


    # TikTok (TikTok for Developers). Leave TIKTOK_CLIENT_KEY empty to keep this off.
    # TikTok needs an https redirect address (for example a free Cloudflare Tunnel to this backend).
    TIKTOK_CLIENT_KEY: str | None = None
    TIKTOK_CLIENT_SECRET: str | None = None
    TIKTOK_REDIRECT_URI: str = "https://localhost:8000/tiktok/callback"

    # Public stats page on Cloudflare Pages (free). The WhatsApp agent sends the link when you ask for STATS.
    CLOUDFLARE_ACCOUNT_ID: str | None = None
    CLOUDFLARE_API_TOKEN: str | None = None          # needs "Account > Cloudflare Pages > Edit"
    CLOUDFLARE_PAGES_PROJECT: str = "easygo-stats"
    STATS_SHARE_CODE: str | None = None              # the secret part of the link; empty = made from JWT_SECRET

    @property
    def stats_page_configured(self) -> bool:
        return bool(self.CLOUDFLARE_ACCOUNT_ID and self.CLOUDFLARE_API_TOKEN)

    @property
    def tiktok_configured(self) -> bool:
        return bool(self.TIKTOK_CLIENT_KEY and self.TIKTOK_CLIENT_SECRET)

    @property
    def whatsapp_configured(self) -> bool:
        return bool(self.WHATSAPP_TOKEN and self.WHATSAPP_ALLOWED_NUMBER)

    @property
    def meta_configured(self) -> bool:
        return bool(self.META_APP_ID and self.META_APP_SECRET)

    @property
    def youtube_configured(self) -> bool:
        return bool(self.GOOGLE_CLIENT_ID and self.GOOGLE_CLIENT_SECRET)

    @property
    def uses_s3(self) -> bool:
        return bool(self.S3_BUCKET and self.S3_ACCESS_KEY_ID and self.S3_SECRET_ACCESS_KEY)


@lru_cache
def get_settings() -> Settings:
    return Settings()
