"""Warm local API timings. No synthetic writes."""
import platform
from statistics import median
from time import perf_counter
from fastapi.testclient import TestClient
from app.main import app
from app.db import engine

if __name__ == "__main__":
    print(platform.system(), platform.python_version(), engine.dialect.name)
    with TestClient(app) as api:
        print(api.get("/projects").json()["total"], "projects")
        for url in ["/projects", "/projects?q=Toronto", "/projects/TOR4", "/relationships"]:
            api.get(url).raise_for_status()
            times = []
            for _ in range(50):
                start = perf_counter()
                api.get(url).raise_for_status()
                times.append((perf_counter()-start)*1000)
            print(url, f"median {median(times):.1f} ms, p95 {sorted(times)[47]:.1f} ms")
