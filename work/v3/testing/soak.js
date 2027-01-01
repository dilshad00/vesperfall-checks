import {World} from '../world'
import {SceneFrame,presets} from '../render'
import {drawWorld} from '../view'
import {travellerCamera} from '../wayfarer'
import {looks,naked,garbed,buildBody} from '../body'
import {hoursDead} from '../decay'
import {PI,v} from '../core'
import {deeds} from '../cheats'
const deed=(w,n)=>deeds.find(d=>d[0].startsWith(n))[1](w)
// Days fly by with somebody dying now and then, everything drawn. soak <where> <seconds of real time>
const part=process.argv[3]||'castle',limit=+(process.argv[4]||50)*1000,t0=performance.now()
if(part==='bodies'){for(const r of Object.keys(looks).filter(r=>!r.includes('~')&&!r.startsWith('wayfarer')))for(const d of [0,1]){for(const hold of [0,1,2,3])naked(r,d,null,hold);for(const g of ['rags','plain'])for(const hold of [0,3])buildBody(garbed(r,g),d,null,hold);if(d)buildBody(garbed(r,'plain'),2)}console.log('PASS every body bare, in rags and in plain clothes')}
else{
 const spot={castle:[6,-70],lane:[-81,22],bell:[1,12],hall:[0,-92],salt:[150,3],farm:[50,14]}[part],w=new World();w.p.mount=false;w.s.safe=true;w.s.magic=true;w.warp(...spot,PI,.1);w.p.view=1;(w.s.cheats??={}).flow=30
 const r=new SceneFrame();r.p=presets.balanced;r.map=r.p.map;r.quality='balanced';r.cam.aspect=16/9;r.end=()=>{};let n=0,dead=0,seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
 for(;performance.now()-t0<limit;n++){
  w.halt=0;w.step(1/60,{x:n%900<60?.6:0,z:n%700<90?.5:0});w.p.hp=100;w.p.mana=100
  if(n%900===400&&dead<8){const l=w.folk.filter(a=>a.hp>0&&Math.hypot(a.x-w.p.x,a.z-w.p.z)<22);const a=l[(rnd()*l.length)|0];if(a){dead++;w.damage(a,900,['curse','blade','fire','storm'][dead%4],false,v(a.x,a.y+1.2,a.z),v(.3,0,-.4))}}
  if(process.argv[5]!=='calm'){if(n%420===200)deed(w,'Skip a day');if(n%2600===2400)deed(w,'Bring back')}
  if(n%7===0){w.p.yaw+=.21;w.updateLook?.();drawWorld(w,r,n%14?travellerCamera(w,16/9):null)}
 }
 console.log('PASS',part,(n/60|0)+' s of play, day',w.s.day,'·',dead,'deaths,',(w.s.graves||[]).length,'graves')
}
