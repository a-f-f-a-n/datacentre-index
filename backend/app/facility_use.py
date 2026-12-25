"""Service models and intended workloads, independent of operating status."""
from collections import defaultdict
import json
from pathlib import Path

import sqlalchemy as sa

from app import mexico
from app.current import claims, links, sources

USES = json.loads(Path(__file__).with_name("ai_sites.json").read_text(encoding="utf8"))["uses"]


USES.update({f"{key}-{entry['source']}": [site['use']]
             for key, site in mexico.projects.items() for entry in site['entries']})

ALTERNATE_NAMES = {
    "US-META-LA-RICHLAND-PARISH-us-metla0": "Hyperion",
    "US-AWS-SJC-ai-d4": "Project Rainier New Carlisle",
    "US-FAIRWATER-us-msus1": "Microsoft Azure",
    "US-MS-FAIRWATER-ATL-ms-fairwater-2026": "Microsoft Azure",
}


def visible_uses(db, day):
    rows = db.execute(sa.select(claims.c.project, claims.c.id)
                      .select_from(claims.join(links).join(sources))
                      .where(claims.c.id.in_(USES), sources.c.published <= day,
                             claims.c.verification.in_(["Confirmed", "Corroborated"])))
    result = defaultdict(set)
    for project, claim in rows:
        result[project].add(claim)
    return result


def classify(code, evidence, name=""):
    # Operator directories identify the service offered, not a tenant workload.
    tags = {tag for claim in evidence for tag in USES[claim]}
    if name.startswith(("Equinix ", "Cologix ", "DataBank ", "TierPoint ", "CoreSite ",
                        "Flexential ", "Expedient ", "eStruxture ")):
        tags.add("Colocation")
    if code.startswith(("US-AWS-", "US-GOOGLE-", "US-MS-", "CA-MS-")):
        tags.add("Hyperscale cloud")
    return sorted(tags)
