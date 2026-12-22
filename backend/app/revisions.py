import re
from datetime import date
import sqlalchemy as sa
from app.current import claims, links, sources, metadata


def shift(first: str, last: str):
    """Compare estimates only at matching precision."""
    for pattern, factor, unit in [(r"(\d{4})", 1, "years"),
                                  (r"(\d{4})-H([12])", 2, "half-years"),
                                  (r"(\d{4})-Q([1-4])", 4, "quarters"),
                                  (r"(\d{4})-(0[1-9]|1[0-2])", 12, "months")]:
        a, b = re.fullmatch(pattern, first), re.fullmatch(pattern, last)
        if a and b:
            delta = (int(b[1]) - int(a[1])) * factor
            if factor > 1:
                delta += int(b[2]) - int(a[2])
            return {"value": delta, "unit": unit}
    try:
        return {"value": (date.fromisoformat(last) - date.fromisoformat(first)).days, "unit": "days"}
    except ValueError:
        return None


def revisions(db, code, cutoff):
    def records(name):
        table = metadata.tables[name]
        query = sa.select(table, claims.c.summary, sources.c.url, sources.c.published.label("known_by")).select_from(
            table.join(claims).join(links).join(sources)
        ).where(claims.c.project == code, cutoff).order_by(sources.c.published, table.c.id)
        result = {}
        for row in db.execute(query).mappings():
            result.setdefault(row["id"], dict(row))
        return list(result.values())

    estimates = records("completion_estimates")
    changes = []
    for row in estimates:
        # Texas registrations cover individual work packages, sometimes in parallel.
        row["package"] = row["url"].startswith("https://www.tdlr.texas.gov/TABS/")
        if row["package"]:
            continue
        if not changes or changes[-1] != row["estimate"]:
            changes.append(row["estimate"])
    return {"estimates": estimates, "investments": records("investments"),
            "revision_count": max(0, len(changes)-1),
            "shift": shift(changes[0], changes[-1]) if len(changes)>1 else None}
