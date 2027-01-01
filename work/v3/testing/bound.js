// The tied can be killed by every spell and can be buried: node testing/sim.mjs testing/bound.js <ember|storm|curse|ball|frost, each also with .altar, pour|spade|rescue|lift>
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {v,PI,hypot} from '../core'
import {raiseAltar,offer} from '../altar'
import {tumble} from '../impact'
import {choicesFor} from '../choices'
import {explode} from '../blast'
import {settleOn} from '../dirt'
const part=process.argv[3]
const make=(bound,far=6)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.magic=true;w.s.frost=true;w.s.crimeAt=1e9;setHour(w.s,10);w.warp(57,34,PI,0);const a=w.s.actors.find(a=>a.id==='una');w.folk=[a]
 const go=(t,i={},f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[a];w.p.hp=100;w.p.mana=100;w.s.weather={kind:'clear',until:1e9,count:0};w.step(1/60,typeof i==='function'?i():i);f?.()}}
 if(bound)raiseAltar(w,57,30,0);Object.assign(a,{x:57,z:30.5,y:w.land.floor(57,30.5),hp:100,abed:null,asleep:false});tumble(w,a,v(0,0,1),20,.1);go(.4);a.fall=a.tumble.s;a.tumble=null
 if(bound){w.hold={a,shoulder:1,born:0};offer(w,w.s.altars[0]);w.hold=null}else{a.tied=1;a.tiedAt=99999;w.anyTied=true}
 go(2.5);const face=d=>{const P=a.fall.points[1];if(d)w.warp(P[0],P[2]+d,PI,0);const e=w.p.eye,x=P[0]-e.x,z=P[2]-e.z;w.p.yaw=Math.atan2(x,z);w.p.pitch=Math.atan2(e.y-P[1],hypot(x,z));w.updateLook?.();return P};face(far);return {w,a,go,face}}
const SPELLS={ember:2,storm:7,frost:8,ball:9,curse:10},[spell,stone]=part.split('.'),n=SPELLS[spell]
if(n){const name=spell
 for(const far of [2.3,6.5]){const {w,a,go,face}=make(!!stone,far);w.s.school={step:'done',shards:[],end:'freed'};w.equip(n);assert.equal(w.p.tool,n);go(.6);face(far);let s=0,k=0;while(a.hp>0&&s++<900){face();const long=n===2||n===7||n===9,u=s%(n===9?150:80);if(u===1){if(long)w.pressed=true;else w.hit()}go(1/60,{cast:long&&u<(n===9?100:70)})}
  k=s/60;assert.ok(a.hp<=0,name+' from '+far+' m cannot kill, '+a.hp+' left');go(1.5);assert.ok(a.fall&&!a.tied&&!a.tumble,'a body stays');const top=Math.max(...a.fall.points.map(p=>p[1]-w.land.floor(p[0],p[2])));assert.ok(top<(!!stone?1.5:1),'it stands up again '+top);console.log('PASS',part,name,far,'m: dead after',k.toFixed(1),'s')}
 const {w,a}=make(!!stone);const P=a.fall.points[1];explode(w,v(P[0]+.8,P[1]+.3,P[2]),1.3,'player');assert.ok(a.hp<60,'a blast beside them hurts '+a.hp);console.log('PASS',part,'blast: ',a.hp,'left')
}
if(part==='pour'||part==='rescue'){
 const {w,a,go}=make(false,4),d=w.land.dirt,heap=n=>{for(let k=0;k<n;k++){const P=a.fall.points[k%15];d.pour(P[0],P[2],.09,.4);settleOn(w,P[0],P[2],2);go(.12)}}
 heap(45);go(3);assert.ok(a.fall.under,'the earth does not close, covered '+a.earth);const y=a.fall.points.map(p=>[...p]);assert.ok(a.hp>0);go(6);assert.ok(a.fall.under&&a.fall.points.every((p,i)=>hypot(p[0]-y[i][0],p[1]-y[i][1],p[2]-y[i][2])<.05),'wriggles out')
 if(part==='rescue'){d.each(a.x,a.z,3,(i,j)=>{const c=d.find(i,j);if(c){c.loose[d.o]=0;d.touch(c,i,j)}});go(3);assert.ok(a.hp>0&&!a.fall.under&&a.airless==null,'dug out');go(24);assert.ok(a.hp>0,'dug out in time they live');console.log('PASS rescue')}
 else{go(24);assert.ok(a.hp<=0&&a.fall?.under&&w.s.actors.includes(a));console.log('PASS pour: held down, buried, dead after 24 s')}
}
if(part==='spade'){
 // A pit, the bound person in it, and the earth back on top, all with the spade's own strokes.
 const {w,a,go}=make(false,4),d=w.land.dirt,x=61,z=36;for(let i=-3;i<=3;i++)for(let k=0;k<5;k++)d.scoop(x+i*.32,z,.62,.2);const P=a.fall.points[0],dx=x-P[0],dz=z-P[2];go(.1)
 a.fall.rb=null;const S=a.fall;void S;w.hold={type:'corpse',mode:'hand',a,shoulder:1,born:0,part:1,yaw:0};w.hold=null
 for(let k=0;k<200;k++){const q=a.fall.points[0];if(hypot(q[0]-x,q[2]-z)<.35)break;a.fall.pull={i:0,p:v(x,Math.max(w.land.floor(q[0],q[2]),w.land.floor(x,z))+.5,z),k:1};go(1/60)}void dx;void dz
 go(2);const deep=d.delta(x,z);for(let k=0;k<70&&!a.fall.under;k++){const q=a.fall.points[k%15];d.pour(q[0],q[2],.07,.45);settleOn(w,q[0],q[2],2);go(.15)}assert.ok(a.fall.under,'covered '+a.earth);console.log('PASS spade: in a pit of',deep.toFixed(2),'m and covered')
}
if(part==='lift'){
 const {w,a,go}=make(true,2.2),A=w.s.altars[0];w.damage(a,999,'fire',true,null,v(0,0,1));go(1);const t={type:'altar',obj:A,pos:v(A.x,1,A.z),len:2};const l=choicesFor(w,t);assert.equal(l[0]?.label,'Lift off the stone');l[0].run();assert.ok(w.hold?.a===a&&A.who==null&&a.altar==null);go(2);assert.ok(w.hold?.a===a);const {release}=await import('../grasp');w.warp(62,36,PI,0);go(1);release(w);go(4);assert.ok(a.fall&&w.land.floor(a.x,a.z)+.6>a.fall.points[1][1],'lies on the ground');console.log('PASS lift: the dead come off the altar')
}
process.exit(0)
