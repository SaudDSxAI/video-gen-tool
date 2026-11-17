"""music labels (made by listening to each song) and an optional credit line

Revision ID: c3d4e5f6a7b8
Revises: b2c3d4e5f6a7
"""
from alembic import op
import sqlalchemy as sa

revision = "c3d4e5f6a7b8"
down_revision = "b2c3d4e5f6a7"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("media_assets") as batch:
        batch.add_column(sa.Column("music_tags", sa.JSON(), nullable=True))
        batch.add_column(sa.Column("analysis_status", sa.String(length=12), nullable=True))
        batch.add_column(sa.Column("credit", sa.String(length=500), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("media_assets") as batch:
        batch.drop_column("credit")
        batch.drop_column("analysis_status")
        batch.drop_column("music_tags")
