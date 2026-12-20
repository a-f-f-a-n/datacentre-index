from alembic import op
import sqlalchemy as sa

revision = "0002"
down_revision = "0001"


def upgrade():
    # An undated portfolio can be used only from its first observed date.
    op.execute("ALTER TABLE sources RENAME COLUMN published TO known_by")
    op.add_column("sources", sa.Column("publication_known", sa.Boolean,
                                      nullable=False, server_default=sa.true()))


def downgrade():
    op.execute("ALTER TABLE sources RENAME COLUMN known_by TO published")
    op.drop_column("sources", "publication_known")
