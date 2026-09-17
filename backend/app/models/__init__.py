# Import every model so Alembic's autogenerate (and Base.metadata.create_all
# for quick local dev) can see them all.
from app.models.user import Setting, User  # noqa: F401
from app.models.client import Client  # noqa: F401
from app.models.image import ImageGeneration  # noqa: F401
from app.models.voice import Voiceover, VoicePart, VoicePreset  # noqa: F401
from app.models.library import LibraryItem  # noqa: F401
