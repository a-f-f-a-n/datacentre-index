import {useState} from 'react'
type Draft={kind:string,duplicate:string,canonical:string,reason:string}
type Audit={shared_addresses:{address:string,ids:string[]}[],groups:{kind:string,ids:string[]}[],history:Draft[]}
const blank={kind:'company',duplicate:'',canonical:'',reason:''}
export default function Merge({token}:{token:string}){
 const [draft,change]=useState<Draft>(blank),[audit,set]=useState<Audit>(),[preview,review]=useState(''),[error,fail]=useState('')
 const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'}
 function edit(value:Draft){change(value);review('');fail('')}
 async function request(action:'scan'|'preview'|'confirm'){
  const scan=action==='scan'
  try{
   const r=await fetch('/api/admin/'+(scan?'duplicates':'merge'),scan?{headers}:{headers,method:'POST',body:JSON.stringify({...draft,confirm:action==='confirm'})})
   const data=await r.json()
   if(!r.ok)throw Error(typeof data.detail==='string'?data.detail:'Check record IDs and reason.')
   fail('')
   if(scan)set(data)
   else if(data.committed)location.reload()
   else review(JSON.stringify(data,null,2))
  }catch(e){fail(String(e))}
 }
 return <details><summary>Review duplicates</summary>
 <p>Matches use normalized names. Check source documents and distinguish campuses, phases and legal entities.</p>
 <button onClick={()=>request('scan')}>Find candidates and history</button>
 {audit&&<><small>{audit.groups.length} candidate groups</small>
 {audit.groups.map(g=><button key={g.kind+g.ids[0]} onClick={()=>edit({...blank,kind:g.kind,duplicate:g.ids[0],canonical:g.ids[1]})}>{g.ids.join(' · ')}</button>)}
 <details><summary>Shared addresses ({audit.shared_addresses.length})</summary>
 <p>Multiple operators or buildings can share one address. Review separately.</p>
 {audit.shared_addresses.map(a=><p key={a.address}>{a.address}<br/>{a.ids.join(', ')}</p>)}</details>
 {audit.history.map(h=><small key={h.kind+h.duplicate}>{h.duplicate} → {h.canonical} · {h.reason}</small>)}</>}
 <form onSubmit={e=>{e.preventDefault();request('preview')}}>
 <select aria-label="Entity type" value={draft.kind} onChange={e=>edit({...blank,kind:e.target.value})}><option value="company">Company</option><option value="project">Development</option></select>
 {(['duplicate','canonical','reason'] as const).map(k=><label key={k}>{k==='duplicate'?'Duplicate ID':k==='canonical'?'Keep ID':'Evidence and reason'}<input required minLength={k==='reason'?8:1} value={draft[k]} onChange={e=>edit({...draft,[k]:e.target.value})}/></label>)}
 <button>Preview changes</button></form>
 {error&&<p role="alert">{error}</p>}
 {preview&&<><pre>{preview}</pre><p>References move to the retained record. Reversing a merge requires restoration from backup.</p>
 <button onClick={()=>request('confirm')}>Confirm merge into {draft.canonical}</button></>}
 </details>
}
