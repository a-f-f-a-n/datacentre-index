from datetime import date
import sqlalchemy as sa
from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.gzip import GZipMiddleware
from sqlalchemy.orm import Session
from app import mexico
from app.search import fold
from app.areas import locate, areas
from app.facility_use import classify, visible_uses
from app.admin import router
from app.db import session
from app.explore import router as explorer
from app.merging import aliases
from app.revisions import revisions
from app.current import (
    regions,
    projects as p,
    locations as loc,
    claims as c,
    links,
    sources,
    partners,
    events,
    statuses,
    capacity,
    investments as inv,
)

app = FastAPI(title="Datacentre Index", version="0.1")
app.include_router(router)
app.include_router(explorer)
app.add_middleware(GZipMiddleware, minimum_size=1200, compresslevel=4)
verified = c.join(links).join(sources)
evidence = verified.outerjoin(partners).outerjoin(events).outerjoin(statuses).outerjoin(capacity)


def visible(as_of: date):
    return sa.and_(sources.c.published <= as_of, c.c.verification.in_(["Confirmed", "Corroborated"]))


def catalogue(as_of: date, actual: bool = False, cursor: bool = False):
    clock = sa.func.coalesce(c.c.event_date, sources.c.published) if actual else sources.c.published
    cutoff = sa.and_(clock <= as_of, c.c.verification.in_(["Confirmed","Corroborated"]))
    latest = sa.select(statuses.c.status).select_from(verified.join(statuses)).where(
        cutoff, c.c.project == p.c.id, statuses.c.status != "Unknown"
    ).order_by(clock.desc(), sources.c.published.desc(), c.c.id.desc()).limit(1).correlate(p)
    permitted = sa.select(1).select_from(verified).where(c.c.project == p.c.id, cutoff)
    if cursor:
        permitted = permitted.offset(0)  # Keep PostgreSQL on indexed per-project probes for small pages.
    return sa.select(p.c.id, p.c.name, regions.c.country, loc.c.region, loc.c.metro, loc.c.city, loc.c.accuracy, loc.c.latitude, loc.c.longitude,
                     sa.func.coalesce(latest.scalar_subquery(),"Unknown").label("last_reported_status")).select_from(p.join(loc).join(regions)).where(
        sa.exists(permitted))


@app.get("/health")
def health(db: Session = Depends(session)):
    try:
        db.execute(sa.text("SELECT 1"))
    except sa.exc.SQLAlchemyError as exc:
        raise HTTPException(503, "Database unavailable") from exc
    return {"status": "ok"}


@app.get("/projects")
def listing(country: str = "", q: str = "", region: str | None = None, as_of: date = date.max,
            after: str | None = None, actual: bool = False, bbox: str | None = None, limit: int = Query(25, ge=1, le=100), offset: int = Query(0, ge=0),
            db: Session = Depends(session)):
    stmt = catalogue(as_of, actual, after is not None)
    if bbox:
        try:
            west, south, east, north = map(float, bbox.split(","))
            if not (-180 <= west <= east <= 180 and -90 <= south <= north <= 90):
                raise ValueError()
        except ValueError:
            raise HTTPException(422, "Use west,south,east,north")
        if db.get_bind().dialect.name == "postgresql":
            base = (sa.text("locations.point && ST_MakeEnvelope(:w,:s,:e,:n,4326)").bindparams(w=west,s=south,e=east,n=north))
        else:
            base = sa.and_(loc.c.longitude.between(west,east), loc.c.latitude.between(south,north))
        inside = [key for key, area in areas.items()
                  if west <= area["longitude"] <= east and south <= area["latitude"] <= north]
        stmt = stmt.where(sa.or_(sa.and_(p.c.id.not_in(list(areas)), base), p.c.id.in_(inside)))
    if country:
        stmt = stmt.where(regions.c.country == country)
    if region:
        stmt = stmt.where(loc.c.region == region)
    if fold(q.strip()) in ("mexico", "mx"):
        stmt = stmt.where(regions.c.country == "MX")
    elif q.strip():
        term = q.strip()
        match_country = {"united states":"US","usa":"US","canada":"CA"}.get(term.casefold())
        matches = sa.select(c.c.project).select_from(verified.join(partners)).where(
            visible(as_of), partners.c.company.icontains(term, autoescape=True))
        near = [key for key, area in areas.items()
                if fold(term) in fold((area.get("street", area.get("reported_address", "")) + " " + area["city"]))]
        near.extend(key for key, text in mexico.names.items() if fold(term) in text)
        stmt = stmt.where(sa.or_(regions.c.country == match_country, p.c.id.in_(near), p.c.id.in_(matches), *[
            col.icontains(term, autoescape=True) for col in (p.c.name, loc.c.region, loc.c.city, loc.c.metro)]))
    if after is not None:
        page = db.execute(stmt.where(p.c.id > after).order_by(p.c.id).limit(limit+1)).mappings().all()
        return {"items": [locate(row) for row in page[:limit]],
                "next": page[limit-1]["id"] if len(page)>limit else None}
    total = db.scalar(stmt.with_only_columns(sa.func.count(), maintain_column_froms=True))
    rows = db.execute(stmt.order_by(p.c.id).offset(offset).limit(limit)).mappings()
    return {"total": total, "items": [locate(row) for row in rows]}


@app.get("/projects/{code}")
def detail(code: str, as_of: date = date.max, db: Session = Depends(session)):
    code = aliases(db,"project").get(code,code)
    project = db.execute(catalogue(as_of).where(p.c.id == code)).mappings().first()
    if not project:
        raise HTTPException(404, "No published evidence at this date")
    stmt = sa.select(c.c.id, c.c.summary, c.c.verification, c.c.event_date, c.c.recorded,
                     sources.c.title, sources.c.publisher, sources.c.url, sources.c.published.label("known_by"), sources.c.publication_known,
                     sources.c.retrieved, events.c.kind, statuses.c.status, capacity.c.mw,
                     capacity.c.basis, capacity.c.scope, partners.c.company, partners.c.role
                     ).select_from(evidence).where(visible(as_of), c.c.project == code).order_by(
                         sources.c.published, c.c.id, partners.c.company)
    history = {}
    for row in db.execute(stmt).mappings():
        entry = dict(row)
        entry["published"] = entry["known_by"] if entry.pop("publication_known") else None
        company, role = entry.pop("company"), entry.pop("role")
        item = history.setdefault((entry["id"], entry["url"]), {**entry, "companies": []})
        if company:
            item["companies"].append({"name": company, "role": role})
    # Related sites belong to the selected market, independent of the directory page.
    market = catalogue(as_of).where(loc.c.region == project.region, loc.c.metro == project.metro,
                                     p.c.id != code).order_by(p.c.name, p.c.id)
    related = [{"id": row.id, "name": row.name} for row in db.execute(market)]
    return {"uses": classify(code, visible_uses(db, as_of)[code], project.name), "related": related, **locate(project), **revisions(db, code, visible(as_of)), "history": list(history.values())}


@app.get("/redirects")
def redirects(db: Session = Depends(session)):
    return {kind:aliases(db,kind) for kind in ("company","project")}


@app.get("/relationships")
def relationships(ids: list[str] | None = Query(None), as_of: date = date.max, db: Session = Depends(session)):
    stmt = sa.select(c.c.project, partners.c.company, partners.c.role, sources.c.url, sources.c.published.label("known_by")).select_from(
        partners.join(c).join(links).join(sources)
    ).where(visible(as_of)).distinct()
    if ids is not None:
        cleaned = [i for i in ids if i]
        if not cleaned:
            return []
        stmt = stmt.where(c.c.project.in_(cleaned))
    return [dict(row) for row in db.execute(stmt).mappings()]


@app.get("/reports")
def reports(ids: list[str] | None = Query(None), as_of: date = date.max, db: Session = Depends(session)):
    stmt = sa.select(c.c.id, c.c.project, c.c.summary, c.c.event_date,
                     sources.c.published.label("known_by"),
                     sa.case((sources.c.publication_known, sources.c.published)).label("published"),
                     sources.c.url, sources.c.title, sources.c.publisher, events.c.kind,
                     statuses.c.status, capacity.c.mw, capacity.c.basis, capacity.c.scope.label("capacity_scope"),
                     inv.c.amount, inv.c.currency, inv.c.scope
                     ).select_from(verified.outerjoin(events).outerjoin(statuses).outerjoin(capacity).outerjoin(inv)
                     ).where(visible(as_of), c.c.project.is_not(None)).order_by(sources.c.published.desc(), c.c.id)
    if ids is not None:
        cleaned = [i for i in ids if i]
        if not cleaned:
            return []
        stmt = stmt.where(c.c.project.in_(cleaned))
    return [dict(row) for row in db.execute(stmt).mappings()]
