"""Reviewed public locations, independent of historical status and capacity evidence."""
import json
from app import mexico
from app.canada import catalogue
from pathlib import Path

folder = Path(__file__).parent
coordinates = json.loads((folder / "coordinates.json").read_text(encoding="utf8"))
# Provincial project geometry is approximate and is not an address geocode.
areas = {
    "CAL-3": dict(
        city="Rocky View County", longitude=-113.91468, latitude=51.21042,
        accuracy="Project area",
        location_source="https://majorprojects.alberta.ca/details/eStruxture-CAL-3-Data-Centre/11416",
    )
}
areas.update({code: row["area"] for code, row in catalogue["projects"].items() if "area" in row})
for code, (street, city, region, source) in json.loads(
    (folder / "addresses.json").read_text(encoding="utf8")
).items():
    lon, lat, accuracy = coordinates[f"{street} {city} {region}"]
    areas[code] = dict(street=street, city=city, location_source=source,
                       longitude=lon, latitude=lat, accuracy=accuracy)


areas.update(json.loads((folder / "postal.json").read_text(encoding="utf8")))
areas["CA-IREN-CANAL-FLATS"] = dict(
    city="Canal Flats", latitude=50.160278, longitude=-115.808889,
    accuracy="Village reference",
    location_source="https://geonames.nrcan.gc.ca/search-place-names/unique?id=JBZXG",
)


# Address-range geocodes are approximate. Preserve the source's street text.
for filename in ("reviewed_locations.json", "locations37.json", "ai_locations.json"):
    areas.update(json.loads((folder / filename).read_text(encoding="utf8")))


areas.update(mexico.addresses())


def locate(row):
    return {**row, **areas.get(row["id"], {})}
