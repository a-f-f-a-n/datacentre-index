import {useEffect,useRef,useState} from 'react'
import cytoscape from 'cytoscape'
import type {Project,Edge} from './data'
export default function Graph({rows,edges,select,light=false}:{rows:Project[],edges:Edge[],select:(p:Project)=>void,light?:boolean}){
 const ref=useRef<HTMLDivElement>(null),cy=useRef<cytoscape.Core|null>(null)
 const [company,pick]=useState(''),[role,filter]=useState('')
 const [expanded,expand]=useState(false),[since,setSince]=useState('')
 const visible=new Set(rows.map(r=>r.id))
 const links=edges.filter(e=>e.known_by>=since&&visible.has(e.project)&&(!role||role===e.role))
 const firms=[...new Set(links.map(e=>e.company))]
 const shared=new Set(links.filter(e=>e.company===company).map(e=>e.project))
 const active=links.filter(e=>!company||company===e.company||(expanded&&shared.has(e.project)))
 const ids=new Set(active.map(e=>e.project))
 const palette=light
  ?{bg:'#F9F8F5',project:'#8B7240',company:'#4A5E70',edge:'#B8B3A7',label:'#17181C'}
  :{bg:'#14161A',project:'#C5AE7E',company:'#929EAD',edge:'#3F4450',label:'#ECEBE6'}
 useEffect(()=>{
  const graph=cytoscape({container:ref.current!,elements:[
   ...[...new Set(active.flatMap(e=>[e.company,e.project]))].map(id=>({data:{id,label:id},classes:ids.has(id)?'project':'company'})),
   ...active.map(e=>({data:{source:e.company,target:e.project,label:e.role}}))
  ],layout:{name:'concentric',padding:40,minNodeSpacing:45},style:[
   {selector:'node',style:{label:'data(label)',color:palette.label,'background-color':palette.project,'font-size':12,'font-family':'"IBM Plex Mono", monospace','text-margin-y':-6}},
   {selector:'.company',style:{'background-color':palette.company,shape:'diamond'}},
   {selector:'edge',style:{width:1,'line-color':palette.edge}}
  ]})
  graph.on('tap','node',ev=>{
   const id=ev.target.id(),p=rows.find(r=>r.id===id)
   if(p)select(p);else pick(id)
  })
  cy.current=graph
  return ()=>{graph.destroy()}
 },[rows,edges,company,role,expanded,since,light])
 return <div className="sheet"><h1>Commercial relationships</h1>
 <select aria-label="Filter by role" value={role} onChange={e=>{filter(e.target.value);pick('')}}><option value="">All roles</option>{[...new Set(edges.map(e=>e.role))].map(r=><option key={r}>{r}</option>)}</select>
 <select aria-label="Filter by company" value={company} onChange={e=>pick(e.target.value)}><option value="">All companies</option>{firms.map(f=><option key={f}>{f}</option>)}</select>
 <label>Evidence since <input type="date" value={since} onChange={e=>{setSince(e.target.value);pick('')}}/></label>
 {company&&<button onClick={()=>expand(!expanded)}>{expanded?'Collapse partners':'Expand shared projects'}</button>}
 {company&&expanded&&firms.filter(f=>f!==company).map(f=>{
 const count=new Set(active.filter(e=>e.company===f).map(e=>e.project)).size
 return count?<button key={f} onClick={()=>pick(f)}>{f} · {count} shared</button>:null
 })}
 <div ref={ref} className="chart-frame" style={{height:370}}/>
 <button onClick={()=>{if(!cy.current)return;const a=document.createElement('a');a.href=cy.current.png({full:true,bg:palette.bg});a.download='relationships.png';a.click()}}>Download PNG</button>
 <h2>{company||'Historical involvement'} · {ids.size} developments</h2>
 {active.map(e=><a key={e.project+e.company+e.url+e.role} href={e.url} target="_blank" rel="noreferrer">{e.project} · {e.company} · {e.role} ↗</a>)}</div>
}
