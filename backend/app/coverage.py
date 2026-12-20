"""Historical role evidence. Portfolio years do not supply publication dates."""
from datetime import date
from pathlib import Path
import json
from app import current as s


def extend(add):
    retrieved = date(2026, 12, 20)
    documents = json.loads(Path(__file__).with_suffix(".json").read_text(encoding="utf8"))
    for source, publisher, title, url, published, entries in documents:
        add(s.sources, source, publisher=publisher, title=title, url=url,
            published=date.fromisoformat(published) if published else retrieved,
            publication_known=bool(published), retrieved=retrieved,
            kind="Certificate" if source.startswith("office") else "Award" if source=="mott" else "Portfolio")
        for code, company, role, summary, *event in entries:
            key = f"{code}-{source}-{company}"
            add(s.companies, company, name=company)
            add(s.roles, role, name=role)
            add(s.claims, key, project=code, summary=summary, verification="Confirmed",
                event_date=date.fromisoformat(event[0]) if event else None)
            add(s.links, key, claim=key, source=source, page=2 if source=="smith" else None)
            add(s.partners, key, claim=key, company=company, role=role)
            add(s.events, key, claim=key, kind="Substantial performance" if event else "Documented involvement")
