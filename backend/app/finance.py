"""Currency-separated financial statistics over the entire matched catalogue."""
from collections import defaultdict
from decimal import Decimal
from statistics import median
import sqlalchemy as sa
from app.current import investments, claims, links, sources


def summarize(projects, disclosures):
    lookup = {r["id"]: r for r in projects}
    histories = defaultdict(lambda: defaultdict(lambda: defaultdict(set)))
    noncomparable = defaultdict(set)
    for r in disclosures:
        code = r["project"]
        if code not in lookup:
            continue
        currency = r["currency"]
        if r["scope"] != "Project":
            noncomparable[currency].add(code)
            continue
        histories[currency][code][r["known_by"]].add(Decimal(r["amount"]))
    out = {}
    for currency in sorted(set(histories) | set(noncomparable)):
        totals = {}
        first, last = [], []
        conflicts = []
        revised = 0
        for code, history in histories[currency].items():
            if any(len(values)!=1 for values in history.values()):
                conflicts.append(code)
                continue
            ordered = sorted(history)
            amounts = [next(iter(history[day])) for day in ordered]
            first.append(amounts[0])
            last.append(amounts[-1])
            revised += int(len(set(amounts))>1)
            for dimension, label in (
                ("Province",lookup[code]["region"]),
                ("Status",lookup[code]["last_reported_status"]),
                ("Latest disclosure year",str(ordered[-1])[:4]),
            ):
                group = totals.setdefault(dimension,{}).setdefault(label,{"count":0,"amount":Decimal(0)})
                group["amount"] += amounts[-1]
                group["count"] += 1
        out[currency] = {
            "matched":len(lookup), "count":len(last), "conflicts":sorted(conflicts),
            "other_scope":len(noncomparable[currency]), "revised":revised,
            "first":sum(first) if first else None,"latest":sum(last) if last else None,
            "median":median(last) if last else None, "change":sum(last)-sum(first) if last else None,
            "groups":totals,
        }
    return out


def financials(db, rows, day):
    if not rows:
        return {}
    conditions = [
        claims.c.verification.in_(["Confirmed", "Corroborated"]),
        sources.c.published <= day,
    ]
    if len(rows) <= 500:
        conditions.append(claims.c.project.in_([r["id"] for r in rows]))
    stmt = sa.select(claims.c.project, investments.c.amount, investments.c.currency,
        investments.c.scope, sa.func.min(sources.c.published).label("known_by")
    ).select_from(investments.join(claims).join(links).join(sources)).where(
        *conditions
    ).group_by(investments.c.id, claims.c.project, investments.c.amount, investments.c.currency, investments.c.scope)
    return summarize(rows, db.execute(stmt).mappings())
