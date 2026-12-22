import {useEffect,useRef,useState} from 'react'
import {Minus,Plus,Maximize2} from 'lucide-react'
import cytoscape from 'cytoscape'
import type {Project,Edge} from './data'
export default function Graph({rows,edges,select,light=false}:{rows:Project[],edges:Edge[],select:(p:Project)=>void,light?:boolean}){
 const ref=useRef<HTMLDivElement>(null),cy=useRef<cytoscape.Core|null>(null)
 const [company,pick]=useState(''),[role,filter]=useState('')
 const [expanded,expand]=useState(false),[since,setSince]=useState('')
 const [level,setLevel]=useState(100)
 function zoom(factor:number){
  const g=cy.current
  if(!g)return
  g.zoom({level:Math.max(g.minZoom(),Math.min(g.maxZoom(),g.zoom()*factor)),renderedPosition:{x:g.width()/2,y:g.height()/2}})
 }
 function fit(){
  const g=cy.current
  if(!g)return
  g.resize()
  g.minZoom(0.0001)
  if(g.nodes().length)g.fit(g.elements(),36)
  g.minZoom(g.zoom())
  setLevel(100)
 }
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
  const graph=cytoscape({autoungrabify:true,userPanningEnabled:true,boxSelectionEnabled:false,maxZoom:3,container:ref.current!,elements:[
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
  fit()
  graph.on('zoom',()=>setLevel(Math.round(100*graph.zoom()/graph.minZoom())))
  const observer=new ResizeObserver(()=>{
   if(graph.zoom()===graph.minZoom())fit()
   else graph.resize()
  })
  observer.observe(ref.current!)
  return ()=>{observer.disconnect();cy.current=null;graph.destroy()}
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
 <div className="network chart-frame">
 <div className="network-tools">
   <span>Drag to pan · Scroll to zoom</span>
   <button aria-label="Zoom out graph" disabled={level<=100} onClick={()=>zoom(0.8)}><Minus size={15}/></button>
   <output>{level}%</output>
   <button aria-label="Zoom in graph" onClick={()=>zoom(1.25)}><Plus size={15}/></button>
   <button aria-label="Fit graph" onClick={fit}><Maximize2 size={15}/> Fit</button>
 </div>
 <div ref={ref} className="graph-canvas" tabIndex={0} role="region" aria-label="Relationships graph" onKeyDown={e=>{
   const step:Record<string,number[]>={ArrowLeft:[48,0],ArrowRight:[-48,0],ArrowUp:[0,48],ArrowDown:[0,-48]}
   if(step[e.key]){e.preventDefault();const [x,y]=step[e.key];cy.current?.panBy({x,y})}
   if(e.key==='Home')fit()
 }}/>
 </div>
 <button onClick={()=>{if(!cy.current)return;const a=document.createElement('a');a.href=cy.current.png({full:true,maxWidth:4096,maxHeight:4096,bg:palette.bg});a.download='relationships.png';a.click()}}>Download PNG</button>
 <h2>{company||'Historical involvement'} · {ids.size} developments</h2>
 {active.map(e=><a key={e.project+e.company+e.url+e.role} href={e.url} target="_blank" rel="noreferrer">{e.project} · {e.company} · {e.role} ↗</a>)}</div>
}
