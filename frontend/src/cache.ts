// Short-lived LRU. Abort ownership stays with the caller, never cache a failed read.
const recent = new Map<string,{expires:number,value:unknown}>()
export function cached<T>(url:string):T|undefined {
  const hit=recent.get(url)
  if(!hit)return
  recent.delete(url)
  if(hit.expires<=performance.now())return
  recent.set(url,hit)
  return hit.value as T
}
export async function read<T>(url:string,signal:AbortSignal):Promise<T>{
  const hit=cached<T>(url)
  if(hit!==undefined)return hit
  const response=await fetch(url,{signal})
  if(!response.ok)throw Error(String(response.status))
  const value=await response.json()
  signal.throwIfAborted()
  recent.set(url,{value,expires:performance.now()+30000})
  if(recent.size>24)recent.delete(recent.keys().next().value!)
  return value
}
