import Finance from './Finance'
import {useEffect,useRef,useState} from 'react'
import {init,use} from 'echarts/core'
import {BarChart} from 'echarts/charts'
import {GridComponent,TooltipComponent,ToolboxComponent} from 'echarts/components'
import {CanvasRenderer} from 'echarts/renderers'
import type {Report} from './Research'
import {scope} from './data'
import type {Project,Edge} from './data'
use([BarChart,GridComponent,TooltipComponent,ToolboxComponent,CanvasRenderer])
export default function Analytics({rows,date,edges,totals}:{totals:import("./Finance").Totals,rows:Project[],date:string,edges:Edge[]}){
 const ref=useRef<HTMLDivElement>(null)
 const [by,set]=useState('region')
 const [reports,load]=useState<Report[]>([])
 const [error,fail]=useState(false)
 useEffect(()=>{
  const ctrl=new AbortController()
  load([]);fail(false)
  if(!rows.length)return
  fetch('/api/reports?as_of='+date+scope(rows),{signal:ctrl.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(load).catch(()=>{if(!ctrl.signal.aborted)fail(true)})
  return ()=>ctrl.abort()
 },[date,rows])
 const unit=by==='usd'?'USD':'CAD'
 const financial=totals[unit]
 const ids=new Set(rows.map(p=>p.id))
 const used=new Set<string>()
 const currency=by==='cad'||by==='usd'
 const label=currency?unit:by==='power'?'MW':'Developments'
 const counts=new Map<string,number>()
 function add(id:string,group:string,value=1){
  if(used.has(id))return
  used.add(id)
  counts.set(group,(counts.get(group)||0)+value)
 }
 if(currency){
  for(const [year,summary] of Object.entries(financial?.groups['Latest disclosure year']||{}))counts.set(year,Number(summary.amount))
 }else if(by==='region'||by==='last_reported_status'){
  for(const p of rows)add(p.id,p[by]||'Unknown')
 }else if(by==='contractors'){
  for(const edge of edges)if(ids.has(edge.project)&&/contractor|construction manager/i.test(edge.role))add(edge.project+'|'+edge.company,edge.company)
 }else for(const r of reports){
  if(!ids.has(r.project))continue

  if(by==='power'&&r.mw!=null)add(r.project+'|'+r.capacity_scope+'|'+r.basis,r.capacity_scope+' · '+r.basis,Number(r.mw))
  if(by==='open'&&r.published&&r.kind?.startsWith('Opening'))add(r.project,r.published.slice(0,4))
  if(by==='announced'&&r.published&&r.kind==='Project announcement')add(r.project,r.published.slice(0,4))
  if(by==='starts'&&r.event_date&&r.kind==='Construction commencement')add(r.project,r.event_date.slice(0,4))
 }
 useEffect(()=>{
  const chart=init(ref.current!)
  chart.setOption({tooltip:{},toolbox:{feature:{saveAsImage:{title:'Export PNG'}}},
   grid:{left:12,right:90,containLabel:true},xAxis:{type:'value',minInterval:1},yAxis:{type:'category',data:[...counts.keys()],axisLabel:{color:'#b9cadd'}},
   series:[{type:'bar',color:'#54dfc1',data:[...counts.values()],label:{show:true,position:'right',color:'#fff'}}]})
  const observer=new ResizeObserver(()=>chart.resize())
  observer.observe(ref.current!)
  return ()=>{observer.disconnect();chart.dispose()}
 },[rows,by,reports,edges,financial])
 const csv=[['Group',label],...counts].map(row=>row.join(',')).join('\n')
 return <div className="sheet"><h1>Development activity</h1>
 <h2>{currency&&financial?financial.matched:rows.length} distinct developments</h2>
 <select value={by} onChange={e=>set(e.target.value as typeof by)}><option value="region">State / province</option><option value="last_reported_status">Last reported status</option><option value="cad">Latest project commitments · CAD by publication year</option><option value="usd">Latest project commitments · USD by publication year</option><option value="power">Latest capacity · MW by scope and basis</option><option value="announced">Project announcements by year</option><option value="open">Opening reports by year</option><option value="starts">Confirmed construction starts</option><option value="contractors">Project count by contractor</option></select>
 <small>{error?'Report service unavailable':currency&&financial?financial.count+' contributing records · '+unit+' · all pages':used.size?used.size+' contributing records · '+label:'No matching disclosures'}</small>
 <div ref={ref} style={{height:400,background:'#101923'}}/>
 <a download="activity.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent(csv)}>Download CSV</a>
 {!error&&<Finance totals={totals} rows={rows} reports={reports}/>}</div>
}
