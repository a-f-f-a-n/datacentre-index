import httpx
import pytest
from app.collect import extract, fetch


def test_extract():
    assert extract("<script>TR2</script><p>TOR4 TR20</p>", ["TOR4", "TR2"])[1] == ["TOR4"]


def test_robots_denied():
    def handler(request):
        assert request.url.path == "/robots.txt"
        return httpx.Response(200, text="User-agent: *\nDisallow: /")
    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        with pytest.raises(PermissionError):
            fetch("https://example.org/document", client, {})


def test_discovery():
    from app.discovery import candidates
    links, values = candidates(
        '<p>Planned 32 MW</p><a href="/new#section">New campus</a>'
        '<a href="https://other.example/">Another data center</a>', 'https://example.org/news')
    assert links == ['https://example.org/new']
    assert values == ['32 MW']


def test_pdf(tmp_path):
    import pymupdf
    from app.discovery import pdf_leads
    path = tmp_path / 'fixture.pdf'
    with pymupdf.open() as doc:
        doc.new_page().insert_text((40, 40), 'Test data centre 12 MW')
        doc.save(path)
    assert list(pdf_leads(path)) == [{'page': 1, 'measures': ['12 MW']}]


def test_fetch_rejects_non_https():
    with httpx.Client(transport=httpx.MockTransport(lambda _: httpx.Response(200))) as client:
        for url in ("http://example.org/doc", "file:///etc/passwd", "https:///no-host"):
            with pytest.raises(ValueError, match="HTTPS"):
                fetch(url, client, {})

