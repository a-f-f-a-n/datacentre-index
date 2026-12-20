"""Extract review leads, never inferred project facts."""
import re
from urllib.parse import urlsplit, urljoin, urldefrag
from bs4 import BeautifulSoup

TOPIC = re.compile(r"data ?cent(?:er|re)|campus|groundbreak|colocation|hyperscale", re.I)
MEASURE = re.compile(r"\b\d+(?:[.,]\d+)?\s*(?:MW|megawatts?|million|billion)\b", re.I)


def candidates(html, url):
    page = BeautifulSoup(html, "html.parser")
    for node in page.select("nav,footer,script,style"):
        node.decompose()
    links = set()
    for anchor in page.select("a[href]"):
        dest = urldefrag(urljoin(url, anchor["href"]))[0]
        parts = urlsplit(dest)
        if (parts.scheme == "https" and parts.netloc == urlsplit(url).netloc and
                dest != url and TOPIC.search(anchor.get_text(" ", strip=True))):
            links.add(dest)
    text = " ".join(p.get_text(" ", strip=True) for p in page.select("p"))
    return sorted(links)[:20], sorted(set(MEASURE.findall(text)))[:20]


def pdf_leads(path):
    import pymupdf
    with pymupdf.open(path) as doc:
        for number, page in enumerate(doc, 1):
            text = page.get_text()
            if TOPIC.search(text):
                yield {"page": number, "measures": sorted(set(MEASURE.findall(text)))}


if __name__ == "__main__":
    import sys
    import json
    print(json.dumps(list(pdf_leads(sys.argv[1])), indent=2))
