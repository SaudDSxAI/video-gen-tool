"""track when a video was uploaded to YouTube and how many times

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
"""
from alembic import op
import sqlalchemy as sa

revision = "b2c3d4e5f6a7"
down_revision = "a1b2c3d4e5f6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("videos") as batch:
        batch.add_column(sa.Column("youtube_uploaded_at", sa.DateTime(), nullable=True))
        batch.add_column(sa.Column("youtube_upload_count", sa.Integer(), nullable=False, server_default="0"))
    # videos that were already uploaded before this change count once
    op.execute("UPDATE videos SET youtube_upload_count = 1, youtube_uploaded_at = updated_at WHERE youtube_status = 'uploaded'")


def downgrade() -> None:
    with op.batch_alter_table("videos") as batch:
        batch.drop_column("youtube_upload_count")
        batch.drop_column("youtube_uploaded_at")
