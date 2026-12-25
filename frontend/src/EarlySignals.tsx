import { useState } from "react";
import { Bookmark, ExternalLink } from "lucide-react";
import { readStringList, writeStringList } from "./storage";
import { csvHref } from "./csv";
import {formatDate,targetPassed} from "./targets";
import records from "./signals.json";
import "./signals.css";

const key = "saved-signal-urls";
const kinds = [...new Set(records.map(s => s.kind))];

type Props = { date: string; q: string; country: string; region: string };

export default function EarlySignals({date, q, country, region}: Props) {
  const [kind, setKind] = useState("");
  const [saved, setSaved] = useState(() => readStringList(key));
  const [onlySaved, setOnlySaved] = useState(false);
  const fold = (value:string) => value.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
  const terms = fold(q.trim()).split(/\s+/);
  const regions = region.split("|");
  const visible = records.filter(s => {
    if (s.date > date || (country && country !== s.country) ||
        (region && !regions.includes(s.region)) || (kind && kind !== s.kind) ||
        (onlySaved && !saved.includes(s.url))) return false;
    const text = fold([s.name,s.country,s.country==="MX"?"Mexico":"",s.region,s.issuer,s.kind,s.detail,s.url,s.project].join(" "));
    return terms.every(t => text.includes(t));
  });
  const csv = csvHref([
    ["Record date","Name","Region","Country","Type","Issuer","Evidence","Filed target","Target passed","Next check","Source","Development ID"],
    ...visible.map(s => [s.date,s.name,s.region,s.country,s.kind,s.issuer,s.detail,s.target,s.target ? String(targetPassed(s.target,date)) : "",s.next,s.url,s.project])
  ]);
  function toggle(url: string) {
    const next = saved.includes(url) ? saved.filter(x => x !== url) : [...saved,url];
    setSaved(next);
    writeStringList(key,next);
  }
  return <div className="sheet signals">
    <h1>Early Signals</h1>
    <p>Public filings and decisions worth tracking. These records do not confirm construction or add to development totals.</p>
    <small>Manually reviewed through 2026-12-25 · Filter by record date, global search, country and region.</small>
    <div className="signal-tools">
      <select aria-label="Signal type" value={kind} onChange={e=>setKind(e.target.value)}>
        <option value="">All records</option>
        {kinds.map(k=><option key={k}>{k}</option>)}
      </select>
      <button aria-pressed={onlySaved} onClick={()=>setOnlySaved(!onlySaved)}>Saved only</button>
      <span role="status">{visible.length} {visible.length===1?"record":"records"}</span>
      {visible.length>0 && <a download={"signals-"+date+".csv"} href={csv}>Export CSV</a>}
    </div>
    {!visible.length && <p>No records match this date and selection. Try a later date or clear filters.</p>}
    <ol>{visible.map(s => <li key={s.url}>
      <div><time dateTime={s.date}>{s.date}</time><small>{s.kind}</small></div>
      <div>
        <h2>{s.name}</h2>
        <small>{s.region} · {s.country}</small>
        {s.target && <div className="target" data-past={targetPassed(s.target,date)}>
          {targetPassed(s.target,date) ? "Target passed" : "Filed target"} · {formatDate(s.target)}
          {targetPassed(s.target,date) && " · Completion unverified"}
        </div>}
        <p>{s.detail}</p>
        <p className="signal-next"><strong>Next check</strong> {s.next}</p>
        <div className="signal-links">
          <a href={s.url} target="_blank" rel="noreferrer">{s.issuer} <ExternalLink size={13}/></a>
          {s.project && <a href={"#"+s.project}>View development</a>}
        </div>
      </div>
      <button title="Save on this device" aria-label={"Save "+s.name} aria-pressed={saved.includes(s.url)} onClick={()=>toggle(s.url)}>
        <Bookmark size={16} fill={saved.includes(s.url)?"currentColor":"none"}/>
      </button>
    </li>)}</ol>
  </div>;
}
