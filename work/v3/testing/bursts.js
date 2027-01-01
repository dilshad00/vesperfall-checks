// What one piece of new land costs, and the worst pictures of a run and a ride: bursts.js. Measures; nothing is judged but the pieces themselves.
import {SceneFrame,presets} from '../render'
import {World} from '../world'
import {PI} from '../core'
import {drawWorld} from '../view'
import {freshPicture,pictureDone,ledger} from '../spare'
const q=(a,f)=>a.length?+a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,a.length*f|0)].toFixed(1):0
for(const [id,x,z,yaw,mount] of [['run',70,30,2.6,false],['ride',0,91,PI,true],['ride out',60,-70,1.2,true]]){
 const w=new World();w.s.safe=true;const r=new SceneFrame();r.p=presets.fine;r.map=r.p.map;r.quality='fine';r.cam.aspect=2.23;r.end=()=>{}
 w.p.mount=mount;w.p.view=1;w.warp(x,z,yaw,.03);for(let i=0;i<20;i++){w.step(1/60);drawWorld(w,r)}
 const D=[],P=new Map(),late=[];for(let i=0;i<700;i++){w.step(1/60,{z:1,run:true});if(i%240===200)w.p.yaw+=1.1;freshPicture(w.p.x,w.p.z);w.spare=2.5;r.ahead=true;ledger.length=0;const t=performance.now();drawWorld(w,r);const d=performance.now()-t;pictureDone();if(i>30){D.push(d);let made=0;for(const [who,ms] of ledger){made+=ms;let l=P.get(who);if(!l)P.set(who,l=[]);l.push(ms)}late.push(made)}}
 console.log(id,'way',Math.hypot(w.p.x-x,w.p.z-z).toFixed(0)+' m · picture ms [middle 95% 99% worst]',q(D,.5),q(D,.95),q(D,.99),q(D,1),'· making in one picture [95% 99% worst]',q(late,.95),q(late,.99),q(late,1))
 for(const [who,l] of P)console.log('    ',who.padEnd(10),l.length+' pieces, middle',q(l,.5),'95%',q(l,.95),'worst',q(l,1))
}
