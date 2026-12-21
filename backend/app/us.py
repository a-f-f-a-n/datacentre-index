"""U.S. operator and project records with Census reference geography."""
import json
from pathlib import Path

from app import current as s
from app.canada import add_records


def extend(add):
    data = json.loads(Path(__file__).with_suffix(".json").read_text(encoding="utf8"))
    add(s.countries, "US", name="United States")
    for state in sorted({loc["state"] for loc in data["locations"].values()}):
        add(s.regions, state, country="US", name=state)
    for key, loc in data["locations"].items():
        add(s.locations, key, region=loc["state"], city=loc["city"], metro=loc["city"],
            accuracy=loc["accuracy"], latitude=loc["latitude"], longitude=loc["longitude"])
    add_records(add, data, "USD")

