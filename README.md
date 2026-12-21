# Datacentre Index

Datacentre Index is an evidence-backed research site tracking **662 North American data centre developments** (92 in Canada across 8 provinces and 570 in the United States across 41 states and Washington, D.C.). Every entry is grounded in linked public sources, keeps publication dates separate from event dates, and avoids mixing currencies or incompatible capacity bases. Use the bottom playback bar to rewind the entire site to any point since 2005 and see only what was publicly reported at that time.

## Menu guide

The left workspace navigation has 14 views (collapsible to icons):

1. **Overview** — Summary metrics for matching developments at the selected date (total developments, operational and unknown status counts, companies, sources, and capacity disclosures) along with the five latest dated publications.
2. **Map** — Interactive North American map with Streets, Light, and Dark styles (plus an offline overview fallback). Clusters expand into regional and address-level markers, shared addresses open a project chooser, and **Search visible map** restricts results to the current viewport.
3. **Developments** — Paginated directory of matching sites with country, state/province, status, company (include or exclude), capacity (MW), investment (CAD/USD), and evidence-date filters, plus sorting, row density, and saved views.
4. **Construction** — Searchable, reverse-chronological feed of documented milestones and construction updates across matching developments.
5. **Companies** — Directory of all companies linked to matching developments, showing project counts, regions, collaborators, and source links, with a side-by-side comparison to inspect shared developments.
6. **Contractors** — Filtered company directory and comparison view limited to documented construction contractors, construction managers, and engineering consultants.
7. **Relationships** — Interactive network graph connecting companies and developments. Filter by role, company, or evidence date, expand shared partners, click nodes to inspect or refocus, and export the graph as a PNG.
8. **Timeline** — Searchable, reverse-chronological feed of all dated evidence entries across matching developments.
9. **Investment** — Feed of disclosed financial commitments shown in their original currencies (CAD and USD are kept separate), with strict lower bounds and non-project scopes clearly labeled.
10. **Analytics** — Interactive bar charts (with PNG and CSV export) breaking down matching developments by state/province, status, CAD/USD project commitments by year, reported capacity (MW) by scope and basis, announcements, opening reports, confirmed construction starts, and contractors. Includes a currency-separated **Project Commitments** summary covering totals, medians, revisions, percentage shares, and excluded scopes/conflicts.
11. **News** — Primary publications with known publication dates grouped by document, each with an expandable list of linked developments.
12. **Sources** — Complete catalogue of supporting documents for matching developments, including undated operator directories and contractor portfolios (dated by first observation).
13. **Watchlist** — Browser-local tracker for following developments, companies, markets, states, or provinces, showing matching reports and unread counts with a **Mark all read** control.
14. **Management** — Contractor and engineering evidence coverage audit (with CSV export and documented scope links), plus token-gated editorial tools for reviewing queued snapshots, submitting and publishing verified facts, and reviewing duplicate merges.

## Workspace controls

- **Global search (`/`)** — Accent-insensitive search across project names, IDs, cities, regions, streets, and companies, with single-edit spelling suggestions when exact matches are empty. Press `Enter` to remember recent searches.
- **Development profile drawer** — Opens when you select any development from the map, list, or research views. Includes **Overview**, **Timeline**, **Construction**, **Companies**, **Investment**, **Documents**, **News**, **Change history**, and **Related** tabs, plus a **Follow development** toggle. Press `Escape` to close.
- **Time playback bar** — Scrub from **2005** to today, adjust playback speed (`0.5×`, `1×`, `2×`), pick an exact **Catalogue date**, or switch the status clock between **Known by** (publication/observation date) and **Event date first**.

## Methodology & reference

- [Data methodology](docs/DATA_METHODOLOGY.md) — Evidence rules, commitment comparability, and duplicate review
- [Data sources](docs/DATA_SOURCES.md) — Source scope and location precision limits
- [Contractor coverage](docs/COVERAGE.md) — Documented contractor/engineering roles and open research gaps
- [Architecture](docs/ARCHITECTURE.md) — Market review and system design notes
- [Progress log](docs/PROGRESS.md) — Delivery milestones and data expansions
