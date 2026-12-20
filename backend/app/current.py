"""Current metadata, isolated from the frozen baseline."""
import sqlalchemy as sa
from app import schema_v1 as original

metadata = sa.MetaData()
for table in original.metadata.sorted_tables:
    table.to_metadata(metadata)
globals().update(metadata.tables)
sources = metadata.tables["sources"]
# SQLAlchemy retains the original column key after a database rename.
sources.c.published.name = "known_by"
sources.append_column(sa.Column("publication_known", sa.Boolean, nullable=False, server_default=sa.true()))
links = claim_sources
partners = project_companies
events = milestones
statuses = status_history
capacity = capacity_history
roles = company_roles
locations.append_column(sa.Column("longitude", sa.Float))
locations.append_column(sa.Column("latitude", sa.Float))
for constraint in sources.constraints:
    if isinstance(constraint, sa.CheckConstraint) and "published" in str(constraint.sqltext):
        constraint.sqltext = sa.text("retrieved >= known_by")

from app.merge_schema import register
register(metadata)
