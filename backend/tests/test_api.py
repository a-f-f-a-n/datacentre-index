import os
import pytest
import sqlalchemy as sa
from alembic import command
from alembic.config import Config


@pytest.fixture(scope="module")
def api(tmp_path_factory):
    os.environ["DATABASE_URL"] = os.getenv("TEST_DATABASE_URL") or "sqlite:///" + (
        tmp_path_factory.mktemp("db") / "test.db").as_posix()
    from app.db import engine
    from app.seed import seed
    from app.main import app
    from fastapi.testclient import TestClient
    command.upgrade(Config("alembic.ini"), "head")
    with engine.begin() as conn:
        seed(conn)
        seed(conn)
        if engine.dialect.name == "postgresql":
            assert conn.scalar(sa.text("SELECT PostGIS_Version()"))
    with TestClient(app) as client:
        yield client


def test_search_and_reseed(api):
    assert api.get("/projects").json()["total"] == 273
    result = api.get("/projects?region=Ontario&q=Equinix&limit=2").json()
    assert result["total"] == 6 and len(result["items"]) == 2
    assert api.get("/projects?limit=101").status_code == 422


def test_knowledge(api):
    assert api.get("/projects/TOR4?as_of=2022-02-22").status_code == 404
    early = api.get("/projects/TOR4?as_of=2022-02-23").json()
    assert early["last_reported_status"] == "Announced"
    assert len(early["history"]) == 1
    history = api.get("/projects/TOR4").json()["history"]
    assert len(history) == 3 and float(history[1]["mw"]) == 15
    assert len(history[1]["companies"]) == 2
    assert history[-1]["companies"] == [{"name": "Cologix", "role": "Owner"}]


def test_evidence(api):
    for project in api.get("/explore").json()["markers"]:
        rows = api.get("/projects/" + project["id"]).json()["history"]
        assert rows and all(r["url"].startswith("https://") and r["summary"] for r in rows)


def test_orphan_rejected(api):
    from app.db import engine
    from app.schema_v1 import links
    with pytest.raises(sa.exc.IntegrityError), engine.begin() as conn:
        conn.execute(links.insert().values(id="invalid", claim="missing", source="fleet"))


def test_relationships(api):
    early = api.get("/relationships?as_of=2022-02-23").json()
    assert {e["company"] for e in early if e["project"] == "TOR4"} == {"CIM Group", "Cologix"}
    assert not any(e["role"] == "Owner" for e in early if e["project"] == "TOR4")


def test_management(api, monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "test-only")
    assert api.get("/admin/queue").status_code == 403
    headers = {"Authorization": "Bearer test-only"}
    assert api.get("/admin/queue", headers=headers).json() == {"pending": [], "errors": []}
    assert api.post("/admin/queue/absent/rejected", headers=headers).status_code == 409


def test_undated(api):
    rows = api.get("/projects/KA1").json()["history"]
    assert rows[-1]["published"] is None
    assert rows[-1]["known_by"] == "2026-12-20"
    assert len(api.get("/projects/KA1?as_of=2026-12-19").json()["history"]) == 1


def test_partial_estimate_and_market_listings(api):
    assert api.get("/projects/MT2?as_of=2023-04-04").status_code == 404
    assert api.get("/projects/MT2").json()["estimates"][0]["estimate"] == "2023-H2"
    assert api.get("/projects/VAN5").json()["last_reported_status"] == "Unknown"


def test_viewport(api):
    assert api.get("/projects?bbox=-124,49,-123,50").json()["total"] == 10
    assert api.get("/projects?bbox=1,2").status_code == 422


def test_reports(api):
    reports = api.get("/reports?as_of=2025-02-27").json()
    assert {r["project"] for r in reports if r["scope"] == "Project"} == {"QC24", "OVH-CAM", "US-INFOMART"}
    assert not any(r["id"] == "CAL-3-caltenant" for r in reports)
    assert api.get("/projects/QC24").json()["history"][0]["basis"] == "IT load"


def test_publication(api, monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "test-only")
    headers = {"Authorization":"Bearer test-only"}
    body = {"project":"TR2","title":"Test source","url":"https://example.invalid/revision",
            "publisher":"Fixture","published":"2024-02-01","summary":"Isolated test evidence",
            "kind":"Revised estimate","estimate":"2027-Q2"}
    result = api.post("/admin/submissions",json=body,headers=headers)
    assert result.status_code == 201
    assert not api.get("/projects/TR2").json()["estimates"]
    key = result.json()["id"]
    assert api.post("/admin/publish/"+key,headers=headers).status_code == 200
    assert api.get("/projects/TR2").json()["estimates"][0]["estimate"] == "2027-Q2"
    assert not api.get("/projects/TR2?as_of=2023-12-31").json()["estimates"]
    assert api.post("/admin/submissions",json=body,headers=headers).status_code == 409


def test_cursor(api):
    page = api.get("/projects?after=&limit=5").json()
    assert page["next"] == page["items"][-1]["id"]
    page2 = api.get("/projects",params={"after":page["next"],"limit":5}).json()
    assert page2["items"][0]["id"] > page["next"]


def test_historical_roles(api):
    early = api.get("/projects/TR7?as_of=2022-01-01").json()["history"]
    assert early[-1]["event_date"] == "2021-12-06"
    assert not any(c["name"]=="EllisDon" for h in early for c in h["companies"])
    rows = api.get("/projects/TR5").json()["history"]
    assert any({"name":"PCL Constructors Canada Inc.","role":"General contractor"} in h["companies"] for h in rows)


def test_reviewed_merge(api, monkeypatch):
    from app import current as s
    from app.db import engine
    from app.seed import seed
    monkeypatch.setenv("ADMIN_TOKEN","fixture-test")
    auth={"Authorization":"Bearer fixture-test"}
    with engine.begin() as db:
        db.execute(s.projects.insert().values(id="mirror",name="Equinix TR-2",location="Toronto"))
        db.execute(s.companies.insert().values(id="Mirror Inc", name="Symtech Inc."))
        db.execute(s.claims.insert().values(id="mirror-fact",project="mirror",summary="Fixture evidence",verification="Confirmed"))
        db.execute(s.links.insert().values(id="mirror-fact",claim="mirror-fact",source="fleet"))
        db.execute(s.partners.insert().values(id="mirror-role",claim="mirror-fact",company="Mirror Inc",role="Electrical contractor"))
    body={"kind":"project","duplicate":"mirror","canonical":"TR2","reason":"Test identity verified"}
    assert api.post("/admin/merge",json=body).status_code==403
    groups=api.get("/admin/duplicates",headers=auth).json()["groups"]
    assert any("mirror" in g["ids"] for g in groups)
    assert api.post("/admin/merge",headers=auth,json=body).json()["impact"]["claims.project"]==1
    assert api.get("/projects/mirror").json()["id"]=="mirror"
    assert api.post("/admin/merge",headers=auth,json={**body,"confirm":True,"canonical":"KA1"}).status_code==409
    body["confirm"]=True
    assert api.post("/admin/merge",headers=auth,json=body).status_code==200
    assert api.post("/admin/merge",headers=auth,json=body).status_code==409
    body.update(kind="company",duplicate="Mirror Inc",canonical="Symtech")
    assert api.post("/admin/merge",headers=auth,json=body).status_code==200
    with engine.begin() as db:
        seed(db)
    profile=api.get("/projects/mirror").json()
    assert profile["id"]=="TR2"
    assert next(h for h in profile["history"] if h["id"]=="mirror-fact")["companies"][0]["name"]=="Symtech"
    assert api.get("/projects").json()["total"]==273


def test_explorer_scope(api):
    assert api.get("/explore?country=CA").json()["total"]==82
    assert api.get("/explore?q=EllisDon").json()["total"]==4
    assert api.get("/explore?q=EllisDon&as_of=2022-01-01").json()["total"]==0
    assert api.get("/explore?region=Ontario&company=EllisDon").json()["total"]==2
    assert api.get("/explore?bbox=-124,49,-123,50").json()["total"]==10
    assert api.get("/explore?bbox=nonsense").status_code==422
    assert {r["project"] for r in api.get("/reports?ids=TR5").json()}=={"TR5"}
    assert {r["project"] for r in api.get("/relationships?ids=TR7").json()}=={"TR7"}


def test_binning():
    from app.explore import bins
    data=[{"longitude":-125+(i%100)*.5,"latitude":43+(i//100%50)*.3} for i in range(50000)]
    buckets=bins(data,9)
    assert len(buckets)<=320
    assert sum(b["weight"] for b in buckets)==50000


def test_financials_not_page_bound(api):
    stats=api.get("/explore?page=1&financial=true").json()["finance"]["CAD"]
    assert stats["count"]==2 and float(stats["latest"])==645000000
    assert stats["other_scope"]==4
    assert float(api.get("/explore?region=Quebec&financial=true").json()["finance"]["CAD"]["latest"])==500000000
    early = api.get("/explore?as_of=2024-01-01&financial=true").json()["finance"]["CAD"]
    assert early["other_scope"] == 2 and early["latest"] is None


def test_reviewed_locations(api):
    front = api.get("/projects/TOR1").json()
    king = api.get("/projects/TOR2").json()
    assert api.get("/projects/CAL-3").json()["city"] == "Rocky View County"
    assert front["longitude"] != king["longitude"]
    assert front["street"] == "151 Front Street West"
    assert king["city"] == "Toronto" and -79.42 < king["longitude"] < -79.40
    assert api.get("/projects/TR6").json()["city"] == "Brampton"
    for route in ("/projects", "/explore"):
        matches = api.get(route, params={"bbox": "-79.385,43.644,-79.383,43.646"}).json()
        assert {r["id"] for r in matches["items"]} == {"TOR1", "TR1", "EST-TOR-1"}
        assert api.get(route, params={"q": "905 King"}).json()["total"] == 2


def test_canadian_expansion(api):
    rows = api.get("/explore?country=CA").json()["items"]
    assert len({p["region"] for p in rows}) == 8
    assert all(-141 < p["longitude"] < -52 and 41 < p["latitude"] < 84 for p in rows)
    assert api.get("/projects/META-STU?as_of=2026-07-07").status_code == 404
    meta = api.get("/projects/META-STU?as_of=2026-07-08").json()
    assert meta["city"] == "Sturgeon County"
    assert meta["investments"][0]["scope"] == "Project lower bound (strict)"
    assert float(meta["history"][0]["mw"]) == 1000
    assert api.get("/projects/BELL-TRU?as_of=2025-12-31").json()["last_reported_status"] == "Announced"
    tru = api.get("/projects/BELL-TRU").json()
    assert tru["last_reported_status"] == "Under construction"
    assert tru["estimates"][0]["estimate"] == "2027" and tru["shift"] is None
    assert api.get("/explore?company=eStruxture").json()["total"] == 16
    history = api.get("/projects/IBM-BAR").json()["history"]
    fit = next(r for r in history if r["event_date"] == "2016-09-29")
    assert fit["known_by"] == "2016-10-11"
    assert {"name":"Claybar Group Limited","role":"Fit-out contractor"} in fit["companies"]


def test_vancouver_sites_and_historical_scope(api):
    m3 = api.get("/projects/TEL-M3").json()
    georgia = api.get("/projects/TEL-WG").json()
    assert m3["longitude"] != georgia["longitude"]
    assert m3["street"] == "111 East 5th Avenue"
    assert georgia["street"] == "150 West Georgia Street"
    early = api.get("/projects/TEL-WG?as_of=2026-02-10").json()
    assert early["last_reported_status"] == "Proposed"
    assert early["history"][0]["basis"] == "Utility supply"
    assert georgia["last_reported_status"] == "Announced"
    assert not georgia["investments"]


def test_us_country_scope(api):
    for endpoint in ("/projects", "/explore"):
        assert api.get(endpoint, params={"country":"US"}).json()["total"] == 191
        assert api.get(endpoint, params={"country":"CA"}).json()["total"] == 82
        assert api.get(endpoint, params={"country":"US","region":"Ontario"}).json()["total"] == 0
        assert api.get(endpoint, params={"q":"USA"}).json()["total"] == 191
    both = api.get("/explore?financial=true").json()
    assert len(both["markers"]) == both["total"] == 273
    assert set(both["finance"]) == {"CAD","USD"}
    assert float(both["finance"]["USD"]["latest"]) == 7057000000
    us = api.get("/explore?country=US&financial=true").json()
    assert len(us["regions"]) == 37 and "Ontario" not in us["regions"]
    assert set(us["finance"]) == {"USD"}
    assert all(p["country"] == "US" and -125 < p["longitude"] < -66
               and 24 < p["latitude"] < 50 for p in us["markers"])
    assert api.get("/projects/US-NY6").json()["region"] == "New Jersey"
    assert api.get("/projects/US-LANCASTER?as_of=2025-07-14").status_code == 404
    assert api.get("/projects/US-LANCASTER?as_of=2025-07-15").json()["country"] == "US"


def test_us_colocation_evidence(api):
    us = api.get("/explore?country=US").json()
    second = api.get("/explore?country=US&page=1").json()
    assert len(second["items"]) == 91
    assert {p["id"] for p in us["items"] + second["items"]} == {p["id"] for p in us["markers"]}
    assert api.get("/projects/US-COLOGIX-DSM2").json()["city"] == "Cedar Falls"
    assert api.get("/projects/US-COLOGIX-MIN5").json()["history"][0]["mw"] is None
    assert float(api.get("/projects/US-FLEXENTIAL-SALT-LAKE-CITY-FAIR-PARK").json()["history"][0]["mw"]) == 0.49
    assert api.get("/projects/US-CORESITE-NY3?as_of=2025-09-24").status_code == 404
    assert api.get("/projects/US-CORESITE-NY3?as_of=2025-09-25").status_code == 200
    temple = api.get("/projects/US-META-TX-TEMPLE").json()
    assert any(float(e["mw"] or 0) == 152 for e in temple["history"])

def test_search_fallback_and_combined_filters(api):
    def explore(**params):
        return api.get("/explore",params=params).json()
    typo=explore(q="Equniix")
    assert typo["approximate"] and typo["total"]==explore(q="Equinix")["total"]
    assert not explore(q="TOR4")["approximate"]
    assert explore(q="Montréal")["total"]==explore(q="Montreal")["total"]
    multi=explore(region="Ontario|Alberta",company="Equinix|Cologix")
    assert {p["region"] for p in multi["items"]}=={"Ontario","Alberta"}
    assert explore(min_mw=0.49,max_mw=0.49)["total"]>=1
    assert explore(min_cost=1e9,max_cost=1e9,currency="USD")["total"]>=1
    assert explore(since="2026-12-21",as_of="2026-12-20")["total"]==0
    assert len(explore(research_page=0))==273


def test_grid_transition_and_geographic_index():
    from app.explore import bins
    from app.search import Catalogue
    rows=[dict(id=str(i),longitude=-120+i/10,latitude=45,region="A",last_reported_status="Unknown")
          for i in range(321)]
    indexed=Catalogue([(row,"") for row in reversed(rows)],[])
    assert [r["id"] for r,_ in indexed.window(-119.9,-119.7)]==["3","2","1"]
    for size in (319,320,321):
        cells=bins(rows[:size],18)
        assert len(cells)<=320
        assert sum(c["weight"] for c in cells)==size
        assert all(c["extent"][0]<=c["longitude"]<=c["extent"][2] for c in cells)
    assert "weight" not in rows[0]

