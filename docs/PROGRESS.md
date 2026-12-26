# Phase 1 • 20 December 2026
- Implemented SQLAlchemy Core schema, Alembic baseline, transactional seed, FastAPI list and evidence detail, filters, pagination and publication cutoff.
- SQLite migration and four local tests passed. PostGIS and Compose require separate verification. CI template in docs/github-actions.yml.example covers both engines. To activate it, publish as .github/workflows/test.yml with workflow permission.
- 15 developments, 3 companies, 18 evidence entries, 5 primary releases across six provinces. Concentrated in one operator's historical portfolio. No verified contractors, coordinates or phase-level investment totals yet.
- Next steps include PostGIS validation, independently sourced geographic points and Phase 2 map. No frontend screenshots yet. See DEVELOPMENT.md for remaining milestones.


## Phase 2
Run npm ci and npm run dev in frontend alongside the API. Search, select a marker or filter reports by publication date. Natural Earth boundaries and GeoNames city points via cities.json are approximate. Browser smoke test passed. Advanced filters remain open.

## Phase 3
Profiles separate publication and event dates. Compare matching date precisions only. No sourced estimate revisions in the seed. Gantt and conflict handling pending. Five Python tests passed.

## Phase 4
Use Relationships to filter by role, inspect historical links, open sources and export PNG. Six API and calculation tests passed. Contractor sourcing and comparison still pending.

## Phase 5
Run migrations and seed again. Play steps through annual knowledge snapshots. Analytics counts distinct developments and exports CSV or PNG. EllisDon identifies CL3, KA1 and TR2 in its undated public portfolio. The first observation date limits visibility. Actual-state reconstruction and financial charts remain open.

## Phase 6
From backend use python -m app.collect tr2 --terms-reviewed --dry-run only after reviewing site terms. Omit dry-run to queue new snapshots. Fixed source list, robots checks, bounded retries, cache and run logs. No live collection attempted. Discovery, scheduling and PDF support pending.

## Phase 7
Watchlists are stored in the browser. Set ADMIN_TOKEN in the API environment to enable local snapshot review. Full entity editing, user accounts and push notifications remain open.

## Phase 8
Ten backend tests and three Playwright tests passed. Use npm test with Chromium installed from frontend on Windows. See docs/BENCHMARKS.md for local timings. Large-scale performance, PostGIS deployment and broader coverage remain unverified.

## Phase 8.1
Run python -m app.seed again to load 37 facilities, 4 companies and 10 sources. The 21 additional directory listings have unknown lifecycle status. MT2 preserves the original half-year estimate. Eleven backend and three browser tests passed.

## Phase 8.2
37 records on Windows SQLite. Map transfer via Vite fell from 5396839 to 4821225 bytes. Single Chromium first-marker samples were 1068 and 905 ms. Median list time varied from 10.4 to 11.1 ms and Toronto search from 11.8 to 11.3 ms over 50 warm calls. No general database speedup established. Rebuild regional TopoJSON with node prepare-map.mjs.

## Phase 9
Use the collapsible navigation for overview, construction, company comparison, timeline, investment, news and source research. Counts are limited to the selected catalogue. News currently groups dated primary evidence.

## Phase 10
Migration 0003 adds geographic coordinates and query indexes. Use /projects?bbox=-124,49,-123,50. All 12 tests passed on an isolated PostgreSQL 15 server with PostGIS 3.6.2. No changes to the installed database service.

## Phase 11
41 records, 15 primary sources and 9 companies. See backend/app/expansion.json. CAD 500 million for QC24 and CAD 145 million for Cambridge are project commitments. Do not mix planned MW with operational MW. Thirteen SQLite tests passed.

## Phase 12
Open a project to inspect its source dates, commitments, MW basis, companies and related market records. Tabs use the same dated evidence as the main catalogue.

## Phase 13
Timeline ranges distinguish known construction start and finish from opening estimates and first observations. No phase progress is interpolated. The seed lacks complete start and finish pairs.

## Phase 14
Company comparison counts shared projects. Select a company in Relationships and expand project partners to inspect shared work. The Contractors view includes only documented contractor or engineering roles.

## Phase 15
From backend run python -m app.discovery path.pdf or python -m app.schedule tr2 --terms-reviewed --dry-run --hours 24 after checking publisher terms. PDF and HTML fixture tests passed. New links remain candidates. No unattended job or live scrape was started.

## Phase 16
Enable Search visible map to restrict list requests to the viewport. Saved views use local storage. Event-first status uses event date with evidence date fallback. Profile evidence and relationships remain restricted to the knowledge date. The isolated benchmark runner is included for validation.

## Phase 17
Analytics groups the latest sourced project commitments by publication year in CAD. Power groups separate scopes and measurement bases. Empty groups indicate absent disclosures. No currency conversion or inferred construction progress.

## Phase 18
Use Management with ADMIN_TOKEN to submit source metadata and project facts. Confirm manual records separately. Collector snapshots cannot be directly published. Added cursor paging via after for large catalogues. Full record merges and conflict resolution remain open.

## Phase 19
Press Enter to remember a search. Follow projects, companies, provinces and markets from Watchlist. Read state and follows are local to this browser. Evidence reloads on visit or date change.

## Phase 20
Compose now includes the frontend on localhost:8080. Docker runtime unavailable locally. Production build, 17 PostGIS tests, four Chromium tests, synthetic benchmark and backup restoration passed. CI remains a template because the GitHub authorization lacks workflow scope.

## Phase 20 coverage
The 45-record catalogue contains 24 companies, 10 operator or developer names, 22 primary sources and 66 role entries. See backend/app/markets.json for commercial evidence. Supplier and consulting roles are distinct from construction contractors. Final expansion checked on SQLite and Chromium.

## Phase coverage
Ten additional documents support sixteen historical role entries. Contractor or construction manager evidence covers nine projects. Two more have engineering evidence only. See docs/COVERAGE.md for the complete review.

## Duplicate review
Run migration 0004. Management includes normalized name candidates, reference counts and explicit confirmation. Back up before merging. Old IDs redirect, seeds resolve retained IDs and conflicting merges roll back. No production records merged. Nineteen tests passed on SQLite and PostGIS.

## Phase financial and browser audit
Run migrations and seed before starting the app. Analytics now compares disclosed project totals across all pages and excludes strict bounds. Management exports contractor coverage. Browser workloads use spatial bins and scoped reports. See docs/BENCHMARKS.md and docs/DATA_METHODOLOGY.md. All 23 SQLite and PostGIS tests, six catalogue browser tests, a separate 50,000-project Chromium scenario and the production build passed.

## Public location review
Public addresses for 38 projects are sourced in backend/app/addresses.json. Coordinates are reviewed Natural Resources Canada Geolocator estimates, including street midpoints where building numbers were unavailable. Run python geocode.py from backend to collect candidates for manual review. Locations are current reference data across all dates. Remaining projects retain their original geographic precision.

## Map workspace
Use the two header buttons to toggle navigation and results independently. Escape closes a profile. Choose Streets, Light or Dark in the map. Click counts to zoom, or Shift-click to list individual projects in a local group. Shared addresses offer a project chooser. The Alberta registry locates CAL-3 in Rocky View County. See docs/DATA_SOURCES.md for precision limits.

## Regional map labels
Hover or focus a group for its main city and development count. Zoom in for municipality names and click through to street information. Overview labels fill gaps in the basemap. Map navigation is bounded to the Canada and US region.

## Compact map labels
Overview captions use measured widths and eight possible positions around each marker. The compact browser test covers Saint John, Quebec City, Rimouski and Montreal at 885 by 589 pixels.

## Regional and street labels
City labels persist through regional drill-down. Individual sites show project names at closer zooms and short identifiers where space is limited. Playwright checks visible site and group labels in Montreal, Toronto, Vancouver and Calgary.

## Visible site names
At regional zoom, individual pins show project names without hovering. City names accompany them when useful and space permits. Numbered groups keep city labels.

## Canadian catalogue expansion
Run python -m app.seed from backend and restart the API. The catalogue now covers 82 developments across eight provinces. Playback begins in 2005. Estimates, mixed contracts and strict lower bounds are excluded from comparable investment totals. See docs/DATA_SOURCES.md for the evidence rules.

## Vancouver site review
M3 and West Georgia have separate municipal reference points. Allied reports document the earlier site proposals. West Georgia power commitments are recorded as utility supply. Refresh the seed and restart the API to load the updated references.

## United States coverage
Run python -m app.seed from backend and restart the API. Choose United States to explore 95 listings in 31 states. Map points use Census reference locations. Directory entries may cover multiple buildings. Analytics keeps USD and CAD separate.

## US colocation expansion
The US catalogue now includes 191 entries across 36 states and Washington, D.C. Review operator evidence for individual capacity scopes. Reference map points can represent multiple facilities. Fractional MW values support repeat imports.

## Phase 21 — Measure cold map and repeated search latency
Run node benchmark.cjs from frontend against Vite. Local Chromium at 885 × 589 with external tiles blocked took 738 ms to first pin and 233–334 ms per search, with 6 explore and 5 relationship requests. Single development run, no production latency guarantee.

## Phase 22 — Cache recent catalogue responses and isolate relationship failures
Bounded 30 second LRU with 24 entries. The same benchmark made 3 catalogue requests and zero relationship requests. Repeated searches took 79 and 75 ms. Cold queries still vary.

## Phase 23 — Reuse map pins and index screen neighbours
A grid lookup checks nearby anchors in original order. Panning preserves markers and country changes reuse the map. Server bins merge weighted children into parents while retaining bounds.

## Phase 24 — Separate directory paging from research scope
Full matching projects feed research and analytics. Evidence reads use ordered batches of 75 with three workers. Company and project indexes replace repeated portfolio scans.

## Phase 25 — Add resizable panels and compact results
Drag a desktop divider or use arrow keys. Double-click restores defaults. List density and panel widths persist locally.

## Phase 26 — Index search terms and combine catalogue filters
Search folds accents and suggests single-edit matches for alphabetic queries when exact results are empty. Combine regions, companies, reported MW, project currency and amount, and evidence dates. Saved map views include camera coordinates.

## Phase 27 — Improve mobile controls and keyboard navigation
Wider touch controls, focus indicators, profile focus restoration, accessible navigation and reduced CSS motion. Keyboard tests cover resizing, search and returning to the list.

## Phase 28 — Prefetch one timeline step during playback
Playback warms the next year, stops when hidden and cancels speculative reads on pause. The API promotes recently accessed date snapshots. Historical tests target the catalogue date separately from the evidence filter.

## Phase 29 — Stress test 100k records and bound repeated map queries
Run python stress_catalogue.py in backend for the isolated synthetic API benchmark. A sorted longitude index narrows viewport scans. Per-date zoom caches reuse grid summaries. See docs/BENCHMARKS.md for timings, scope and limitations.

## Catalogue navigation after the 662-record expansion

Map pins keep city captions when the API groups records. Shared coordinates offer a project chooser. The map prioritizes high-count markets and reserves space for country names. Related lists use the profile date and market within the same region across directory pages. Suggestions use filtered catalogue data before pagination. On large catalogues the server bounds the suggestion response, then updates candidates as the user narrows the query.

Chromium checks cover all 14 workspace views at desktop and mobile widths, offline map labels, later-page suggestions and market links. Mobile development rows and timeline links now wrap.

## Phase 30 — Audit responsive research views and isolate construction milestones

1. Open Map and pan. Captions now pause during movement to avoid stale collisions. 2. Open Construction. Exclude unrelated directory and proposal records. 3. Check every navigation destination for loading errors and horizontal overflow at 1280, 885 and 390 pixels. These checks do not certify accessibility.

## Phase 31 — Verify operating status against operator disclosures

44 previously unknown sites now have operator evidence. Profiles link to the reported status and distinguish publication and observation dates. Unknown status is consistent across list and profile APIs.

## Phase 32 — Refine postal references and separate shared addresses from duplicates

174 operator addresses now use approximate Census ZIP area points. Canal Flats uses the official village reference. The duplicate audit separates 11 shared addresses from normalized name matches. No records were merged.

## Phase 33 — Add a persistent status layer and weighted cluster breakdowns

Use Status on the map to distinguish operating, planned, unknown and mixed groups. Key lists counts across mapped results. Hover or focus for a breakdown. Both aggregation paths preserve status totals.

## Phase 34 — Rank company portfolios and compare documented construction roles

Companies and Contractors rank distinct projects, show roles and coverage, compare shared developments and export filtered portfolios. Shared project counts describe co-involvement only. Contractor coverage includes 34 firms across 23 developments. The production build, 42 backend tests and 25 browser tests passed.

## Phase 35 — Refine site addresses using operator maps and Census address ranges

324 US site reviews include 273 street or campus estimates and 25 operator map points. Another 24 use ZIP areas and two retain city references. Each address links to an operator source.

## Phase 36 — Separate operational evidence from inferred service and expand construction teams

Reviewed the 495 unknowns and documented statuses for 50. Another 328 have evidence consistent with operation and 117 remain unresolved. Added 37 firm and role links, plus 22 more location checks. Directory rows cannot erase prior status evidence. The 43 backend tests, 26 browser checks and production build passed.

## Phase 37 — Cross-check facility service, permits, construction teams and address points

Reviewed 117 unknown and 328 likely operational records. Added 444 evidence entries and 102 location reviews. Of the prior likely sites, 177 now have operating evidence, 150 remain inferred and one is in development. H5 Nashville remains unresolved. The index now has 339 operational and 184 likely operational sites. Historical service does not establish current availability. The 44 backend tests, 26 browser tests and production build passed. All 662 exported statuses and map positions matched the live site.

## Phase 38 — AI facilities and property roles

Added six xAI properties and five other US developments. The catalogue now has 673 sites. Facility use filters cover 412 projects and show intended workloads separately from status. Profiles distinguish owners, tenants and cloud customers. The production build, 45 backend tests and 27 browser tests passed.

## Phase 39 — Construction review

Reviewed 46 developments and recorded 65 findings, including 27 schedule targets, 16 power observations and 26 financial figures. See [the construction review](construction-review.csv) for the 2026-12-22 snapshot. Each row lists the evidence gaps and the linked review sources in finding order. Older observations are also retained in the coverage columns. The project profile gives the history for each observation.

| Evidence in the profile | Present | Missing |
| --- | ---: | ---: |
| Named construction firm, including trades | 31 | 15 |
| Estimated completion or service target, including work packages | 22 | 24 |
| Power or capacity | 28 | 18 |
| Investment, financing or scoped cost | 26 | 20 |

Five profiles have evidence in every category. Some scopes are partial. A job trailer permit documents work on site without proving a campus award. Forecasts can lapse without a later service announcement. Power observations include design limits. Financial figures overlap across phases, buildings, loans and acquisitions.

## Phase 40 — Early Signals

Added 13 dated public records with links, next checks, local bookmarks, search and CSV export. The register includes a conditional power plant approval in Alberta, a draft operating permit in Virginia and 11 registrations in Texas. It is maintained manually. Development counts are independent of these records. The map preserves unchanged marker arrays across repeated grid requests.

## Phase 41 — Map, relationships and project detail

Project profiles scroll within the workspace at tablet widths. Early Signals evaluates filed targets against the selected date. An elapsed forecast cannot establish an opening or a delay.

The relationship graph groups connected companies and developments, allows dragging over nodes and empty space, and uses the fitted network as its zoom floor. Arrow keys pan the focused graph. Home returns to fit.

The map uses a shared blue palette, stronger boundaries and closer city labels. At overview scale label placement considers the distance from each pin to its caption and checks connector paths against occupied areas. Dense views retain a fallback placement.

## Phase 42 — Mexico

Added 47 development records across 12 federal entities, bringing the reviewed index to 720. The map includes a Mexico extent and the directory supports state selection and accent-insensitive search. Analytics keeps MXN separate. The Mexico overview lists six cloud region launches by publication date. Early Signals tracks a conditional Querétaro proposal outside the development totals.

The country selector and all three primary filters now fit the directory at compact widths. Regression tests cover country switching, historical snapshots, region announcements, map markers, contractor links and peso commitments.

## Phase 43 — Mexico evidence review

Reviewed all 47 Mexican development records. Added source-linked map references to 31 of the 36 previously broad locations, including eight operator map points. Profiles distinguish the public address from the map reference. Capacity disclosures show their publication or observation dates.

## Phase 44 — Mexican permits and service evidence

Linked Microsoft's Querétaro market record to construction management and municipal permits in Colón. This raised the number of refined references to 32. Matched Santander's Proyecto Q to Data Center II through the bank's certification history and 2013 project record. Reviewed Telxius network presence and INFOTEC's Mexico City service uncertainty. See the [site-level review](MEXICO.md) for evidence and limitations.

## Phase 45 — Mexico and cross-border follow-up

Rechecked all 47 [Mexican developments](MEXICO.md). The [evidence file](../backend/app/north_america45.json) adds 43 claims across 21 Mexican, three US and three Canadian records. The four unresolved street locations remain at city precision. Public discussion boards and Reddit supplied search leads only.

- [CDM Smith](https://www.cdmsmith.com/en/news/amazon-selects-cdm-smith-to-complete-water-treatment-design-build) describes the Canton water project. [Construction reporting](https://www.datacenterdynamics.com/en/news/amazon-to-deploy-reclaimed-wastewater-cooling-system-at-up-to-1gw-mississippi-data-center-campus/) identifies five operating buildings in Madison County. The full development remains incomplete. The water infrastructure budget covers regional work.
- [CoreWeave](https://www.coreweave.com/ai-data-center-development/kenilworth-new-jersey) identifies electrical infrastructure in Kenilworth. The [campus transaction](https://www.datacenterdynamics.com/en/news/coreweave-acquires-nest-data-center-for-322m-at-life-sciences-campus-in-new-jersey/) and [Aligned's Elk Grove property purchase](https://www.datacenterdynamics.com/en/news/aligned-acquires-office-building-in-chicagos-elk-grove/) are recorded separately from project budgets.
- [Q01 design credits](https://int.design/fr/projet/campus-q01-de-qscale) and [panel installation](https://norbec.com/fr/projet/qscale/) do not establish the team for Building B. [AHI](https://www.ahicampus.com/) describes planned 10 MW halls at Blindman. [Bell](https://www.bce.ca/cs-assets/2026-q3-presentation.pdf-blt727119f2ea65b678#page=5) targets the first Saskatchewan hall for the first half of 2027. This is a milestone for one hall and does not revise the whole campus forecast.
