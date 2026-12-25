"""Mexican facility records and location precision."""
from datetime import date
import json
from pathlib import Path

from app import current as s
from app.canada import add_records
from app.search import fold

catalogue = json.loads(Path(__file__).with_suffix(".json").read_text(encoding="utf8"))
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
    add_records(add, catalogue, "USD", date(2026, 12, 25))


def addresses():
    for key, site in projects.items():
        if "address" not in site:
            continue
        place = locations[site["location"]]
        address = dict(site["address"])
        url = catalogue["sources"][address.pop("source")]["url"]
        if "latitude" not in address:
            address["reported_address"] = address.pop("street")
        yield key, {**{k: place[k] for k in ("city", "latitude", "longitude", "accuracy")},
                    **address, "location_source": url}
