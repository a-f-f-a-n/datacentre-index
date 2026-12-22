"""Append site-level research without changing the earlier directory observations."""
from datetime import date
import json
from pathlib import Path

from app import current as s

REVIEWED = date(2026, 12, 21)


def extend(add):
    for filename in ("facility_review.json", "review37.json"):
        _load(add, Path(__file__).with_name(filename))


def _load(add, path):
    data = json.loads(path.read_text(encoding="utf8"))
    for ref, source in data["sources"].items():
        day = source.pop("published", None)
        add(s.sources, ref, **source, retrieved=REVIEWED, kind="Facility review",
            publication_known=bool(day), published=date.fromisoformat(day) if day else REVIEWED)
    for key, entry in data["claims"].items():
        status = entry.pop("status", None)
        roles = entry.pop("roles", {})
        ref = entry.pop("source")
        add(s.claims, key, **entry)
        add(s.links, key, claim=key, source=ref)
        add(s.events, key, claim=key, kind="Construction team" if roles else "Facility status review")
        if status:
            add(s.statuses, key, claim=key, status=status)
        for role, firms in roles.items():
            add(s.roles, role, name=role)
            for firm in firms:
                add(s.companies, firm, name=firm)
                add(s.partners, f"{key}-{role}-{firm}", claim=key, company=firm, role=role)
