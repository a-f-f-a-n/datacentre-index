import Watch from './Watch'
import {Profile} from './Profile'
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
 useEffect(()=>{
  if(!watch.length)return
  fetch('/api/redirects').then(r=>r.json()).then(({project,company})=>{
   const old=JSON.parse(localStorage.watch||'[]') as string[]
   const next=[...new Set(old.map(w=>w.startsWith('Company · ')?'Company · '+(company[w.slice(10)]??w.slice(10)):project[w]??w))]
   localStorage.watch=JSON.stringify(next);follow(next)
  }).catch(()=>{})
 },[])
 const [edges,setEdges]=useState<Edge[]>([])
 const [date,setDate]=useState(params.get('date')||today)
 const [bounds,setBounds]=useState(''),[viewport,restrict]=useState(false)
 const [actual,reconstruct]=useState(params.get('mode')==='actual')
 const [speed,pace]=useState(1200),[saved,save]=useState<string[]>(JSON.parse(localStorage.views||'[]'))
 const [company,pick]=useState(params.get('company')||''),[exclude,omit]=useState(params.get('exclude')==='true')
 const [sort,order]=useState<'name'|'region'|'last_reported_status'>('name')
 const [playing,play]=useState(false)
 const year=Number(date.slice(0,4)),end=Number(today.slice(0,4))
 const jump=(y:number)=>setDate(y>=end?today:y+'-12-31')
 useEffect(()=>{
  if(!playing||loading)return
  if(year>=end){play(false);return}
  const timer=setTimeout(()=>jump(year+1),speed)
  return ()=>clearTimeout(timer)
 },[playing,loading,date,speed])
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
  history.replaceState(null,'','?'+new URLSearchParams({date,q,region,status,view,company,exclude:String(exclude),mode:actual?"actual":"known"})+location.hash)
  localStorage.theme=light?'light':'dark'
 },[date,q,region,status,view,light,company,exclude,actual])
 useEffect(()=>{
  const controller=new AbortController()
  busy(true);fail('');setRows([])
  setEdges([])
  Promise.all([catalogue(date,controller.signal,actual,viewport&&view==="Map"?bounds:""),fetch('/api/relationships?as_of='+date,{signal:controller.signal}).then(r=>r.json())]).then(([projects,links])=>{setRows(projects);setEdges(links)}).catch(()=>{if(!controller.signal.aborted)fail('Could not load projects. Check the API connection.')}).finally(()=>{if(!controller.signal.aborted)busy(false)})
  return ()=>controller.abort()
 },[date,actual,viewport,viewport&&view==="Map"?bounds:""])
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
 const [recent,remember]=useState<string[]>(JSON.parse(localStorage.recent||'[]'))
 const suggestions=useMemo(()=>[...new Set([...recent,...rows.flatMap(r=>[r.name,r.metro,r.region]),...edges.map(e=>e.company)])],[recent,rows,edges])
 const results=useMemo(()=>rows.filter(p=>(!company||!!companies.get(p.id)?.includes(company)!==exclude)&&(!region||region===p.region)&&(!status||status===p.last_reported_status)&&[p.name,p.region,place(p),p.metro,'Canada',...(companies.get(p.id)||[])].join(' ').toLowerCase().includes(q.trim().toLowerCase())).sort((a,b)=>String(a[sort]).localeCompare(String(b[sort]))),[rows,companies,q,status,region,sort,company,exclude])
 const list=<>{loading?'Loading catalogue…':error||(!results.length?'No matching developments':null)}
 {results.map(p=><button key={p.id} className={'row '+(code===p.id?'chosen':'')} onClick={()=>select(p)}>
 <i className={p.last_reported_status}/><div><b>{p.name}</b><small>{place(p)} · {p.region}</small></div><small>{p.last_reported_status}</small><ArrowUpRight/></button>)}</>
 return <main className={light?'light':''}>
 <header><strong><Layers/>Datacentre<span>Index</span></strong>
 <label><Search/><input type="search" aria-label="Global search" list="suggestions" onKeyDown={e=>{if(e.key==='Enter'&&q.trim()){const next=[...new Set([q,...recent])].slice(0,8);remember(next);localStorage.recent=JSON.stringify(next);if(results.length===1)select(results[0])}}} placeholder="Search projects, companies, cities…" value={q} onChange={e=>search(e.target.value)}/><datalist id="suggestions">{suggestions.slice(0,500).map(v=><option key={v} value={v}/>)}</datalist></label>
 <button title="Switch theme" onClick={()=>toggle(!light)}>{light?<Moon/>:<Sun/>}</button></header>
 <section><Navigation view={view} open={v=>{open(v);if(innerWidth<801)show(false)}} filters={()=>show(!side)}/>{side&&<aside><h2>Filters<button onClick={()=>{filter('');setStatus('');search('');pick('');omit(false)}}>Reset</button></h2>
 <select aria-label="Province" value={region} onChange={e=>filter(e.target.value)}><option value="">All provinces</option>{[...new Set(rows.map(p=>p.region))].sort().map(r=><option key={r}>{r}</option>)}</select>
 <select aria-label="Status" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All reported statuses</option>{[...new Set(rows.map(p=>p.last_reported_status))].map(s=><option key={s}>{s}</option>)}</select>
 {view==='Map'&&<label><input type="checkbox" checked={viewport} onChange={e=>restrict(e.target.checked)}/>Search visible map</label>}
 <details><summary>Company and saved views</summary>
 <select aria-label="Company filter" value={company} onChange={e=>pick(e.target.value)}><option value="">All companies</option>{[...new Set(edges.map(e=>e.company))].sort().map(c=><option key={c}>{c}</option>)}</select>
 <label><input type="checkbox" checked={exclude} onChange={e=>omit(e.target.checked)}/>Exclude company</label>
 <select aria-label="Order by" value={sort} onChange={e=>order(e.target.value as typeof sort)}><option value="name">Project name</option><option value="region">Province</option><option value="last_reported_status">Status</option></select>
 <button onClick={()=>{const next=[...new Set([...saved,location.search])];save(next);localStorage.views=JSON.stringify(next)}}>Save view</button>
 {saved.map((url,i)=><div key={url}><a href={url}>View {i+1} · {new URLSearchParams(url).get('date')}</a><button onClick={()=>{const next=saved.filter(s=>s!==url);save(next);localStorage.views=JSON.stringify(next)}}>Remove</button></div>)}</details>
 <h2>Developments <span>{results.length}</span></h2>{list}</aside>}
 <article><Suspense fallback="Loading…">{['Companies','Contractors','Sources','News','Timeline','Construction','Investment','Overview'].includes(view)?<Research key={view} view={view} date={date} rows={results} edges={edges} select={select}/>:view==='Management'?<Management rows={results} edges={edges}/>:view==='Watchlist'?<Watch rows={results} edges={edges} date={date} watch={watch} toggle={changeWatch}/>: view==='Analytics'?<Analytics date={date} edges={edges} rows={results}/>:view==='Relationships'?<Graph rows={results} edges={edges} select={select}/>:view==='Map'?<Atlas bounds={setBounds} rows={results} light={light} select={select}/>:<div className="sheet"><h1>Developments</h1>{list}</div>}</Suspense></article>
 {code&&<aside className="profile"><h2>Development · {code}<button title="Close" onClick={()=>location.hash=''}><X/></button></h2>
 {detail?<><h1>{detail.name}</h1><button onClick={()=>changeWatch(code)}>{watch.includes(code)?'Unfollow':'Follow development'}</button><small><MapPin/> {place(detail)} · {detail.region} · {detail.accuracy} precision</small>
 <h2>Last reported <span>{detail.last_reported_status}</span></h2>
 <Profile key={detail.id} p={detail} rows={rows}/></>:'No evidence loaded for this date.'}</aside>}</section>
 <footer><button onClick={()=>{if(year>=end)jump(2014);play(!playing)}}>{playing?"Pause":"Play"}</button><input aria-label="Knowledge year" type="range" min="2014" max={end} value={year} onChange={e=>{play(false);jump(+e.target.value)}}/> <select aria-label="Playback speed" value={speed} onChange={e=>pace(+e.target.value)}><option value="2400">0.5×</option><option value="1200">1×</option><option value="600">2×</option></select>
 <select aria-label="Status clock" value={String(actual)} onChange={e=>reconstruct(e.target.value==='true')}><option value="false">Known by</option><option value="true">Event date first</option></select><input type="date" max={today} value={date} onChange={e=>setDate(e.target.value||today)}/><small>City and metro reference points only</small></footer>
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)



