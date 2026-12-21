import {useLayoutEffect,useRef,useState} from 'react'
import {readString,writeString} from './storage'

export function Divider({panel}:{panel:"directory"|"profile"}){
 const left=panel==="directory", direction=left?1:-1
 const min=left?285:310, max=left?490:550, initial=left?316:400
 const key=panel+"Width"
 const clamp=(n:number)=>Math.round(Math.max(min,Math.min(max,n)))
 const [width,set]=useState(()=>clamp(Number(readString(key))||initial))
 const origin=useRef(0)
 useLayoutEffect(()=>{
  document.documentElement.style.setProperty("--"+key,width+"px")
  writeString(key,String(width))
 },[width,key])
 return <div className={"divider "+panel+"-divider"} role="separator" tabIndex={0}
   aria-label={left?"Results width":"Profile width"} aria-orientation="vertical"
   aria-valuemin={min} aria-valuemax={max} aria-valuenow={width}
   title="Drag or use arrow keys to resize. Double-click to reset."
   onDoubleClick={()=>set(initial)}
   onPointerDown={e=>{origin.current=width-direction*e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}}
   onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))set(clamp(origin.current+direction*e.clientX))}}
   onKeyDown={e=>{
    const target:Record<string,number>={ArrowLeft:width-16*direction,ArrowRight:width+16*direction,Home:min,End:max}
    if(Object.hasOwn(target,e.key)){e.preventDefault();set(clamp(target[e.key]))}
   }}/>
}
