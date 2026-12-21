"""Review-only candidate matching and explicit atomic consolidation."""
from collections import defaultdict
import re
import unicodedata
from typing import Literal

from fastapi import Depends, HTTPException
from pydantic import BaseModel, Field, ConfigDict
import sqlalchemy as sa
from app import current as s
from app.db import session
from app.admin import router
from app.areas import areas


def fingerprint(name, kind):
    text = unicodedata.normalize("NFKD", name.casefold())
    words = re.findall(r"[^\W_]+", "".join(c for c in text if not unicodedata.combining(c)))
    if kind == "company":
        while words and words[-1] in {"inc","incorporated","ltd","limited","corp","corporation","llc"}:
            words.pop()
    return "".join(words).replace("datacentre", "datacenter")


def aliases(db, kind):
    table = s.metadata.tables[kind+"_merges"]
    return dict(db.execute(sa.select(table.c.duplicate,table.c.canonical)).all())


@router.get("/duplicates")
def duplicates(db=Depends(session)):
    result = []
    history = []
    shared = defaultdict(list)
    for kind, source in (("project",s.projects),("company",s.companies)):
        log = s.metadata.tables[kind+"_merges"]
        history.extend(dict(r,kind=kind) for r in db.execute(sa.select(log).order_by(
            log.c.recorded.desc()).limit(50)).mappings())
        candidates = defaultdict(list)
        rows = db.execute(sa.select(source).where(source.c.id.not_in(sa.select(log.c.duplicate)))).mappings()
        for row in rows:
            if kind == "project":
                site = areas.get(row["id"], {})
                address = site.get("reported_address")
                if site.get("street"):
                    address = f'{site["street"]}, {site["city"]}'
                if address:
                    shared[address].append(row["id"])
            key = fingerprint(row["name"],kind)
            if key:
                candidates[(row.get("location"),key)].append(row["id"])
        result.extend({"kind":kind,"ids":ids} for ids in candidates.values() if len(ids)>1)
    return {"groups":result[:100],"history":history,
            "shared_addresses":[dict(address=a, ids=sorted(ids))
                                for a, ids in sorted(shared.items()) if len(ids)>1]}


class Merge(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    kind: Literal["project","company"]
    duplicate: str = Field(min_length=1)
    canonical: str = Field(min_length=1)
    reason: str = Field(min_length=8,max_length=1000)
    confirm: bool = False


@router.post("/merge")
def merge(body: Merge, db=Depends(session)):
    old, new = body.duplicate, body.canonical
    project = body.kind == "project"
    table = s.projects if project else s.companies
    log = s.metadata.tables[body.kind+"_merges"]
    if old == new:
        raise HTTPException(422,"Choose distinct records")
    if db.get_bind().dialect.name == "sqlite":
        db.execute(sa.text("BEGIN IMMEDIATE"))
    rows = db.execute(sa.select(table).where(table.c.id.in_([old,new])).order_by(
        table.c.id).with_for_update()).mappings().all()
    if len(rows)!=2:
        raise HTTPException(404,"Both records must exist")
    if db.scalar(sa.select(log.c.duplicate).where(sa.or_(
            log.c.duplicate.in_([old,new]),log.c.canonical==old))):
        raise HTTPException(409,"Already merged or would create an alias chain")
    if project and any(rows[0][key]!=rows[1][key] for key in ("location","campus")):
        raise HTTPException(409,"Resolve location or campus mismatch before merging")
    fields = [(t, fk.parent) for t in s.metadata.sorted_tables if not t.name.endswith("_merges")
              for fk in t.foreign_keys if fk.column.table is table]
    impact = {f"{t.name}.{col.name}":db.scalar(sa.select(sa.func.count()).select_from(t).where(col==old))
              for t,col in fields}
    if body.confirm:
        try:
            for t,col in fields:
                db.execute(t.update().where(col==old).values({col:new}))
            db.execute(log.insert().values(duplicate=old,canonical=new,reason=body.reason,impact=impact))
            db.commit()
        except sa.exc.IntegrityError as exc:
            db.rollback()
            raise HTTPException(409,"Overlapping records would violate integrity. No changes saved.") from exc
    return {"records":[dict(row) for row in rows],"impact":impact,"committed":body.confirm}
