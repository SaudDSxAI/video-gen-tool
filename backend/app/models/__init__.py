# Import every model so Alembic's autogenerate (and Base.metadata.create_all
# for quick local dev) can see them all.
from app.models.user import User  # noqa: F401
from app.models.client import Client  # noqa: F401
from app.models.image import ImageGeneration  # noqa: F401
from app.models.voice import Voiceover, VoicePart, VoicePreset  # noqa: F401
from app.models.library import LibraryItem  # noqa: F401
from app.models.media import MediaAsset  # noqa: F401
from app.models.video import Video  # noqa: F401
from app.models.youtube import YouTubeAccount  # noqa: F401
from app.models.meta import MetaAccount  # noqa: F401
from app.models.tiktok import TikTokAccount  # noqa: F401
