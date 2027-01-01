// Every seat that stands in the world: the button offers it, he sits on it, and he gets up where there is room.
//   node testing/sim.mjs testing/everyseat.js <part>/<of>
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {hypot,sin,cos,PI} from '../core'
import {seatIn,sitOn,standUp,seatNear} from '../sitting'
const [part,of]=(process.argv[3]||'0/1').split('/').map(Number),w=new World();w.s.safe=true;w.p.mount=false;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0}
const go=(n,i={})=>{for(let k=0;k<n;k++){w.halt=0;w.folk=[];w.beasts=[];w.p.hp=100;w.step(1/60,i)}},all=w.loose.bodies.filter(b=>seatIn(b)),bad=[],n={};let missed=0
all.forEach((b,i)=>{if(i%of!==part)return
 // From the nearest place where there is room to stand.
 const y=b.c.y-b.spec.size[1]/2;let at=null;for(const r of [.75,.95,1.15])for(let k=0;k<12&&!at;k++){const a=k*PI/6,x=b.c.x+sin(a)*r,z=b.c.z+cos(a)*r;if(w.space.free(x,z,.25)&&Math.abs(w.land.floor(x,z)-y)<.45)at={x,z,a}}
 if(!at){missed++;return}
 const name=b.spec.name+' in '+(b.room||'the open');w.warp(at.x,at.z,at.a+PI,-.1);if(Math.abs(w.p.y-y)>1){missed++;return}go(2);if(!seatIn(b))return
 if(!seatNear(w))bad.push(name+': not offered from beside it')
 if(!sitOn(w,b)){bad.push(name+': cannot sit');return}
 go(58);const q=w.p.seated;if(!q||hypot(w.p.x-b.c.x,w.p.z-b.c.z)>1.3){bad.push(name+': does not stay');return}standUp(w);go(45)
 if(w.p.seated)bad.push(name+': does not get up');else if(!w.space.free(w.p.x,w.p.z,.2)&&hypot(w.p.x-at.x,w.p.z-at.z)>.3)bad.push(name+': gets up inside something '+hypot(w.p.x-b.c.x,w.p.z-b.c.z).toFixed(2))
 n[b.spec.name]=(n[b.spec.name]||0)+1})
console.log('part',part+1,'of',of,JSON.stringify(n),'without room to stand',missed);for(const b of bad)console.log('  ',b);assert.equal(bad.length,0);console.log('PASS every seat')
