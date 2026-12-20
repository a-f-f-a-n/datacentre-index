import os
from secrets import compare_digest
from typing import Literal

from fastapi import APIRouter, Depends, Header, HTTPException
import sqlalchemy as sa
from app import current as s
from app.db import session


def authorize(authorization: str = Header(default="")):
    key = os.getenv("ADMIN_TOKEN")
    if not key or not compare_digest(authorization.encode(), ("Bearer " + key).encode()):
        raise HTTPException(403, "Management access disabled or token invalid")


router = APIRouter(prefix="/admin", dependencies=[Depends(authorize)])


@router.get("/queue")
def queue(db=Depends(session)):
    stmt = sa.select(s.review_queue.c.id, s.claims.c.project, s.claims.c.summary, s.sources.c.url, s.sources.c.title, s.sources.c.published.label("known_by"), s.events.c.kind, s.claims.c.event_date, s.partners.c.company, s.partners.c.role, s.completion_estimates.c.estimate, s.statuses.c.status).select_from(
        s.review_queue.join(s.claims).join(s.links).join(s.sources).outerjoin(s.events).outerjoin(s.partners).outerjoin(s.completion_estimates).outerjoin(s.statuses)
    ).where(s.review_queue.c.state == "pending").limit(100)
    errors = sa.select(s.collection_runs.c.started, s.collection_errors.c.message).select_from(
        s.collection_runs.join(s.collection_errors)).order_by(s.collection_runs.c.started.desc()).limit(20)
    return {"pending": [dict(r) for r in db.execute(stmt).mappings()],
            "errors": [dict(r) for r in db.execute(errors).mappings()]}


@router.post("/queue/{item}/{decision}")
def decide(item: str, decision: Literal["reviewed", "rejected"], db=Depends(session)):
    update = s.review_queue.update().where(s.review_queue.c.id == item,
        s.review_queue.c.state == "pending").values(state=decision)
    if db.execute(update).rowcount != 1:
        raise HTTPException(409, "No pending item")
    db.commit()
    return {"state": decision}


from datetime import date
from hashlib import sha256
from pydantic import BaseModel, ConfigDict, Field, HttpUrl


class Submission(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    project: str = Field(pattern=r"^[A-Za-z0-9_-]{1,60}$")
    name: str = ""
    location: str = ""
    title: str = Field(min_length=3, max_length=500)
    publisher: str = Field(min_length=2, max_length=180)
    url: HttpUrl
    published: date
    event: date | None = None
    kind: str = Field(min_length=3, max_length=100)
    summary: str = Field(min_length=10, max_length=1200)
    company: str = ""
    role: str = ""
    estimate: str = Field(default="", pattern=r"^$|^[0-9]{4}(-(Q[1-4]|H[12]|0[1-9]|1[0-2]))?$")
    status: Literal["", "Proposed", "Announced", "Planning", "Permitting", "Approved",
                    "Under construction", "Commissioning", "Operational", "Suspended",
                    "Cancelled", "Decommissioned"] = ""


@router.post("/submissions", status_code=201)
def submit(body: Submission, db=Depends(session)):
    if (body.url.scheme != "https" or body.url.username or body.url.password or
            body.published > date.today() or (body.event and body.event > body.published)
            or bool(body.company) != bool(body.role)):
        raise HTTPException(422, "Check source, dates and company role")
    from app.merging import aliases
    body.project = aliases(db,"project").get(body.project,body.project)
    body.company = aliases(db,"company").get(body.company,body.company)
    key = "manual-" + sha256(body.model_dump_json().encode()).hexdigest()
    if db.scalar(sa.select(s.claims.c.id).where(s.claims.c.id == key)):
        raise HTTPException(409, "Already recorded")
    if not db.scalar(sa.select(s.projects.c.id).where(s.projects.c.id == body.project)):
        if not body.name or not db.scalar(sa.select(s.locations.c.id).where(s.locations.c.id == body.location)):
            raise HTTPException(422, "New projects require a name and existing market ID")
        db.execute(s.projects.insert().values(id=body.project, name=body.name, location=body.location))
    src = db.execute(sa.select(s.sources).where(s.sources.c.url == str(body.url))).first()
    if not src:
        db.execute(s.sources.insert().values(id=key, url=str(body.url), title=body.title,
            publisher=body.publisher, published=body.published, retrieved=date.today(), kind="Public document"))
    elif not src.publication_known or src.known_by != body.published:
        raise HTTPException(409, "Source date conflicts with existing record")
    db.execute(s.claims.insert().values(id=key, project=body.project, summary=body.summary,
        event_date=body.event, verification="Unverified"))
    db.execute(s.links.insert().values(id=key, claim=key, source=src.id if src else key))
    db.execute(s.events.insert().values(id=key, claim=key, kind=body.kind))
    if body.status:
        db.execute(s.statuses.insert().values(id=key, claim=key, status=body.status))
    if body.estimate:
        precision = "quarter" if "Q" in body.estimate else "half-year" if "H" in body.estimate else "month" if "-" in body.estimate else "year"
        db.execute(s.completion_estimates.insert().values(id=key, claim=key, estimate=body.estimate, precision=precision))
    if body.company:
        for table, value in [(s.companies,body.company),(s.roles,body.role)]:
            if not db.scalar(sa.select(table.c.id).where(table.c.id == value)):
                db.execute(table.insert().values(id=value,name=value))
        db.execute(s.partners.insert().values(id=key,claim=key,company=body.company,role=body.role))
    db.execute(s.review_queue.insert().values(id=key, claim=key, state="pending"))
    db.commit()
    return {"id":key}


@router.post("/publish/{key}")
def publish(key: str, db=Depends(session)):
    if not key.startswith("manual-"):
        raise HTTPException(422, "Collector snapshots require manually checked facts")
    result = db.execute(s.review_queue.update().where(s.review_queue.c.id == key,
        s.review_queue.c.state == "pending", s.review_queue.c.run.is_(None)).values(state="published"))
    if result.rowcount != 1:
        raise HTTPException(409, "No pending manual submission")
    db.execute(s.claims.update().where(s.claims.c.id == key).values(verification="Confirmed"))
    db.commit()
    return {"state":"published"}
