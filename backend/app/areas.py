"""Reviewed public locations, independent of historical status and capacity evidence."""
import json
from pathlib import Path

folder = Path(__file__).parent
coordinates = json.loads((folder / "coordinates.json").read_text(encoding="utf8"))
areas = {}
for code, (street, city, region, source) in json.loads(
    (folder / "addresses.json").read_text(encoding="utf8")
).items():
    lon, lat, accuracy = coordinates[f"{street} {city} {region}"]
    areas[code] = dict(street=street, city=city, location_source=source,
                       longitude=lon, latitude=lat, accuracy=accuracy)


def locate(row):
    return {**row, **areas.get(row["id"], {})}
