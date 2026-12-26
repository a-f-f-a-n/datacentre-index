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
    assert api.get("/projects").json()["total"] == 720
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
    for project in api.get("/explore?research_page=0").json():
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
    assert api.get("/projects/VAN5?as_of=2026-12-20").json()["last_reported_status"] == "Unknown"


def test_viewport(api):
    assert api.get("/projects?bbox=-124,49,-123,50").json()["total"] == 10
    assert api.get("/projects?bbox=1,2").status_code == 422


def test_reports(api):
    reports = api.get("/reports?as_of=2025-02-27").json()
    assert {r["project"] for r in reports if r["scope"] == "Project"} == {"QC24", "OVH-CAM", "US-INFOMART", "MX-MTP-SFE"}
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
    assert api.get("/projects").json()["total"]==720


def test_explorer_scope(api):
    assert api.get("/explore?country=CA").json()["total"]==92
    assert api.get("/explore?q=EllisDon").json()["total"]==6
    assert api.get("/explore?q=EllisDon&as_of=2022-01-01").json()["total"]==0
    assert api.get("/explore?region=Ontario&company=EllisDon").json()["total"]==3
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
    assert stats["other_scope"]==7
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
        assert {r["id"] for r in matches["items"]} == {"TOR1", "TR1", "EST-TOR-1", "CA-DLR-YYZ12"}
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
        assert api.get(endpoint, params={"country":"US"}).json()["total"] == 581
        assert api.get(endpoint, params={"country":"CA"}).json()["total"] == 92
        assert api.get(endpoint, params={"country":"US","region":"Ontario"}).json()["total"] == 0
        assert api.get(endpoint, params={"q":"USA"}).json()["total"] == 581
    both = api.get("/explore?financial=true").json()
    assert both["total"] == 720
    assert len(both["markers"]) <= 320
    assert sum(m.get("weight", 1) for m in both["markers"]) == both["total"]
    assert set(both["finance"]) == {"CAD","USD","MXN"}
    assert float(both["finance"]["USD"]["latest"]) == 27377000000
    us = api.get("/explore?country=US&financial=true").json()
    assert len(us["regions"]) == 42 and "Ontario" not in us["regions"]
    for st in ("Connecticut", "Kansas", "Maryland", "North Dakota", "South Dakota"):
        assert st in us["regions"]
    assert set(us["finance"]) == {"USD"}
    assert all(p["country"] == "US" and -125 < p["longitude"] < -66
               and 24 < p["latitude"] < 50 for p in us["markers"])
    assert api.get("/projects/US-NY6").json()["region"] == "New Jersey"
    assert api.get("/projects/US-LANCASTER?as_of=2025-07-14").status_code == 404
    assert api.get("/projects/US-LANCASTER?as_of=2025-07-15").json()["country"] == "US"


def test_us_colocation_evidence(api):
    us = api.get("/explore?country=US").json()
    second = api.get("/explore?country=US&page=1").json()
    assert us["total"] == 581 and len(second["items"]) == 100
    assert sum(m.get("weight", 1) for m in us["markers"]) == us["total"]
    assert len(api.get("/explore?country=US&research_page=0").json()) == 581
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
    assert len(explore(research_page=0))==720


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


def test_health(api):
    res = api.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_submission_source_and_company_edge_cases(api, monkeypatch):
    from app import current as s
    from app.db import engine

    monkeypatch.setenv("ADMIN_TOKEN", "test-only")
    headers = {"Authorization": "Bearer test-only"}
    with engine.begin() as db:
        db.execute(s.companies.insert().values(id="co-test-fixture", name="Test Reusable Corp"))

    base = {
        "project": "TR2",
        "title": "Shared test source",
        "url": "https://example.invalid/shared-source",
        "publisher": "Fixture",
        "published": "2024-03-01",
        "summary": "First claim citing shared source",
        "kind": "Note",
    }
    first = api.post("/admin/submissions", json=base, headers=headers)
    assert first.status_code == 201

    second = api.post(
        "/admin/submissions",
        json={**base, "summary": "Second claim citing same source", "company": "Test Reusable Corp", "role": "Consultant"},
        headers=headers,
    )
    assert second.status_code == 201
    with engine.connect() as db:
        company_id = db.scalar(sa.select(s.partners.c.company).where(s.partners.c.claim == second.json()["id"]))
    assert company_id == "co-test-fixture"

    conflict = api.post(
        "/admin/submissions",
        json={**base, "summary": "Conflicting date claim", "published": "2024-03-02"},
        headers=headers,
    )
    assert conflict.status_code == 409

    undated = api.post(
        "/admin/submissions",
        json={
            **base,
            "url": "https://www.ellisdon.com/project/equinix-data-center-upgrade",
            "summary": "Claim citing undated portfolio source",
        },
        headers=headers,
    )
    assert undated.status_code == 409


def test_impossible_bounds_and_empty_ids(api):
    for params in (
        {"min_mw": 50, "max_mw": 10},
        {"min_cost": 100, "max_cost": 10},
        {"since": "2026-12-21", "as_of": "2026-12-20"},
    ):
        body = api.get("/explore", params=params).json()
        assert body["total"] == 0
        assert body["items"] == []
        assert body["markers"] == []
        assert api.get("/explore", params={**params, "research_page": 0}).json() == []

    assert api.get("/relationships?ids=").json() == []
    assert api.get("/reports?ids=").json() == []


def test_north_american_expansion(api):
    # New U.S. states return expected developments
    assert api.get("/explore?region=Connecticut").json()["total"] == 1
    assert api.get("/explore?region=Kansas").json()["total"] == 3
    assert api.get("/explore?region=Maryland").json()["total"] == 4
    assert api.get("/explore?region=North Dakota").json()["total"] == 2
    assert api.get("/explore?region=South Dakota").json()["total"] == 2

    # Dated hyperscale timeline gating
    assert api.get("/projects/US-APLD-HARWOOD?as_of=2025-08-17").status_code == 404
    pf2_early = api.get("/projects/US-APLD-HARWOOD?as_of=2025-08-18").json()
    assert pf2_early["last_reported_status"] == "Announced"
    assert float(pf2_early["history"][0]["mw"]) == 280
    assert pf2_early["investments"][0]["scope"] == "Project"
    assert float(pf2_early["investments"][0]["amount"]) == 3000000000
    assert api.get("/projects/US-APLD-HARWOOD").json()["last_reported_status"] == "Operational"

    wheatfield = api.get("/projects/US-AWS-WHEATFIELD").json()
    assert float(wheatfield["investments"][0]["amount"]) == 7000000000
    assert {c["name"] for c in wheatfield["history"][0]["companies"]} == {
        "Amazon Web Services", "Ryan Companies", "NIPSCO",
    }
    richmond = api.get("/projects/US-AWS-RICHMOND-NC").json()
    assert float(richmond["investments"][0]["amount"]) == 10000000000
    assert richmond["last_reported_status"] == "Under construction"

    # Major operator coverage
    assert api.get("/explore?company=Digital Realty").json()["total"] == 79
    assert api.get("/explore?company=QTS Data Centers").json()["total"] == 43
    assert api.get("/explore?company=TierPoint").json()["total"] == 38
    assert api.get("/explore?company=DataBank").json()["total"] == 72
    assert api.get("/explore?company=H5 Data Centers").json()["total"] == 32
    assert api.get("/explore?company=Aligned Data Centers").json()["total"] == 25
    assert api.get("/explore?company=IREN").json()["total"] == 5

    # Canadian additions and non-Project financial scopes
    assert any(float(h["mw"] or 0) == 56
               for h in api.get("/projects/CA-STACK-TOR01").json()["history"])
    cam = api.get("/projects/CA-RELATED-CAMBRIDGE").json()
    assert float(cam["history"][0]["mw"]) == 54
    assert cam["investments"][0]["scope"] == "Construction loan"
    mtl8 = api.get("/projects/MTL8").json()
    assert any(h["status"] == "Operational" and float(h["mw"] or 0) == 21 for h in mtl8["history"])
    assert any(i["scope"] == "Senior debt financing" and float(i["amount"]) == 240000000 for i in mtl8["investments"])
    assert api.get("/projects/MTL8?as_of=2023-10-12").status_code == 404
    assert api.get("/projects/MTL8?as_of=2026-03-04").json()["last_reported_status"] == "Unknown"
    assert mtl8["last_reported_status"] == "Operational"
    assert api.get("/projects/MTL8?as_of=2026-03-05").json()["last_reported_status"] == "Operational"


def test_cross_page_discovery(api):
    first=api.get("/explore").json()
    last=api.get("/explore?page=6").json()
    assert first["suggestions"] == last["suggestions"]
    assert {r["name"] for r in last["items"]} <= set(first["suggestions"])
    assert "eStruxture VAN-3" not in {r["name"] for r in first["items"]}
    related=api.get("/projects/EST-VAN-3").json()["related"]
    assert {"VA1","EST-VAN-2"} <= {r["id"] for r in related}
    assert all(r["id"]!="EST-VAN-3" for r in related)
    early=api.get("/projects/TOR4?as_of=2022-02-23").json()
    assert "EST-TOR-4" not in {r["id"] for r in early["related"]}


def test_coincident_markers_preserve_member_ids():
    from app.explore import bins
    projects=[dict(id=str(i), name=str(i), metro="Test", longitude=-90+i%3, latitude=40)
              for i in range(662)]
    markers=bins(projects,4)
    assert len(markers)==3
    assert {r["id"] for m in markers for r in m["members"]}=={p["id"] for p in projects}


def test_operator_status_dates(api):
    for code in ["US-CORESITE-CH1","CA-IREN-CANAL-FLATS","US-GOOGLE-NE-LINCOLN","US-META-ID-KUNA"]:
        p=api.get("/projects/"+code).json()
        assert p["last_reported_status"]=="Operational"
        assert any(e["kind"]=="Operating status confirmation" for e in p["history"])
    assert api.get("/projects/US-GOOGLE-NE-LINCOLN?as_of=2026-12-20").json()["last_reported_status"]=="Unknown"
    assert api.get("/projects/US-META-ID-KUNA?as_of=2022-02-15").status_code==404
    assert api.get("/projects/US-META-ID-KUNA?as_of=2026-09-02").json()["last_reported_status"]=="Unknown"
    assert api.get("/projects/US-META-ID-KUNA?as_of=2026-09-03").json()["last_reported_status"]=="Operational"


def test_area_references(api):
    from app.areas import areas
    from app.merging import fingerprint
    assert areas["CA-IREN-CANAL-FLATS"]["city"] == "Canal Flats"
    assert areas["US-DLR-ACC4"]["accuracy"] == "County address point"
    assert areas["US-EQX-SV8"]["city"] == "Palo Alto"
    assert areas["US-ALN-ATL-01"]["accuracy"] == "Operator map point"
    assert areas["US-DLR-ACC7"]["accuracy"] == "County address point"
    assert all(-180 <= a["longitude"] <= 180 and -90 <= a["latitude"] <= 90 for a in areas.values())
    assert api.get("/explore?q=44480%20Hastings").json()["total"] >= 1
    assert fingerprint("Data Centre Inc", "company") == fingerprint("Data Center", "company")


@pytest.mark.parametrize("size",[662,3500])
def test_cluster_status_totals(size):
    from app.explore import bins
    rows = [dict(name="Test", metro="City", id=str(i), longitude=-123+i/100,
                 latitude=46, last_reported_status="Operational" if i%2 else "Unknown")
            for i in range(size)]
    pins = bins(rows, 15)
    assert len(pins)<=320
    assert all(sum(p["status_counts"].values()) == p["weight"] for p in pins)
    assert sum(p["status_counts"]["Operational"] for p in pins)==size//2


def test_facility_review_provenance(api):
    lookup = lambda code: api.get("/projects/" + code).json()
    assert lookup("US-GOOGLE-AZ-MESA")["last_reported_status"] == "Completed"
    assert lookup("US-GOOGLE-AZ-MESA")["accuracy"] == "Municipal permit point"
    assert lookup("US-GOOGLE-OH-LANCASTER")["last_reported_status"] == "Operational"
    assert lookup("US-DBK-IAD6")["last_reported_status"] == "In development"
    assert lookup("US-DBK-IAD5")["last_reported_status"] != "Operational"
    assert lookup("VAN5")["last_reported_status"] == "Likely operational"
    rows = api.get("/explore?research_page=0").json()
    assert next(r for r in rows if r["id"] == "MTL8")["last_reported_status"] == "Operational"
    assert any(e["verification"] == "Corroborated" and e["status"] == "Likely operational"
               for e in lookup("US-EQX-DC1")["history"])
    assert api.get("/explore?company=DAWCO&as_of=2023-10-12").json()["total"] == 0
    assert api.get("/explore?company=DAWCO&as_of=2023-10-13").json()["total"] == 1
    for code in ("CA-DLR-YYZ10", "CA-DLR-YYZ12"):
        assert lookup(code)["last_reported_status"] == "Likely operational"
    assert lookup("CA-DLR-TOR1")["last_reported_status"] == "Operational"


def test_facility_follow_up(api):
    def project(code):
        return api.get("/projects/" + code).json()

    assert project("US-DBK-IAD4")["last_reported_status"] == "In development"
    assert project("US-EQX-DC1")["last_reported_status"] == "Operational"
    assert project("US-DLR-DFW25")["last_reported_status"] == "Likely operational"
    assert project("US-H5-NASHVILLE")["last_reported_status"] == "Unknown"
    assert project("US-QTS-MIAMI")["street"].startswith("11234 NW")
    assert project("CA-STACK-CAL")["accuracy"] == "Street reference"
    assert project("CA-STACK-TOR01")["street"] == "3650 Danforth Avenue"
    assert project("US-FLEXENTIAL-PORTLAND-HILLSBORO-4")["accuracy"] == "Directory estimate"
    assert project("US-DLR-IAD36")["accuracy"] == "County address point"
    assert api.get("/explore?company=Titan Electric").json()["total"] == 1
    assert project("US-H5-SILICON-VALLEY")["last_reported_status"] == "Likely operational"
    front_street = [project(k) for k in ("TR1", "TOR1", "EST-TOR-1", "CA-DLR-YYZ12")]
    assert len({(p["latitude"], p["longitude"]) for p in front_street}) == 1


def test_facility_uses_and_shared_campuses(api):
    def find(**params):
        return api.get("/explore", params=params).json()["items"]

    assert len(find(company="xAI")) == 6
    assert not find(company="xAI", as_of="2024-10-27")
    assert {p["id"] for p in find(company="xAI", use="AI inference")} == {"US-XAI-SPAM"}
    assert not find(company="xAI", use="AI inference", as_of="2026-11-01")
    for use in ("AI training", "AI inference", "HPC", "Enterprise", "Colocation", "Hyperscale cloud"):
        assert find(use=use)
        assert all(use in p["uses"] for p in find(use=use))
    assert [p["id"] for p in find(company="CoreWeave|Applied Digital", q="Ellendale")] == ["US-APLD-ELLENDALE"]
    saline = api.get("/projects/US-STARGATE-SALINE").json()
    roles = {(c["role"], c["name"]) for e in saline["history"] for c in e["companies"]}
    assert {("Tenant", "Oracle"), ("Owner", "RD Michigan Property Owner I LLC"), ("Customer", "OpenAI")} <= roles
    assert "AI inference" in api.get("/projects/US-ABILENE").json()["uses"]
    assert not find(company="CoreWeave", q="Kenilworth", as_of="2025-08-03")
    assert len(find(company="CoreWeave", q="Kenilworth")) == 1
    assert "Colocation" in api.get("/projects/TR1").json()["uses"]
    assert "AI training" in api.get("/projects/US-META-LA-RICHLAND-PARISH").json()["uses"]
    assert len(find(use="AI training", q="Hyperion")) == 1
    assert not find(use="AI training", q="Hyperion", as_of="2024-01-01")


def test_frontier_packages_do_not_imply_a_campus_delay(api):
    path = "/projects/US-VANTAGE-TX-SHACKELFORD-COUNTY?as_of="
    profile = api.get(path + "2026-12-22").json()
    packages = [e for e in profile["estimates"] if e["package"]]
    assert {e["estimate"] for e in packages} == {"2027-08", "2027-04", "2027-05", "2028-04"}
    assert all("building" in e["summary"] for e in packages)
    assert profile["revision_count"] == 0
    assert profile["shift"] is None
    early = api.get(path + "2026-06-28").json()
    assert not any(e["package"] for e in early["estimates"])


def test_qscale_building_budget_stays_in_cad(api):
    profile = api.get("/projects/QS-Q01?as_of=2026-12-22").json()
    budget = next(i for i in profile["investments"] if i["scope"] == "Building B construction")
    assert budget["currency"] == "CAD"
    assert float(budget["amount"]) == 700_000_000


def test_mexico(api):
    for endpoint in ("/projects", "/explore"):
        for params in ({"q": "México"}, {"q": "Mexico"}, {"country": "MX"}):
            assert api.get(endpoint, params=params).json()["total"] == 47
        assert api.get(endpoint, params={"q":"queretaro"}).json()["total"] > 10
        assert api.get(endpoint, params={"q":"cdmx","country":"MX"}).json()["total"] >= 8
    assert api.get("/explore?country=MX&company=GAYA").json()["total"] == 4
    result = api.get("/explore?financial=true&country=MX").json()
    assert float(result["finance"]["MXN"]["latest"]) == 300000000
    assert float(result["finance"]["USD"]["latest"]) == 320000000
    assert all(-119 < m["longitude"] < -86 and 14 < m["latitude"] < 33 for m in result["markers"])
    assert api.get("/explore?country=MX&as_of=2026-12-20").json()["total"] == 35
    assert api.get("/explore?country=MX&currency=MXN&min_cost=1").json()["total"] == 1


def test_mexico_review(api):
    rows = api.get("/projects?country=MX&limit=100").json()["items"]
    by_id = {r["id"]: r for r in rows}
    assert sum(r["accuracy"] == "Operator map point" for r in rows) == 19
    assert sum(r["accuracy"] == "Directory map point" for r in rows) == 14
    assert by_id["MX-EQ-MX1"]["longitude"] != by_id["MX-EQ-MX2"]["longitude"]
    assert by_id["MX-ASC-2"]["accuracy"] == "Campus reference"
    assert by_id["MX-KIO-MEX8"]["accuracy"] == "Campus reference"
    assert by_id["MX-ASC-2"]["point_source"].startswith("https://mapcarta.com/")
    assert by_id["MX-TRI-MTY"]["city"] == "Apodaca"
    assert "street" not in by_id["MX-INFOTEC-AGU"]
    assert by_id["MX-UNAM-II"]["last_reported_status"] == "Operational"
    assert by_id["MX-TELXIUS-CUN"]["last_reported_status"] == "Operational"
    assert by_id["MX-SANTANDER-QRO"]["last_reported_status"] == "Operational"
    assert by_id["MX-INFOTEC-CDMX"]["last_reported_status"] == "Operational"
    for code in ("CUASAR-DGO", "SANTANDER-QRO", "MS-CJS", "C3NTRO-AGU"):
        assert by_id["MX-" + code]["accuracy"] == "City reference"
        assert "street" not in by_id["MX-" + code]
    assert by_id["MX-MS-QRO"]["accuracy"] == "Locality reference"
    assert api.get("/explore?company=TYPSA&country=MX").json()["total"] == 1
    assert api.get("/explore?company=Lebanc&country=MX").json()["total"] == 1
    assert api.get("/projects/MX-SANTANDER-QRO?as_of=2012-03-01").json()["last_reported_status"] == "Under construction"
    assert by_id["MX-HD-SAN"]["last_reported_status"] == "Announced"
    assert api.get("/explore?country=MX&company=KD%20Technologies").json()["total"] == 2
    assert api.get("/explore?country=MX&q=Nextengo").json()["total"] == 1
    box = api.get("/explore?country=MX&bbox=-100.2793,20.5574,-100.2784,20.5581").json()
    assert [p["id"] for p in box["items"]] == ["MX-EQ-MX1"]
    for day, expected in [("2026-12-24", {21}), ("2026-12-25", {21, 25})]:
        reports = api.get("/reports?ids=MX-ASC-1&as_of=" + day).json()
        assert {float(r["mw"]) for r in reports if r["mw"]} == expected


def test_cross_border_followup(api):
    def project(code):
        return api.get(f"/projects/{code}?as_of=2026-12-25").json()

    assert project("US-AWS-MADISON")["last_reported_status"] == "Partially operational"
    for company, code in [("Construction Dinamo", "QS-Q01"), ("CDM Smith", "US-AWS-MADISON"),
                          ("Havenz Smart Communities", "BLINDMAN"), ("CEBSA", "MX-KIO-MEX5")]:
        result = api.get("/explore", params={"company": company, "as_of": "2026-12-25"}).json()
        assert code in {r["id"] for r in result["items"]}
    reports = api.get("/reports?ids=MX-KIO-MEX1&as_of=2026-12-25").json()
    assert {float(r["mw"]) for r in reports if r["mw"]} == {3.2}
    for code in ("MX-TRI-QRO", "MX-TRI-MTY", "MX-BBVA-LAGO"):
        reports = api.get("/reports", params={"ids": code, "as_of": "2026-12-25"}).json()
        assert not any(r["mw"] for r in reports)
