"""add background music to videos

Revision ID: a1b2c3d4e5f6
Revises: 15c0c87b055e
"""
from alembic import op
import sqlalchemy as sa

revision = "a1b2c3d4e5f6"
down_revision = "15c0c87b055e"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("videos") as batch:
        batch.add_column(sa.Column("music_key", sa.String(length=1024), nullable=True))
        batch.add_column(sa.Column("music_start", sa.Float(), nullable=False, server_default="0"))
        batch.add_column(sa.Column("music_end", sa.Float(), nullable=True))
        batch.add_column(sa.Column("music_volume", sa.Float(), nullable=False, server_default="0.2"))


def downgrade() -> None:
    with op.batch_alter_table("videos") as batch:
        batch.drop_column("music_volume")
        batch.drop_column("music_end")
        batch.drop_column("music_start")
        batch.drop_column("music_key")
