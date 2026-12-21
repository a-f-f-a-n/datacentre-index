"""Status-only evidence. Never infer an opening date from a directory."""
from datetime import date
from app import current as s

REVIEW = date(2026, 12, 21)


def extend(add):
    def source(key, publisher, title, url, published=None):
        add(s.sources, key, publisher=publisher, title=title, url=url,
            published=published or REVIEW, publication_known=bool(published),
            retrieved=REVIEW, kind="Operator status review")
        return key

    def operating(code, ref, summary):
        key = code + "-review31"
        add(s.claims, key, project=code, summary=summary, verification="Confirmed")
        add(s.links, key, claim=key, source=ref)
        add(s.events, key, claim=key, kind="Operating status confirmation")
        add(s.statuses, key, claim=key, status="Operational")

    # The existing directory explicitly describes its owned and operated estate.
    for facility in ("AT1 AT2 CH1 CH2 DE1 DE2 DE3 LA1 LA2 LA3 MI1 MI2 NY1 NY2 NY3 "
                     "VA1 VA2 VA3 OR1 SV1 SV2 SV4 SV7 SV8 SV9 DC1 DC2 BO1").split():
        operating("US-CORESITE-"+facility, "usa-cs",
                  f"CoreSite includes {facility} in its owned and operated portfolio. "
                  "This is portfolio evidence, with no opening date for individual phases.")

    for code, day in [("AZ-MESA","2025-01-30"),("TX-TEMPLE","2026-07-22"),("ID-KUNA","2026-09-03")]:
        city = code[3:].title()
        ref = source("online-"+code,"Meta",city+" online announcement",
                     f"https://datacenters.atmeta.com/{day[:4]}/{day[5:7]}/{city.lower()}-we-are-online/",
                     date.fromisoformat(day))
        operating("US-META-"+code, ref, f"Meta confirmed its {city} data centre was online.")

    for state, code, place in [
        ("indiana","IN-FORT-WAYNE","Fort Wayne"), ("nebraska","NE-LINCOLN","Lincoln"),
        ("georgia","GA-DOUGLAS-COUNTY","Douglas County"), ("virginia","VA-PRINCE-WILLIAM-COUNTY","Prince William County"),
        ("oregon","OR-THE-DALLES","The Dalles"), ("north-carolina","NC-LENOIR","Lenoir"),
        ("tennessee","TN-MONTGOMERY-COUNTY","Montgomery County"), ("alabama","AL-JACKSON-COUNTY","Jackson County"),
        ("oklahoma","OK-MAYES-COUNTY","Pryor in Mayes County")]:
        ref = source("google-"+state, "Google", "Google data centres in "+state.replace("-"," ").title(),
                     f"https://www.datacenters.google/locations/{state}/")
        operating("US-GOOGLE-"+code, ref, f"Google reports an operating facility in {place}. "
                  "The confirmation covers the original site and excludes planned expansion phases.")

    ref = source("iren-report-24","IREN","2024 statement, section 2.2.1, operating sites",
                 "https://iren.com/volumes/documents/IREN-Limited-Modern-Slavery-Statement-2024-Updated.pdf#page=3")
    for code in ("CA-IREN-MACKENZIE","CA-IREN-PRINCE-GEORGE","CA-IREN-CANAL-FLATS","US-IREN-CHILDRESS"):
        operating(code, ref, "IREN identified this site as operating during its 2024 reporting period. "
                  "The historical disclosure does not confirm current utilization.")
