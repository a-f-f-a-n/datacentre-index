import {Navigation} from './Navigation'
import {Management} from './Management'
import {useMemo,useState,useEffect,useCallback,lazy,Suspense} from 'react'
import {createRoot} from 'react-dom/client'
import {Layers,Search,Sun,Moon,X,PanelLeft,MapPin,ExternalLink,ArrowUpRight} from 'lucide-react'
import {catalogue,place,type Edge,type Detail,type Project} from './data'
import './style.css'
const Research=lazy(()=>import('./Research'))
const Analytics=lazy(()=>import('./Analytics'))
const Graph=lazy(()=>import('./Graph'))
const Atlas=lazy(()=>import('./Atlas').then(m=>({default:m.Atlas})))
const params=new URLSearchParams(location.search)
const today=new Date().toISOString().slice(0,10)
function App(){
 const [rows,setRows]=useState<Project[]>([]),[error,fail]=useState(''),[loading,busy]=useState(true)
 const [watch,follow]=useState<string[]>(JSON.parse(localStorage.watch||'[]'))
 function changeWatch(id:string){
  const next=watch.includes(id)?watch.filter(v=>v!==id):[...watch,id]
  localStorage.watch=JSON.stringify(next);follow(next)
 }
 const [edges,setEdges]=useState<Edge[]>([])
 const [date,setDate]=useState(params.get('date')||today)
 const [playing,play]=useState(false)
 const year=Number(date.slice(0,4)),end=Number(today.slice(0,4))
 const jump=(y:number)=>setDate(y>=end?today:y+'-12-31')
 useEffect(()=>{
  if(!playing||loading)return
  if(year>=end){play(false);return}
  const timer=setTimeout(()=>jump(year+1),1200)
  return ()=>clearTimeout(timer)
 },[playing,loading,date])
 const [q,search]=useState(params.get('q')||''),[region,filter]=useState(params.get('region')||''),[status,setStatus]=useState(params.get('status')||'')
 const [light,toggle]=useState(localStorage.theme==='light'),[side,show]=useState(innerWidth>700)
 const [view,open]=useState(params.get('view')||'Map')
 const [code,choose]=useState(location.hash.slice(1)),[detail,setDetail]=useState<Detail>()
 const select=useCallback((p:Project)=>{location.hash=p.id},[])
 useEffect(()=>{
  const change=()=>choose(location.hash.slice(1))
  window.addEventListener('hashchange',change)
  return ()=>window.removeEventListener('hashchange',change)
 },[])
 useEffect(()=>{
  history.replaceState(null,'','?'+new URLSearchParams({date,q,region,status,view})+location.hash)
  localStorage.theme=light?'light':'dark'
 },[date,q,region,status,view,light])
 useEffect(()=>{
  const controller=new AbortController()
  busy(true);fail('');setRows([])
  setEdges([])
  Promise.all([catalogue(date,controller.signal),fetch('/api/relationships?as_of='+date,{signal:controller.signal}).then(r=>r.json())]).then(([projects,links])=>{setRows(projects);setEdges(links)}).catch(()=>{if(!controller.signal.aborted)fail('Could not load projects. Check the API connection.')}).finally(()=>{if(!controller.signal.aborted)busy(false)})
  return ()=>controller.abort()
 },[date])
 useEffect(()=>{
  setDetail(undefined)
  if(!code)return
  const controller=new AbortController()
  fetch('/api/projects/'+encodeURIComponent(code)+'?as_of='+date,{signal:controller.signal}).then(r=>r.ok?r.json():null).then(setDetail).catch(()=>{})
  return ()=>controller.abort()
 },[code,date])
 const companies=useMemo(()=>{
  const index=new Map<string,string[]>()
  for(const e of edges){
   if(!index.has(e.project))index.set(e.project,[])
   index.get(e.project)!.push(e.company)
  }
  return index
 },[edges])
 const results=useMemo(()=>rows.filter(p=>(!region||region===p.region)&&(!status||status===p.last_reported_status)&&[p.name,p.region,place(p),p.metro,'Canada',...(companies.get(p.id)||[])].join(' ').toLowerCase().includes(q.trim().toLowerCase())),[rows,companies,q,status,region])
 const list=<>{loading?'Loading catalogue…':error||(!results.length?'No matching developments':null)}
 {results.map(p=><button key={p.id} className={'row '+(code===p.id?'chosen':'')} onClick={()=>select(p)}>
 <i className={p.last_reported_status}/><div><b>{p.name}</b><small>{place(p)} · {p.region}</small></div><small>{p.last_reported_status}</small><ArrowUpRight/></button>)}</>
 return <main className={light?'light':''}>
 <header><strong><Layers/>Datacentre<span>Index</span></strong>
 <label><Search/><input type="search" placeholder="Search projects, companies, cities…" value={q} onChange={e=>search(e.target.value)}/></label>
 <button title="Switch theme" onClick={()=>toggle(!light)}>{light?<Moon/>:<Sun/>}</button></header>
 <section><Navigation view={view} open={v=>{open(v);if(innerWidth<801)show(false)}} filters={()=>show(!side)}/>{side&&<aside><h2>Filters<button onClick={()=>{filter('');setStatus('');search('')}}>Reset</button></h2>
 <select aria-label="Province" value={region} onChange={e=>filter(e.target.value)}><option value="">All provinces</option>{[...new Set(rows.map(p=>p.region))].sort().map(r=><option key={r}>{r}</option>)}</select>
 <select aria-label="Status" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All reported statuses</option>{[...new Set(rows.map(p=>p.last_reported_status))].map(s=><option key={s}>{s}</option>)}</select>
 <h2>Developments <span>{results.length}</span></h2>{list}</aside>}
 <article><Suspense fallback="Loading…">{['Companies','Sources','News','Timeline','Construction','Investment','Overview'].includes(view)?<Research key={view} view={view} date={date} rows={results} edges={edges} select={select}/>:view==='Management'?<Management rows={results} edges={edges}/>:view==='Watchlist'?<div className="sheet"><h1>Watchlist</h1>
 {!watch.length&&'Follow a development from its profile.'}
 {edges.filter(e=>watch.includes(e.project)&&results.some(p=>p.id===e.project)).sort((a,b)=>b.known_by.localeCompare(a.known_by)).map(e=><div className="event" key={e.project+e.company+e.url}><button onClick={()=>location.hash=e.project}>{e.project} · {e.company} · {e.role}</button><a href={e.url}>Evidence known by {e.known_by} ↗</a></div>)}</div>:view==='Analytics'?<Analytics rows={results}/>:view==='Relationships'?<Graph rows={results} edges={edges} select={select}/>:view==='Map'?<Atlas rows={results} light={light} select={select}/>:<div className="sheet"><h1>Developments</h1>{list}</div>}</Suspense></article>
 {code&&<aside className="profile"><h2>Development · {code}<button title="Close" onClick={()=>location.hash=''}><X/></button></h2>
 {detail?<><h1>{detail.name}</h1><button onClick={()=>changeWatch(code)}>{watch.includes(code)?'Unfollow':'Follow development'}</button><small><MapPin/> {place(detail)} · {detail.region} · {detail.accuracy} precision</small>
 <h2>Last reported <span>{detail.last_reported_status}</span></h2>
 <h2>Completion estimates</h2>
 {detail.estimates.length?detail.estimates.map(e=><a href={e.url} key={e.known_by+e.estimate}>{e.known_by} → {e.estimate}</a>):<small>Unknown</small>}
 {detail.shift&&<p>{detail.revision_count} revisions · Net shift {detail.shift.value} {detail.shift.unit}</p>}
 <h2>Investment history</h2>
 {detail.investments.length?detail.investments.map(e=><a key={e.known_by+e.amount} href={e.url}>{e.known_by} · {e.currency} {e.amount}</a>):<small>Unknown</small>}
 <h2>Evidence history</h2>{detail.history.map(h=><div className="event" key={h.id+h.url}><small>{h.published||"Observed "+h.known_by} · {h.kind||'Portfolio report'}</small>{h.event_date&&<small>Event on {h.event_date}</small>}<p>{h.summary}</p>
 {h.companies.map(c=><small key={c.name}>{c.name} · {c.role}</small>)}
 <a href={h.url} target="_blank" rel="noreferrer">{h.publisher} <ExternalLink/></a></div>)}</>:'No evidence loaded for this date.'}</aside>}</section>
 <footer><button onClick={()=>{if(year>=end)jump(2015);play(!playing)}}>{playing?"Pause":"Play"}</button><input aria-label="Knowledge year" type="range" min="2015" max={end} value={year} onChange={e=>{play(false);jump(+e.target.value)}}/> Known by <input type="date" max={today} value={date} onChange={e=>setDate(e.target.value||today)}/><small>City and metro reference points only</small></footer>
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)

