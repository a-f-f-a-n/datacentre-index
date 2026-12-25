import {deliveryRole} from "./buildRoles"
import Finance from './Finance'
import {useEffect,useRef,useState} from 'react'
import {init,use} from 'echarts/core'
import {BarChart} from 'echarts/charts'
import {GridComponent,TooltipComponent,ToolboxComponent} from 'echarts/components'
import {CanvasRenderer} from 'echarts/renderers'
import type {Report} from './Research'
import {evidence} from './batches'
import {csvHref} from './csv'
import type {Project,Edge} from './data'
use([BarChart,GridComponent,TooltipComponent,ToolboxComponent,CanvasRenderer])
export default function Analytics({rows,date,edges,totals,light=false}:{totals:import("./Finance").Totals,rows:Project[],date:string,edges:Edge[],light?:boolean}){
 const ref=useRef<HTMLDivElement>(null)
 const [by,set]=useState('region')
 const [reports,load]=useState<Report[]>([])
 const [error,fail]=useState(false)
 useEffect(()=>{
  const ctrl=new AbortController()
  load([]);fail(false)
  if(!rows.length)return
  evidence<Report>('/api/reports?as_of='+date,rows,ctrl.signal).then(load).catch(()=>{if(!ctrl.signal.aborted)fail(true)})
  return ()=>ctrl.abort()
 },[date,rows])
 const unit=by==='usd'?'USD':by==='mxn'?'MXN':'CAD'
 const financial=totals[unit]
 const ids=new Set(rows.map(p=>p.id))
 const used=new Set<string>()
 const currency=by==='cad'||by==='usd'||by==='mxn'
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
  for(const edge of edges)if(ids.has(edge.project)&&deliveryRole.test(edge.role))add(edge.project+'|'+edge.company,edge.company)
 }else for(const r of reports){
  if(!ids.has(r.project))continue

  if(by==='power'&&r.mw!=null)add(r.project+'|'+r.capacity_scope+'|'+r.basis,r.capacity_scope+' · '+r.basis,Number(r.mw))
  if(by==='open'&&r.published&&r.kind?.startsWith('Opening'))add(r.project,r.published.slice(0,4))
  if(by==='announced'&&r.published&&r.kind==='Project announcement')add(r.project,r.published.slice(0,4))
  if(by==='starts'&&r.event_date&&r.kind==='Construction commencement')add(r.project,r.event_date.slice(0,4))
 }
 useEffect(()=>{
  const palette=light
   ?{surface:'#F9F8F5',bar:'#8B7240',axis:'#5F5D56',value:'#17181C',split:'#D5D1C7',tipBg:'#FFFFFF',tipBorder:'#B7B1A3',tipText:'#17181C'}
   :{surface:'#14161A',bar:'#C5AE7E',axis:'#928F87',value:'#ECEBE6',split:'#272A31',tipBg:'#1B1E24',tipBorder:'#3B3F4A',tipText:'#ECEBE6'}
  const chart=init(ref.current!)
  chart.setOption({
   backgroundColor:palette.surface,
   tooltip:{backgroundColor:palette.tipBg,borderColor:palette.tipBorder,borderWidth:1,textStyle:{color:palette.tipText,fontFamily:'"IBM Plex Mono", monospace',fontSize:12}},
   toolbox:{iconStyle:{borderColor:palette.axis},feature:{saveAsImage:{title:'Export PNG',backgroundColor:palette.surface}}},
   grid:{left:16,right:92,top:28,bottom:28,containLabel:true},
   xAxis:{type:'value',minInterval:1,axisLabel:{color:palette.axis,fontFamily:'"IBM Plex Mono", monospace'},splitLine:{lineStyle:{color:palette.split}}},
   yAxis:{type:'category',data:[...counts.keys()],axisLine:{lineStyle:{color:palette.split}},axisTick:{show:false},axisLabel:{color:palette.axis}},
   series:[{type:'bar',color:palette.bar,barMaxWidth:22,data:[...counts.values()],label:{show:true,position:'right',color:palette.value,fontFamily:'"IBM Plex Mono", monospace',fontSize:11}}]
  })
  const observer=new ResizeObserver(()=>chart.resize())
  observer.observe(ref.current!)
  return ()=>{observer.disconnect();chart.dispose()}
 },[rows,by,reports,edges,financial,light])
 const csv=[['Group',label],...counts]
 return <div className="sheet"><h1>Development activity</h1>
 <h2>{currency&&financial?financial.matched:rows.length} distinct developments</h2>
 <select aria-label="Activity breakdown" value={by} onChange={e=>set(e.target.value as typeof by)}><option value="region">State / province</option><option value="last_reported_status">Last reported status</option><option value="cad">Latest project commitments · CAD by publication year</option><option value="usd">Latest project commitments · USD by publication year</option><option value="mxn">Latest project commitments · MXN by publication year</option><option value="power">Latest capacity · MW by scope and basis</option><option value="announced">Project announcements by year</option><option value="open">Opening reports by year</option><option value="starts">Confirmed construction starts</option><option value="contractors">Project count by contractor</option></select>
 <small>{error?'Report service unavailable':currency&&financial?financial.count+' contributing records · '+unit+' · all pages':used.size?used.size+' contributing records · '+label:'No matching disclosures'}</small>
 <div ref={ref} className="chart-frame" style={{height:400}}/>
 <a download="activity.csv" href={csvHref(csv)}>Download CSV</a>
 {!error&&<Finance totals={totals} rows={rows} reports={reports}/>}</div>
}
