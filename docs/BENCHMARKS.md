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

## Browser scale test

Chromium through Playwright, local Windows Vite dev server and FastAPI with PostgreSQL 15 and PostGIS 3.6.2. The dedicated fixture has 50,000 synthetic projects across 5,000 grid points, 100,000 companies and role entries, 1,000,000 claims and milestones each, and 2,000,000 source links. The two publications are synthetic. No fixture is imported into the user catalogue.

| Action | Final run, wall time |
|---|---:|
| Initial navigation to visible marker | 3,545 ms |
| Second 100-record page | 585 ms |
| Search for Fixture 49999, including debounce | 640 ms |
| Open matching profile | 379 ms |

The initial render contained 31 marker buttons. The two initial API transfers measured 4,774 and 2,349 bytes including headers, excluding the application JS and basemap. A previous run measured 4,694 ms to the first marker and included an extra cancelled request. These are individual observations, not latency guarantees or a multi-user load test. The test additionally clears the filter and drills into a grouped marker.

The server caches two date/mode snapshots per process for up to 60 seconds. Session commits invalidate in-process snapshots. External writes can take up to 60 seconds to appear. The map groups all matches into at most 320 server bins before client clustering. Marker positions represent a member of each group. Results paginate in groups of 100. Research feeds, network and nonfinancial charts are page-scoped for large selections. Financial summary data covers all matching pages.

### Reproduction
Create an empty disposable PostgreSQL database named browser_fixture_v1 on 127.0.0.1 with PostGIS available. Set BENCHMARK_DATABASE_URL and DATABASE_URL to that SQLAlchemy URL, keeping credentials in PostgreSQL environment variables. In backend run python browser_fixture.py once. In frontend run npx playwright test -c scale.config.ts --output=playwright-report/scale. This Windows configuration expects the project virtual environment and dedicated ports 8124 and 5199. Keep the benchmark database separate from all real records.

### Street map and smaller markers
The same Chromium scenario passed with 132 initial markers after reducing the grouping distance. First marker took 3,658 ms, second page 557 ms, search 635 ms and profile 671 ms. Initial API transfer sizes were unchanged. First marker measures catalogue availability, not completion of external basemap tile loading.

## Phases 21–29

Run `node benchmark.cjs` in frontend against the local Vite server. External tiles are blocked to measure application work. The initial 885 × 589 Chromium run reached a pin in 738 ms and took 334, 254, 233 and 235 ms to alternate two queries. After introducing the LRU it reached a pin in 681 ms and took 435, 245, 79 and 75 ms. The two uncached searches varied. The client made three catalogue requests and no relationship requests on Map, down from six and five respectively.

The initial stress fixture built 100,000 synthetic projects and claims across 10,000 locations in memory. FastAPI TestClient timings include decoding. Each warm number is the median of four requests following the first. Values below are from development runs, with other processes active.

| Request | Before index changes | After index changes |
| --- | ---: | ---: |
| Overview zoom 4 | 185 ms | 15.5 ms |
| Overview zoom 12 | 555.5 ms | 15.5 ms |
| Search by name | 216 ms | 58 ms |
| Narrow viewport | 82.5 ms | 17 ms |

The first cold request including snapshot construction took 3.18 seconds after changes, compared with 2.91 seconds before. Reuse helps subsequent requests. Cold dates remain expensive. This fixture measures the map API and excludes company links, real tile delivery, multiple users, large graph layouts and production network latency. A separate Playwright case checks a simulated 320-marker response weighted to 100,000 projects.

Run `python stress_catalogue.py` in backend for the extended fixture. It adds 100,000 developer relationships across 1,000 firms. A concurrent build and test run measured 6.07 seconds cold, then 29.5 ms and 30 ms warm map medians, 144 ms project search, 165.5 ms company search and 25.5 ms viewport filtering. The company selector returns at most 250 matches plus selected names. Global search narrows the list. The browser caption sweep checked 137 US reference locations at three zoom levels and three viewport sizes with the external basemap blocked. All 1,233 views had captions on visible pins.

### Design decisions

- Compare candidate pins in adjacent screen grid cells to preserve first-anchor ordering and existing regional spacing. [Supercluster](https://github.com/mapbox/supercluster) is an alternative for very large client-side datasets. The API caps the client at 320 representatives and preserves project coordinates.
- Merge weighted grid cells up a hierarchy. Cache unfiltered zoom levels per snapshot. For narrow bounding boxes, binary search a sorted longitude index and test latitude on candidates. Broad queries retain sequential order.
- Use accent folding and length-bucketed inverted word indexes. Single-edit matching only runs after exact search fails. This keeps SQLite and PostgreSQL behaviour consistent. [SQLite FTS5](https://www.sqlite.org/fts5.html) remains an option for a separate full-text document search.
- Use a 24-entry, 30-second browser LRU and two 60-second server snapshots. Filtered research reads use up to three concurrent requests. The browser still holds the final matched research dataset, so very large exports and relationship views need separate scale validation.
