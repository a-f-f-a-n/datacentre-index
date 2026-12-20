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
