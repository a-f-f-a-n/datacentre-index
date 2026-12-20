from app.finance import summarize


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
