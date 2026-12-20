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
    assert api.get("/projects").json()["total"] == 41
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
    for project in api.get("/projects?limit=100").json()["items"]:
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
    assert not any(e["role"] == "Owner" for e in early)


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
    assert api.get("/projects?bbox=-124,49,-123,50").json()["total"] == 6
    assert api.get("/projects?bbox=1,2").status_code == 422


def test_reports(api):
    reports = api.get("/reports?as_of=2025-02-27").json()
    assert {r["project"] for r in reports if r["amount"]} == {"QC24", "OVH-CAM"}
    assert not any(r["id"] == "CAL-3-caltenant" for r in reports)
    assert api.get("/projects/QC24").json()["history"][0]["basis"] == "IT load"
