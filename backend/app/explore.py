"""Bounded map responses. One short-lived index per recent knowledge date."""
from collections import Counter, defaultdict
from datetime import date
from itertools import islice
from math import floor
from threading import RLock
from time import monotonic
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Query
import sqlalchemy as sa
from sqlalchemy.orm import Session
from app.areas import locate
from app.facility_use import ALTERNATE_NAMES, classify, visible_uses
from app.db import session
from app.search import fold, Catalogue
from app.current import investments, capacity
from app.finance import financials
from app.current import regions, projects as p, locations as loc, claims as c, links, sources, partners, statuses

router = APIRouter()
_lock = RLock()
_cache = {}


@sa.event.listens_for(Session, "after_commit")
def expire(session):
    with _lock:
        _cache.clear()


def build(db, day, actual):
    clock = sa.func.coalesce(c.c.event_date, sources.c.published) if actual else sources.c.published
    valid = sa.and_(clock <= day, c.c.verification.in_(["Confirmed","Corroborated"]))
    evidence = c.join(links).join(sources)
    # Rank status evidence only, avoiding a join to every historical milestone.
    latest = sa.select(c.c.project, statuses.c.status, sa.func.row_number().over(
        partition_by=c.c.project, order_by=(clock.desc(), sources.c.published.desc(),c.c.id.desc())
    ).label("rank")).select_from(statuses.join(c).join(links).join(sources)).where(
        valid, statuses.c.status != "Unknown").subquery()
    has_evidence = sa.exists(sa.select(1).select_from(evidence).where(
        c.c.project==p.c.id, valid).offset(0))
    query = sa.select(p.c.id,p.c.name,regions.c.country,loc.c.region,loc.c.metro,loc.c.city,loc.c.accuracy,
        loc.c.longitude,loc.c.latitude,sa.func.coalesce(latest.c.status,"Unknown").label("last_reported_status")
    ).select_from(p.join(loc).join(regions).outerjoin(latest,sa.and_(latest.c.project==p.c.id,latest.c.rank==1))
    ).where(sa.or_(latest.c.project.is_not(None),has_evidence)).order_by(p.c.name,p.c.id)
    uses = visible_uses(db, day)
    result = []
    for row in db.execute(query).mappings():
        item = locate(row)
        item["uses"] = classify(row.id, uses[row.id], row.name)
        names = [ALTERNATE_NAMES[cid] for cid in uses[row.id] if cid in ALTERNATE_NAMES]
        terms = [*names, *item["uses"], row.id, row.name, row.region, row.metro, row.city or "",
                 item["city"] or "", item.get("street", item.get("reported_address", "")), {"US":"United States USA", "CA":"Canada", "MX":"Mexico México MX"}.get(row.country, row.country)]
        if row.region == "Ciudad de México":
            terms.append("CDMX")
        result.append((item, fold(" ".join(terms))))
    firms = db.execute(sa.select(c.c.project,partners.c.company)
        .select_from(partners.join(c).join(links).join(sources))
        .where(sources.c.published<=day,c.c.verification.in_(["Confirmed","Corroborated"])).distinct())
    return Catalogue(result,firms)


def snapshot(db, day, actual):
    key = (db.get_bind(),day,actual)
    with _lock:
        hit=_cache.pop(key,None)
        if hit is None or hit[0] < monotonic():
            rows = build(db,day,actual)
            if len(_cache)>=2:
                _cache.pop(next(iter(_cache)))
            _cache[key] = (monotonic()+60,rows)
        else:
            _cache[key]=hit
        return _cache[key][1]


def bins(rows, zoom):
    # Never invent a facility coordinate. Each tile uses a representative record.
    # For modest catalogues collapse identical coordinates first. Leave the
    # screen-space grouping to the client unless we exceed its marker budget.
    if 320 < len(rows) <= 1000 and "name" in rows[0]:
        sites = defaultdict(list)
        for row in rows:
            x, y = row["longitude"], row["latitude"]
            if x is not None and y is not None:
                sites[x, y, row.get("country")].append(row)
        width = 0.0001
        while len(sites)>320:
            cells = defaultdict(list)
            for (x, y, country), members in sites.items():
                cells[floor(x/width), floor(y/width), country].extend(members)
            if len(cells)<=320:
                sites=cells
            width*=2
        pins = []
        for members in sites.values():
            metros = Counter(r["metro"] for r in members)
            anchor = min(members,key=lambda r:(-metros[r["metro"]],r["id"]))
            pin = dict(anchor, weight=len(members), status_counts=Counter(
                r.get("last_reported_status") or "Unknown" for r in members))
            if len(members)>1:
                xs,ys=zip(*[(r["longitude"],r["latitude"]) for r in members])
                pin["extent"]=[min(xs),min(ys),max(xs),max(ys)]
                if min(xs)==max(xs) and min(ys)==max(ys):
                    pin["members"] = [dict(id=r["id"], name=r["name"], address=r.get("street") or r.get("city") or r["metro"])
                                      for r in members]
            pins.append(pin)
        return sorted(pins, key=lambda pin: (-pin["weight"],pin["id"]))
    width = 360/(2**zoom*8)
    # Merge child cells into parents without rescanning the original records.
    groups = {}
    for row in rows:
        x,y = row["longitude"],row["latitude"]
        if x is None or y is None:
            continue
        cell = (floor(x/width),floor(y/width),row.get('country'))
        if cell not in groups:
            groups[cell] = dict(row,weight=1,extent=[x,y,x,y],status_counts=Counter([row.get("last_reported_status") or "Unknown"]))
        else:
            merge_cell(groups[cell], 1, (x,y,x,y), [row.get("last_reported_status") or "Unknown"])
    while len(groups)>320:
        parents = {}
        for (x,y,country),marker in groups.items():
            key = (x//2,y//2,country)
            if key in parents:
                merge_cell(parents[key],marker["weight"],marker["extent"],marker["status_counts"])
            else:
                parents[key] = marker
        groups = parents
    return list(groups.values())


def merge_cell(marker, weight, extent, counts):
    marker["status_counts"].update(counts)
    marker["weight"] += weight
    a,b,c,d = marker["extent"]
    x,y,u,v = extent
    marker["extent"] = [min(a,x),min(b,y),max(c,u),max(d,v)]


@router.get("/explore")
def explore(country:str="", financial:bool=False, as_of:date=date.max, actual:bool=False, q:str="", region:str="", status:str="",
            use:str="", company:str="", exclude:bool=False, bbox:str="", zoom:int=Query(4,ge=0,le=20),
            sort:Literal["name","region","last_reported_status"]="name",
            min_mw:float|None=Query(None,ge=0),max_mw:float|None=Query(None,ge=0),
            min_cost:float|None=Query(None,ge=0),max_cost:float|None=Query(None,ge=0),
            currency:Literal["CAD","USD","MXN"]="USD", since:date|None=None,
            research_page:int|None=Query(None,ge=0), page:int=Query(0,ge=0), db:Session=Depends(session)):
    limits=None
    if bbox:
        try:
            w,s,e,n=map(float,bbox.split(","))
            if not (-180<=w<=e<=180 and -90<=s<=n<=90):
                raise ValueError()
            limits=(w,s,e,n)
        except ValueError:
            raise HTTPException(422,"Invalid map extent")
    if (
        (min_mw is not None and max_mw is not None and min_mw > max_mw)
        or (min_cost is not None and max_cost is not None and min_cost > max_cost)
        or (since is not None and since > as_of)
    ):
        if research_page is not None:
            return []
        return {
            "company_lookup": False,
            "approximate": False,
            "companies": [],
            "finance": {},
            "total": 0,
            "items": [],
            "markers": [],
            "regions": [],
            "statuses": [],
        }
    catalogue=snapshot(db,as_of,actual)
    index=catalogue.rows
    term=fold(q.strip())
    selected=set(region.split("|")) if region else set()
    by_company=set().union(*(catalogue.firms.get(name,set()) for name in company.split("|"))) if company else set()
    by_name=set()
    if term:
        for name,ids in catalogue.firms.items():
            if term in catalogue.labels[name]:
                by_name.update(ids)
    def matching(table, *criteria):
        return set(db.scalars(sa.select(c.c.project).select_from(
            table.join(c).join(links).join(sources)).where(
            sources.c.published<=as_of,c.c.verification.in_(["Confirmed","Corroborated"]),*criteria)))
    constraints=[]
    for table,column,low,high,conditions in [
        (capacity,capacity.c.mw,min_mw,max_mw,[]),
        (investments,investments.c.amount,min_cost,max_cost,
         [investments.c.currency==currency,investments.c.scope=="Project"])]:
        if low is not None or high is not None:
            if low is not None:
                conditions.append(column>=low)
            if high is not None:
                conditions.append(column<=high)
            constraints.append(matching(table,*conditions))
    if since:
        constraints.append(set(db.scalars(sa.select(c.c.project).select_from(c.join(links).join(sources)).where(
            sources.c.published.between(since,as_of),c.c.verification.in_(["Confirmed","Corroborated"])))))
    fuzzy=[]
    direct = not (use or country or selected or status or company or constraints or limits or term or sort!="name")
    result=catalogue.projects if direct else []
    if limits:
        w,s,e,n=limits
        candidates = catalogue.window(w,e)
    else:
        candidates = index
    for row,text in (() if direct else candidates):
        if use and use not in row.get("uses", ()):
            continue
        if term in ("mexico", "mx") and row["country"] != "MX":
            continue
        if country and row["country"] != country:
            continue
        if selected and row["region"] not in selected or status and row["last_reported_status"]!=status:
            continue
        if company and (row["id"] in by_company)==exclude:
            continue
        if any(row["id"] not in ids for ids in constraints):
            continue
        if limits and (row["longitude"] is None or row["latitude"] is None or
            not (w<=row["longitude"]<=e and s<=row["latitude"]<=n)):
            continue
        if term and term not in text and row["id"] not in by_name:
            if term.isalpha() and 4<=len(term)<=40:
                fuzzy.append(row)
            continue
        result.append(row)
    approximate=False
    if not result and fuzzy:
        candidates=catalogue.approximate(term)
        result=[r for r in fuzzy if r["id"] in candidates]
        approximate=bool(result)
    if sort!="name":
        result.sort(key=lambda row:row[sort])
    if research_page is not None:
        return result[research_page*1000:(research_page+1)*1000]
    batch=result[page*100:page*100+100]
    names = catalogue.names
    limited = len(names)>250
    if limited:
        # Global search doubles as company lookup for large directories.
        choices = (name for name in names if term in catalogue.labels[name])
        selected_companies = set(company.split("|")) if company else set()
        names = sorted(set(islice(choices,250)) | (selected_companies & catalogue.firms.keys()))
    markers=result
    if len(result)>320:
        if direct:
            # Only 21 valid zoom keys per immutable date snapshot.
            with _lock:
                markers=catalogue.tiles.get(zoom)
                if markers is None:
                    markers=bins(result,zoom)
                    catalogue.tiles[zoom]=markers
        else:
            markers=bins(result,zoom)
    # Bound the payload while using the complete filtered set before pagination.
    # A narrower query reselects candidates even in catalogues above the cap.
    suggestions = list(dict.fromkeys(islice(
        (value for row in result for value in (row["name"],row["city"],row["metro"],row["region"]) if value),
        4000)))
    return {"suggestions":suggestions,"company_lookup":limited,"approximate":approximate,"companies":names, "finance":financials(db,result,as_of) if financial else {}, "total":len(result),"items":batch,"markers":markers,
            "regions":catalogue.regions if not country else sorted({r["region"] for r,_ in index if r["country"]==country}),
            "statuses":catalogue.statuses}
