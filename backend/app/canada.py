"""Reviewed Canadian sites and additional evidence for existing projects."""
from datetime import date
from decimal import Decimal
import json
from pathlib import Path

from app import current as s

catalogue = json.loads(Path(__file__).with_suffix(".json").read_text(encoding="utf8"))
reviewed = date(2026, 12, 20)


def extend(add):
    add(s.regions, "Nova Scotia", country="CA", name="Nova Scotia")
    for name, province in [
        ("Sambro", "Nova Scotia"), ("Barrie", "Ontario"), ("Borden", "Ontario"),
        ("Lévis", "Quebec"), ("Merritt", "British Columbia"),
    ]:
        add(s.locations, name, region=province, city=name, metro=name, accuracy="City")

    add_records(add, catalogue, "CAD")
    expansion = json.loads(Path(__file__).with_name("canada_expansion.json").read_text(encoding="utf8"))
    for key, loc in expansion.get("locations", {}).items():
        add(s.regions, loc["province"], country="CA", name=loc["province"])
        add(s.locations, key, region=loc["province"], city=loc["city"], metro=loc.get("metro", loc["city"]),
            accuracy=loc["accuracy"], latitude=loc["latitude"], longitude=loc["longitude"])
    add_records(add, expansion, "CAD")


def add_records(add, catalogue, currency, reviewed=reviewed):
    for key, source in catalogue["sources"].items():
        fields = dict(source)
        published = fields.pop("published", None)
        add(s.sources, key, **fields, retrieved=reviewed, publication_known=bool(published),
            published=date.fromisoformat(published) if published else reviewed)

    for code, site in catalogue["projects"].items():
        if "area" in site:
            name = site["location"]
            add(s.locations, name, region="Alberta", metro=name, city=name, accuracy="Project area")
        if "name" in site:
            add(s.projects, code, name=site["name"], location=site["location"])
        for entry in site["entries"]:
            source = entry["source"]
            key = entry.get("id", f"{code}-{source}")
            add(s.claims, key, project=code, summary=entry["summary"], verification=entry.get("verification", "Confirmed"),
                event_date=date.fromisoformat(entry["date"]) if "date" in entry else None)
            add(s.links, key, claim=key, source=source)
            event_kind = entry["event"] if "event" in entry else catalogue["sources"][source]["kind"]
            add(s.events, key, claim=key, kind=event_kind)
            if "status" in entry:
                add(s.statuses, key, claim=key, status=entry["status"])
            for role, names in entry["roles"].items():
                add(s.roles, role, name=role)
                for name in [names] if isinstance(names, str) else names:
                    add(s.companies, name, name=name)
                    add(s.partners, f"{key}-{role}-{name}", claim=key, company=name, role=role)
            if "power" in entry:
                mw, basis, scope = entry["power"]
                add(s.capacity, key, claim=key, mw=Decimal(str(mw)), basis=basis, scope=scope)
            if "estimate" in entry:
                estimate, precision = entry["estimate"]
                add(s.completion_estimates, key, claim=key, estimate=estimate, precision=precision)
            if "investment" in entry:
                amount, scope = entry["investment"]
                add(s.investments, key, claim=key, amount=amount, scope=scope, currency=entry.get("currency", currency))

