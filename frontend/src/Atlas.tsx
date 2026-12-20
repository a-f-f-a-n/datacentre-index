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

const canada = new LngLatBounds([-128, 40], [-61, 56]);
const offline: StyleSpecification = {
  version: 8,
  sources: {
    land: {
      type: "geojson",
      data: feature(world as any, world.objects.countries as any),
      attribution: "Natural Earth · GeoNames CC BY 4.0",
    },
  },
  layers: [
    { id: "sea", type: "background", paint: { "background-color": "#c1dbe5" } },
    {
      id: "land",
      source: "land",
      type: "fill",
      paint: { "fill-color": "#eeede6" },
    },
    {
      id: "border",
      source: "land",
      type: "line",
      paint: { "line-color": "#9aabb3" },
    },
  ],
};
type Position = [number, number];
function position(p: Project): Position {
  return p.longitude != null && p.latitude != null
    ? [p.longitude, p.latitude]
    : points[place(p)];
}
function sharedAddress(items: Project[]) {
  const first = items[0].street;
  return first && items.every((p) => p.street === first) ? first : "";
}
function groups(m: Map, rows: Project[]) {
  const clusters: { pos: Position; items: Project[]; box: LngLatBounds }[] = [];
  const gap = m.getZoom() < 6 ? 19 : 24;
  for (const p of rows) {
    const pos = position(p);
    if (!pos) continue;
    const screen = m.project(pos);
    let group = clusters.find((g) => m.project(g.pos).dist(screen) < gap);
    if (!group) {
      group = { pos, items: [], box: new LngLatBounds(pos, pos) };
      clusters.push(group);
    }
    group.items.push(p);
    if (p.extent) group.box.extend(new LngLatBounds(p.extent));
    else group.box.extend(pos);
  }
  return clusters;
}
export function Atlas({
  rows,
  select,
  bounds,
  zoomTo,
  drill,
  selected,
}: {
  selected?: Project;
  zoomTo: (n: number) => void;
  drill: () => void;
  bounds: (v: string) => void;
  rows: Project[];
  select: (p: Project) => void;
}) {
  const container = useRef<HTMLDivElement>(null),
    map = useRef<Map | null>(null);
  const [style, change] = useState(localStorage.basemap || "liberty");
  const previous = useRef<{ center: Position; zoom: number } | null>(null);
  const [failed, warn] = useState(false);
  useEffect(() => {
    const m = new Map({
      container: container.current!,
      renderWorldCopies: false,
      maxZoom: 18,
      minZoom: 1,
      bounds: canada,
      fitBoundsOptions: { padding: 32 },
      style: offline,
    });
    map.current = m;
    function report(event?: unknown) {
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
    m.addControl(new NavigationControl({ showCompass: false })).addControl(
      new FullscreenControl(),
    );
    const observer = new ResizeObserver(() => {
      const overview =
        m.getZoom() < 4.1 && Math.abs(m.getCenter().lng + 94.5) < 1;
      m.resize();
      if (overview) m.fitBounds(canada, { padding: 32, duration: 0 });
    });
    observer.observe(container.current!);
    return () => {
      observer.disconnect();
      m.remove();
    };
  }, []);
  useEffect(() => {
    const m = map.current!,
      controller = new AbortController();
    localStorage.basemap = style;
    warn(false);
    fetch("https://tiles.openfreemap.org/styles/" + style, {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((spec) => {
        if (!controller.signal.aborted) m.setStyle(spec, { diff: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          warn(true);
          m.setStyle(offline, { diff: false });
        }
      });
    return () => controller.abort();
  }, [style]);
  useEffect(() => {
    const m = map.current!;
    if (selected && position(selected)) {
      previous.current ??= {
        center: m.getCenter().toArray(),
        zoom: m.getZoom(),
      };
      m.easeTo({
        center: position(selected),
        zoom: Math.max(m.getZoom(), selected.street ? 15 : 10),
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
    function draw() {
      markers.forEach((marker) => marker.remove());
      markers = groups(m, rows).map(({ pos, items, box }) => {
        const el = document.createElement("button");
        const count = items.reduce((n, p) => n + (p.weight || 1), 0);
        el.className =
          "pin " +
          (count === 1 ? "single " : m.getZoom() < 6 ? "small " : "") +
          (items.some((p) => p.id === selected?.id) ? "selected" : "");
        el.style.minWidth = count > 99 ? "29px" : "";
        el.textContent = count === 1 ? "" : String(count);
        el.title =
          count > items.length
            ? count + " developments · Zoom to filter"
            : items
                .map((p) => (p.street || place(p)) + " · " + p.name)
                .join(", ");
        el.setAttribute("aria-label", el.title);

        const tooltip = document.createElement("span");
        tooltip.dataset.label =
          count > items.length
            ? "Zoom to filter"
            : count === 1
              ? items[0].name
              : sharedAddress(items) ||
                count + " developments · Shift-click to list";
        el.append(tooltip);
        function choose() {
          const menu = document.createElement("div");
          menu.className = "choices";
          items.forEach((p) => {
            const b = document.createElement("button");
            b.textContent = p.name;
            const address = document.createElement("small");
            address.textContent = p.street || place(p);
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
            count === items.length &&
            (shared || m.getZoom() >= 17.9 || e.shiftKey)
          )
            return choose();
          m.fitBounds(box, {
            padding: Math.min(70, m.getContainer().clientWidth / 5),
            maxZoom: 18,
            duration: 430,
          });
          if (count > items.length) drill();
        };
        return new Marker({ element: el }).setLngLat(pos).addTo(m);
      });
    }
    const dismiss = () => popup.remove();
    draw();
    m.on("moveend", draw);
    m.on("click", dismiss);
    m.on("movestart", dismiss);
    return () => {
      m.off("moveend", draw);
      m.off("click", dismiss);
      m.off("movestart", dismiss);
      markers.forEach((marker) => marker.remove());
      popup.remove();
    };
  }, [rows, select, selected?.id]);
  return (
    <>
      <div className="atlas" ref={container} />
      <div className="maptools">
        <button
          title="Fit Canada"
          onClick={() => map.current?.fitBounds(canada, { padding: 32 })}
        >
          <LocateFixed />
        </button>
        <label>
          <Layers />
          <select
            aria-label="Map style"
            value={style}
            onChange={(e) => change(e.target.value)}
          >
            <option value="liberty">Streets</option>
            <option value="positron">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </div>
      {failed && (
        <small className="warning">
          Street tiles unavailable · overview only
        </small>
      )}
    </>
  );
}
