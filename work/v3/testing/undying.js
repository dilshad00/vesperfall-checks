import {strict as assert} from 'node:assert'
import {World} from '../world'
import {SceneFrame,presets} from '../render'
import {drawWorld} from '../view'
import {castRaise,ways} from '../raise'
import {gameHours} from '../decay'
import {v,PI} from '../core'
// Killed, decayed, called back, and on with life: drawn all the way, seen from close by.
const [names='tomas',pick='']=(process.argv[3]||'').split('.'),who=(names||'tomas').split(','),seen=new Set()
for(const id of who)for(const [way,hours] of [[2,1],[2,40],[2,300],[0,300],[1,300]].filter((_,i)=>!pick||pick.includes(i))){
 const w=new World();w.p.mount=false;w.s.safe=true;w.s.magic=true;w.s.clock=8;w.s.day=30;w.wild=false;w.warp(6,-68,PI,0)
 const r=new SceneFrame();r.p=presets.balanced;r.map=r.p.map;r.quality='balanced';r.cam.aspect=16/9;r.end=()=>{}
 const a=w.s.actors.find(a=>a.id===id);Object.assign(a,{x:6,z:-72,y:w.land.floor(6,-72),route:[],asleep:false,abed:null});if(!w.folk.includes(a))w.folk.push(a)
 let last='';const run=(t,every,near=2.6)=>{for(let i=0;i<t*60;i++){w.halt=0;w.step(1/60);if(i%every===0){last=id+' way '+way+' '+hours+' h, '+a.action+' '+a.task+' '+(a.needs?.step||'');seen.add(a.needs?.step||a.action);const c=a.fall?v(...a.fall.points[0]):v(a.x,a.y+1,a.z);try{drawWorld(w,r,{eye:v(c.x+near*.6,c.y+.8,c.z+near*.8),target:c,fov:60})}catch(e){console.log('BROKEN at',last);throw e}}}}
 run(.4,6);w.damage(a,900,'curse',true,v(6,a.y+1.2,-72),v(0,0,-.5));run(2.5,6);a.fall.died=gameHours(w.s)-hours;run(.3,3)
 const p=a.fall.points[0],e=w.p.eye;w.p.yaw=Math.atan2(p[0]-e.x,p[2]-e.z);w.p.pitch=Math.atan2(e.y-p[1]-.1,Math.hypot(p[0]-e.x,p[2]-e.z));w.updateLook();w.s.raise=way;w.p.tool=11;w.p.mana=100;castRaise(w);assert.ok(a.hp>0,'not raised');run(way===2?Math.max(3,a.risen-w.s.time+1):4,4);run(way===2&&hours>1?70:12,20)
}
console.log('PASS',who.join(' and '),'seen through:',[...seen].join(', '))
