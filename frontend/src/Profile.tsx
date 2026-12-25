import {useState} from 'react'
import {targetPassed,formatDate} from './targets'
import type {Detail} from './data'
export function Profile({p,date}:{p:Detail,date:string}){
 const [tab,set]=useState('Overview'),[kind,filter]=useState('')
 // Keep the latest citation for identical capacity observations in the overview.
 // Each disclosure remains in the evidence history below.
 const power = new Map<string,Detail["history"][number]>()
 for (const event of p.history) {
   if (event.mw != null) power.set(JSON.stringify([Number(event.mw),event.basis,event.scope]), event)
 }
 const affiliations = new Map<string, Set<string>>()
 for(const event of p.history) for(const {role,name} of event.companies){
   if(!/^(owner|co-owner|land owner|operator|tenant|anchor tenant|customer|capacity customer|technology partner|cloud provider|developer)$/i.test(role)) continue
   if(!affiliations.has(role)) affiliations.set(role,new Set())
   affiliations.get(role)!.add(name)
 }
 const history=p.history.filter(e=>(!kind||e.kind===kind)&&(tab!=='News'||e.published))
 const statusSource=p.history.filter(e=>e.status===p.last_reported_status && e.status!=="Unknown").at(-1)
 const starts=p.history.filter(e=>e.kind==='Construction commencement'&&e.event_date)
 const finishes=p.history.filter(e=>e.kind==='Construction completion'&&e.event_date)
 const interval=starts.length===1&&finishes.length===1&&starts[0].event_date!<finishes[0].event_date!
 const decimal=(d:string)=>{const y=+d.slice(0,4);return y+(Date.parse(d)-Date.UTC(y,0))/(Date.UTC(y+1,0)-Date.UTC(y,0))}
 const years=[...p.history.flatMap(e=>[e.known_by,e.event_date||e.known_by]),...p.estimates.map(e=>e.estimate)].map(d=>+d.slice(0,4)).filter(Number.isFinite)
 const fallbackYear=new Date().getFullYear()
 const start=years.length?Math.min(...years):fallbackYear,end=(years.length?Math.max(...years):fallbackYear)+1
 const pos=(value:number)=>100*(value-start)/(end-start)+'%'
 return <>
 <div className="tabs">{['Overview','Timeline','Construction','Companies','Investment','Documents','News','Change history','Related'].map(v=><button key={v} className={tab===v?'active':''} onClick={()=>{set(v);filter('')}}>{v}</button>)}</div>
 {tab==='Overview'&&<>
 <small>{p.country==="US"?"United States":p.country==="MX"?"Mexico":"Canada"} · {new Set(p.history.map(e=>e.url)).size} supporting sources</small>
 {!!p.uses?.length && <p><strong>Reported or planned use</strong><br/>{p.uses.join(" · ")}</p>}
 {Array.from(affiliations,([role,names])=><small key={role}>{role} · {[...names].join(", ")}</small>)}
 {Array.from(power.values()).map(e=><a href={e.url} key={e.id+e.url} target="_blank" rel="noreferrer">{Number(e.mw)} MW · {e.basis} · {e.scope}{p.country==="MX" && <> · {e.published?"Published":"Observed"} {e.known_by}</>} ↗</a>)}
 {!power.size&&<small>Capacity unknown</small>}
 {statusSource && <small>{statusSource.verification} evidence{statusSource.status==="Likely operational"?" (inferred from facility records, opening unconfirmed)":""}</small>}
 {statusSource?<a href={statusSource.url} target="_blank" rel="noreferrer">Status evidence · {statusSource.publisher} · {statusSource.published?"Published":"Observed"} {statusSource.known_by} ↗</a>:<p>Operating status unverified. A facility listing alone does not confirm operation.</p>}
 {statusSource && statusSource.id!==p.history.at(-1)?.id && <p>{statusSource.summary}</p>}
 <p>{p.history.at(-1)?.summary}</p></>}
 {['Timeline','Construction'].includes(tab)&&<>
 <select aria-label="Milestone type" value={kind} onChange={e=>filter(e.target.value)}><option value="">All milestones</option>{[...new Set(p.history.map(e=>e.kind).filter(Boolean))].map(k=><option key={k!}>{k}</option>)}</select>
 <h2>Evidence dates · {start}–{end-1}</h2>
 {interval&&<details open><summary>Confirmed construction interval</summary>
 <div className="track">{starts[0].event_date} → {finishes[0].event_date}
 <i style={{left:pos(decimal(starts[0].event_date!)),right:100*(end-decimal(finishes[0].event_date!))/(end-start)+'%',width:'auto'}}/></div>
 <a href={starts[0].url} target="_blank" rel="noreferrer">Start evidence</a><a href={finishes[0].url} target="_blank" rel="noreferrer">Finish evidence</a></details>}
 {history.map(e=><a key={e.id+e.url} className="track" href={e.url} target="_blank" rel="noreferrer">{e.kind||'Portfolio report'} · {e.known_by}
 <i style={{left:pos(+e.known_by.slice(0,4)+(+e.known_by.slice(5,7)-1)/12)}}/></a>)}
 {p.estimates.map(e=>{
 const m=e.estimate.match(/^(\d{4})(?:-(H|Q)?(\d{1,2}))?/)
 if(!m)return null
 const n=m[2]==='H'?2:m[2]==='Q'?4:m[3]?12:1
 return <a className="track" key={e.known_by+e.estimate+e.url} href={e.url} target="_blank" rel="noreferrer">{e.package?'Work package':'Forecast'} · {e.estimate}<i className="forecast" style={{left:pos(+m[1]+(Number(m[3]||1)-1)/n),width:100/n/(end-start)+'%'}}/></a>
 })}
 <small>Dots show evidence dates. Amber ranges show forecasts. Construction duration is unknown without documented start and finish dates.</small></>}
 {['Overview','Timeline','Construction'].includes(tab)&&<>
 <h2>Completion estimates</h2>
 {p.estimates.length?p.estimates.map(e=><a className="estimate" href={e.url} key={e.known_by+e.estimate+e.url} target="_blank" rel="noreferrer"><strong>{e.estimate}</strong> · {e.package?"Work package":"Forecast"}
 {targetPassed(e.estimate,date)&&!finishes.length&&p.last_reported_status!=="Operational"&&<span className="target" data-past="true">Target passed · Verify completion</span>}
 <small>Reported {formatDate(e.known_by)}</small><p>{e.summary}</p></a>):<small>Unknown</small>}
 {p.estimates.length>0&&<small>{finishes[0]?.event_date ? 'Construction completed '+finishes[0].event_date : p.last_reported_status==='Operational' ? 'Operating · Exact construction completion date unavailable' : 'Completion date unconfirmed'}</small>}
 {p.shift&&<p>{p.revision_count} project revisions · Net shift {p.shift.value} {p.shift.unit}</p>}</>}
 {['Overview','Investment'].includes(tab)&&<>
 <h2>Investment history</h2>
 {p.investments.length?p.investments.map(e=><a key={e.known_by+e.currency+e.amount+e.scope+e.url} href={e.url} target="_blank" rel="noreferrer">{e.known_by} · {e.scope.includes("lower bound")?"More than ":""}{e.currency} {Number(e.amount).toLocaleString()} · {e.scope}</a>):<small>Unknown</small>}</>}
 {tab==='Related'?<><h2>Same market · {p.metro}</h2>{p.related.length===0 && <p>No other developments in this market at this date.</p>}{p.related.map(r=><a key={r.id} href={'#'+r.id}>{r.name}</a>)}</>:<>
 <h2>{tab==='Overview'?'Evidence history':tab}</h2>
 {history.map(e=><div key={e.id+e.url} className="event">
 <small>{e.published||'Observed '+e.known_by} · {e.kind||'Portfolio report'}</small>
 {e.event_date&&<small>Event on {e.event_date}</small>}
 {tab!=='Companies'&&<p>{e.summary}</p>}
 {e.companies.map(c=><small key={c.name+c.role}>{c.name} · {c.role}</small>)}
 <a href={e.url} target="_blank" rel="noreferrer">{tab==='Documents'?e.title:e.publisher} ↗</a>
 <small>{e.verification} · Retrieved {e.retrieved}</small></div>)}</>}
 </>
}
