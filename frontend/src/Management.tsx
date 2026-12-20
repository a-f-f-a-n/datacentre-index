import {useState} from 'react'
import type {Project,Edge} from './data'
type Queue={pending:{id:string,summary:string,url:string}[],errors:{started:string,message:string}[]}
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
 const missing=rows.filter(p=>!edges.some(e=>e.project===p.id&&/contractor/i.test(e.role)))
 return <div className="sheet"><h1>Data management</h1>
 <h2>Missing contractor evidence · {missing.length} of {rows.length}</h2>
 <p>{missing.map(p=>p.id).join(', ')}</p>
 <h2>Collection review</h2>
 <label><input type="password" placeholder="Management token" value={token} onChange={e=>{key(e.target.value);load(undefined)}}/><button onClick={()=>refresh()}>Load queue</button></label>
 {error}
 {queue&&<><h2>Pending snapshots · {queue.pending.length}</h2>
 <small>Review records a decision only. Publish verified facts separately.</small>
 {queue.pending.map(r=><div className="event" key={r.id}><a href={r.url} target="_blank" rel="noreferrer">{r.summary}</a>
 <button onClick={()=>refresh(r.id+'/reviewed')}>Mark reviewed</button>
 <button onClick={()=>refresh(r.id+'/rejected')}>Reject</button></div>)}
 <h2>Recent failures</h2>{queue.errors.map(e=><p key={e.started}>{e.started} · {e.message}</p>)}</>}
 </div>
}
