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
    stmt = sa.select(s.review_queue.c.id, s.claims.c.summary, s.sources.c.url).select_from(
        s.review_queue.join(s.claims).join(s.links).join(s.sources)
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
