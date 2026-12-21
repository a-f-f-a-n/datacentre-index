import {useState} from 'react'
import {csvHref} from './csv'
import type {Project} from './data'
import type {Report} from './Research'

type Amount=number|string
type Group={amount:Amount,count:number}
export type Totals=Record<string,{matched:number,count:number,conflicts:string[],other_scope:number,revised:number,first:Amount|null,latest:Amount|null,median:Amount|null,change:Amount|null,groups:Record<string,Record<string,Group>>}>
export default function Finance({rows,reports,totals}:{rows:Project[],reports:Report[],totals:Totals}){
 const currencies=Object.keys(totals)
 const [choice,set]=useState('CAD')
 const [dimension,group]=useState('Province')
 const currency=currencies.includes(choice)?choice:currencies[0]||'CAD'
 const stats=totals[currency]
 const format=(n:Amount|null)=>n==null?'—':Number(n).toLocaleString('en-CA',{maximumFractionDigits:2})
 const events=reports.filter(r=>r.currency===currency&&r.amount!=null)
 const items=rows.flatMap(p=>{
  const history=events.filter(r=>r.scope==='Project'&&r.project===p.id)
  if(!history.length||stats?.conflicts.includes(p.id))return []
  const first=history.at(-1)!,last=history[0]
  return [{...p,original:first.amount!,firstSource:first.url,latest:last.amount!,url:last.url,change:Number(last.amount)-Number(first.amount),date:last.known_by}]
 })
 const csvRows=[['ID','State / province','Currency','First','Latest','Change','Known by','Source'],...items.map(p=>[p.id,p.region,currency,p.original,p.latest,p.change,p.date,p.url])]
 return <details open className="finance"><summary>Project commitments · {currency}</summary>
 {currencies.length>1&&<select aria-label="Commitment currency" value={currency} onChange={e=>set(e.target.value)}>{currencies.map(c=><option key={c}>{c}</option>)}</select>}
 {!stats?<small>No comparable disclosures</small>:<>
 <small>All pages · {stats.count} of {stats.matched} filtered projects with comparable disclosures · {stats.revised} revised</small>
 <small>{stats.matched-stats.count-stats.conflicts.length} without comparable figures · {stats.other_scope} with other scopes or bounds</small>
 {!!stats.conflicts.length&&<p>Conflicting same-day values excluded · {stats.conflicts.join(', ')}</p>}
 {stats.count>0&&<>
 <div className="metrics">{Object.entries({'Latest total':stats.latest,'First disclosed total':stats.first,'Net revisions':stats.change,'Median':stats.median}).map(([key,value])=><div key={key}><small>{key}</small><b>{format(value)}</b></div>)}</div>
 <h2>Share of disclosed commitments</h2>
 <select aria-label="Financial breakdown" value={dimension} onChange={e=>group(e.target.value)}>{Object.keys(stats.groups).map(k=><option key={k} value={k}>{k==="Province"?"State / province":k}</option>)}</select>
 {Object.entries(stats.groups[dimension]||{}).map(([name,r])=><div key={name}><small>{name} · {r.count} projects · {format(r.amount)} {Number(stats.latest)?' · '+(100*Number(r.amount)/Number(stats.latest)).toFixed(1)+'%':''}</small><progress value={Number(r.amount)} max={Number(stats.latest)||1}/></div>)}
 <a download="financial-groups.csv" href={csvHref([[dimension,'Currency','Projects','Latest total'],...Object.entries(stats.groups[dimension]||{}).map(([k,v])=>[k,currency,v.count,v.amount])])}>Export full breakdown</a></>}</>}
 <h2>Current page · evidence</h2>
 {events.filter(e=>e.scope?.includes('lower bound')).map(e=><a href={e.url} key={e.id} target="_blank" rel="noreferrer">{e.project} · More than {currency} {format(e.amount!)} · excluded ↗</a>)}
 {events.filter(e=>e.scope && e.scope!=='Project'&&!e.scope.includes('lower bound')).map(e=><a href={e.url} key={e.id} target="_blank" rel="noreferrer">{e.project} · {e.scope} · {currency} {format(e.amount!)} · excluded ↗</a>)}
 {items.map(p=><div className="event" key={p.id}><b>{p.name}</b><a href={p.firstSource} target="_blank" rel="noreferrer">First · {format(p.original)}</a><a href={p.url} target="_blank" rel="noreferrer">Latest · {format(p.latest)} · {p.date} ↗</a></div>)}
 <a href={csvHref(csvRows)} download="commitments.csv">Export current page commitments</a>
 <small>Only project-level commitments in one currency. Actual spending, contractor awards, estimates and campus totals are excluded. Missing figures are unknown.</small>
 </details>
}
