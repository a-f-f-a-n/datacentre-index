# Local read benchmark
Windows, Python 3.11.4, SQLite, 15 developments. One warmup then 50 sequential calls per route via FastAPI TestClient. Timings include serialization and exclude network and browser rendering. Run python benchmark.py in backend after migrating and seeding.

| Route | Median ms | p95 ms |
|---|---:|---:|
| /projects | 11.4 | 21.9 |
| /projects?q=Toronto | 12.2 | 24.6 |
| /projects/TOR4 | 15.3 | 26.9 |
| /relationships | 5.7 | 7.5 |

No extrapolation to the engineering targets. The browser currently fetches all pages and relationships for the selected snapshot. Move filtering, clustering and aggregation to PostGIS before a large rollout.
