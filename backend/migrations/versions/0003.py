from alembic import op
import sqlalchemy as sa

revision = "0003"
down_revision = "0002"


def upgrade():
    for field in ["longitude", "latitude"]:
        op.add_column("locations", sa.Column(field, sa.Float))
    op.create_index("verified_by_project", "claims", ["project", "verification", "id"])
    op.create_index("roles_by_claim", "project_companies", ["claim", "role", "company"])
    if op.get_bind().dialect.name == "postgresql":
        op.execute("CREATE INDEX report_search ON claims USING gin(to_tsvector('simple', summary))")
        op.execute("ALTER TABLE locations ADD CONSTRAINT valid_point CHECK ((latitude IS NULL) = (longitude IS NULL) AND latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)")


def downgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.execute("DROP INDEX report_search")
        op.execute("ALTER TABLE locations DROP CONSTRAINT valid_point")
    op.drop_index("roles_by_claim", table_name="project_companies")
    op.drop_index("verified_by_project", table_name="claims")
    op.drop_column("locations", "latitude")
    op.drop_column("locations", "longitude")
