"""Immutable baseline schema used by migration 0001."""
import sqlalchemy as sa

metadata = sa.MetaData()


def table(name, *fields):
    return sa.Table(name, metadata, sa.Column("id", sa.String, primary_key=True), *fields)


def ref(name, target, optional=False):
    return sa.Column(name, sa.String, sa.ForeignKey(target + ".id"), nullable=optional, index=True)


def field(name, kind=sa.String, optional=False):
    return sa.Column(name, kind, nullable=optional)


unique = sa.UniqueConstraint
countries = table("countries", field("name"), unique("name"))
regions = table("regions", ref("country", "countries"), field("name"), unique("country", "name"))
locations = table("locations", ref("region", "regions"), field("metro"), field("accuracy"),
                  field("city", optional=True), unique("region", "metro", "city"))
campuses = table("campuses", field("name"), ref("location", "locations"))
projects = table("projects", field("name"), ref("location", "locations"),
                 ref("campus", "campuses", True), unique("name", "location"))
phases = table("project_phases", ref("project", "projects"), field("name"), unique("project", "name"))
companies = table("companies", field("name"), unique("name"))
table("company_aliases", ref("company", "companies"), field("alias"), unique("company", "alias"))
roles = table("company_roles", field("name"), unique("name"))
sources = table("sources", field("publisher"), field("title"), field("url"),
                field("published", sa.Date), field("retrieved", sa.Date), field("kind"),
                unique("url"), sa.CheckConstraint("retrieved >= published"),
                sa.CheckConstraint("url LIKE 'https://_%'"))
claims = table("claims", ref("project", "projects", True), field("summary"), field("verification"),
               field("event_date", sa.Date, True),
               sa.Column("recorded", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
               sa.CheckConstraint("verification IN ('Confirmed','Reported','Estimated','Conflicting','Unverified','Unknown','Corroborated')"))
links = table("claim_sources", ref("claim", "claims"), ref("source", "sources"),
              field("page", sa.Integer, True), unique("claim", "source"))


def fact(name, *fields):
    return table(name, ref("claim", "claims"), *fields)


fact("company_relationships", ref("parent", "companies"), ref("child", "companies"),
     sa.CheckConstraint("parent <> child"))
partners = fact("project_companies", ref("company", "companies"), ref("role", "company_roles"),
                unique("claim", "company", "role"))
events = fact("milestones", field("kind"))
statuses = fact("status_history", field("status"), unique("claim"))
fact("completion_estimates", field("estimate"), field("precision"))
fact("investments", field("amount", sa.Numeric(22, 2)), field("currency"), field("scope"),
     sa.CheckConstraint("amount >= 0"))
fact("contracts", ref("company", "companies"), field("amount", sa.Numeric(22, 2), True),
     field("currency", optional=True))
capacity = fact("capacity_history", field("mw", sa.Numeric(12, 3)), field("basis"), field("scope"),
                sa.CheckConstraint("mw > 0"))
fact("permits", field("reference"))
fact("project_updates", field("attribute"), field("value"))
table("documents", ref("source", "sources"), field("format"))
table("articles", ref("source", "sources"), field("headline"))
table("collection_runs", field("collector"), field("started", sa.DateTime), field("state"))
table("collection_errors", ref("run", "collection_runs"), field("message"))
fact("review_queue", field("state"), ref("run", "collection_runs", True))
table("watchlists", field("profile"), ref("project", "projects", True), ref("company", "companies", True))
table("saved_filters", field("profile"), field("filters", sa.JSON))
sa.Index("source_publication", sources.c.published)
sa.Index("project_events", claims.c.project, claims.c.event_date)
