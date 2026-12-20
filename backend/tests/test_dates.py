from app.revisions import shift

def test_precision():
    assert shift("2025-Q4", "2027-Q1") == {"value": 5, "unit": "quarters"}
    assert shift("2025", "2026-Q2") is None
    assert shift("2025-10", "2025-09")["value"] == -1
    assert shift("2024-02-28", "2024-03-01")["value"] == 2
