import {read} from "./cache"
import {scope,type Project} from "./data"

// Keep request URLs and concurrent reads bounded, retaining input order.
export async function batches<T>(count:number,signal:AbortSignal,run:(i:number)=>Promise<T[]>){
 const chunks:T[][]=[]
 let next=0
 async function worker(){
   while(next<count){
     signal.throwIfAborted()
     const i=next++
     chunks[i]=await run(i)
   }
 }
 await Promise.all(Array.from({length:Math.min(3,count)},worker))
 return chunks.flat()
}
export async function evidence<T extends {known_by:string,id?:string}>(path:string,rows:Project[],signal:AbortSignal){
 const entries=await batches(Math.ceil(rows.length/75),signal,i=>
   read<T[]>(path+scope(rows.slice(i*75,i*75+75)),signal))
 return entries.sort((a,b)=>b.known_by.localeCompare(a.known_by)||(a.id||"").localeCompare(b.id||""))
}
