"""Append reviewed evidence in one transaction. Reject accidental changes to existing IDs."""
from datetime import date
import json
from pathlib import Path
from sqlalchemy import select
from app import current as s
from app.db import engine

MARKETS = [
    ("Ontario", "Toronto", "TR1 TR2 TR4 TR5 TR6 TR7"),
    ("Alberta", "Calgary", "CL1 CL2 CL3"),
    ("British Columbia", "Kamloops", "KA1"),
    ("British Columbia", "Vancouver", "VA1"),
    ("Quebec", "Montreal", "MT1"),
    ("New Brunswick", "Saint John", "SJ1"),
    ("Manitoba", "Winnipeg", "WI1"),
]


def seed(db):
    def add(table, key, **values):
        row = db.execute(select(table).where(table.c.id == key)).mappings().first()
        if not row:
            db.execute(table.insert().values(id=key, **values))
        elif any(row[table.c[k]] != v for k, v in values.items()):
            raise ValueError(f"Append a new revision for {table.name}/{key}")

    docs = json.loads(Path(__file__).with_name("sources.json").read_text(encoding="utf8"))
    for key, doc in docs.items():
        doc["published"] = date.fromisoformat(doc.pop("published"))
        add(s.sources, key, **doc, retrieved=date(2026, 12, 20), kind="Press release")

    def evidence(code, source, summary, role, companies, milestone=None, status=None,
                 event_date=None):
        key = code + "-" + source
        add(s.claims, key, project=code, summary=summary, verification="Confirmed",
            event_date=event_date)
        add(s.links, key, claim=key, source=source)
        if status:
            add(s.statuses, key, claim=key, status=status)
        if milestone:
            add(s.events, key, claim=key, kind=milestone)
        add(s.roles, role, name=role)
        for company in companies:
            add(s.companies, company, name=company)
            add(s.partners, key + "-" + company, claim=key, company=company, role=role)

    add(s.countries, "CA", name="Canada")
    for region, metro, codes in MARKETS:
        add(s.regions, region, country="CA", name=region)
        add(s.locations, metro, region=region, metro=metro, accuracy="Metro")
        for code in codes.split():
            add(s.projects, code, name="Equinix " + code, location=metro)
            evidence(code, "fleet", f"Equinix listed {code} in its operating portfolio in the {metro} market.",
                     "Operator", ["Equinix"], status="Operational")
    evidence("TR2", "tr2", "Equinix opened TR2 in Toronto.", "Operator", ["Equinix"],
             "Opening", "Operational", date(2015, 4, 16))
    add(s.sources, "ellisdon", title="Equinix – Data Center Upgrade", publisher="EllisDon",
        url="https://www.ellisdon.com/project/equinix-data-center-upgrade",
        published=date(2026, 12, 20), retrieved=date(2026, 12, 20),
        publication_known=False, kind="Contractor portfolio")
    for site in ["KA1", "CL3", "TR2"]:
        evidence(site, "ellisdon", f"EllisDon identifies upgrade work at Equinix {site}.",
                 "Construction contractor", ["EllisDon"], "Upgrade portfolio")
    add(s.locations, "Markham", region="Ontario", metro="Toronto", city="Markham", accuracy="City")
    add(s.projects, "TOR4", name="Cologix TOR4", location="Markham")
    venture = ["Cologix", "CIM Group"]
    evidence("TOR4", "venture", "The partners announced a joint venture to build and operate TOR4 in Markham.",
             "Joint venture partner", venture, "Joint venture announcement", "Announced")
    evidence("TOR4", "completion", "The partners reported completion of the 15 MW facility.",
             "Joint venture partner", venture, "Completion announcement", "Completed")
    add(s.capacity, "TOR4-completion", claim="TOR4-completion", mw=15,
        basis="Unspecified", scope="Reported facility capacity")
    evidence("TOR4", "ownership", "Cologix reported buying CIM Group’s interest and taking full ownership.",
             "Owner", ["Cologix"], "Ownership announcement")


if __name__ == "__main__":
    with engine.begin() as connection:
        seed(connection)
