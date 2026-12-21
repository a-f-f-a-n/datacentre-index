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
  Landmark,
  LayoutGrid,
} from "lucide-react";
export function Navigation({
  view,
  open,
}: {
  view: string;
  open: (v: string) => void;
}) {
  const [compact, collapse] = useState(localStorage.compact !== "false");
  const items = {
    Overview: LayoutGrid,
    Map,
    Developments: Building2,
    Construction: HardHat,
    Companies: BriefcaseBusiness,
    Contractors: Users,
    Relationships: Network,
    Timeline: CalendarDays,
    Investment: Landmark,
    Analytics: ChartColumn,
    News: Newspaper,
    Sources: BookOpen,
    Watchlist: Star,
    Management: Database,
  };
  return (
    <nav aria-label="Workspace" className={compact ? "compact" : ""}>
      {Object.entries(items).map(([name, Icon]) => (
        <button
          key={name}
          aria-current={view===name?"page":undefined}
          aria-label={name}
          title={name}
          className={view === name ? "active" : ""}
          onClick={() => open(name)}
        >
          <Icon />
          <span>{name}</span>
        </button>
      ))}
      <button
        className="collapse"
        title="Resize navigation"
        onClick={() => {
          localStorage.compact = String(!compact);
          collapse(!compact);
        }}
      >
        {compact ? <ChevronRight /> : <ChevronLeft />}
        <span>Collapse</span>
      </button>
    </nav>
  );
}
