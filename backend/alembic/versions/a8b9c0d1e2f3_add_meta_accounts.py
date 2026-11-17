"""Instagram / Facebook Reels: connected Meta account + per-video social post status

Revision ID: a8b9c0d1e2f3
Revises: f7a8b9c0d1e2
"""
from alembic import op
import sqlalchemy as sa

revision = "a8b9c0d1e2f3"
down_revision = "f7a8b9c0d1e2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "meta_accounts",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.Column("user_token_encrypted", sa.Text(), nullable=False),
        sa.Column("page_id", sa.String(64), nullable=True),
        sa.Column("page_name", sa.String(255), nullable=True),
        sa.Column("page_token_encrypted", sa.Text(), nullable=True),
        sa.Column("ig_user_id", sa.String(64), nullable=True),
        sa.Column("ig_username", sa.String(255), nullable=True),
        sa.Column("token_expiry", sa.DateTime(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_meta_accounts_user_id", "meta_accounts", ["user_id"], unique=True)
    with op.batch_alter_table("videos") as batch:
        batch.add_column(sa.Column("social_posts", sa.JSON(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("videos") as batch:
        batch.drop_column("social_posts")
    op.drop_index("ix_meta_accounts_user_id", "meta_accounts")
    op.drop_table("meta_accounts")
