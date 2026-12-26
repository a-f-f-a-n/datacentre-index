"""Mexican facility records and location precision."""
from datetime import date
import json
from pathlib import Path

from app import current as s
from app.canada import add_records
from app.search import fold

catalogue = json.loads(Path(__file__).with_suffix(".json").read_text(encoding="utf8"))
reviews = [json.loads(Path(__file__).with_name(name).read_text(encoding="utf8"))
           for name in ("mexico_review.json", "mexico_followup.json", "north_america45.json")]
reviewed_areas = {code: area for review in reviews for code, area in review["areas"].items()}
locations = catalogue["locations"]
projects = catalogue["projects"]
names = {}
for key, site in projects.items():
    place = locations[site["location"]]
    alias = "CDMX" if place["state"] == "Ciudad de México" else ""
    names[key] = fold(" ".join([site["name"], place["state"], place["city"], place["metro"], alias]))


def extend(add):
    add(s.countries, "MX", name="Mexico")
    for state in sorted({place["state"] for place in locations.values()}):
        add(s.regions, state, country="MX", name=state)
    for key, place in locations.items():
        fields = dict(place)
        add(s.locations, key, region=fields.pop("state"), **fields)
    for data in (catalogue, *reviews):
        add_records(add, data, "USD", date(2026, 12, 25))


def addresses():
    for key, site in projects.items():
        place = locations[site["location"]]
        base = {k: place[k] for k in ("city", "latitude", "longitude", "accuracy")}
        if key in reviewed_areas:
            yield key, {**base, **reviewed_areas[key]}
        elif "address" in site:
            address = dict(site["address"])
            address["location_source"] = catalogue["sources"][address.pop("source")]["url"]
            if "latitude" not in address:
                address["reported_address"] = address.pop("street")
            yield key, {**base, **address}
