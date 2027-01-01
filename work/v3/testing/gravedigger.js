// Digging a grave, laying a body in and shovelling the earth back, with the controls alone:
// node testing/sim.mjs testing/gravedigger.js
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {beginFall} from '../impact'
import {SPADE} from '../equipment'
import {grab,putDown} from '../grasp'
import {reachOf} from '../shovel'
import {v,PI,hypot} from '../core'
const w=new World();w.p.mount=false;w.s.safe=true;setHour(w.s,10);const X=57,Z=30;w.warp(X,Z+1.6,PI,-.6);w.p.view=0;w.folk=[];w.equip(SPADE)
const step=(t,i={})=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=w.folk.filter(a=>a.id==='crow');w.step(1/60,i)}},d=w.land.dirt,flat=w.land.floor(X,Z)
// Looks at a point of the ground from where one stands.
const look=(x,z)=>{const p=w.p,e=p.eye;p.yaw=Math.atan2(x-p.x,z-p.z);p.pitch=Math.atan2(e.y-w.land.floor(x,z),hypot(x-e.x,z-e.z))}
const stand=(x,z)=>{const p=w.p;p.x=x;p.z=z;p.y=w.land.floor(x,z);p.vx=p.vz=0}
const spots=[[-.6,0],[0,0],[.6,0],[-.3,.3],[.3,.3],[-.3,-.3],[.3,-.3]]
let bites=0;for(let r=0;r<9&&flat-w.land.floor(X,Z)<.75;r++)for(const [x,z] of spots){stand(X,Z+1.75);look(X+x,Z+z);w.hit();step(1.15);bites++}
step(1);const deep=flat-w.land.floor(X,Z);console.log('dug',deep.toFixed(2),'m with',bites,'bites; reach',reachOf(w).map(q=>q.toFixed(1)).join())
assert.ok(deep>.5,'the pit is only '+deep.toFixed(2)+' m deep')
const a=w.s.actors.find(a=>a.id==='crow');Object.assign(a,{zone:0,x:X-2.6,z:Z+2,y:w.land.floor(X-2.6,Z+2),yaw:0});w.folk=[a];a.hp=0;beginFall(w,a,v(0,0,-1),12,'blow');step(3)
const lies=()=>a.fall.points.map(q=>w.land.floor(q[0],q[2])-q[1]),mean=()=>a.fall.points.reduce((s,q)=>[s[0]+q[0]/15,s[1]+q[2]/15],[0,0])
w.equip(0);stand(mean()[0],mean()[1]+1);w.p.yaw=PI;grab(w,{type:'corpse',obj:a,part:0,len:1});step(1.8);assert.ok(w.hold?.a===a,'not carried');stand(X,Z+1.05);w.p.yaw=PI;step(1);putDown(w);step(4)
const m=mean();console.log('laid',hypot(m[0]-X,m[1]-Z).toFixed(2),'m from the middle, highest part',Math.max(...a.fall.points.map(q=>q[1]-flat)).toFixed(2),'m against the turf')
// Earth from beside the pit: hold the button for a bladeful, turn, let go over the body.
w.equip(SPADE);let loads=0;const S=[X+2.3,Z+1.2];for(;loads<70&&!a.fall.under;loads++){
 const q=a.fall.points.filter((q,i)=>lies()[i]<.02),t=q.length?q[loads%q.length]:a.fall.points[loads%15]
 let best=null,h=-1;for(let x=-3.4;x<=3.4;x+=.2)for(let z=-2.6;z<=3.4;z+=.2){if(hypot(x,z)<1.45)continue;const l=d.looseAt(X+x,Z+z);if(l>h){h=l;best=[X+x,Z+z]}}
 const s=Math.atan2(best[0]-X,best[1]-Z);stand(best[0]+Math.sin(s)*1.6,best[1]+Math.cos(s)*1.6);look(...best);w.hit();step(1.1,{cast:true});if(!(w.p.load>0)){step(.4);continue}
const L0=w.p.load,f0=w.land.floor(t[0],t[2]);stand(X,Z+1.75);look(t[0],t[2]);step(.1,{cast:true});step(1.3);if(process.env.LOG&&loads%6===0)console.log(loads,'load',L0.toFixed(3),'floor there',(f0-flat).toFixed(2),'->',(w.land.floor(t[0],t[2])-flat).toFixed(2),'point',(t[1]-flat).toFixed(2),'loose at source',h.toFixed(2),'left',w.p.load)
}
step(1);const out=lies();console.log(a.fall.under?'buried':'NOT buried','after',loads,'loads; uncovered points',out.filter(x=>x<=0).length,'least cover',Math.min(...out).toFixed(2));assert.ok(a.fall.under,'the body still shows')
w.folk=w.s.actors.filter(b=>b.hp>0&&b.zone===0);for(let k=0;k<60*60;k++){w.halt=0;w.beasts=[];w.step(1/60)}assert.ok(a.fall.under&&!a.buried);console.log('PASS it stays buried')
