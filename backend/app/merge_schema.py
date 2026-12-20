"""Immutable DDL for migration 0004."""
import sqlalchemy as sa


def register(metadata):
    for kind, target in (("project","projects"),("company","companies")):
        sa.Table(f"{kind}_merges",metadata,
            sa.Column("duplicate",sa.String,sa.ForeignKey(target+".id"),primary_key=True),
            sa.Column("canonical",sa.String,sa.ForeignKey(target+".id"),nullable=False,index=True),
            sa.Column("reason",sa.String,nullable=False),
            sa.Column("impact",sa.JSON,nullable=False),
            sa.Column("recorded",sa.DateTime(timezone=True),server_default=sa.func.now(),nullable=False),
            sa.CheckConstraint("duplicate <> canonical"))
