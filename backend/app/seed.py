"""Append reviewed evidence in one transaction. Reject accidental changes to existing IDs."""
from datetime import date
import json
from pathlib import Path
from sqlalchemy import select
from app import current as s
from app.db import engine

MARKETS = [
    ("Ontario", "Toronto", "TR1 TR2 TR4 TR5 TR6 TR7"),
    ("Alberta", "Calgary", "CL1 CL2 CL3"),
    ("British Columbia", "Kamloops", "KA1"),
    ("British Columbia", "Vancouver", "VA1"),
    ("Quebec", "Montreal", "MT1"),
    ("New Brunswick", "Saint John", "SJ1"),
    ("Manitoba", "Winnipeg", "WI1"),
]


def seed(db):
    remap = {kind:dict(db.execute(select(s.metadata.tables[kind+"_merges"].c.duplicate,
                                            s.metadata.tables[kind+"_merges"].c.canonical)).all())
             for kind in ("project","company")}
    def add(table, key, **values):
        for column in ("project","company"):
            if column in values:
                values[column] = remap[column].get(values[column],values[column])
        row = db.execute(select(table).where(table.c.id == key)).mappings().first()
        if not row:
            db.execute(table.insert().values(id=key, **values))
        elif any(row[table.c[k]] != v for k, v in values.items()):
            raise ValueError(f"Append a new revision for {table.name}/{key}")

    docs = json.loads(Path(__file__).with_name("sources.json").read_text(encoding="utf8"))
    docs.update(json.loads(Path(__file__).with_name("expansion.json").read_text(encoding="utf8")))
    docs.update(json.loads(Path(__file__).with_name("markets.json").read_text(encoding="utf8")))
    for key, doc in docs.items():
        doc["published"] = date.fromisoformat(doc.pop("published"))
        add(s.sources, key, **doc, retrieved=date(2026, 12, 20), kind="Press release")

    def evidence(code, source, summary, role, companies, milestone=None, status=None,
                 event_date=None):
        key = code + "-" + source
        add(s.claims, key, project=code, summary=summary, verification="Confirmed",
            event_date=event_date)
        add(s.links, key, claim=key, source=source)
        if status:
            add(s.statuses, key, claim=key, status=status)
        if milestone:
            add(s.events, key, claim=key, kind=milestone)
        add(s.roles, role, name=role)
        for company in companies:
            add(s.companies, company, name=company)
            add(s.partners, key + "-" + company, claim=key, company=company, role=role)

    add(s.countries, "CA", name="Canada")
    for region, metro, codes in MARKETS:
        add(s.regions, region, country="CA", name=region)
        add(s.locations, metro, region=region, metro=metro, accuracy="Metro")
        for code in codes.split():
            add(s.projects, code, name="Equinix " + code, location=metro)
            evidence(code, "fleet", f"Equinix listed {code} in its operating portfolio in the {metro} market.",
                     "Operator", ["Equinix"], status="Operational")
    evidence("TR2", "tr2", "Equinix opened TR2 in Toronto.", "Operator", ["Equinix"],
             "Opening", "Operational", date(2015, 4, 16))
    add(s.sources, "ellisdon", title="Equinix – Data Center Upgrade", publisher="EllisDon",
        url="https://www.ellisdon.com/project/equinix-data-center-upgrade",
        published=date(2026, 12, 20), retrieved=date(2026, 12, 20),
        publication_known=False, kind="Contractor portfolio")
    for site in ["KA1", "CL3", "TR2"]:
        evidence(site, "ellisdon", f"EllisDon identifies upgrade work at Equinix {site}.",
                 "Construction contractor", ["EllisDon"], "Upgrade portfolio")
    directories = [
        ("Montreal", "MTL1 MTL2 MTL3 MTL4 MTL5 MTL6 MTL7 MTL8 MTL9 MTL10 MTL11 MTL12",
         "https://www.cologix.com/data-centers/montreal/", "Colocation Data Center Montréal"),
        ("Vancouver", "VAN1 VAN2 VAN3 VAN4 VAN5", "https://cologix.com/data-centers/vancouver/",
         "Vancouver Colocation Data Centers & Carrier Hotel Access"),
        ("Toronto", "TOR1 TOR2 TOR3 TOR5", "https://cologix.com/data-centers/toronto/",
         "Toronto Data Centers"),
    ]
    for market, listings, url, title in directories:
        source = "cologix-" + market.lower()
        add(s.sources, source, title=title, publisher="Cologix", url=url,
            published=date(2026, 12, 20), publication_known=False,
            retrieved=date(2026, 12, 20), kind="Operator directory")
        for code in listings.split():
            add(s.projects, code, name="Cologix " + code, location=market)
            evidence(code, source, f"Cologix lists {code} in its {market} market directory.",
                     "Operator", ["Cologix"], status="Unknown")
    add(s.sources, "mt2-release", publisher="Equinix",
        title="Equinix Expands in Montreal to Support Growing Financial Services, Gaming, Aerospace Sectors",
        url="https://investor.equinix.com/news-events/press-releases/detail/998/equinix-expands-in-montreal-to-support-growing-financial",
        published=date(2023, 4, 5), retrieved=date(2026, 12, 20), kind="Press release")
    add(s.projects, "MT2", name="Equinix MT2", location="Montreal")
    evidence("MT2", "mt2-release", "Equinix announced MT2 with opening expected in the second half of 2023.",
             "Developer", ["Equinix"], "Project announcement", "Announced")
    add(s.completion_estimates, "MT2-original", claim="MT2-mt2-release", estimate="2023-H2",
        precision="half-year")
    add(s.locations, "Markham", region="Ontario", metro="Toronto", city="Markham", accuracy="City")
    add(s.projects, "TOR4", name="Cologix TOR4", location="Markham")
    venture = ["Cologix", "CIM Group"]
    evidence("TOR4", "venture", "The partners announced a joint venture to build and operate TOR4 in Markham.",
             "Joint venture partner", venture, "Joint venture announcement", "Announced")
    evidence("TOR4", "completion", "The partners reported completion of the 15 MW facility.",
             "Joint venture partner", venture, "Completion announcement", "Completed")
    add(s.capacity, "TOR4-completion", claim="TOR4-completion", mw=15,
        basis="Unspecified", scope="Reported facility capacity")
    evidence("TOR4", "ownership", "Cologix reported buying CIM Group’s interest and taking full ownership.",
             "Owner", ["Cologix"], "Ownership announcement")


    for city, province in [("Cambridge","Ontario"),("Quebec City","Quebec"),("Rimouski","Quebec")]:
        add(s.locations, city, region=province, metro=city, city=city, accuracy="City")
    for code, name, city in [
        ("QC24","Vantage QC24","Quebec City"),("OVH-CAM","OVHcloud Cambridge","Cambridge"),
        ("RIM-AI","TELUS Sovereign AI Factory","Rimouski"),("CAL-3","eStruxture CAL-3","Calgary")]:
        add(s.projects, code, name=name, location=city)
    evidence("QC24","qc24","Vantage announced CAD 500 million for QC24 with 32 MW of additional planned IT load.",
             "Developer",["Vantage Data Centers"],"Investment announcement","Announced")
    evidence("OVH-CAM","cam","OVHcloud reported opening its Cambridge site with a long-term CAD 145 million commitment.",
             "Operator",["OVHcloud"],"Opening announcement","Operational")
    evidence("RIM-AI","rim","TELUS reported its Rimouski AI factory was operating.",
             "Operator",["TELUS"],"Opening announcement","Operational")
    evidence("CAL-3","cal","eStruxture announced 90 MW for CAL-3 and projected power-up in the second half of 2026.",
             "Developer",["eStruxture"],"Project announcement","Announced")
    evidence("CAL-3","caltenant","CoreWeave signed as anchor tenant for phase one. The stated opening target was H2 2026.",
             "Anchor tenant",["CoreWeave"],"Tenant announcement")
    add(s.project_phases,"CAL-3-1",project="CAL-3",name="Phase 1")
    add(s.completion_estimates,"CAL-3-target",claim="CAL-3-caltenant",estimate="2026-H2",precision="half-year")
    for key, amount in [("QC24-qc24",500000000),("OVH-CAM-cam",145000000)]:
        add(s.investments,key,claim=key,amount=amount,currency="CAD",scope="Project")
    for key, power, basis in [("QC24-qc24",32,"IT load"),("CAL-3-cal",90,"Unspecified")]:
        add(s.capacity,key,claim=key,mw=power,basis=basis,scope="Planned")
    from app.markets import expand
    expand(add, evidence)
    from app.coverage import extend
    extend(add)
    add(s.investments,"CAL-3-bound",claim="CAL-3-caltenant",amount=1000000000,
        currency="CAD",scope="Project lower bound (strict)")
    from app.canada import extend as add_canadian_projects
    add_canadian_projects(add)
    from app.us import extend as add_us_projects
    add_us_projects(add)
    from app.status_review import extend as add_status_review
    add_status_review(add)
    from app.facility_review import extend as add_facility_review
    add_facility_review(add)
    from app.canada import add_records
    kamloops = Path(__file__).with_name("kamloops.json")
    add_records(add, json.loads(kamloops.read_text(encoding="utf8")), "CAD", date(2026, 12, 22))
    construction = Path(__file__).with_name("construction39.json")
    add_records(add, json.loads(construction.read_text(encoding="utf8")), "USD", date(2026, 12, 22))
    from app.mexico import extend as add_mexican_projects
    add_mexican_projects(add)

    # GeoNames representative city points via cities.json 1.1.67, CC BY 4.0.
    for name, (lon, lat) in json.loads(Path(__file__).with_name("points.json").read_text(encoding="utf8")).items():
        db.execute(s.locations.update().where(s.locations.c.id == name).values(longitude=lon, latitude=lat))
    if db.dialect.name == "postgresql":
        from sqlalchemy import text
        db.execute(text("UPDATE locations SET point=ST_SetSRID(ST_MakePoint(longitude,latitude),4326) WHERE longitude IS NOT NULL"))


if __name__ == "__main__":
    with engine.begin() as connection:
        seed(connection)
