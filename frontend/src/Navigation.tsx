import { useState } from "react";
import {
  Map,
  Building2,
  Network,
  ChartColumn,
  Star,
  Database,
  Users,
  ChevronLeft,
  ChevronRight,
  Newspaper,
  CalendarDays,
  BriefcaseBusiness,
  BookOpen,
  HardHat,
  Radar,
  Landmark,
  LayoutGrid,
} from "lucide-react";
import { readString, writeString } from "./storage";

const GROUPS = [
  {
    label: "Explore",
    items: [
      ["Overview", LayoutGrid],
      ["Map", Map],
      ["Developments", Building2],
    ],
  },
  {
    label: "Intelligence",
    items: [
      ["Construction", HardHat],
      ["Early Signals", Radar],
      ["Companies", BriefcaseBusiness],
      ["Contractors", Users],
      ["Relationships", Network],
      ["Timeline", CalendarDays],
    ],
  },
  {
    label: "Records",
    items: [
      ["Investment", Landmark],
      ["Analytics", ChartColumn],
      ["News", Newspaper],
      ["Sources", BookOpen],
    ],
  },
  {
    label: "Workspace",
    items: [
      ["Watchlist", Star],
      ["Management", Database],
    ],
  },
] as const;

export function Navigation({
  view,
  open,
}: {
  view: string;
  open: (v: string) => void;
}) {
  const [compact, collapse] = useState(() => readString("compact") !== "false");
  return (
    <nav aria-label="Workspace" className={compact ? "compact" : ""}>
      {GROUPS.map((group) => (
        <div className="nav-group" key={group.label}>
          <span className="nav-group-label" aria-hidden="true">
            {group.label}
          </span>
          {group.items.map(([name, Icon]) => (
            <button
              key={name}
              aria-current={view === name ? "page" : undefined}
              aria-label={name}
              title={name}
              className={view === name ? "active" : ""}
              onClick={() => open(name)}
            >
              <Icon />
              <span>{name}</span>
            </button>
          ))}
        </div>
      ))}
      <button
        className="collapse"
        title="Resize navigation"
        onClick={() => {
          writeString("compact", String(!compact));
          collapse(!compact);
        }}
      >
        {compact ? <ChevronRight /> : <ChevronLeft />}
        <span>Collapse</span>
      </button>
    </nav>
  );
}
