export type Edge = {
  project: string;
  company: string;
  role: string;
  url: string;
  known_by: string;
};
export type Project = {
  uses?: string[];
  country: string;
  street?: string;
  status_counts?: Record<string,number>;
  reported_address?: string;
  location_source?: string;
  point_source?: string;
  weight?: number;
  members?: {id:string;name:string;address:string}[];
  extent?: [number, number, number, number];
  id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
  region: string;
  city: string | null;
  metro: string;
  accuracy: string;
  last_reported_status: string;
};
export type Evidence = {
  scope: string | null;
  title: string;
  retrieved: string;
  verification: string;
  id: string;
  summary: string;
  url: string;
  published: string | null;
  known_by: string;
  event_date: string | null;
  kind: string | null;
  status: string | null;
  mw: string | null;
  basis: string | null;
  publisher: string;
  companies: { name: string; role: string }[];
};
export type Detail = Project & {
  related: Pick<Project,"id"|"name">[];
  history: Evidence[];
  estimates: { summary: string; package: boolean; estimate: string; url: string; known_by: string }[];
  investments: {
    scope: string;
    amount: string;
    currency: string;
    url: string;
    known_by: string;
  }[];
  revision_count: number;
  shift: { value: number; unit: string } | null;
};
// GeoNames via cities.json 1.1.67, CC BY 4.0. Representative city points only.
export const points: Record<string, [number, number]> = {
  Calgary: [-114.08529, 51.05011],
  Kamloops: [-120.3192, 50.66648],
  Markham: [-79.2663, 43.86682],
  Montreal: [-73.58781, 45.50884],
  "Saint John": [-66.05616, 45.27076],
  Toronto: [-79.38389, 43.65333],
  Vancouver: [-123.11934, 49.24966],
  Winnipeg: [-97.14704, 49.8844],
};
export const place = (p: Project) => p.city || p.metro;
export const scope = (rows: Project[]) =>
  rows.length
    ? rows.map((p) => "&ids=" + encodeURIComponent(p.id)).join("")
    : "&ids=";
