// Retain original shared boundaries, pruning unused TopoJSON arcs.
import {readFileSync,writeFileSync} from 'node:fs'
const world=JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json'))
const countries=world.objects.countries
countries.geometries=countries.geometries.filter(g=>['124','840','484','304','630','192','044','666'].includes(g.id))
const ids=new Map()
function remap(a){
 if(Array.isArray(a))return a.map(remap)
 const id=a<0?~a:a
 if(!ids.has(id))ids.set(id,ids.size)
 return a<0?~ids.get(id):ids.get(id)
}
for(const g of countries.geometries)g.arcs=remap(g.arcs)
world.objects={countries}
world.arcs=[...ids.keys()].map(i=>world.arcs[i])
writeFileSync('src/north.json',JSON.stringify(world))
