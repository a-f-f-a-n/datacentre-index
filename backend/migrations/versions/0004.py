import sqlalchemy as sa
from alembic import op
from app.merge_schema import register

revision = "0004"
down_revision = "0003"


def upgrade():
    metadata = sa.MetaData()
    for name in ("projects","companies"):
        sa.Table(name, metadata, sa.Column("id",sa.String,primary_key=True))
    register(metadata)
    for name in ("project_merges","company_merges"):
        metadata.tables[name].create(op.get_bind())


def downgrade():
    for name in ("project_merges","company_merges"):
        if op.get_bind().scalar(sa.text(f"SELECT count(*) FROM {name}")):
            raise RuntimeError("Restore a pre-merge backup before dropping merge history")
    for name in ("project_merges","company_merges"):
        op.drop_table(name)
