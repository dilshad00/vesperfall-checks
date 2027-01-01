import {World} from '../world'
import {explode} from '../blast'
import {plan} from '../shards'
import {tornMesh,ruinOf} from '../destroy'
import {at,v,xf} from '../core'
const id=process.argv[3]||'market',mb=()=>(process.memoryUsage().rss/1e6|0)+' MB',w=new World(),o=w.town.objects.find(o=>o.id===id);w.p.mount=false;w.s.safe=true;console.log('start',mb());plan(o.key);console.log('plan',mb());const M=o.mat||at(o.mid),e=xf(M,v(4,0,12));w.warp(e.x,e.z)
explode(w,xf(M,v(1.8,1.1,3.3)),1.1,null);const T=+process.argv[4]||3;let top=0;for(let i=0;i<T*60;i++){const a=performance.now();w.halt=0;w.step(1/60);top=Math.max(top,performance.now()-a);if(i%120===0)console.log(i/60+'s',mb(),'lost',ruinOf(w,id)?.lost.length,'clouds',w.clouds?.length,'fx',w.fxList.length,'boxes',w.town.boxes.length,'bodies',w.loose.bodies.length,'worst',top.toFixed(0)+' ms')}
for(const k of ['heap','room','near','far'])if(ruinOf(w,id)?.lost.length){const t=performance.now(),m=tornMesh(w,o,k),ms=performance.now()-t;console.log(k,m.i.length/3|0,'tris',Array.from(m.v).every(Number.isFinite)?'ok':'BROKEN',ms.toFixed(1)+' ms')}
