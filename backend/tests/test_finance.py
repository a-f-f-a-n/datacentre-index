from datetime import date
import sqlalchemy as sa
from sqlalchemy.orm import Session
from app import current as s
from app.finance import financials, summarize


def test_conflicts_scopes_and_revisions():
    projects=[dict(id=code,region="Ontario",last_reported_status="Announced") for code in "ABCDE"]

    def row(project, amount, day=1, currency="CAD", scope="Project"):
        return dict(project=project,amount=amount,known_by=f"2025-01-{day:02d}",currency=currency,scope=scope)

    totals=summarize(projects,[
        row("A",10),row("A",10),row("A",12,2),row("B",20),
        row("C",500,scope="Campus"),row("D",40),row("D",41),row("E",30,currency="USD"),
        row("X",1200)])
    cad=totals["CAD"]
    assert (cad["first"],cad["latest"],cad["change"],cad["median"])==(30,32,2,16)
    assert cad["conflicts"]==["D"] and cad["revised"]==1
    assert cad["count"]==2 and cad["matched"]==5 and cad["other_scope"]==1
    assert totals["USD"]["latest"]==30
    assert cad["groups"]["Province"]["Ontario"]["count"]==2


def test_financials_empty_and_subset():
    assert financials(None, [], date(2026, 12, 20)) == {}

    engine = sa.create_engine("sqlite:///:memory:")
    s.metadata.create_all(engine)
    with engine.begin() as conn:
        conn.execute(s.countries.insert().values(id="CA", name="Canada"))
        conn.execute(s.regions.insert().values(id="Ontario", country="CA", name="Ontario"))
        conn.execute(s.locations.insert().values(id="Toronto", region="Ontario", metro="Toronto", accuracy="Metro"))
        conn.execute(s.projects.insert(), [
            {"id": "P1", "name": "One", "location": "Toronto"},
            {"id": "P2", "name": "Two", "location": "Toronto"},
        ])
        conn.execute(s.sources.insert().values(
            id="s1", publisher="Pub", title="Title", url="https://example.invalid/s1",
            published=date(2025, 1, 1), retrieved=date(2025, 1, 2), kind="Press release",
        ))
        conn.execute(s.claims.insert(), [
            {"id": "c1", "project": "P1", "summary": "First", "verification": "Confirmed"},
            {"id": "c2", "project": "P2", "summary": "Second", "verification": "Confirmed"},
        ])
        conn.execute(s.links.insert(), [
            {"id": "l1", "claim": "c1", "source": "s1"},
            {"id": "l2", "claim": "c2", "source": "s1"},
        ])
        conn.execute(s.investments.insert(), [
            {"id": "i1", "claim": "c1", "amount": 100, "currency": "CAD", "scope": "Project"},
            {"id": "i2", "claim": "c2", "amount": 250, "currency": "CAD", "scope": "Project"},
        ])

    rows = [
        {"id": "P1", "region": "Ontario", "last_reported_status": "Announced"},
        {"id": "P2", "region": "Ontario", "last_reported_status": "Announced"},
    ]
    with Session(engine) as db:
        subset = financials(db, rows[:1], date(2025, 12, 31))
        assert subset["CAD"]["count"] == 1
        assert subset["CAD"]["latest"] == 100
        assert financials(db, rows, date(2025, 12, 31))["CAD"]["latest"] == 350

