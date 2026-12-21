"""Opt-in monitoring for approved public press releases. No automatic publication."""
import argparse
from datetime import datetime, timezone
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import time
from urllib.parse import urlsplit
from urllib.robotparser import RobotFileParser
from uuid import uuid4

import httpx
import sqlalchemy as sa
from app import current as s


from app.discovery import candidates

AGENT = "DatacentreIndex"
FEEDS = json.loads(Path(__file__).with_name("sources.json").read_text(encoding="utf8"))


FEEDS.update(json.loads(Path(__file__).with_name("expansion.json").read_text(encoding="utf8")))


class Paragraphs(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.active = False

    def handle_starttag(self, tag, attrs):
        if tag == "p":
            self.active = True

    def handle_endtag(self, tag):
        if tag == "p":
            self.active = False

    def handle_data(self, data):
        if self.active:
            self.parts.append(data)


def extract(html: str, names: list[str]):
    parser = Paragraphs()
    parser.feed(html)
    text = " ".join(" ".join(parser.parts).split())
    if not text:
        raise ValueError("No readable paragraphs")
    matches = [name for name in names if re.search(r"\b"+re.escape(name)+r"\b", text, re.I)]
    return sha256(text.encode()).hexdigest(), matches


def fetch(url, client, headers):
    parts = urlsplit(url)
    if parts.scheme != "https" or not parts.netloc:
        raise ValueError("HTTPS URL required")
    robots = RobotFileParser()
    response = client.get(f"https://{parts.netloc}/robots.txt")
    response.raise_for_status()
    robots.parse(response.text.splitlines())
    if not robots.can_fetch(AGENT, url):
        raise PermissionError("Disallowed by robots.txt")
    rate = robots.request_rate(AGENT)
    time.sleep(max(3, robots.crawl_delay(AGENT) or 0, rate.seconds if rate else 0))
    response = client.get(url, headers=headers)
    if response.status_code == 304:
        return None
    response.raise_for_status()
    if "text/html" not in response.headers.get("content-type", ""):
        raise ValueError("Expected HTML")
    return response


def run(key, dry=False, transport=None):
    from app.db import engine
    url = FEEDS[key]["url"]
    run_id = uuid4().hex
    started = datetime.now(timezone.utc)
    cache = Path(".collection") / (key + ".json")
    previous = json.loads(cache.read_text()) if cache.exists() else {}
    headers = previous.get("headers", {})
    result = None
    error = None
    try:
        with httpx.Client(headers={"User-Agent": AGENT}, timeout=15,
                          transport=transport or httpx.HTTPTransport(retries=1)) as client:
            response = fetch(url, client, headers)
        if response is not None:
            with engine.connect() as db:
                codes = list(db.scalars(sa.select(s.projects.c.id)))
            digest, matches = extract(response.text, codes)
            leads, measures = candidates(response.text, url)
            digest = sha256((digest + json.dumps(leads)).encode()).hexdigest()
            result = {"digest": digest, "headers": {
                header: response.headers[name] for header, name in
                [("If-None-Match", "etag"), ("If-Modified-Since", "last-modified")]
                if name in response.headers}}
            state = "unchanged" if previous.get("digest") == digest else "review"
        else:
            state = "unchanged"
    except (httpx.HTTPError, ValueError, PermissionError) as exc:
        error = str(exc)
        state = "failed"
    if dry:
        return state, error
    with engine.begin() as db:
        db.execute(s.collection_runs.insert().values(id=run_id, collector=key, started=started, state=state))
        if error:
            db.execute(s.collection_errors.insert().values(id=run_id, run=run_id, message=error))
        elif state == "review":
            claim = key + "-" + digest
            if not db.scalar(sa.select(s.claims.c.id).where(s.claims.c.id == claim)):
                db.execute(s.claims.insert().values(id=claim, verification="Unverified",
                    summary="New document snapshot. Check references to " + (", ".join(matches) or "unknown projects") + "\nPossible values: " + ", ".join(measures) + "\nRelated URLs: " + " ".join(leads)))
                db.execute(s.links.insert().values(id=claim, claim=claim, source=key))
                db.execute(s.review_queue.insert().values(id=claim, claim=claim, run=run_id, state="pending"))
    if result:
        cache.parent.mkdir(exist_ok=True)
        cache.write_text(json.dumps(result))
    return state, error


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", choices=FEEDS)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--terms-reviewed", required=True, action="store_true")
    args = parser.parse_args()
    status, message = run(args.source, args.dry_run)
    print(status, message or "")
    raise SystemExit(int(status == "failed"))
