import {useEffect,useState} from 'react'
import type {Report} from './Research'
import {evidence} from './batches'
import type {Edge,Project} from './data'
import {readStringList,writeStringList} from './storage'

export default function Watch({rows,edges,date,watch,toggle}:{rows:Project[],edges:Edge[],date:string,watch:string[],toggle:(key:string)=>void}){
 const [reports,set]=useState<Report[]>([]),[read,mark]=useState<string[]>(()=>readStringList('read'))
 const [error,fail]=useState(false)
 const choices=[...new Set([...rows.flatMap(p=>['Market · '+p.metro,(p.country!=='CA'?'State · ':'Province · ')+p.region]),...edges.map(e=>'Company · '+e.company)])].sort()
 useEffect(()=>{
  const ctrl=new AbortController()
  set([]);fail(false)
  if(!rows.length)return
  evidence<Report>('/api/reports?as_of='+date,rows,ctrl.signal).then(set).catch(()=>{if(!ctrl.signal.aborted)fail(true)})
  return ()=>ctrl.abort()
 },[date,rows])
 const ids=new Set(rows.filter(p=>watch.includes(p.id)||watch.includes('Market · '+p.metro)||watch.includes((p.country!=='CA'?'State · ':'Province · ')+p.region)).map(p=>p.id))
 const relevant=edges.filter(e=>watch.includes('Company · '+e.company))
 const feed=reports.filter(r=>ids.has(r.project)||relevant.some(e=>e.project===r.project&&e.url===r.url))
 const unread=feed.filter(r=>!read.includes(r.id))
 return <div className="sheet"><h1>Watchlist</h1>
 <select value="" aria-label="Follow company or market" onChange={e=>toggle(e.target.value)}><option value="">Follow a company, market, state or province</option>{choices.filter(v=>!watch.includes(v)).map(v=><option key={v}>{v}</option>)}</select>
 <div className="tabs">{watch.map(w=><button key={w} onClick={()=>toggle(w)}>{w} ×</button>)}</div>
 <h2>{unread.length} unread reports <button onClick={()=>{const next=[...new Set([...read,...feed.map(r=>r.id)])];mark(next);writeStringList('read',next)}}>Mark all read</button></h2>
 {error?'Could not load evidence.':!feed.length?'No matching reports. Follow a development from its profile.':null}
 {feed.map(r=><div key={r.id+r.url} className="event">
 <button onClick={()=>location.hash=r.project}>{!read.includes(r.id)&&<span>●</span>}{r.project} · {r.publisher}</button>
 <p>{r.summary}</p>
 <a href={r.url} target="_blank" rel="noreferrer">Evidence known by {r.known_by} ↗</a></div>)}</div>
}
