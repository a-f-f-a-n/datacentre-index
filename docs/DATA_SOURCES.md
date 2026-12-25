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

### North American expansion (662 total developments)

Three additional append-only catalogues expand the index from 273 to **662 developments** (**92 Canada**, **570 United States** across **41 states and Washington, D.C.**, adding Connecticut, Kansas, Maryland, North Dakota and South Dakota) across 199 primary sources and 192 capacity disclosures:

- **U.S. operator directories** ([us_operators.json](../backend/app/us_operators.json) — 368 net-new projects plus 1 update to `US-DATABANK-RED-OAK-CAMPUS`):
  - **Digital Realty** (76 U.S. sites across 15 metros), **Equinix** (71 net-new U.S. IBX sites across 14 metros, skipping existing `CH5`, `NY6` and `DA11`), **DataBank** (71 net-new U.S. sites across 25 metros, omitting conflicting MW on `SAN1`, and appending `DFW9`–`DFW12` / 240 MW combined IT load to `US-DATABANK-RED-OAK-CAMPUS`), **QTS Data Centers** (43 U.S. campuses; `"X MW+"` recorded as `"Published minimum capacity"`), **TierPoint** (38 U.S. sites across 20 states, adding CT, KS, MD and SD), **H5 Data Centers** (32 U.S. sites), **Aligned Data Centers** (25 U.S. sites), **Expedient** (10 U.S. markets with published IT load; multi-site markets scoped as `"Published metro total"`), and **IREN** (Sweetwater 2,000 MW and Childress 750 MW in Texas, sharing `https://iren.com/`).
  - Undated directories enter the timeline on the review date (`publication_known=False`) and omit operating status unless explicitly disclosed.
- **Dated 2025–2026 U.S. hyperscale & AI factory releases** ([us_hyperscale.json](../backend/app/us_hyperscale.json) — 11 net-new projects plus 2 operational updates to `US-ABILENE` and `US-FAIRWATER`):
  - **Applied Digital** Polaris Forge 1 (Ellendale, ND, 250 MW operational IT load) and Polaris Forge 2 (Harwood/Fargo metro, ND, USD 3B / 280 MW planned, initial 25 MW Ready for Service Nov 2026).
  - **Amazon Web Services (AWS)** campuses in Wheatfield, IN (USD 7B project commitment; Ryan Companies, NIPSCO), Richmond County, NC (USD 10B project commitment; under construction), Northwest Louisiana (USD 18B `"Multi-campus state commitment"`; STACK Infrastructure, SWEPCO), Pennsylvania (Salem Township and Falls Township; USD 20B `"Multi-campus state commitment"` recorded once on Salem Township; PPL Electric Utilities), Georgia (Butts County and Douglas County; USD 11B `"Multi-campus state commitment"` recorded once on Butts County), and Boling, TX.
  - **Microsoft** Cheyenne, WY expansion proposal (~3,200 acres with Black Hills Energy) and Wisconsin Fairwater operational confirmation (Dec 2026). **Crusoe** confirmed Abilene Stargate phase 1 live on OCI (Sep 2025).
- **Canadian expansion** ([canada_expansion.json](../backend/app/canada_expansion.json) — 10 net-new projects plus 1 update to `MTL8`):
  - **Digital Realty** Toronto (`TOR1` Vaughan, `YYZ10` Markham, `YYZ12` Toronto city-level reference), **STACK Infrastructure** (`TOR01` Toronto 56 MW and Calgary), **IREN** BC (`Mackenzie` 80 MW, `Prince George` 50 MW, `Canal Flats` 30 MW mapped to Invermere regional reference), **Related Digital / CPP Investments / Deutsche Bank / TowerBrook** Cambridge 54 MW expansion (CAD 225M `"Construction loan"`), **Microsoft** Azure Canada Central Vaughan expansion (CAD 19B `"Multi-year national commitment"` across 2023–2027), and **La Caisse / Cologix** `MTL8` operational update (21 MW, CAD 240M `"Senior debt financing"`).
- New city/county/metro reference coordinates are resolved programmatically from GeoNames (`cities.json` 1.1.67, CC BY 4.0) while reusing existing `us.json` and `us_colocation.json` location IDs to preserve uniqueness. Only exact single-project capital commitments enter the comparable CAD (`CAD 645M`, 2 projects) and USD (`USD 27.057B`, 9 projects) totals.


### Operating status review

On December 21, 2026 the review added 44 status confirmations. [CoreSite](https://www.coresite.com/data-centers/locations) describes an operated estate and names 28 matching facility codes. Its original directory observation remains dated December 20. Meta announcements use publication dates. Google location histories and the [IREN operating portfolio](https://iren.com/volumes/documents/IREN-Limited-Modern-Slavery-Statement-2024-Updated.pdf#page=3) use the review date where the precise publication day was unavailable. Operational means the operator has reported service at the site. It does not imply full capacity, completion of all phases or present utilization.

## Location references

Run `python postal_review.py 2025_Gaz_zcta_national.zip` from backend with the [2025 Census national ZCTA Gazetteer](https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.2025.html). Operator directory addresses provide the ZIP. Internal points represent statistical areas, never building coordinates. Only city-level records within 25 km of the reference point qualify. [Canadian Geographical Names Database](https://geonames.nrcan.gc.ca/search-place-names/unique?id=JBZXG) supplies the Canal Flats village reference.

## Facility location review, 2026-12-21

Each reviewed location links to the operator page used for its address. Examples include [Equinix SV8](https://www.equinix.com/data-centers/americas-colocation/united-states-colocation/silicon-valley-data-centers/sv8), [TierPoint Little Rock](https://www.tierpoint.com/data-centers/arkansas/little-rock/) and [Aligned](https://aligneddc.com/locations/). The [Census Geocoder](https://geocoding.geo.census.gov/geocoder/) current benchmark estimates positions from street ranges. Non-exact matches were checked against street text, with conflicting streets excluded. Multi-building campuses may use one published address. Operator map points, estimates, ZIP areas and city fallbacks all retain distinct accuracy labels. Coordinates do not identify entrances.

## Site evidence review, 2026-12-21

The original 495 unknown records now have 33 operational, 10 under construction, three in development, three completed, one announced, 328 likely operational and 117 unknown. The two unresolved Canadian entries are STACK Calgary and TOR01. Status refers to the latest supported milestone at the project or campus. An undated directory observation can establish identity but cannot erase an older status report.

- Operation requires a direct report of service or measured operating data, such as [Google's campus PUE table on page 95](https://sustainability.google/files/1699a2e19277e478b38a659f00cb38398a836e8c/download-1699a2e1.pdf#page=95). The first building may be serving users while other phases are being built.
- Likely operational is an inference. Signals include site-level audits with support services, active carrier connections and facility operations information. Examples include [Equinix DC1](https://www.equinix.com/data-centers/americas-colocation/united-states-colocation/washington-dc-data-centers/dc1) and [Megaport service locations](https://api.megaport.com/v2/locations). Marketing claims and service specifications can precede commissioning. Keep these records separate in operational totals.
- Completed can mean occupancy clearance for a specific building, as with [Mesa permit PMT23-13926](https://data.mesaaz.gov/resource/2gkz-7z4f.json?permit_number=PMT23-13926). The municipal point represents the permit location. A groundbreaking establishes a construction start only.
- Roles remain specific to the disclosed scope. See [DAWCO's MTL8 award](https://www.dawco.ca/en/news/dawco-wins-major-green-and-sustainable-contract-with-cologix) and [DataBank's MSP3 project team](https://www.databank.com/resources/press-releases/databank-announces-groundbreaking-on-its-third-data-center-in-minnesota/). A construction information contact is recorded as a partner, without assuming a general contract.
- Later location checks added 18 Census street estimates, three Canadian address estimates (including two interpolated by the [Canadian Geolocator](https://www.geolocator.api.geo.ca/)) and the Mesa permit point. Search by market or published street. Multiple companies can share a building.

## Site follow-up on 21 December 2026

The review covers 117 unknown and 328 likely operational records. It preserves earlier claims. A dated publication can appear earlier in the timeline. Evidence captured as a review without an assigned publication date appears on the review day. Neither date is an assumed commissioning date.

- Operational describes evidence of service at the named site during the period reported. [ENERGY STAR](https://www.energystar.gov/buildings/certified-data-centers) certifications and facility-level service audits can establish historical operation. They cannot confirm present availability, future phases or full utilization. Review the period in the evidence summary.
- Network references include [AWS](https://aws.amazon.com/directconnect/locations/), [Google Cloud](https://docs.cloud.google.com/network-connectivity/docs/interconnect/concepts/choosing-colocation-facilities), [Microsoft](https://learn.microsoft.com/en-us/azure/expressroute/expressroute-locations-providers) and [Megaport](https://go.megaport.com/data-center-connections). A matching active interconnection corroborates service. Multiple pages describing the same service count as one signal. The DataBank carrier marketplace describes orderable connections. Those listings alone are insufficient to establish occupancy.
- [Equinix's Verizon transaction](https://newsroom.equinix.com/2017-05-01-Equinix-Completes-Acquisition-of-29-Data-Centers-from-Verizon) maps old site codes to new ones. A portfolio transaction, environmental certificate or directory listing can support likely operation. H5 Nashville remains unresolved because [the operator](https://h5datacenters.com/colocation.html) lists 211 Commerce Street while [Baxtel](https://baxtel.com/data-center/h5-nashville) reports closure.
- Construction roles are scoped to the work reported. Examples include [Loudoun permits](https://www.loudoun.gov/DocumentCenter/View/143354/Building-Permits-Issued-2018-11November-1-30th), [Toronto DH120](https://canada.constructconnect.com/dcn/certificates-and-notices/18F8008B-197F-4D31-902B-285BC15CE915) and [ATL5 and ATL6 fabrication](https://lsc-pagepro.mydigitalpublication.com/publication/?i=864572&p=28&view=issueViewer). A contractor count includes contractor and construction manager roles. The wider design and delivery list also covers engineering, architecture, commissioning, fabrication and named construction partners.
- [Loudoun County address points](https://logis.loudoun.gov/gis/rest/services/COL/LandRecords/MapServer/2) identify addresses. Other sources include the [US Census Geocoder](https://geocoding.geo.census.gov/geocoder/), [Canadian Geolocator](https://www.geolocator.api.geo.ca/), operator sheets and directory estimates. A point can represent a campus, intersection or street. The CAL-1 and VAN-3 operator sheets give unsigned longitude magnitudes, interpreted as west in Canada. The four records at 151 Front Street West share a building point. Fort Gillem remains at city precision for ATL15 and ATL16 pending individual building locations.

## AI campuses and facility use

- The 21 December 2026 review adds 11 developments. [Local reporting](https://www.actionnews5.com/2026/11/06/spacexai-build-2-more-ai-data-centers-southaven/) distinguishes three Memphis and three Southaven facilities. Colossus 2 also refers to a wider compute cluster. We count its Memphis property once and exclude cluster totals, the power plant and property transfers from investment totals. The two [Southaven conversions](https://www.datacenterdynamics.com/en/news/spacexai-launching-two-additional-data-center-campuses-in-mississippi-to-further-expand-colossus-2/) have different intended workloads. Opening targets do not establish service.
- The [Lambda announcement](https://lambda.ai/blog/lambda-edgeconnex-dc-pr) covers a new Chicago build and an existing Atlanta deployment. The earlier Chicago service does not have a separate verified property in this pass. Atlanta and Chicago use market points. Saline uses a township reference. Street estimates use US Census ranges, except the former shooting range reference which uses its historical place listing.
- The [NEST purchase](https://www.datacenterdynamics.com/en/news/coreweave-acquires-nest-data-center-for-322m-at-life-sciences-campus-in-new-jersey/) and [Ellendale lease](https://ir.applieddigital.com/news-events/press-releases/detail/123/applied-digital-announces-250mw-ai-data-center-lease-with) change the parties attached to a property without creating additional developments. GPU service customers and cloud providers are separate from tenants and property owners.
- Facility uses overlap and include intended workloads. Colocation and hyperscale cloud include service-model classifications inferred from operator directories. Specific workload tags use dated evidence in ai_sites.json. High-performance computing is abbreviated HPC. The filter does not imply occupancy or eligibility for any specific service. Unclassified properties remain available in the unfiltered catalogue.

## Construction review and Early Signals · 2026-12-22

- [Construction review](construction-review.csv) covers the original cohort of 46. The catalogue stores each new finding in [construction39.json](../backend/app/construction39.json). Previously catalogued sources keep their original identifiers. An undated source enters history on its observation date.
- [Texas architectural barriers registrations](https://www.tdlr.texas.gov/TABS/Search/Project/TABS2026024110) describe a specific scope. Declared completion and estimated cost can change. The project revision calculation excludes these registrations. The profile retains the individual targets.
- [QScale](https://www.qscale.com/news/q01-building-b-60mw-ai-ready-infrastructure) gives a CAD budget for Building B. [Blackstone](https://www.blackstone.com/news/press/related-digital-announces-financing-for-16-billion-oracle-data-center-project-in-saline-township-michigan/) describes Saline project value and financing parties. A financing commitment may overlap an investment figure.
- [Early Signals](../frontend/src/signals.json) uses the public record date to filter the historical view. Check the [Alberta Utilities Commission decision](https://www.auc.ab.ca/featured/beacon-ai-centers-indus-project-thermal-power-plant/) for generation scope and [Virginia DEQ](https://www.deq.virginia.gov/Home/Components/Calendar/Event/5352/130?sortd=asc&sortn=EDate) for the public comment window. Neither establishes data centre commissioning.

## December 2026 status checks

- [BCE's first-quarter 2026 call](https://www.bce.ca/cs-assets/BCE_Q1_2026_Transcript.pdf-blta4de3e63a78ef8fd#page=17) confirms the first Kamloops location opened in June 2025 and used Groq technology in production. [Groq's licence announcement](https://groq.com/newsroom/groq-and-nvidia-enter-non-exclusive-inference-technology-licensing-agreement-to-accelerate-ai-inference-at-global-scale) and [NVIDIA's annual report](https://www.sec.gov/Archives/edgar/data/1045810/000104581026000038/a2026-annualxreportxwebxfi.pdf) distinguish technology rights and hiring from equity ownership. The TRU Hillside build has a separate record.
- [Mansfield DFW03](https://www.tdlr.texas.gov/TABS/Search/Project/TABS2024018570) lists January 27, 2026 for the registered work. Review completion is administrative. [Mansfield's April permits](https://www.mansfieldtexas.gov/ArchiveCenter/ViewFile/Item/555#page=33) document retaining wall work. Neither establishes service availability.

## Mexico · 25 December 2026

The [Mexican catalogue](../backend/app/mexico.json) links every claim to its publisher. Undated directories become visible on the review date. Current status means last reported, including historic opening reports. The records cover facilities, campuses and operator locations with an undisclosed building count. Coverage is partial.

- [KIO](https://kiodatacenters.com/ubicaciones) gives coordinates for 11 facilities. Other pins use GeoNames locality references, municipal centres or the Durango state capital. A street address alone does not establish a coordinate.
- [Microsoft](https://local.microsoft.com/communities/americas/mexico/) identifies two operating markets. Count each once. The [regional service announcements](../frontend/src/mexicoCloud.json) are tracked separately in Overview. Availability zones do not establish individual buildings.
- [GAYA](https://blog.gaya.mx/misioncritica-gaya?hs_amp=true) identifies work on QR01, QR02 and QR03. Its [Tultitlán portfolio](https://gaya.mx/kio-tultitlan/) gives a 2018 project finish. These links establish participation. They do not assign a general contract or every subsequent phase.
- The [CloudHQ campus](https://cloudhq.com/facilities/qro-campus/) has several buildings and overlapping financial estimates. Keep the campus together. Exclude lower bounds, expansions, mixed fibre budgets and multi-site transactions from exact project commitments. Keep MXN, USD and CAD separate.

### Site-level follow-up

The [Mexico review](MEXICO.md) records the status, geographic reference, disclosed capacity, expenditure and project team for each development. The original source records are preserved. The [first review](../backend/app/mexico_review.json) and [follow-up](../backend/app/mexico_followup.json) add evidence and refine map positions. Geography is a current reference layer independent of the selected historical date.
