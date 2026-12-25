import { useEffect, useRef, useState } from "react";
import {
  Map,
  Marker,
  NavigationControl,
  FullscreenControl,
  Popup,
  LngLatBounds,
  type StyleSpecification,
} from "maplibre-gl";
import { LocateFixed, Layers } from "lucide-react";
import "maplibre-gl/dist/maplibre-gl.css";
import { feature } from "topojson-client";
import world from "./north.json";
import { place, points, type Project } from "./data";
import { readString, writeString } from "./storage";

const canada = new LngLatBounds([-128, 40], [-61, 56]);
const unitedStates = new LngLatBounds([-125, 26], [-72, 49]);
const mexico = new LngLatBounds([-118, 14], [-86, 33]);
const northAmerica = new LngLatBounds([-128, 16], [-61, 57]);
const overviewPadding = (bounds: LngLatBounds) => bounds === canada ? 32 : {top:32,left:32,right:32,bottom:58};
const BASEMAPS = ["liberty", "positron", "dark"];
function offlineStyle(light: boolean): StyleSpecification {
  return {
    version: 8,
    sources: {
      land: {
        type: "geojson",
        data: feature(world as any, world.objects.countries as any),
        attribution: "Natural Earth · GeoNames CC BY 4.0",
      },
    },
    layers: [
      {
        id: "sea",
        type: "background",
        paint: { "background-color": light ? "#dce3ea" : "#0d0e11" },
      },
      {
        id: "land",
        source: "land",
        type: "fill",
        paint: { "fill-color": light ? "#efece5" : "#181a20" },
      },
      {
        id: "border",
        source: "land",
        type: "line",
        paint: { "line-color": light ? "#b8b3a7" : "#30343e" },
      },
    ],
  };
}
type Position = [number, number];
function position(p: Project): Position {
  return p.longitude != null && p.latitude != null
    ? [p.longitude, p.latitude]
    : points[place(p)];
}
// Use the most represented metro for a regional group, then the specific city
// once the group separates into individual municipalities.
function groupName(items: Project[]) {
  const cities = new Set(items.map(place));
  if (cities.size === 1) return place(items[0]);
  const weights = new globalThis.Map<string, number>();
  for (const item of items) {
    const name = item.metro || place(item);
    weights.set(name, (weights.get(name) || 0) + (item.weight || 1));
  }
  const ranked = [...weights].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "en-CA"),
  );
  if (ranked.length === 2 && ranked[0][1] === ranked[1][1]) {
    return ranked.map(([name]) => name).join(" / ");
  }
  return ranked[0][0];
}

function normalize(name: string) {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/ city$/, "");
}

// Use actual pin locations at every zoom. A basemap city label can stand in
// for a national group, but cannot identify multiple sites within that city.
function labelMarkers(m: Map, markers: Marker[]) {
  const zoom = m.getZoom();
  const overview = zoom < 6;
  const container = m.getContainer();
  const { clientWidth: width, clientHeight: height } = container;
  const warning = container.parentElement?.querySelector(".warning");
  const measure = document.createElement("canvas").getContext("2d");
  if (measure) measure.font = overview ? '600 11px "Inter Variable", sans-serif' : '500 10.5px "IBM Plex Mono", monospace';
  const pins = markers.flatMap((marker) => {
    const el = marker.getElement();
    delete el.dataset.caption;
    el.querySelector(".leader")?.remove();
    const { x, y } = m.project(marker.getLngLat());
    return x >= 0 && y >= 0 && x <= width && y <= height ? [{ x, y, el }] : [];
  });
  const used: { x: number; y: number; w: number }[] = [];
  const base = new globalThis.Map<string, {x:number;y:number}[]>();
  if (overview && m.isStyleLoaded()) {
    for (const f of m.queryRenderedFeatures()) {
      if (
        f.sourceLayer !== "place" ||
        f.layer.type !== "symbol" ||
        !f.layer.layout?.["text-field"]
      )
        continue;
      if (f.geometry.type !== "Point") continue;
      const point = m.project(f.geometry.coordinates as Position);
      // Country labels often wrap to two lines on the continental map.
      if (f.properties.class === "country" || f.layer.id.includes("country")) {
        used.push({x:point.x,y:point.y-7,w:52},{x:point.x,y:point.y+7,w:52});
      }
      for (const key of ["name", "name:en", "name_en"]) {
        if (!f.properties[key]) continue;
        const name = normalize(f.properties[key]);
        const positions = base.get(name) || [];
        positions.push(point);
        base.set(name,positions);
      }
    }
  }
  const repeated = new Set<string>(),
    seen = new Set<string>();
  for (const { el } of pins) {
    const city = normalize(el.dataset.city || "");
    if (seen.has(city)) repeated.add(city);
    seen.add(city);
  }
  // Give pins with the fewest free slots first choice. Short identifiers
  // remain available where the full project name will not fit.
  const labels = pins.flatMap(({ el, x, y }) => {
    const city =
      !overview && el.dataset.city === "Montreal"
        ? "Montréal"
        : el.dataset.city;
    if (!city) return [];
    const multiple = repeated.has(normalize(city));
    if (!multiple && base.get(normalize(city))?.some(p=>Math.hypot(x-p.x,y-p.y)<30)) return [];
    const site = el.dataset.site;
    const id = el.dataset.projects?.split(" ")[0];
    const names = new Set<string>();
    if (site && !overview) {
      if (
        zoom < 11 &&
        !multiple &&
        !normalize(site).includes(normalize(city))
      ) {
        names.add(city + " · " + site);
      }
      names.add(site);
      if (!multiple) names.add(city);
    } else {
      names.add(site && multiple ? city + " · " + id : city);
    }
    if (overview) {
      const compact = city.replace(/ County\b/g, " Co.").replace(/ Township\b/g, " Twp.");
      names.add(compact);
      if (compact.includes(" / ")) names.add(compact.split(" / ")[0]);
    }
    if (!overview && site && id && !id.startsWith("US-")) names.add(id);
    const candidates = (extended = false) => [...names].flatMap((text) => {
      if (!text) return [];
      const w =
        Math.ceil((measure?.measureText(text).width ?? text.length * 7) / 2) +
        6;
      // Search a finer grid only for stranded pins near the viewport edge.
      const offsets = extended ? Array.from({length: 31 * 25}, (_, i) =>
        [(i % 31 - 15) * 10, (Math.floor(i / 31) - 12) * 10]
      ) : [
        [0, 23],
        [0, -23],
        [w + 13, 0],
        [-w - 13, 0],
        [-w, -23],
        [w, -23],
        [-w, 23],
        [w, 23],
        ...[-16,16,-27,27].flatMap(dx=>[[dx,23],[dx,-23]]),
        [0, 43],
        [0, -43],
        [w + 13, 23],
        [-w - 13, 23],
        [w + 13, -23],
        [-w - 13, -23],
        [-w, 43],
        [w, 43],
        [-w, -43],
        [w, -43],
        // Work around controls and corners when a pin sits at the viewport edge.
        ...[-1, 1].flatMap((side) =>
          [0, 23, -23, 44, -44, 66, -66].flatMap((dy) =>
            [w + 32, w + 55, w + 78].map((distance) => [side * distance, dy]),
          ),
        ),
        ...[-66, 66, -88, 88].flatMap((dy) => [0, w, -w].map((dx) => [dx, dy])),
      ];
      return offsets.flatMap(([dx, dy]) => {
        const cx = x + dx,
          cy = y + dy;
        if (
          cx < w ||
          cx + w > width ||
          cy < 12 ||
          cy > height - 16 ||
          (cx + w > width - 48 && cy > height - 52) ||
          (cx - w < 345 && cy > height - 71 && warning) ||
          (cx - w < 280 && cy < 53) ||
          (cx + w > width - 48 && cy < 120) ||
          pins.some(
            (p) => Math.abs(p.x - cx) < w + 11 && Math.abs(p.y - cy) < 21,
          )
        )
          return [];
        return [{ text, x: cx, y: cy, w, dx, dy }];
      });
    });
    // Measure distance to the edge of the label. A long name can still
    // sit close to a marker when placed to its right or left.
    const preferred = names.values().next().value;
    const options = candidates().map(s=>({...s,cost:
      Math.hypot(Math.max(0, Math.abs(s.dx)-s.w), Math.max(0, Math.abs(s.dy)-9))
      + (s.text === preferred ? 0 : overview ? 9 : 32)
      + (s.dx && s.dy ? 4 : 0)
    })).sort((a,b)=>a.cost-b.cost);
    return [{ el, x, y, options, candidates, nearby:options.filter(s=>s.cost<27).length }];
  });
  labels.sort((a, b) => a.nearby - b.nearby || a.options.length - b.options.length);
  type Label = typeof labels[number];
  type Slot = ReturnType<Label["candidates"]>[number];
  // Sample long leaders and reject crossings in either direction before
  // accepting a distant label. Keep the denser fallback for narrow screens.
  function leaders(s:Slot) {
    const dx=Math.sign(s.dx)*Math.max(0,Math.abs(s.dx)-s.w);
    const dy=Math.sign(s.dy)*Math.max(0,Math.abs(s.dy)-9);
    const length=Math.hypot(dx,dy);
    const path:{x:number;y:number}[]=[];
    if(length>20)for(let i=9;i<length;i+=5)
      path.push({x:s.x-s.dx+dx*i/length,y:s.y-s.dy+dy*i/length});
    return path;
  }
  function layout(order:Label[]) {
    const occupied=used.slice();
    const lines:{x:number;y:number}[]=[];
    const placed:{el:HTMLElement;slot:Slot}[]=[];
    let cost=0;
    for(const {el,options,candidates} of order){
      const available=(s:Slot)=>!occupied.some(p=>Math.abs(p.x-s.x)<p.w+s.w && Math.abs(p.y-s.y)<20);
      const clear=(s:Slot)=>!lines.some(p=>Math.abs(p.x-s.x)<s.w && Math.abs(p.y-s.y)<9) &&
        !leaders(s).some(p=>pins.some(q=>Math.abs(p.x-q.x)<8 && Math.abs(p.y-q.y)<8 && Math.hypot(q.x-(s.x-s.dx),q.y-(s.y-s.dy))>1) ||
          occupied.some(q=>Math.abs(p.x-q.x)<q.w && Math.abs(p.y-q.y)<9) ||
          lines.some(q=>Math.abs(p.x-q.x)<4 && Math.abs(p.y-q.y)<4));
      const choice=options.find(s=>available(s)&&clear(s));
      const slot=choice ?? options.find(available);
      if(!slot){cost+=10000;continue}
      cost+=slot.cost**2+(choice?0:2500);
      occupied.push(slot);
      lines.push(...leaders(slot));
      placed.push({el,slot});
    }
    return {cost,placed,occupied};
  }
  let best=layout(labels);
  if(overview && labels.length<=65){
    for(const ordered of [[...labels].sort((a,b)=>a.y-b.y),[...labels].sort((a,b)=>b.y-a.y)]){
      const trial=layout(ordered);
      if(trial.cost<best.cost)best=trial;
    }
  }
  if(best.placed.length<labels.length){
    const assigned=new Set(best.placed.map(p=>p.el));
    for(const {el,candidates} of labels){
      if(assigned.has(el))continue;
      const slot=candidates(true).filter(s=>!best.occupied.some(p=>Math.abs(p.x-s.x)<p.w+s.w && Math.abs(p.y-s.y)<20))
        .sort((a,b)=>Math.hypot(a.dx,a.dy)-Math.hypot(b.dx,b.dy))[0];
      if(slot){best.placed.push({el,slot});best.occupied.push(slot)}
    }
  }
  for(const {el,slot} of best.placed){
    el.dataset.caption = slot.text;
    // Connect displaced labels to their marker, stopping at the text edge.
    const dx = Math.sign(slot.dx) * Math.max(0, Math.abs(slot.dx) - slot.w);
    const dy = Math.sign(slot.dy) * Math.max(0, Math.abs(slot.dy) - 9);
    const length = Math.hypot(dx, dy);
    if (length > 20) {
      const line = document.createElement("i");
      line.className = "leader";
      line.style.width = length - 7 + "px";
      line.style.transform =
        "rotate(" + Math.atan2(dy, dx) + "rad) translateX(7px)";
      el.append(line);
    }
    el.style.setProperty("--label-x", slot.dx + "px");
    el.style.setProperty("--label-y", slot.dy + "px");
    el.classList.toggle("local-label", !overview);
  }
}
const colors: Record<string,string> = {
  "Likely operational":"#386951",Operational:"#007452","Partially operational":"#006977",Completed:"#245ab4",
  "Under construction":"#a34608","In development":"#79409c",
  Announced:"#a62460",Proposed:"#806404",Unknown:"#586577",Mixed:"#172238",
};
function breakdown(items:Project[]){
  const totals:Record<string,number>={};
  for(const p of items){
    const counts=p.status_counts ?? {[p.last_reported_status || "Unknown"]:p.weight || 1};
    for(const [status,n] of Object.entries(counts)) totals[status]=(totals[status]||0)+n;
  }
  return Object.entries(totals).sort((a,b)=>b[1]-a[1]);
}

function groups(m: Map, rows: Project[]) {
  const clusters: { pos: Position; items: Project[]; box: LngLatBounds }[] = [];
  const zoom = m.getZoom();
  // Dense US markets need room for names at continental scale.
  // One cell per maximum search radius. The first matching anchor wins,
  // preserving stable labels even across a grid boundary.
  const cells = new globalThis.Map<string,{x:number;y:number;index:number}[]>();
  const usGap = zoom < 5 ? 48 : zoom < 6 ? 36 : 24;
  for (const p of rows) {
    const pos = position(p);
    if (!pos) continue;
    const screen = m.project(pos);
    const gap = p.country === "US" ? usGap : zoom < 6 ? 19 : 24;
    const x=Math.floor(screen.x/usGap), y=Math.floor(screen.y/usGap);
    let first=clusters.length;
    for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
      for(const a of cells.get(i+","+j) || []){
        if((p.country==="MX") !== (clusters[a.index].items[0].country==="MX"))continue;
        if(a.index<first && (screen.x-a.x)**2+(screen.y-a.y)**2 < gap**2)first=a.index;
      }
    }
    let group = clusters[first];
    if (!group) {
      group = { pos, items: [], box: new LngLatBounds(pos, pos) };
      const cell=x+","+y;
      const anchors=cells.get(cell) || [];
      anchors.push({x:screen.x,y:screen.y,index:first});
      cells.set(cell,anchors);
      clusters.push(group);
    }
    group.items.push(p);
    if (p.extent) group.box.extend(new LngLatBounds(p.extent));
    else group.box.extend(pos);
  }
  return clusters;
}
export function Atlas({
  camera,
  country,
  rows,
  select,
  bounds,
  zoomTo,
  drill,
  selected,
  light = false,
}: {
  camera:{current:string};
  country:string;
  selected?: Project;
  zoomTo: (n: number) => void;
  drill: () => void;
  bounds: (v: string) => void;
  rows: Project[];
  select: (p: Pick<Project,"id">) => void;
  light?: boolean;
}) {
  const extent=country==="US"?unitedStates:country==="CA"?canada:country==="MX"?mexico:northAmerica;
  const activeExtent=useRef(extent);
  const container = useRef<HTMLDivElement>(null),
    map = useRef<Map | null>(null);
  const [colored,color]=useState(()=>readString("status-layer")==="on");
  const storedStyle = readString("basemap");
  const hasStoredStyle = BASEMAPS.includes(storedStyle);
  const manualStyle = useRef(hasStoredStyle);
  const lightRef = useRef(light);
  lightRef.current = light;
  const [style, change] = useState(() =>
    hasStoredStyle ? storedStyle : light ? "positron" : "dark",
  );
  const previous = useRef<{ center: Position; zoom: number } | null>(null);
  const [failed, warn] = useState(false);
  useEffect(() => {
    if (!manualStyle.current) change(light ? "positron" : "dark");
  }, [light]);
  useEffect(() => {
    const m = new Map({
      container: container.current!,
      renderWorldCopies: false,
      attributionControl: { compact: true },
      maxZoom: 18,
      maxBounds: [
        [-170, 9],
        [-51, 84],
      ],
      bounds: extent,
      fitBoundsOptions: { padding: overviewPadding(extent) },
      style: offlineStyle(light),
    });
    map.current = m;
    const [lng,lat,zoom,bearing,pitch]=camera.current.split(",").map(Number);
    if([lng,lat,zoom,bearing,pitch].every(Number.isFinite) && lng>=-170 && lng<=-51 && lat>=9 && lat<=84 && zoom>=0 && zoom<=18 && pitch>=0 && pitch<=60){
      m.jumpTo({center:[lng,lat],zoom,bearing,pitch});
    }
    function report(event?: unknown) {
      camera.current=[...m.getCenter().toArray(),m.getZoom(),m.getBearing(),m.getPitch()].join(",");
      const b = m.getBounds();
      if (event) zoomTo(Math.max(0, Math.floor(m.getZoom())));
      bounds(
        [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]
          .map((n) => n.toFixed(5))
          .join(","),
      );
    }
    m.on("moveend", report);
    report();
    // MapLibre starts compact credits expanded. Minimize them once if they
    // cover a pin, preserving the user's choice after any manual toggle.
    const credits = container.current!.querySelector(".maplibregl-ctrl-attrib");
    function stopChecking() {
      m.off("idle", checkCredits);
      credits?.removeEventListener("click", stopChecking);
    }
    function checkCredits() {
      if (!credits?.classList.contains("maplibregl-compact-show")) return;
      const rect = credits.getBoundingClientRect();
      const covered = Array.from(m.getContainer().querySelectorAll(".pin")).some(pin => {
        const r = pin.getBoundingClientRect();
        return r.right>rect.left && r.left<rect.right && r.bottom>rect.top && r.top<rect.bottom;
      });
      if (covered) {
        credits.classList.remove("maplibregl-compact-show");
        stopChecking();
      }
    }
    credits?.addEventListener("click", stopChecking);
    m.on("idle", checkCredits);
    m.addControl(new NavigationControl({ showCompass: false })).addControl(
      new FullscreenControl(),
    );
    const observer = new ResizeObserver(() => {
      const overview =
        m.getZoom() < 4.1 && Math.abs(m.getCenter().lng - activeExtent.current.getCenter().lng) < 1;
      m.resize();
      if (overview) m.fitBounds(activeExtent.current, { padding: overviewPadding(activeExtent.current), duration: 0 });
    });
    observer.observe(container.current!);
    return () => {
      stopChecking();
      observer.disconnect();
      m.remove();
    };
  }, []);
  useEffect(() => {
    if(activeExtent.current!==extent){
      activeExtent.current=extent;
      previous.current=null;
      map.current!.fitBounds(extent,{padding:overviewPadding(extent),duration:0});
    }
  },[extent]);
  useEffect(() => {
    const m = map.current!,
      controller = new AbortController();
    warn(false);
    fetch("https://tiles.openfreemap.org/styles/" + style, {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((spec: StyleSpecification) => {
        // Keep administrative boundaries legible on each map style.
        for (const layer of spec.layers) {
          if (style==="positron" && layer.type==="fill" && layer.id==="water") {
            layer.paint={...layer.paint,"fill-color":"#bdd6e5"};
          }
          if (layer.type==="line" && layer["source-layer"]==="boundary") {
            layer.paint={...layer.paint,"line-color":style==="dark"?"#758399":"#70879a","line-opacity":0.72};
            layer.minzoom=Math.min(layer.minzoom ?? 0,3);
          }
          if (layer.type==="symbol" && layer["source-layer"]==="place" && !layer.id.includes("country")) {
            // At continental scale our own captions identify the markets.
            layer.minzoom=Math.max(layer.minzoom ?? 0,6);
          }
        }
        if (!controller.signal.aborted) m.setStyle(spec, { diff: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          warn(true);
          m.setStyle(offlineStyle(lightRef.current), { diff: false });
        }
      });
    return () => controller.abort();
  }, [style]);
  useEffect(() => {
    if (failed && map.current) {
      map.current.setStyle(offlineStyle(light), { diff: false });
    }
  }, [light, failed]);
  useEffect(() => {
    const m = map.current!;
    if (selected && position(selected)) {
      previous.current ??= {
        center: m.getCenter().toArray(),
        zoom: m.getZoom(),
      };
      m.easeTo({
        center: position(selected),
        zoom: Math.max(m.getZoom(), selected.street ? 15 :
          selected.accuracy === "Directory map point" ? 13 :
          /^(Campus|Industrial park)/.test(selected.accuracy) ? 12 :
          selected.accuracy === "County" ? 8 : 10),
        duration: 500,
      });
    } else if (previous.current) {
      m.easeTo({ ...previous.current, duration: 350 });
      previous.current = null;
    }
  }, [selected]);
  useEffect(() => {
    const m = map.current!;
    let markers: Marker[] = [];
    const popup = new Popup({
      closeOnClick: false,
      offset: 14,
      maxWidth: "285px",
    });
    let lastZoom=-1;
    let retained=new globalThis.Map<string,Marker>();
    function draw() {
      const z=m.getZoom();
      if(z===lastZoom && !m.getPitch() && !m.getBearing()){
        labelMarkers(m,markers);
        return;
      }
      lastZoom=m.getPitch() || m.getBearing() ? -1 : z;
      const next=new globalThis.Map<string,Marker>();
      markers = groups(m, rows).map(({ pos, items, box }) => {
        const key=JSON.stringify([z<6,...items.map(p=>p.id)]);
        const existing=retained.get(key);
        if(existing){
          next.set(key,existing);
          return existing;
        }
        const el = document.createElement("button");
        const count = items.reduce((n, p) => n + (p.weight || 1), 0);
        el.className =
          "pin " +
          (count === 1 ? "single " : m.getZoom() < 6 ? "small " : "") +
          (items.some((p) => p.id === selected?.id || p.members?.some(v=>v.id===selected?.id)) ? "selected" : "");
        el.style.minWidth = count > 99 ? "29px" : "";
        el.textContent = count === 1 ? "" : String(count);
        const city = groupName(items);
        const parts=colored ? breakdown(items) : [];
        if(colored){
          const kind=parts.length===1?parts[0][0]:"Mixed";
          el.dataset.status=kind;
          el.style.backgroundColor=colors[kind] || colors.Unknown;
          el.style.color="white";
        }
        const summary =
          city +
          " · " +
          (count === 1 ? items[0].name : count + " developments") +
          (colored ? " | "+parts.map(([s,n])=>s+" "+n).join(", ") : "");
        const aggregate = items.some(p => (p.weight || 1)>1 && !p.members);
        const members=items.flatMap(p=>p.members || [{id:p.id,name:p.name,address:p.street || place(p)}]);
        const tooltip = document.createElement("span");
        tooltip.dataset.label = summary;
        el.setAttribute(
          "aria-label",
          summary + (aggregate ? " · Zoom to filter" : ""),
        );
        el.dataset.city = city;
        if (count === 1) el.dataset.site = items[0].name;
        el.dataset.projects = members.map((p) => p.id).join(" ");
        el.onpointerenter=el.onfocus=()=>{
          const screen=m.project(pos);
          tooltip.className=screen.x<120?"align-left":screen.x>m.getContainer().clientWidth-120?"align-right":"";
          tooltip.style.top=screen.y<60?"calc(100% + 7px)":"";
          tooltip.style.bottom=screen.y<60?"auto":"";
        };
        el.append(tooltip);
        function choose() {
          const menu = document.createElement("div");
          menu.className = "choices";
          members.forEach((p) => {
            const b = document.createElement("button");
            b.textContent = p.name;
            const address = document.createElement("small");
            address.textContent = p.address;
            b.append(address);
            b.onclick = () => {
              popup.remove();
              select(p);
            };
            menu.append(b);
          });
          popup.setLngLat(pos).setDOMContent(menu).addTo(m);
        }
        el.onclick = (e) => {
          e.stopPropagation();
          popup.remove();
          if (count === 1) return select(items[0]);
          const shared =
            box.getWest() === box.getEast() &&
            box.getNorth() === box.getSouth();
          if (
            !aggregate &&
            (shared || m.getZoom() >= 17.9 || e.shiftKey)
          )
            return choose();
          m.fitBounds(box, {
            padding: Math.min(70, m.getContainer().clientWidth / 5),
            maxZoom: 18,
            duration: 430,
          });
          if (aggregate) drill();
        };
        const marker=new Marker({ element: el }).setLngLat(pos).addTo(m);
        next.set(key,marker);
        return marker;
      });
      retained.forEach((marker,key)=>{if(!next.has(key))marker.remove()});
      retained=next;
      labelMarkers(m, markers);
    }
    const label = () => labelMarkers(m, markers);
    const dismiss = () => popup.remove();
    draw();
    m.on("idle", label);
    m.on("moveend", draw);
    m.on("click", dismiss);
    const moving=()=>m.getContainer().classList.add("moving");
    const settled=()=>m.getContainer().classList.remove("moving");
    m.on("movestart", moving);
    m.on("moveend", settled);
    m.on("movestart", dismiss);
    return () => {
      m.off("idle", label);
      m.off("moveend", draw);
      m.off("click", dismiss);
      m.off("movestart", moving);
      m.off("moveend", settled);
      settled();
      m.off("movestart", dismiss);
      markers.forEach((marker) => marker.remove());
      popup.remove();
    };
  }, [rows, select, selected?.id, colored]);
  return (
    <>
      <div
        className="atlas"
        data-basemap={failed ? (light ? "offline-light" : "offline-dark") : style}
        ref={container}
      />
      <div className="maptools">
        <button
          title={country==="US"?"Fit United States":country==="CA"?"Fit Canada":country==="MX"?"Fit Mexico":"Fit North America"}
          onClick={() => map.current?.fitBounds(extent, { padding: overviewPadding(extent) })}
        >
          <LocateFixed />
        </button>
        <label>
          <Layers />
          <select
            aria-label="Map style"
            value={style}
            onChange={(e) => {
              const next = e.target.value;
              manualStyle.current = true;
              writeString("basemap", next);
              change(next);
            }}
          >
            <option value="liberty">Streets</option>
            <option value="positron">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <button aria-pressed={colored} title="Color by status" onClick={()=>{
          writeString("status-layer",colored?"off":"on");
          color(!colored);
        }}>Status</button>
        {colored && <details className="status-key"><summary>Key</summary>
          <div>{breakdown(rows).map(([s,n])=><div key={s}>
            <i style={{background:colors[s]}}/>{s}<b>{n}</b>
          </div>)}<div><i style={{background:colors.Mixed}}/>Mixed cluster</div></div>
        </details>}
      </div>
      {failed && (
        <small className="warning">
          Street tiles unavailable · overview only
        </small>
      )}
    </>
  );
}
