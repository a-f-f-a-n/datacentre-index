import {useEffect,useRef,useState} from 'react'
import cytoscape from 'cytoscape'
import type {Project,Edge} from './data'
export default function Graph({rows,edges,select}:{rows:Project[],edges:Edge[],select:(p:Project)=>void}){
 const ref=useRef<HTMLDivElement>(null),cy=useRef<cytoscape.Core|null>(null)
 const [company,pick]=useState(''),[role,filter]=useState('')
 const links=edges.filter(e=>rows.some(p=>p.id===e.project)&&(!role||role===e.role))
 const firms=[...new Set(links.map(e=>e.company))]
 const active=links.filter(e=>!company||company===e.company)
 const ids=new Set(active.map(e=>e.project))
 useEffect(()=>{
  const graph=cytoscape({container:ref.current!,elements:[
   ...[...new Set(active.flatMap(e=>[e.company,e.project]))].map(id=>({data:{id,label:id},classes:ids.has(id)?'project':'company'})),
   ...active.map(e=>({data:{source:e.company,target:e.project,label:e.role}}))
  ],layout:{name:'concentric',padding:40,minNodeSpacing:45},style:[
   {selector:'node',style:{label:'data(label)',color:'#e2efff','background-color':'#51d9bd','font-size':13}},
   {selector:'.company',style:{'background-color':'#939fff',shape:'diamond'}},
   {selector:'edge',style:{width:1,'line-color':'#678299'}}
  ]})
  graph.on('tap','node',ev=>{
   const id=ev.target.id(),p=rows.find(r=>r.id===id)
   if(p)select(p);else pick(id)
  })
  cy.current=graph
  return ()=>{graph.destroy()}
 },[rows,edges,company,role])
 return <div className="sheet"><h1>Commercial relationships</h1>
 <select value={role} onChange={e=>{filter(e.target.value);pick('')}}><option value="">All roles</option>{[...new Set(edges.map(e=>e.role))].map(r=><option key={r}>{r}</option>)}</select>
 <select value={company} onChange={e=>pick(e.target.value)}><option value="">All companies</option>{firms.map(f=><option key={f}>{f}</option>)}</select>
 <div ref={ref} style={{height:370,background:'#101923'}}/>
 <button onClick={()=>{const a=document.createElement('a');a.href=cy.current!.png({full:true,bg:'#101923'});a.download='relationships.png';a.click()}}>Download PNG</button>
 <h2>{company||'Historical involvement'} · {ids.size} developments</h2>
 {active.map(e=><a key={e.project+e.company+e.url} href={e.url} target="_blank" rel="noreferrer">{e.project} · {e.company} · {e.role} ↗</a>)}</div>
}
