import {useState} from 'react'
import {Map,Building2,Network,ChartColumn,Star,Database,PanelLeft,ChevronLeft,ChevronRight,Newspaper,CalendarDays,BriefcaseBusiness,BookOpen,HardHat,Landmark,LayoutGrid} from 'lucide-react'
export function Navigation({view,open,filters}:{view:string,open:(v:string)=>void,filters:()=>void}){
 const [compact,collapse]=useState(localStorage.compact==='true')
 const items={Overview:LayoutGrid,Map,Developments:Building2,Construction:HardHat,Companies:BriefcaseBusiness,Contractors:HardHat,Relationships:Network,Timeline:CalendarDays,Investment:Landmark,Analytics:ChartColumn,News:Newspaper,Sources:BookOpen,Watchlist:Star,Management:Database}
 return <nav className={compact?'compact':''}>
 <button title="Toggle filters" onClick={filters}><PanelLeft/><span>Filters</span></button>
 {Object.entries(items).map(([name,Icon])=><button key={name} aria-label={name} title={name} className={view===name?'active':''} onClick={()=>open(name)}><Icon/><span>{name}</span></button>)}
 <button className="collapse" title="Resize navigation" onClick={()=>{localStorage.compact=String(!compact);collapse(!compact)}}>{compact?<ChevronRight/>:<ChevronLeft/>}<span>Collapse</span></button>
 </nav>
}
