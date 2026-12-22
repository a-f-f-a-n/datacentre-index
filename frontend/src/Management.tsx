import Merge from './Merge'
import {useState} from 'react'
import {csvHref} from './csv'
import type {Project,Edge} from './data'
type Queue={pending:{id:string,summary:string,url:string}[],errors:{started:string,message:string}[]}
const STATUSES=['','Proposed','Announced','Planning','Permitting','Approved','Under construction','Commissioning','Operational','Suspended','Cancelled','Decommissioned']
async function errorDetail(res:Response,fallback:string){
 try{
  const body=await res.json()
  return typeof body?.detail==='string'?body.detail:fallback
 }catch{return fallback}
}
export function Management({rows,edges}:{rows:Project[],edges:Edge[]}){
 const [token,key]=useState(''),[queue,load]=useState<Queue>(),[error,fail]=useState('')
 async function refresh(action=''){
  try{
   const headers={Authorization:'Bearer '+token}
   if(action&&!(await fetch('/api/admin/queue/'+action,{method:'POST',headers})).ok)throw Error()
   const res=await fetch('/api/admin/queue',{headers})
   if(!res.ok)throw Error()
   load(await res.json());fail('')
  }catch{load(undefined);fail('Check the management token and connection.')}
 }
 async function publish(id:string){
  const response=await fetch('/api/admin/publish/'+encodeURIComponent(id),{method:'POST',headers:{Authorization:'Bearer '+token}})
  if(response.ok)location.reload()
  else fail(await errorDetail(response,'No pending manual record. Reload the queue.'))
 }
 async function submit(form:HTMLFormElement){
  const data=Object.fromEntries(new FormData(form))
  if(!data.event)delete data.event
  const res=await fetch('/api/admin/submissions',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data)})
  if(res.ok){form.reset();await refresh()}
  else fail(await errorDetail(res,'Check duplicate submissions, dates, project, URL and company role.'))
 }
 const delivery=edges.filter(e=>/contractor|construction manager/i.test(e.role))
 const construction=new Set(delivery.map(e=>e.project))
 const engineering=new Set(edges.filter(e=>/engineering/i.test(e.role)).map(e=>e.project))
 const missing=rows.filter(p=>!construction.has(p.id))
 const audit=rows.map(p=>[p.id,p.name,construction.has(p.id)?'Contractor documented':engineering.has(p.id)?'Engineering only':'Unknown',...new Set(edges.filter(e=>e.project===p.id&&/contractor|construction manager|engineering|architect|construction partner|commissioning|planning consultant|fabricator|builder/i.test(e.role)).map(e=>e.company+' · '+e.role))])
 const csvRows=[['ID','Project','Status','Evidence-backed roles'],...audit.map(r=>[...r.slice(0,3),r.slice(3).join(' | ')])]
 return <div className="sheet"><h1>Data management</h1>
 <h2>Contractor evidence · {construction.size} of {rows.length}</h2>
 <small>{missing.filter(p=>engineering.has(p.id)).length} with engineering only · {missing.filter(p=>!engineering.has(p.id)).length} without either</small>
 <a download="contractor-coverage.csv" href={csvHref(csvRows)}>Export visible coverage</a>
 <details><summary>Review documented scopes</summary>
 {edges.filter(e=>/contractor|construction manager|engineering|architect|construction partner|commissioning|planning consultant|fabricator|builder/i.test(e.role)).map(e=><a href={e.url} key={e.project+e.company+e.url+e.role} target="_blank" rel="noreferrer">{e.project} · {e.company} · {e.role} ↗</a>)}</details>
 <h2>Missing contractor evidence · {missing.length} of {rows.length}</h2>
 <p>{missing.map(p=>p.id).join(', ')}</p>
 <h2>Collection review</h2>
 <label><input type="password" placeholder="Management token" value={token} onChange={e=>{key(e.target.value);load(undefined)}}/><button onClick={()=>refresh()}>Load queue</button></label>
 {error}
 {queue&&<><Merge token={token}/><details><summary>Submit evidence for review</summary>
 <form onSubmit={e=>{e.preventDefault();submit(e.currentTarget)}}>
 {['project','name','location','title','publisher','url','published','event','kind','summary','company','role','estimate','status'].map(field=><label key={field}>{field}{field==='status'?<select name="status" defaultValue="">{STATUSES.map(status=><option key={status||'none'} value={status}>{status||'—'}</option>)}</select>:<input name={field} type={['published','event'].includes(field)?'date':field==='url'?'url':'text'} required={['project','title','publisher','url','published','kind','summary'].includes(field)}/>}</label>)}
 <small>New IDs require name and existing location ID. Use YYYY, YYYY-Q1, YYYY-H1 or YYYY-MM for estimates. Check the source before publishing.</small>
 <button>Queue evidence</button></form></details><h2>Pending snapshots · {queue.pending.length}</h2>
 <small>Review records a decision only. Publish verified facts separately.</small>
 {queue.pending.map(r=><div className="event" key={r.id}><a href={r.url} target="_blank" rel="noreferrer">{r.summary}</a>
 {r.id.startsWith('manual-')?<><pre>{JSON.stringify(r,null,2)}</pre><button onClick={()=>publish(r.id)}>Confirm evidence and publish</button></>:<button onClick={()=>refresh(encodeURIComponent(r.id)+'/reviewed')}>Mark reviewed</button>}
 <button onClick={()=>refresh(encodeURIComponent(r.id)+'/rejected')}>Reject</button></div>)}
 <h2>Recent failures</h2>{queue.errors.map((e,i)=><p key={e.started+e.message+i}>{e.started} · {e.message}</p>)}</>}
 </div>
}
