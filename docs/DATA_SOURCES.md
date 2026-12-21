# Primary publications
Reviewed 2026-12-20. Metadata is in [sources.json](../backend/app/sources.json).

- 2020-10-01 [Equinix Completes US$780 Million Acquisition of 13 Bell Data Centers in Canada - Oct 1, 2020](https://newsroom.equinix.com/2020-10-01-Equinix-Completes-US-780-Million-Acquisition-of-13-Bell-Data-Centers-in-Canada)
- 2015-04-16 [Equinix Expands in Toronto to Serve Growing Demand for Interconnection - Apr 16, 2015](https://newsroom.equinix.com/2015-04-16-Equinix-Expands-in-Toronto-to-Serve-Growing-Demand-for-Interconnection%2C1)
- 2022-02-23 [Cologix and CIM Group Announce Joint Venture to Develop TOR4 Scalelogix Data Center - Cologix](https://cologix.com/news/cologix-and-cim-group-announce-joint-venture-to-develop-tor4-scalelogix-data-center/)
- 2023-10-25 [Cologix and CIM Group Complete Scalelogix Data Center in Toronto - Cologix](https://cologix.com/news/cologix-cim-group-complete-scalelogix-data-center-toronto/)
- 2025-09-18 [Cologix Expands Investment in Toronto with Acquisition of CIM Group’s interest in TOR4 and Strategic Facility Acquisition of CIM Group’s 105 Clegg Data Center - Cologix](https://cologix.com/news/cologix-expands-investment-in-toronto-with-acquisition-of-cim-groups-interest-in-tor4-and-strategic-facility-acquisition-of-cim-groups-105-clegg-data-center/)

Fleet release covers 14 included operator records. Ottawa excluded due to footnotes 1 and 3. TR2 has separate opening evidence. TOR4 has three releases. Future research should cross-check municipal permits, provincial assessments, contractor portfolios and public geographic reference points from [Statistics Canada](https://www150.statcan.gc.ca/n1/pub/92-150-g/92-150-g2016001-eng.htm).

## Expanded catalogue
- [EllisDon portfolio](https://www.ellisdon.com/project/equinix-data-center-upgrade) identifies CL3, TR2 and KA1. Only commercial project involvement is retained.
- Cologix market listings for [Montréal](https://www.cologix.com/data-centers/montreal/), [Vancouver](https://cologix.com/data-centers/vancouver/) and [Toronto](https://cologix.com/data-centers/toronto/) add 21 distinct operator IDs. TOR4 already has dated evidence. Count IDs as facility records, never as independently verified buildings.
- [Equinix MT2](https://investor.equinix.com/news-events/press-releases/detail/998/equinix-expands-in-montreal-to-support-growing-financial) gives a half-year opening estimate. Actual completion remains unknown in this catalogue.
- Undated records use the observation cutoff of 2026-12-20. Migration 0002 stores this cutoff as known_by and distinguishes whether publication is known.

## Map locations

The map uses [OpenFreeMap](https://openfreemap.org/quick_start/) styles and OpenStreetMap data. Map tiles, glyphs and styles load from the external provider. If the style request fails, the built-in Natural Earth outline is available. Profile locations and search use locally reviewed data.

Each entry in [addresses.json](../backend/app/addresses.json) includes a public source link. The [Canadian Geolocator](https://geolocator.api.geo.ca/) supplied candidate coordinates. Check the municipality, province, street, direction and number before accepting a candidate. The first hit can be in another province. The API serves the reviewed values from [coordinates.json](../backend/app/coordinates.json) without a live geocoding request. An address estimate interpolates a building number along a road. A street midpoint has lower precision. Neither identifies a surveyed building footprint. Multiple projects may have the same address.

[Alberta Major Projects](https://majorprojects.alberta.ca/details/eStruxture-CAL-3-Data-Centre/11416) supplies the approximate CAL-3 project geometry in Rocky View County. Six projects retain city or metro precision. These reference locations apply across the historical slider. Dates govern the availability of projects and evidence.

## Canadian expansion reviewed December 20, 2026

The [Canadian evidence file](../backend/app/canada.json) adds 37 projects and 66 evidence entries across 48 publications, directories and registry records. The expanded catalogue has 82 development records. This counts separately documented operator projects, campus developments and facilities. It is not a count of distinct physical buildings. Addresses are not unique identifiers.

- IBM and federal releases identify the Barrie hosting agreement as work in an existing facility. The Borden expansion is also part of the original record. Keep the IBM construction packages separate by contractor and date.
- For the Alberta entries use the geometry of the registry project rather than the nearby power plant. Hold the separate Beacon Heartland entry for review against Meta Sturgeon. Do not allocate combined budgets across locations, use generator output as IT capacity or count a power plant as another site.
- Bell described a 2026 opening at TRU. The later university release gives a late 2027 construction completion target. Both are shown in history. No measured slip is inferred across unlike milestones.
- The CAD 322 million Borden contract includes long-term operation. The initial QScale estimate covers the campus. Meta disclosed a strict lower bound. These are outside the exact commitment series. Dollar figures without verified currency remain narrative.
- Undated material uses the review date for availability. Registry schedules and portfolio completion years are not publication dates. Status is the most recent explicit evidence, which can be historical.
- Four additional reference points use public PeeringDB facility listings linked from addresses.json. Locations labelled Directory geocode indicate the listing coordinates rounded to five decimal places.
- Run python -m app.seed from backend to import. The database transaction checks existing IDs. Restart the API after changing location reference files.

### Vancouver geocoding

Contains information licensed under the [Open Government Licence – Vancouver](https://opendata.vancouver.ca/pages/licence/). Consult [Property addresses](https://opendata.vancouver.ca/explore/dataset/property-addresses/) for civic number and standardized street pairs. The four existing street midpoints replaced were 555 W Hastings, 1050 W Pender, 2828 Natal and 175 W Cordova. Five parcel points match 111 E 5th Avenue. Use their approximate centre for M3. The [Issued building permits](https://opendata.vancouver.ca/explore/dataset/issued-building-permits/) point for BP-2021-04972 identifies 150 W Georgia. This earlier permit only establishes location. It does not demonstrate approval or construction of the later AI proposal. Allied and TELUS supply the development evidence.

### United States

The December 20, 2026 collection covers 95 entries across 31 states. The [Meta](https://datacenters.atmeta.com/us-locations/), [Google](https://www.datacenters.google/locations/) and [Vantage](https://vantage-dc.com/data-center-locations) directories describe a mix of markets and campuses. Each entry can represent several buildings. The collection is partial. Undated directory observations enter the timeline on the review date. A directory listing alone does not establish operating status.

The [2025 Census Gazetteer](https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.2025.html) supplies reference points for places, counties and county subdivisions. Location IDs preserve the GEOID after the US prefix. Points are approximate and may be shared. Check the linked operator evidence for the geographic scope.

Google’s Lowcountry regional listing overlaps county entries and is omitted. The [Stargate announcement](https://openai.com/index/five-new-stargate-sites/) supplies additional evidence for the corresponding Vantage projects in Wisconsin and Texas. Only comparable project amounts enter the USD total. Minimum commitments, estimates, ceilings and wider program figures remain separate. CAD and USD have independent totals.

### U.S. colocation expansion

The next review adds 96 entries, bringing the U.S. collection to 191 across 36 states and Washington, D.C. The [Flexential directory](https://www.flexential.com/data-centers) contributes 42 entries, [CoreSite](https://www.coresite.com/data-centers/locations) 28 and [Cologix](https://cologix.com/data-centers/) 25. The remaining entry groups three financed DataBank buildings at Red Oak into a single development. The USD 2 billion loan stays outside project investment totals.

Facility identifiers distinguish services and buildings even where operators share a campus. Map markers use Census city, township or county reference points and may cover several addresses. For example, Cologix groups DSM2 under Des Moines but identifies Cedar Falls as the locality. The Flexential labels use market geography. Capacity figures describe published ratings, which may include planned capacity. Fair Park is converted from 490 kW to 0.49 MW. MIN5 has inconsistent capacity figures on the operator page, so it contributes no MW.

Dated releases establish the timing of NY3, SV9, Hillsboro 6 and Talty. Contractor and owner reports add evidence for Temple, Prineville, Beaver Dam and Altoona. A contractor portfolio without a publication date enters the timeline on its review date.
