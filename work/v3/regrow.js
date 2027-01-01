import {v,at,mul,hypot,clamp,max,min,round,rng,sin,cos,TAU} from './core'
import {gameHours} from './decay'
import {treeCrown} from './wilds'
import {spawn} from './things'
import {armsTier} from './shops'
import {shake} from './combat'
import {may} from './spare'
// A stump that is left in the ground lives on. A shoot comes out of it, becomes
// a young tree, and after two days or so stands as tall as the old one. Whoever
// takes out the stump, with the axe or the spade, has clear ground for good.
export const YEARS=40,SHOOT=.1
export const ageOf=(s,id)=>{const t=s.regrow?.[id];return t==null?0:clamp((gameHours(s)-t)/YEARS,0,1)}
export const heightOf=a=>a<SHOOT?0:.09+.91*((a-SHOOT)/(1-SHOOT))**1.25
// What stands in its way: a building, a wall, somebody's bed.
const room=(w,o)=>!w.space.around(o.x,o.z,.6).some(b=>b!==o&&(b.id==='works'||!b.rad)&&w.space.contact(o.x,o.z,o.y+.3,2,.45,b))&&!(w.s.works?.list||[]).some(q=>hypot((q.a[0]+q.b[0])/2-o.x,(q.a[2]+q.b[2])/2-o.z)<1.7)
export function stepRegrow(w){
 if(w.s.zone||w.number%90!==17)return;const s=w.s,now=gameHours(s),R=s.regrow??={}
 for(const id in s.stumps)if(s.stumps[id]!=='out')R[id]??=now
 for(const id in R){
  if(!s.stumps[id]||s.stumps[id]==='out'){delete R[id];continue}
  if(now-R[id]<YEARS)continue;const o=w.wilds.trees.get(id)
  if(o){if(!room(w,o)){R[id]=now-YEARS*.55;continue}if(hypot(o.x-w.p.x,o.z-w.p.z)<1.4)continue;o.felled=false;o.cut=null;o.root=0;w.wilds.revision=(w.wilds.revision||0)+1}
  delete s.stumps[id];delete s.cuts[id];delete R[id];w.event('regrown',id)
 }
}
export const stumpLabel=(w,o)=>{const a=ageOf(w.s,o.id),h=max(1,round(YEARS*(1-a)));return [(a<SHOOT?'Stump · Will sprout again':'Young tree on its stump · '+(h>23?round(h/24)+(h>35?' days':' day'):h+' h')+' to full height'),'Take it out']}
// Out with the roots.
export function uproot(w,o,power){
 o.root=(o.root||0)+power;const c=v(o.x,o.y+.2*o.size,o.z),need=2.4*o.size+1.2;w.fx('chop',c,9);w.fx('dirt',c,5);shake(w,.13);if(o.root<need){if(o.root>need*.6)w.fx('creak',c,0);return false}
 const s=w.s;s.stumps[o.id]='out';delete s.cuts[o.id];if(s.regrow)delete s.regrow[o.id];w.wilds.trees.delete(o.id);w.wilds.revision=(w.wilds.revision||0)+1;w.fx('crack',c,10);w.land.dirt.scoop(o.x,o.z,.55,.1)
 const r=rng(round(o.x*13+o.z*7)&1023);for(let i=0;i<3;i++){const a=r()*TAU,b=spawn(w,'stick',v(o.x+sin(a)*.3,o.y+.35+.1*i,o.z+cos(a)*.3));Object.assign(b,{sleep:false,moved:true,vx:sin(a)*1.4,vy:1.8,vz:cos(a)*1.4})}
 w.say('The stump is out. Nothing will grow here again.',2);w.event('uprooted',o.id);return true
}
export const axePower=(w,tool)=>tool?.9*(1+.35*armsTier(w.s,'axe')):.3
export function drawRegrow(w,r){
 const R=w.s.regrow;if(!R||w.s.zone)return;const e=r.cam.position,f=r.p.detail
 for(const id in R){const o=w.wilds.trees.get(id);if(!o?.felled)continue;const k=heightOf(ageOf(w.s,id));if(!k)continue;const d=hypot(o.x-e.x,o.z-e.z);if(d>min(69,44*f+24))continue;const c=v(o.x,o.y+o.h*.56*k,o.z),r0=o.h*.6*k+.3;if(!r.visible(c,r0)&&(!r.map||!r.visible(c,r0,r.shadowView.planes)))continue
  // Slender while it is young.
  const lod=d<9*f?1:d<26*f?2:3,m=treeCrown(o.kind,(o.seed+1)%4,lod);r.draw(m,mul(at(v(o.x,o.y+.28*o.size*(1-k),o.z),o.rotation+1.3),at(v(),0,0,0,v(o.size*k*(.72+.28*k),o.size*k,o.size*k*(.72+.28*k)))),c,r0,1.17,m)}
 void may
}
