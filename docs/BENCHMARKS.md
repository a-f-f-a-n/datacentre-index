# Local read benchmark
Windows, Python 3.11.4, SQLite, 15 developments. One warmup then 50 sequential calls per route via FastAPI TestClient. Timings include serialization and exclude network and browser rendering. Run python benchmark.py in backend after migrating and seeding.

| Route | Median ms | p95 ms |
|---|---:|---:|
| /projects | 11.4 | 21.9 |
| /projects?q=Toronto | 12.2 | 24.6 |
| /projects/TOR4 | 15.3 | 26.9 |
| /relationships | 5.7 | 7.5 |

No extrapolation to the engineering targets. The browser currently fetches all pages and relationships for the selected snapshot. Move filtering, clustering and aggregation to PostGIS before a large rollout.

## Phase 20 scale test

Windows, Python 3.11.4, PostgreSQL 15, PostGIS 3.6.2. Run backend/scale.py with BENCHMARK_DATABASE_URL pointing to a disposable PostgreSQL server. The script creates a unique schema with SQLAlchemy metadata and rolls back the transaction. Generated 50,000 projects, 100,000 companies, 1,000,000 claims and milestones each, 50,000 status rows and 2,000,000 claim-source links. Two synthetic sources, one test location and no company edges. This exercises catalogue reads without simulating a realistic graph, spatial distribution or concurrent traffic.

Five sequential in-process calls through one SQLAlchemy session, including cold calls, milliseconds.

| Query | Calls | Median |
|---|---|---:|
| First 25, cursor without total | 28.5, 5.2, 5.0, 4.8, 5.1 | 5.1 |
| First 25 with exact total | 2584.1, 2665.3, 3135.7, 2749.6, 2875.6 | 2749.6 |
| Single project | 77.0, 19.9, 17.9, 18.3, 18.8 | 18.8 |

Use /projects?after=&limit=25 and follow next until null. Exact counts are still costly. Results exclude HTTP serialization, transfer and rendering. The browser reads all pages of each selected area and loads the relationship list. Further work includes server aggregation, bounded graph queries and browser load tests at scale.

A separate pg_dump and pg_restore round trip on the 41-record test catalogue preserved 41 joined project locations with representative points. The local PostGIS test instance was then stopped.
