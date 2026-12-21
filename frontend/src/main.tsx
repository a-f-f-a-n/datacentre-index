import {cached, read} from "./cache";
import {Divider} from "./Divider";
import Watch from "./Watch";
import { Profile } from "./Profile";
import { Navigation } from "./Navigation";
import { Management } from "./Management";
import {
  useRef,
  useMemo,
  useState,
  useEffect,
  useCallback,
  lazy,
  Suspense,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Menu,
  Server,
  Play,
  Pause,
  Search,
  Sun,
  Moon,
  X,
  PanelLeft,
  MapPin,
  ExternalLink,
  ArrowUpRight,
} from "lucide-react";
import {batches,evidence} from "./batches";
import { place, type Edge, type Detail, type Project } from "./data";
import "@fontsource-variable/inter";
import "@fontsource/ibm-plex-mono/500.css";
import "./style.css";
import "./workspace.css";
const Research = lazy(() => import("./Research"));
const Analytics = lazy(() => import("./Analytics"));
const Graph = lazy(() => import("./Graph"));
const Atlas = lazy(() => import("./Atlas").then((m) => ({ default: m.Atlas })));
type Snapshot = {
  company_lookup:boolean;
  approximate:boolean;
  companies: string[];
  finance: import("./Finance").Totals;
  total: number;
  items: Project[];
  markers: Project[];
  regions: string[];
  statuses: string[];
};

const params = new URLSearchParams(location.search);
const today = new Date().toISOString().slice(0, 10);
function App() {
  const [density,setDensity]=useState(localStorage.density || "comfortable");
  const [rows, setRows] = useState<Project[]>([]),
    [error, fail] = useState(""),
    [loading, busy] = useState(true);
  const [watch, follow] = useState<string[]>(
    JSON.parse(localStorage.watch || "[]"),
  );
  function changeWatch(id: string) {
    const next = watch.includes(id)
      ? watch.filter((v) => v !== id)
      : [...watch, id];
    localStorage.watch = JSON.stringify(next);
    follow(next);
  }
  useEffect(() => {
    if (!watch.length) return;
    fetch("/api/redirects")
      .then((r) => r.json())
      .then(({ project, company }) => {
        const old = JSON.parse(localStorage.watch || "[]") as string[];
        const next = [
          ...new Set(
            old.map((w) =>
              w.startsWith("Company · ")
                ? "Company · " + (company[w.slice(10)] ?? w.slice(10))
                : (project[w] ?? w),
            ),
          ),
        ];
        localStorage.watch = JSON.stringify(next);
        follow(next);
      })
      .catch(() => {});
  }, []);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [date, setDate] = useState(params.get("date") || today);
  const [bounds, setBounds] = useState(""),
    [viewport, restrict] = useState(false);
  const [actual, reconstruct] = useState(params.get("mode") === "actual");
  const [speed, pace] = useState(1200),
    [saved, save] = useState<string[]>(JSON.parse(localStorage.views || "[]"));
  const [company, pick] = useState(params.get("company") || ""),
    [exclude, omit] = useState(params.get("exclude") === "true");
  const [sort, order] = useState<"name" | "region" | "last_reported_status">(
    params.get("sort")==="region"?"region":params.get("sort")==="last_reported_status"?"last_reported_status":"name",
  );
  const [playing, play] = useState(false);
  const year = Number(date.slice(0, 4)),
    end = Number(today.slice(0, 4));
  const currentQuery=useRef("");
  const dayFor=(y:number)=>y>=end?today:y+"-12-31";
  const jump = (y:number)=>setDate(dayFor(y));
  useEffect(()=>{
    const pause=()=>{if(document.hidden)play(false)};
    document.addEventListener("visibilitychange",pause);
    return ()=>document.removeEventListener("visibilitychange",pause);
  },[]);
  useEffect(() => {
    if (!playing || loading) return;
    if (year >= end || error) {
      play(false);
      return;
    }
    const next=new URLSearchParams(currentQuery.current);
    next.set("as_of",dayFor(year+1));
    next.set("page","0");
    const controller=new AbortController();
    // Speculate one step ahead only. A normal foreground read retries failures.
    void read<Snapshot>("/api/explore?"+next,controller.signal).catch(()=>{});
    const timer=setTimeout(()=>jump(year+1),speed);
    return ()=>{clearTimeout(timer);controller.abort()};
  }, [playing, loading, date, speed, error]);
  const [ranges,setRanges]=useState<Record<string,string>>(()=>Object.fromEntries(
    ["min_mw","max_mw","min_cost","max_cost","currency","since"].flatMap(k=>params.get(k)?[[k,params.get(k)!]]:[])));
  const changeRange=(k:string,v:string)=>setRanges(old=>{
    const next={...old};if(v)next[k]=v;else delete next[k];return next;
  });
  const [q, search] = useState(params.get("q") || ""),
    [country, setCountry] = useState(params.get("country") || ""),
    [region, filter] = useState(params.get("region") || ""),
    [status, setStatus] = useState(params.get("status") || "");
  const [light, toggle] = useState(localStorage.theme === "light"),
    [side, show] = useState(
      innerWidth > 800 && localStorage.results !== "false",
    );
  const [navigation, nav] = useState(localStorage.navigation !== "false");
  useEffect(() => {
    localStorage.navigation = String(navigation);
    if (innerWidth > 800) localStorage.results = String(side);
  }, [navigation, side]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (location.hash) location.hash = "";
        else show(false);
      }
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !(e.target instanceof HTMLElement && e.target.closest("input,textarea,select,[contenteditable]"))) {
        e.preventDefault();
        document.querySelector<HTMLInputElement>("header input")?.focus();
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  const [view, open] = useState(params.get("view") || "Map");
  const [code, choose] = useState(location.hash.slice(1)),
    [detail, setDetail] = useState<Detail>();
  const profile=useRef<HTMLElement>(null);
  const opener=useRef<HTMLElement|null>(null);
  useEffect(()=>{
    if(code){
      if(!opener.current && document.activeElement instanceof HTMLElement)opener.current=document.activeElement;
      profile.current?.focus({preventScroll:true});
    }else if(opener.current){
      const target=opener.current.isConnected?opener.current:document.querySelector<HTMLElement>("header input");
      target?.focus({preventScroll:true});
      opener.current=null;
    }
  },[code]);
  const camera=useRef(params.get("camera")||"");
  const mapReady = useRef(false);
  const onZoom = useCallback((value: number) => {
    if (mapReady.current) zoomTo(value);
  }, []);
  const [snapshot, setSnapshot] = useState<Snapshot>(),
    [page, turn] = useState(0),
    [zoom, zoomTo] = useState(4);
  const needsLinks = !["Map","Developments"].includes(view);
  const financial = view === "Analytics" || view === "Investment";
  const mapZoom = (snapshot?.total ?? 0)>320 ? zoom : 4;
  const box = viewport && view === "Map" ? bounds : "";
  useEffect(
    () => turn(0),
    [date, q, company, country, region, status, sort, exclude, actual, box, ranges],
  );
  const select = useCallback((p: Project) => {
    location.hash = p.id;
  }, []);
  useEffect(() => {
    const change = () => choose(location.hash.slice(1));
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    history.replaceState(
      null,
      "",
      "?" +
        new URLSearchParams({
          ...ranges,
          sort,
          date,
          q,
          country,
          region,
          status,
          view,
          company,
          exclude: String(exclude),
          mode: actual ? "actual" : "known",
        }) +
        location.hash,
    );
    localStorage.theme = light ? "light" : "dark";
  }, [date, q, country, region, status, view, light, company, exclude, actual, ranges, sort]);
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({
      ...ranges,
      financial: String(financial),
      as_of: date,
      q: q.trim(),
      company,
      country,
      region,
      status,
      sort,
      exclude: String(exclude),
      actual: String(actual),
      bbox: box,
      zoom: String(mapZoom),
      page: String(page),
    });
    busy(true);
    fail("");
    const { signal } = controller;
    currentQuery.current=query.toString();
    const url = "/api/explore?" + query;
    const timer = setTimeout(async () => {
      try {
        const hit = await read<Snapshot>(url,signal);
        if (signal.aborted) return;
        mapReady.current = true;
        setSnapshot(hit);
        const all = hit.total<=320 ? hit.markers : needsLinks ?
          await batches(hit.total ? Math.ceil(hit.total/1000) : 0, signal,
            i=>read<Project[]>(url+"&research_page="+i,signal)) : hit.items;
        if(!signal.aborted)setRows(all);
      } catch {
        if (!signal.aborted) {
          fail("Could not load catalogue. Check the API connection.");
          setRows([]);
          setSnapshot(undefined);
        }
      } finally {
        if (!signal.aborted) busy(false);
      }
    }, cached(url) ? 0 : 130);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    date,
    q,
    company,
    country,
    region,
    status,
    sort,
    exclude,
    actual,
    box,
    mapZoom,
    ranges,
    page,
    financial,
    needsLinks,
  ]);
  const [linkError,setLinkError]=useState(false);
  useEffect(()=>{
    setEdges([]);setLinkError(false);
    if(!needsLinks || !rows.length)return;
    const controller=new AbortController();
    evidence<Edge>("/api/relationships?as_of="+date,rows,controller.signal)
      .then(data=>{if(!controller.signal.aborted)setEdges(data)})
      .catch(()=>{if(!controller.signal.aborted)setLinkError(true)});
    return ()=>controller.abort();
  },[needsLinks,date,rows]);
  useEffect(() => {
    setDetail(undefined);
    if (!code) return;
    const controller = new AbortController();
    fetch("/api/projects/" + encodeURIComponent(code) + "?as_of=" + date, {
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then(setDetail)
      .catch(() => {});
    return () => controller.abort();
  }, [code, date]);
  const [recent, remember] = useState<string[]>(
    JSON.parse(localStorage.recent || "[]"),
  );
  const suggestions = useMemo(
    () => [
      ...new Set([
        ...recent,
        ...rows.flatMap((r) => [r.name, r.metro, r.region]),
        ...(snapshot?.companies || []),
      ]),
    ],
    [recent, rows, snapshot],
  );
  const results = snapshot?.items || [];
  const total = snapshot?.total ?? 0;
  const pager =
    total > 100 ? (
      <div className="pager">
        <button disabled={!page} onClick={() => turn(page - 1)}>
          Previous
        </button>
        <small>
          Page {page + 1} / {Math.ceil(total / 100)}
        </small>
        <button
          disabled={(page + 1) * 100 >= total}
          onClick={() => turn(page + 1)}
        >
          Next
        </button>
      </div>
    ) : null;
  const list = (
    <>
      {loading
        ? (results.length ? null : <div role="status" aria-label="Loading catalogue" className="loading-lines"/>)
        : error || (!results.length ? "No matching developments" : null)}
      {results.map((p) => (
        <button
          key={p.id}
          className={"row " + (code === p.id ? "chosen" : "")}
          onClick={() => select(p)}
        >
          <i className={p.last_reported_status} />
          <div>
            <b>{p.name}</b>
            <small>
              {place(p)} · {p.region} · {p.country}
            </small>
          </div>
          <small>{p.last_reported_status}</small>
          <ArrowUpRight />
        </button>
      ))}
    </>
  );
  return (
    <main data-density={density} className={light ? "light" : ""}>
      <header>
        <button
          title={navigation ? "Hide navigation" : "Show navigation"}
          aria-expanded={navigation}
          onClick={() => nav(!navigation)}
        >
          <Menu />
        </button>
        <strong>
          <Server />
          Datacentre Index
        </strong>
        <button
          title={side ? "Hide results" : "Show results"}
          aria-expanded={side}
          onClick={() => show(!side)}
        >
          <PanelLeft />
        </button>
        <label>
          <Search />
          <input
            type="search"
            aria-label="Global search"
            list="suggestions"
            onKeyDown={(e) => {
              if (e.key === "Enter" && q.trim()) {
                const next = [...new Set([q, ...recent])].slice(0, 8);
                remember(next);
                localStorage.recent = JSON.stringify(next);
                if (total === 1 && results.length === 1) select(results[0]);
              }
            }}
            placeholder="Search projects, companies, cities…"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <datalist id="suggestions">
            {suggestions.slice(0, 500).map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
          <kbd>/</kbd>
        </label>
        <button title="Switch theme" onClick={() => toggle(!light)}>
          {light ? <Moon /> : <Sun />}
        </button>
      </header>
      <section>
        {navigation && (
          <Navigation
            view={view}
            open={(v) => {
              open(v);
              if (innerWidth < 801) show(false);
            }}
          />
        )}
        {side && (
          <aside aria-label="Development results" className="directory">
            <h2>
              Developments <span aria-live="polite" aria-atomic="true">{total}</span>
              <button aria-label="Close results" title="Close results" onClick={() => show(false)}>
                <X />
              </button>
            </h2>
            <div className="filters">
              <button
                onClick={() => {
                  setRanges({});
                  setCountry("");
                  restrict(false);
                  filter("");
                  setStatus("");
                  search("");
                  pick("");
                  omit(false);
                }}
              >
                Reset
              </button>
              <div className="countries" role="group" aria-label="Country">
                {[["","All"],["CA","Canada"],["US","United States"]].map(([value,label])=>(
                  <button key={value} aria-pressed={country===value} onClick={()=>{
                    if(value===country)return;
                    camera.current="";setCountry(value);filter("");pick("");omit(false);restrict(false);turn(0);
                    if(code)location.hash="";
                  }}>{label}</button>
                ))}
              </div>
              <select
                aria-label="State or province"
                value={region.includes("|")?"":region}
                onChange={(e) => filter(e.target.value)}
              >
                <option value="">{country==="US"?"All states":country==="CA"?"All provinces":"State / province"}</option>
                {(snapshot?.regions || []).map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
              <select
                aria-label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">All statuses</option>
                {(snapshot?.statuses || []).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              {view === "Map" && (
                <label>
                  <input
                    type="checkbox"
                    checked={viewport}
                    onChange={(e) => restrict(e.target.checked)}
                  />
                  Search visible map
                </label>
              )}
              {(region||company||Object.keys(ranges).length>0||snapshot?.approximate)&&<div className="chips">
                {snapshot?.approximate&&<small role="status">Showing similar spellings</small>}
                {([ [region,filter],[company,pick] ] as const).map(([v,set])=>v.split("|").filter(Boolean).map(name=>
                  <button key={v+name} onClick={()=>set(v.split("|").filter(n=>n!==name).join("|"))}>{v===company&&exclude?"Exclude ":""}{name} ×</button>))}
                {Object.entries(ranges).map(([k,v])=><button key={k} onClick={()=>changeRange(k,"")}>{k.replace("_"," ")} {v} ×</button>)}
              </div>}
              <details>
                <summary>More filters & saved views</summary>
                <select aria-label="List density" value={density} onChange={e=>{setDensity(e.target.value);localStorage.density=e.target.value}}>
                  <option value="comfortable">Comfortable rows</option><option value="compact">Compact rows</option>
                </select>
                {snapshot?.company_lookup && <small>Showing up to 250 companies. Use global search to narrow the list.</small>}
                <select
                  aria-label="Company filter"
                  value={company.includes("|")?"":company}
                  onChange={(e) => pick(e.target.value)}
                >
                  <option value="">All companies</option>
                  {(snapshot?.companies || []).map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                {([["region",region,filter,snapshot?.regions],["company",company,pick,snapshot?.companies]] as const).map(([key,value,set,options])=>
                  value&&<select key={key} aria-label={"Add "+key} value="" onChange={e=>{if(e.target.value)set(value+"|"+e.target.value)}}>
                    <option value="">+ Add {key}</option>
                    {options?.filter(n=>!value.split("|").includes(n)).map(n=><option key={n}>{n}</option>)}
                  </select>)}
                <label>
                  <input
                    type="checkbox"
                    checked={exclude}
                    onChange={(e) => omit(e.target.checked)}
                  />
                  Exclude company
                </label>
                <div className="ranges">
                  <small>Any reported capacity · MW</small>
                  {["min_mw","max_mw"].map(k=><input key={k} type="number" min="0" step="any" placeholder={k.startsWith("min")?"Minimum":"Maximum"} aria-label={k.replace("_"," ")} value={ranges[k]||""} onChange={e=>changeRange(k,e.target.value)}/>)}
                  <small>Reported project investment</small>
                  <select aria-label="Investment currency" value={ranges.currency||"USD"} onChange={e=>changeRange("currency",e.target.value)}><option>USD</option><option>CAD</option></select>
                  {["min_cost","max_cost"].map(k=><input key={k} type="number" min="0" step="any" placeholder={k.startsWith("min")?"Minimum":"Maximum"} aria-label={k.replace("_"," ")} value={ranges[k]||""} onChange={e=>changeRange(k,e.target.value)}/>)}
                  <small>Evidence available since</small>
                  <input type="date" aria-label="Evidence since" max={date} value={ranges.since||""} onChange={e=>changeRange("since",e.target.value)}/>
                </div>
                <select
                  aria-label="Order by"
                  value={sort}
                  onChange={(e) => order(e.target.value as typeof sort)}
                >
                  <option value="name">Project name</option>
                  <option value="region">State / province</option>
                  <option value="last_reported_status">Status</option>
                </select>
                <button
                  onClick={() => {
                    const settings=new URLSearchParams(location.search);
                    if(view==="Map"&&camera.current)settings.set("camera",camera.current);
                    const next = [...new Set([...saved, "?"+settings])];
                    save(next);
                    localStorage.views = JSON.stringify(next);
                  }}
                >
                  Save view
                </button>
                {saved.map((url, i) => (
                  <div key={url}>
                    <a href={url}>
                      View {i + 1} · {new URLSearchParams(url).get("date")}
                    </a>
                    <button
                      onClick={() => {
                        const next = saved.filter((s) => s !== url);
                        save(next);
                        localStorage.views = JSON.stringify(next);
                      }}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </details>
            </div>
            {pager}
            <div className="entries">{list}</div>
          </aside>
        )}
        {side && <Divider panel="directory" />}
        <article>
          {total > 100 && view === "Developments" && (
            <div className="scope">
              Directory page · {rows.length} of {total}
              {pager}
            </div>
          )}
          {linkError && <div role="alert">Company links unavailable. Project data is still available.</div>}
          <Suspense fallback="Loading…">
            {[
              "Companies",
              "Contractors",
              "Sources",
              "News",
              "Timeline",
              "Construction",
              "Investment",
              "Overview",
            ].includes(view) ? (
              <Research
                key={view}
                view={view}
                date={date}
                rows={rows}
                edges={edges}
                select={select}
              />
            ) : view === "Management" ? (
              <Management rows={rows} edges={edges} />
            ) : view === "Watchlist" ? (
              <Watch
                rows={rows}
                edges={edges}
                date={date}
                watch={watch}
                toggle={changeWatch}
              />
            ) : view === "Analytics" ? (
              <Analytics
                totals={snapshot?.finance || {}}
                date={date}
                edges={edges}
                rows={rows}
              />
            ) : view === "Relationships" ? (
              <Graph rows={rows} edges={edges} select={select} />
            ) : view === "Map" ? (
              <Atlas camera={camera} country={country}
                bounds={setBounds}
                zoomTo={onZoom}
                drill={() => restrict(true)}
                rows={snapshot?.markers || []}
                selected={detail || undefined}
                select={select}
              />
            ) : (
              <div className="sheet">
                <h1>Developments</h1>
                {list}
              </div>
            )}
          </Suspense>
        </article>
        {code && <Divider panel="profile" />}
        {code && (
          <aside aria-label="Development profile" tabIndex={-1} ref={profile} className="profile">
            <h2>
              Development · {code}
              <button aria-label="Close" title="Close" onClick={() => (location.hash = "")}>
                <X />
              </button>
            </h2>
            {detail ? (
              <>
                <h1>{detail.name}</h1>
                <button onClick={() => changeWatch(code)}>
                  {watch.includes(code) ? "Unfollow" : "Follow development"}
                </button>
                <div className="location">
                  <MapPin />
                  <div>
                    {detail.location_source && (
                      <a
                        href={detail.location_source}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {detail.street || "Project registry"}
                        <ExternalLink />
                      </a>
                    )}
                    {place(detail)} · {detail.region} · {detail.country}
                    <small>{detail.accuracy}</small>
                  </div>
                </div>
                <h2>
                  Last reported <span>{detail.last_reported_status}</span>
                </h2>
                <Profile key={detail.id} p={detail} rows={rows} />
              </>
            ) : (
              "No evidence loaded for this date."
            )}
          </aside>
        )}
      </section>
      <footer>
        <button
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => {
            if (year >= end) jump(2005);
            play(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <div className="years">
          <input
            aria-label="Knowledge year"
            type="range"
            min="2005"
            max={end}
            value={year}
            onChange={(e) => {
              play(false);
              jump(+e.target.value);
            }}
          />
          <div>
            {[2005, 2010, 2015, 2020, end].map((y) => (
              <button key={y} onClick={() => {play(false);jump(y)}}>
                {y}
              </button>
            ))}
          </div>
        </div>{" "}
        <select
          aria-label="Playback speed"
          value={speed}
          onChange={(e) => pace(+e.target.value)}
        >
          <option value="2400">0.5×</option>
          <option value="1200">1×</option>
          <option value="600">2×</option>
        </select>
        <select
          aria-label="Status clock"
          value={String(actual)}
          onChange={(e) => reconstruct(e.target.value === "true")}
        >
          <option value="false">Known by</option>
          <option value="true">Event date first</option>
        </select>
        <input
          aria-label="Catalogue date"
          type="date"
          max={today}
          value={date}
          onChange={(e) => {play(false);setDate(e.target.value || today)}}
        />
      </footer>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
