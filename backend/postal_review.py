"""Rebuild reviewed reference points using the 2025 Census ZCTA Gazetteer."""
import csv
import io
import json
import math
import re
import sys
import zipfile
from pathlib import Path

folder = Path(__file__).parent / "app"


def load(name):
    return json.loads((folder / name).read_text(encoding="utf8"))


def generate(path):
    with zipfile.ZipFile(path) as archive:
        rows = csv.DictReader(io.StringIO(archive.read(archive.namelist()[0]).decode()), delimiter="|")
        postal = {r["GEOID"]:r for r in rows}
    locations = {}
    for file in ("us.json", "us_colocation.json", "us_operators.json"):
        data = load(file)
        locations.update(data["locations"])
    result = {}
    for code, project in data["projects"].items():
        entry = project["entries"][0]
        match = re.search(r" at (\d.+?, [A-Z]{2} (\d{5}))\b",entry["summary"])
        if not match or match[2] not in postal or "location" not in project:
            continue
        point = postal[match[2]]
        lat,lon = float(point["INTPTLAT"]),float(point["INTPTLONG"])
        site = locations[project["location"]]
        distance = 111 * math.hypot(lat-site["latitude"],(lon-site["longitude"])*math.cos(math.radians(lat)))
        if distance > 25 or site["accuracy"] != "City":
            continue
        result[code] = dict(latitude=lat,longitude=lon,accuracy="ZIP area reference",
                            city=site["city"],reported_address=match[1],
                            location_source=data["sources"][entry["source"]]["url"])
    return result


if __name__ == "__main__":
    output=generate(sys.argv[1])
    print(len(output),"references")
    (folder/"postal.json").write_text(json.dumps(output,indent=2,ensure_ascii=False)+"\n",encoding="utf8")
