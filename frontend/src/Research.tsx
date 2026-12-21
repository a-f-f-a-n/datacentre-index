import {useEffect,useMemo,useState} from 'react'
import {evidence} from './batches'
import type {Project,Edge} from './data'
export type Report={project:string,summary:string,known_by:string,published:string|null,url:string,title:string,publisher:string,kind:string|null,event_date:string|null,capacity_scope:string|null,mw:number|null,basis:string|null,amount:number|null,currency:string|null,scope:string|null,status:string|null,id:string}
export default function Research({view,rows,edges,date,select}:{view:string,rows:Project[],edges:Edge[],date:string,select:(p:Project)=>void}){
 const [reports,load]=useState<Report[]>([]),[term,search]=useState(''),[error,fail]=useState(false)
 const [a,first]=useState(''),[b,second]=useState('')
 useEffect(()=>{
  const abort=new AbortController()
  load([]);fail(false)
  if(!rows.length)return
  evidence<Report>('/api/reports?as_of='+date,rows,abort.signal).then(load).catch(()=>{if(!abort.signal.aborted)fail(true)})
  return ()=>abort.abort()
 },[date,rows])
 const {projects,firms,byFirm,byProject}=useMemo(()=>{
  const projects=new Map(rows.map(p=>[p.id,p]))
  const links=edges.filter(e=>projects.has(e.project))
  const firms=[...new Set(links.filter(e=>view!=='Contractors'||/contractor|engineering|construction manager/i.test(e.role)).map(e=>e.company))].sort()
  const byFirm=new Map<string,Edge[]>(),byProject=new Map<string,Edge[]>()
  for(const link of links){
   if(!byFirm.has(link.company))byFirm.set(link.company,[])
   if(!byProject.has(link.project))byProject.set(link.project,[])
   byFirm.get(link.company)!.push(link)
   byProject.get(link.project)!.push(link)
  }
  return {projects,firms,byFirm,byProject}
 },[rows,edges,view])
 const portfolio=(company:string)=>new Set(byFirm.get(company)?.map(e=>e.project))
 const selected=reports.filter(r=>projects.has(r.project))
 const filtered=selected.filter(r=>[r.publisher,r.title,r.summary,r.kind,r.project].join(' ').toLowerCase().includes(term.toLowerCase()))
 const groups=new Map<string,Report[]>()
 for(const r of filtered){
  const key=r.url
  if(!groups.has(key))groups.set(key,[])
  groups.get(key)!.push(r)
 }
 const options=<><option value="">Choose company</option>{firms.map(c=><option key={c}>{c}</option>)}</>
 const link=(code:string)=><button key={code} onClick={()=>select(projects.get(code)!)}>{projects.get(code)?.name} ↗</button>
 const feed=filtered.filter(r=>view==='Investment'?r.amount!=null:view==='Construction'?(/construction|groundbreak|fit.out|contractor appointment/i.test(r.kind||'')||r.status==='Under construction'||r.status==='Completed'):true)
 return <div className="sheet"><h1>{view}</h1>{error&&'Unable to load evidence.'}
 {(view==='Companies'||view==='Contractors')?<>
 <h2>Compare involvement</h2><select aria-label="First company" value={a} onChange={e=>first(e.target.value)}>{options}</select>
 <select aria-label="Second company" value={b} onChange={e=>second(e.target.value)}>{options}</select>
 {a&&b&&a!==b&&<><h2>Shared developments · {[...portfolio(a)].filter(id=>portfolio(b).has(id)).length}</h2>{[...portfolio(a)].filter(id=>portfolio(b).has(id)).map(link)}</>}
 {firms.filter(f=>!a||f===a||f===b).map(f=>{
 const ids=portfolio(f),related=[...ids].flatMap(id=>byProject.get(id)||[]).filter(e=>e.company!==f)
 return <details key={f} open={!!a}><summary>{f} · {ids.size} projects</summary>
 <small>{[...new Set([...ids].map(id=>projects.get(id)?.region))].join(' · ')}</small>
 <p>Also involved across these projects: {[...new Set(related.map(e=>e.company))].join(', ')||'Unknown'}</p>
 {byFirm.get(f)?.map(e=><div className="event" key={e.url+e.project+e.role}>{link(e.project)}<a href={e.url} target="_blank" rel="noreferrer">{e.known_by} · {e.role} ↗</a></div>)}</details>})}
 </>:view==='Overview'?<>
 <p>Matching development records with evidence available by {date}.</p>
 <div className="metrics">{Object.entries({'Developments':rows.length,'Reported operational':rows.filter(p=>p.last_reported_status==='Operational').length,'Unknown status':rows.filter(p=>p.last_reported_status==='Unknown').length,'Companies':firms.length,'Sources':groups.size,'Capacity disclosures':new Set(selected.filter(r=>r.mw!=null).map(r=>r.project)).size}).map(([k,v])=><div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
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
