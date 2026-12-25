import Portfolios from './Portfolios'
import {useEffect,useMemo,useState} from 'react'
import {evidence} from './batches'
import type {Project,Edge} from './data'
export type Report={project:string,summary:string,known_by:string,published:string|null,url:string,title:string,publisher:string,kind:string|null,event_date:string|null,capacity_scope:string|null,mw:number|null,basis:string|null,amount:number|null,currency:string|null,scope:string|null,status:string|null,id:string}
import cloudRegions from "./mexicoCloud.json"

export default function Research({country,view,rows,edges,date,select}:{country:string,view:string,rows:Project[],edges:Edge[],date:string,select:(p:Project)=>void}){
 const [reports,load]=useState<Report[]>([]),[term,search]=useState(''),[error,fail]=useState(false)
 const portfolioView=view==='Companies'||view==='Contractors'
 useEffect(()=>{
  const abort=new AbortController()
  load([]);fail(false)
  if(portfolioView||!rows.length)return
  evidence<Report>('/api/reports?as_of='+date,rows,abort.signal).then(load).catch(()=>{if(!abort.signal.aborted)fail(true)})
  return ()=>abort.abort()
 },[date,rows,portfolioView])
 const projects=useMemo(()=>new Map(rows.map(p=>[p.id,p])),[rows])
 const firms=new Set(edges.filter(e=>projects.has(e.project)).map(e=>e.company))
 const selected=reports.filter(r=>projects.has(r.project))
 const filtered=selected.filter(r=>[r.publisher,r.title,r.summary,r.kind,r.project].join(' ').toLowerCase().includes(term.toLowerCase()))
 const groups=new Map<string,Report[]>()
 for(const r of filtered){
  const key=r.url
  if(!groups.has(key))groups.set(key,[])
  groups.get(key)!.push(r)
 }
 const link=(code:string)=><button key={code} onClick={()=>select(projects.get(code)!)}>{projects.get(code)?.name} ↗</button>
 const feed=filtered.filter(r=>view==='Investment'?r.amount!=null:view==='Construction'?(/construction|groundbreak|fit.out|contractor appointment/i.test(r.kind||'')||r.status==='Under construction'||r.status==='Completed'):true)
 return <div className="sheet"><h1>{view}</h1>{error&&'Unable to load evidence.'}
 {portfolioView?<Portfolios key={view} projects={projects} edges={edges} contractors={view==='Contractors'} select={select} date={date}/>:view==='Overview'?<>
 <p>Matching development records with evidence available by {date}.</p>
 <div className="metrics">{Object.entries({'Developments':rows.length,'Reported operational':rows.filter(p=>p.last_reported_status==='Operational').length,'Likely operational':rows.filter(p=>p.last_reported_status==='Likely operational').length,'Unknown status':rows.filter(p=>p.last_reported_status==='Unknown').length,'Companies':firms.size,'Sources':groups.size,'Capacity disclosures':new Set(selected.filter(r=>r.mw!=null).map(r=>r.project)).size}).map(([k,v])=><div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
 {country==="MX" && cloudRegions.some(r=>r.date<=date) && <details>
   <summary>Cloud regions in Mexico · {cloudRegions.filter(r=>r.date<=date).length}</summary>
   <p>National launch announcements through {date}. Regions can span several sites and are excluded from development totals.</p>
   {cloudRegions.filter(r=>r.date<=date).map(r=><p key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.date} · {r.name} ↗</a></p>)}
 </details>}
 <h2>Latest dated publications</h2>{[...groups.values()].filter(g=>g[0].published).slice(0,5).map(([r])=><a key={r.url} href={r.url} target="_blank" rel="noreferrer">{r.published} · {r.title} ↗</a>)}
 </>:<>
 <label><input type="search" aria-label="Search sources and milestones" placeholder="Search sources and milestones" value={term} onChange={e=>search(e.target.value)}/></label>
 {view==='News'||view==='Sources'?[...groups.values()].filter(([r])=>view==='Sources'||r.published).map(g=><div className="event" key={g[0].url}><small>{g[0].publisher} · {g[0].published||'Observed '+g[0].known_by}</small>
 <a href={g[0].url} target="_blank" rel="noreferrer">{g[0].title} ↗</a><details><summary>Linked projects</summary>{[...new Set(g.map(r=>r.project))].map(link)}</details></div>):
 <><h2>{view==='Investment'?'Original currencies · no conversion':view==='Construction'?'Construction milestones and reported building activity':'Evidence in reverse observation order'}</h2>
 {!feed.length&&'No matching disclosures.'}{feed.map(r=><div className="event" key={r.id+r.url}>
 <small>{r.known_by} · {r.kind||'Portfolio report'}</small>{link(r.project)}
 <p>{r.summary}</p>{r.amount!=null&&<b>{r.scope?.includes("lower bound")?"More than ":""}{r.currency} {Number(r.amount).toLocaleString()} · {r.scope}</b>}
 <a href={r.url} target="_blank" rel="noreferrer">{r.publisher} ↗</a></div>)}</>}
 </>}</div>
}
