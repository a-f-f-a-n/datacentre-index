import {useMemo,useState} from "react"
import type {Edge,Project} from "./data"
import {csvHref} from "./csv"

const buildingRole = /contractor|engineering|construction manager|construction partner|builder|architect|fabricator|commissioning|planning consultant/i
function counts(values:string[]){
  const totals=new Map<string,number>()
  for(const value of values) totals.set(value,(totals.get(value)||0)+1)
  return [...totals].sort(([a,x],[b,y])=>y-x||a.localeCompare(b))
}
function describe(values:string[]){
  return counts(values).map(([k,n])=>k+" ("+n+")").join(", ")
}

export default function Portfolios({projects,edges,contractors,select,date}:{
  projects:Map<string,Project>,edges:Edge[],contractors:boolean,select:(p:Project)=>void,date:string
}){
  const [first,setFirst]=useState(""),[second,setSecond]=useState("")
  const [query,search]=useState("")
  const {firms,covered,names}=useMemo(()=>{
    const roles=new Map<string,Edge[]>(),partners=new Map<string,Set<string>>()
    const covered=new Set<string>()
    for(const edge of edges){
      if(!projects.has(edge.project))continue
      if(!partners.has(edge.project))partners.set(edge.project,new Set())
      partners.get(edge.project)!.add(edge.company)
      if(contractors&&!buildingRole.test(edge.role))continue
      covered.add(edge.project)
      if(!roles.has(edge.company))roles.set(edge.company,[])
      roles.get(edge.company)!.push(edge)
    }
    const firms=[...roles].map(([name,links])=>{
      const ids=new Set(links.map(l=>l.project))
      const sites=[...ids].map(id=>projects.get(id)!)
      const peers=counts([...ids].flatMap(id=>[...partners.get(id)!]).filter(p=>p!==name))
      const regions=describe(sites.map(p=>p.region))
      const statuses=describe(sites.map(p=>p.last_reported_status||"Unknown"))
      const roles=[...new Set(links.map(e=>e.role))].sort().join(", ")
      return {name,links,ids,peers,regions,statuses,roles}
    }).sort((a,b)=>b.ids.size-a.ids.size||a.name.localeCompare(b.name))
    return {firms,covered:covered.size,names:new Set(roles.keys())}
  },[projects,edges,contractors])
  const a=firms.find(f=>f.name===first),b=firms.find(f=>f.name===second)
  const shared=a&&b?[...a.ids].filter(id=>b.ids.has(id)):[]
  const visible=firms.filter(f=>a||b?f===a||f===b:f.name.toLowerCase().includes(query.toLowerCase().trim()))
  const options=<><option value="">Choose company</option>{firms.map(f=><option key={f.name}>{f.name}</option>)}</>
  const link=(id:string)=><button key={id} onClick={()=>select(projects.get(id)!)}>{projects.get(id)?.name} ↗</button>
  return <>
    <p>{firms.length} firms · {covered} of {projects.size} developments have published {contractors?"construction":"company"} roles.</p>
    <h2>Compare involvement</h2>
    <select aria-label="First company" value={a?.name||""} onChange={e=>setFirst(e.target.value)}>{options}</select>
    <select aria-label="Second company" value={b?.name||""} onChange={e=>setSecond(e.target.value)}>{options}</select>
    {(a||b)&&<button onClick={()=>{setFirst("");setSecond("");search("")}}>Clear comparison</button>}
    {a&&b&&a!==b&&<><h2>Shared developments · {shared.length}</h2>{shared.map(link)}</>}
    {!a&&!b&&<label className="firm-search">Find a firm<input aria-label="Find a firm" type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Search by name"/></label>}
    <a download={"portfolios-"+date+".csv"} href={csvHref([
      ["Firm","Projects","Regions","Statuses","Roles","Known by"],
      ...visible.map(f=>[f.name,f.ids.size,f.regions,f.statuses,f.roles,date])
    ])}>Export portfolios ({visible.length}) ↓</a>
    <h2>Ranked by distinct developments</h2>
    {!visible.length&&<p>No matching firms.</p>}
    {visible.map(f=><details key={f.name} open={!!(a||b)}>
      <summary>{f.name} · {f.ids.size} projects</summary>
      <p>{f.roles}</p><small>{f.regions}</small><p>{f.statuses}</p>
      {!!f.peers.length&&<><h3>Also named on the same developments</h3>
        {f.peers.slice(0,5).map(([name,n])=>names.has(name)?
          <button key={name} onClick={()=>{setFirst(f.name);setSecond(name)}}>{name} · {n}</button>:
          <p key={name}>{name} · {n}</p>)}</>}
      {f.links.map((e,i)=><div className="event firm-source" key={i}>{link(e.project)}
        <a href={e.url} target="_blank" rel="noreferrer">{e.known_by} · {e.role} ↗</a>
      </div>)}
    </details>)}
  </>
}
