import {useEffect,useRef,useState} from 'react'
import {init,use} from 'echarts/core'
import {BarChart} from 'echarts/charts'
import {GridComponent,TooltipComponent,ToolboxComponent} from 'echarts/components'
import {CanvasRenderer} from 'echarts/renderers'
import type {Project} from './data'
use([BarChart,GridComponent,TooltipComponent,ToolboxComponent,CanvasRenderer])
export default function Analytics({rows}:{rows:Project[]}){
 const ref=useRef<HTMLDivElement>(null)
 const [by,set]=useState<'region'|'last_reported_status'>('region')
 const counts=new Map<string,number>()
 rows.forEach(p=>counts.set(p[by],(counts.get(p[by])||0)+1))
 useEffect(()=>{
  const chart=init(ref.current!)
  chart.setOption({tooltip:{},toolbox:{feature:{saveAsImage:{title:'Export PNG'}}},
   grid:{left:135,right:45},xAxis:{type:'value',minInterval:1},yAxis:{type:'category',data:[...counts.keys()],axisLabel:{color:'#b9cadd'}},
   series:[{type:'bar',color:'#54dfc1',data:[...counts.values()],label:{show:true,position:'right',color:'#fff'}}]})
  const observer=new ResizeObserver(()=>chart.resize())
  observer.observe(ref.current!)
  return ()=>{observer.disconnect();chart.dispose()}
 },[rows,by])
 const csv=[['Group','Developments'],...counts].map(row=>row.join(',')).join('\n')
 return <div className="sheet"><h1>Development activity</h1>
 <h2>{rows.length} distinct developments</h2>
 <select value={by} onChange={e=>set(e.target.value as typeof by)}><option value="region">Province</option><option value="last_reported_status">Last reported status</option></select>
 <div ref={ref} style={{height:400,background:'#101923'}}/>
 <a download="activity.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent(csv)}>Download CSV</a></div>
}
