// What rooms and houses weigh, in corners and triangles.
import {Mesh} from '../mesh'
import {World} from '../world'
import {gather} from '../sink'
import {furnished,rooms} from '../rooms'
import {laneYard} from '../lane'
const w=new World();for(const t of ['court','lion','vault','smithy','chapel','gable0','gable1','gable2'])for(const far of [false,true]){const m=gather(()=>furnished(t,far)),o=w.town.objects.find(o=>o.type===t);console.log(t,far?'far ':'near','room',m.v.length/12,m.i.length/3,o&&t!=='court'?'· outside '+(far?o.far:o.near).i.length/3:'')}
const y=gather(()=>{const m=new Mesh();laneYard(m);return m.pack()});console.log('lane',y.i.length/3)
const by={};for(const b of w.loose.bodies)if(b.room==='inn')by[b.spec.name]=(by[b.spec.name]||0)+1;console.log(JSON.stringify(by))
