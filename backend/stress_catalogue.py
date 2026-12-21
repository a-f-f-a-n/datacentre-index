"""Run python stress_catalogue.py from backend. Only uses an isolated in-memory database."""
from datetime import date
from time import perf_counter
from statistics import median
from fastapi.testclient import TestClient
import sqlalchemy as sa
from sqlalchemy.orm import Session
from app import current as s
from app.db import session
from app.explore import router
from fastapi import FastAPI

def main():
    engine=sa.create_engine("sqlite://",poolclass=sa.pool.StaticPool,connect_args={"check_same_thread":False})
    s.metadata.create_all(engine)
    day=date(2025,1,1)
    with engine.begin() as db:
        db.execute(s.countries.insert(),dict(id="US",name="United States"))
        db.execute(s.regions.insert(),dict(id="Sample",country="US",name="Sample"))
        db.execute(s.sources.insert(),dict(id="S",publisher="Example",title="Benchmark",url="https://example.org",
                                          published=day,retrieved=day,kind="Synthetic"))
        db.execute(s.roles.insert(),dict(id="Developer",name="Developer"))
        db.execute(s.companies.insert(),[dict(id="Firm "+str(i),name="Firm "+str(i)) for i in range(1000)])
        db.execute(s.locations.insert(),[dict(id=str(i),metro=str(i),city=str(i),accuracy="City",region="Sample",
              longitude=-122+(i%100)*.48,latitude=29+(i//100)*.17) for i in range(10000)])
        for start in range(0,100000,2000):
            ids=list(map(str,range(start,start+2000)))
            db.execute(s.projects.insert(),[dict(id=i,name="Example "+i,location=str(int(i)%10000)) for i in ids])
            db.execute(s.claims.insert(),[dict(id=i,project=i,summary="Sample",verification="Confirmed") for i in ids])
            db.execute(s.partners.insert(),[dict(id=i,claim=i,company="Firm "+str(int(i)%1000),role="Developer") for i in ids])
            db.execute(s.links.insert(),[dict(id=i,claim=i,source="S") for i in ids])
    app=FastAPI()
    app.include_router(router)
    def isolated():
        with Session(engine) as db:
            yield db
    app.dependency_overrides[session]=isolated
    with TestClient(app) as api:
        for query,expected in [("zoom=4",100000),("zoom=12",100000),("q=Example%2099999",1),("q=Firm%20999",100),
                               ("bbox=-122,29,-121,30",180)]:
            times=[]
            for _ in range(5):
                start=perf_counter()
                response=api.get("/explore?"+query)
                response.raise_for_status()
                data=response.json()
                times.append(round(1000*(perf_counter()-start)))
                assert data["company_lookup"] and len(data["companies"])<=250
                assert data["total"]==expected, data["total"]
                assert len(data["items"])<=100 and len(data["markers"])<=320
                assert sum(m.get("weight",1) for m in data["markers"])==expected
            print(query,"first ms",times[0],"warm median ms",median(times[1:]),"bytes",len(response.content),flush=True)

if __name__=="__main__":
    main()
