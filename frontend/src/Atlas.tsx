import {useEffect,useRef} from 'react'
import {Map,Marker,NavigationControl,FullscreenControl} from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import {feature} from 'topojson-client'
import world from './north.json'
import {place,points,type Project} from './data'

const countries=feature(world as any,world.objects.countries as any)
export function Atlas({rows,light,select,bounds,zoomTo,drill}:{zoomTo:(n:number)=>void,drill:()=>void,bounds:(v:string)=>void,rows:Project[],light:boolean,select:(p:Project)=>void}){
 const container=useRef<HTMLDivElement>(null), map=useRef<Map|null>(null)
 useEffect(()=>{
  const m=new Map({container:container.current!,maxBounds:[[-165,18],[-38,81]],renderWorldCopies:false,maxZoom:10,
   bounds:[[-128,40],[-61,56]],fitBoundsOptions:{padding:40},
   style:{version:8,sources:{land:{type:'geojson',data:countries,attribution:'Natural Earth · <a href="https://www.geonames.org/">GeoNames</a> CC BY 4.0'}},layers:[
    {id:'sea',type:'background',paint:{'background-color':light?'#cbdfe9':'#101d2c'}},
    {id:'land',source:'land',type:'fill',paint:{'fill-color':['case',['==',['get','name'],'Canada'],light?'#f4f7f7':'#283e50',light?'#dae4e6':'#1d2f40']}},
    {id:'border',source:'land',type:'line',paint:{'line-color':light?'#abc2ca':'#496173','line-width':1}}
   ]}})
  map.current=m
  function report(event?:unknown){
   const b=m.getBounds()
   if(event)zoomTo(Math.max(0,Math.floor(m.getZoom())))
   bounds([b.getWest(),b.getSouth(),b.getEast(),b.getNorth()].map(n=>n.toFixed(5)).join(','))
  }
  m.on('moveend',report)
  report()
  m.addControl(new NavigationControl({showCompass:false})).addControl(new FullscreenControl())
  const observer=new ResizeObserver(()=>m.resize())
  observer.observe(container.current!)
  return ()=>{observer.disconnect();m.remove()}
 },[light])
 useEffect(()=>{
  const m=map.current!
  let markers:Marker[]=[]
  function draw(){
   markers.forEach(marker=>marker.remove())
   const clusters:{pos:[number,number],items:Project[]}[]=[]
   for(const p of rows){
    const pos:[number,number]=p.longitude!=null&&p.latitude!=null?[p.longitude,p.latitude]:points[place(p)]
    if(!pos)continue
    const group=clusters.find(g=>m.project(g.pos).dist(m.project(pos))<57)
    if(group)group.items.push(p)
    else clusters.push({pos,items:[p]})
   }
   markers=clusters.map(({pos,items})=>{
    const el=document.createElement('button')
    el.className='pin'
    const count=items.reduce((n,p)=>n+(p.weight||1),0)
    el.textContent=String(count)
    el.title=count>items.length?count+' developments · Zoom to filter':items.map(p=>place(p)+' · '+p.name).join(', ')
    const label=document.createElement('span')
    const names=[...new Set(items.map(place))]
    label.textContent=count>items.length?'Zoom in':names[0]+(names.length>1?' +'+(names.length-1):'')
    if(names.includes('Montreal')||names.includes('Rimouski'))label.style.cssText='top:auto;bottom:36px'
    el.append(label)
    el.onclick=()=>{
     if(count>items.length){
      const box=items.map(r=>r.extent!).reduce(([a,b,c,d],[x,y,u,v])=>[Math.min(a,x),Math.min(b,y),Math.max(c,u),Math.max(d,v)] as [number,number,number,number])
      m.fitBounds([[box[0]-.001,box[1]-.001],[box[2]+.001,box[3]+.001]],{padding:30,maxZoom:10,duration:250})
      drill()
      return
     }
     if(items.length===1)return select(items[0])
     if(items.some(p=>place(p)!==place(items[0])))return m.easeTo({center:pos,zoom:m.getZoom()+2})
     const menu=document.createElement('div')
     menu.className='choices'
     items.forEach(p=>{
      const b=document.createElement('button')
      b.textContent=p.name
      b.onclick=()=>{menu.remove();select(p)}
      menu.append(b)
     })
     m.getContainer().querySelector('.choices')?.remove()
     m.getContainer().append(menu)
     m.once('movestart',()=>menu.remove())
    }
    return new Marker({element:el}).setLngLat(pos).addTo(m)
   })
  }
  draw();m.on('moveend',draw)
  return ()=>{m.off('moveend',draw);markers.forEach(marker=>marker.remove());m.getContainer().querySelector('.choices')?.remove()}
 },[rows,light,select])
 return <div className="atlas" ref={container}/>
}
