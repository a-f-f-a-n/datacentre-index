from alembic import op
from app.schema_v1 import metadata

revision = "0001"
down_revision = None


def upgrade():
    db = op.get_bind()
    metadata.create_all(db)
    if db.dialect.name == "postgresql":
        op.execute("CREATE EXTENSION IF NOT EXISTS postgis")
        op.execute("ALTER TABLE locations ADD COLUMN point geometry(Point,4326)")
        op.execute("CREATE INDEX locations_point ON locations USING gist(point)")
        op.execute("CREATE INDEX project_search ON projects USING gin(to_tsvector('simple', name))")


def downgrade():
    metadata.drop_all(op.get_bind())
