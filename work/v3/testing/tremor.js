// How much the head and hands of somebody on the altar shake: node testing/sim.mjs testing/tremor.js
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {v,PI,hypot} from '../core'
import {raiseAltar,offer,light} from '../altar'
import {tumble,livingPose} from '../impact'
const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,10);w.s.weather={kind:'clear',until:1e9,count:0};w.warp(57,34,PI,0);const a=w.s.actors.find(a=>a.id==='una');w.folk=[a]
const go=(t,f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[a];w.p.hp=100;w.step(1/60,{});f?.(k)}}
raiseAltar(w,57,30,0);Object.assign(a,{x:57,z:33,y:w.p.y,hp:100});tumble(w,a,v(0,0,1),20,.1);go(.1);a.fall=a.tumble.s;a.tumble=null;w.hold={a,shoulder:1,born:0};offer(w,w.s.altars[0]);w.hold=null;go(3)
for(const lit of [0,1]){if(lit)light(w,w.s.altars[0]);const P=[],Q=[];go(8,()=>{P.push(a.fall.points.map(p=>[...p]));const m=livingPose(a.fall)[2].elements;Q.push([m[4],m[5],m[6],m[8],m[9],m[10]])})
 // A shake is a change of direction from one picture to the next: the second difference.
 const jerk=(L,n)=>{let s=0,k=0,most=0;for(let i=2;i<L.length;i++){let d=0;for(let j=0;j<n;j++)d+=(L[i][j]-2*L[i-1][j]+L[i-2][j])**2;d=Math.sqrt(d);s+=d;most=Math.max(most,d);k++}return [s/k,most]}
 const [h]=[jerk(Q,6)],p=[1,2,5,8,11].map(i=>(jerk(P.map(q=>q[i]),3)[0]*1000).toFixed(2));console.log(lit?'lit  ':'bound','head turns',(h[0]*1000).toFixed(2),'most',(h[1]*1000).toFixed(1),'points (mm)',p.join(' '))
 const go2=Q.map((q,i)=>i?hypot(...q.map((x,j)=>x-Q[i-1][j])):0);console.log('   head: moves in',go2.filter(x=>x>.004).length,'of',go2.length,'pictures');if(true)assert.ok(h[0]*1000<1.2&&h[1]*1000<9,'the head shakes '+h[0]*1000)}
console.log('PASS tremor: the head of the bound lies still')
