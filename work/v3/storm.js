import {v,add,sub,mix,scale,align,at,dist,sin,cos,max,min,hypot,rng,floor} from './core'
import {costOf,strength,STORM} from './equipment'
import {hostile} from './citizens'
import {hurtBeast} from './fauna'
import {blast,outrage} from './things'
import {prop} from './props'
import {kindleTree} from './flames'
import {Mesh,MAT} from './mesh'
import {shake} from './combat'
import {burstAt} from './blast'
import {waterNow} from './flood'
import {heartOf,aimedAt} from './impact'
import {stunWater} from './aquatic'
import {goldBolt} from './brand'
// Lightning. The bolt strikes whatever is aimed at, then leaps to what stands
// near. Rain carries it further, and water carries it to everyone in the pool.
const wetness=w=>w.s.zone?0:w.air?.rain||0
const middle=a=>heartOf(a)
const inWater=(w,p)=>{const q=w.s.zone?null:waterNow(p.x,p.z);return !!q&&w.land.floor(p.x,p.z)<q.y-.05}
export function victims(w,p,reach,done){
 const list=[]
 for(const a of w.folk)if(a.hp>0&&!done.has(a)){const c=middle(a),d=c.distanceTo(p);if(d<reach)list.push({o:a,c,d,kind:'npc'})}
 for(const b of w.beasts||[])if(b.hp!==0&&!done.has(b)){const c=v(b.x,b.y+.5,b.z),d=c.distanceTo(p);if(d<reach)list.push({o:b,c,d:d+.4,kind:'beast'})}
 for(const b of w.loose?.near(p.x,p.z,min(reach,4))||[])if(b.spec.mat==='iron'&&!done.has(b)&&b!==w.hold?.b){const d=b.c.distanceTo(p);if(d<reach)list.push({o:b,c:b.c.clone(),d:d+1.6,kind:'thing'})}
 return list.sort((a,b)=>a.d-b.d)
}
export function castStorm(w){
 const more=strength(w.s,'storm')
 const p=w.p,f=w.forward,t=w.target(STORM),eye=p.eye,rain=wetness(w),done=new Set(),arcs=w.arcs??=[]
 p.mana-=costOf(w.s,STORM)
 const side=v(-cos(p.yaw),0,sin(p.yaw)),hand=add(add(eye,scale(f,.72)),add(scale(side,-.13),v(0,-.1,0)))
 // Nothing in the way: the bolt runs out and earths itself.
 let end=null,hit=null
 if(t&&t.type!=='site'){end=t.pos.clone();hit=t}
 else{for(let d=.6;d<20;d+=.35){const q=add(eye,scale(f,d));if(q.y<w.land.floor(q.x,q.z)+.03||w.space.around(q.x,q.z,.05).some(o=>w.space.contact(q.x,q.z,q.y-.05,.1,.05,o))){end=q;break}}end??=add(eye,scale(f,20))}
 const arc=(a,b,k)=>arcs.push({a:a.clone(),b:b.clone(),k,born:w.s.time,seed:(w.number*7+arcs.length*13)%997})
 arc(hand,end,1);if(hit)burstAt(w,end,.7,2);w.fx('zap',end,8);w.event('storm',p.id);shake(w,.22);if(w.air)w.air.flash=max(w.air.flash||0,.4);w.hook.vibrate?.(22)
 const struck=(q,power,from)=>{
  done.add(q.o);const dir=sub(q.c,from);dir.y=0;if(dir.lengthSq()<.01)dir.copy(f);dir.normalize()
  if(q.kind==='npc'){
   const a=q.o;w.damage(a,Math.round(power),'storm',true,q.c,dir)
   if(a.hp>0){a.openUntil=max(a.openUntil||0,w.s.time+1);a.nextStrike=max(a.nextStrike||0,w.s.time+1.1);a.guardUntil=0;a.gust={born:w.s.time,x:dir.x,z:dir.z,strength:.3}}
  }else if(q.kind==='beast')hurtBeast(w,q.o,Math.round(power),'storm',dir,'player',q.c)
  else blast(w,q.o,dir,.35)
 }
 let from=end
 const live=aimedAt(w,hit)
 if(live)struck({o:live,c:end,kind:'npc'},34*more,eye)
 else if(hit?.type==='npc'||hit?.type==='beast')struck({o:hit.obj,c:end,kind:hit.type},(hit.obj===w.dragon?20:34)*more,eye)
 else if(hit?.type==='thing'){done.add(hit.obj);blast(w,hit.obj,f.clone(),.7);w.kindleThing(hit.obj,'player')}
 else if(hit?.type==='corpse'){const q=hit.obj.fall;if(q){q.rest=false;q.life=0;q.quiet=0;q.shove={x:f.x*1.6,y:2.4,z:f.z*1.6,i:hit.part}}}
 else if(!w.s.zone){if(hit?.type==='tree')kindleTree(w,hit.obj,'player');if(rain<.4&&hit?.type!=='tree')w.igniteAt(end.x,end.z,'player');w.scorched?.(end)}
 const pool=inWater(w,end)
 if(pool){
  stunWater(w,end.x,end.z,7,90)
  // Everything standing in the same water shares the blow.
  for(const q of victims(w,end,8.5,done))if(q.kind!=='thing'&&inWater(w,q.c)){arc(v(end.x,end.y+.05,end.z),q.c,.7);struck(q,24,end)}
  if(dist(p,end)<7&&inWater(w,p)&&!w.s.safe){w.hitPlayer(14);w.say('The water carries it back to you.',1.6)}
 }
 let power=24*more*(w.s.pearl?1.33:1)
 for(let i=0;i<(rain>.4?4:2);i++){
  // Harmless folk are only in danger if they are what was aimed at.
  const q=victims(w,from,rain>.4?6.4:4.3,done).find(q=>(q.kind!=='npc'||hostile(w,q.o)||live&&!hostile(w,live))&&w.space.line(from,q.c,.03,null,true));if(!q)break
  arc(from,q.c,.8);struck(q,power,from);power*=.7;from=q.c
 }
 if(arcs.length>24)arcs.splice(0,arcs.length-24)
}
const LIFE=.34
// A soft sleeve of blue light round the core: three crossed cards.
let sleeve
function haloMesh(){
 if(sleeve)return sleeve
 const m=new Mesh();for(let c=0;c<3;c++){const t=c*Math.PI/3,x=cos(t),z=sin(t);for(const s of [-1,1]){const j=m.count,q=(d,y,al)=>m.vertex(v(x*d*s,y,z*d*s),v(-z,0,x),[.42,.72,1.5],MAT.breeze,al,0);q(0,0,.3);q(0,1,.3);q(1,1,0);q(1,0,0);m.i.push(j,j+1,j+2,j,j+2,j+3)}}
 m.vapor=true;return sleeve=m.pack()
}
export const stormLight=w=>(w.arcs||[]).filter(a=>w.s.time-a.born<LIFE)
export function drawStorm(w,r){
 if(!w.arcs?.length)return
 w.arcs=w.arcs.filter(a=>w.s.time-a.born<LIFE)
 for(const a of w.arcs){
  const u=(w.s.time-a.born)/LIFE,frame=floor((w.s.time-a.born)*24),L=a.a.distanceTo(a.b),rand=rng(a.seed*31+frame*7+1),fade=(1-u)*(1-u)
  // Split the line in half again and again, bending each half a little less.
  let line=[a.a,a.b],amp=min(.75,.1*L+.04)
  for(let k=0;k<(L>9?5:L>2?4:3);k++){const next=[line[0]];for(let i=1;i<line.length;i++){next.push(add(mix(line[i-1],line[i],.35+.3*rand()),v((rand()-.5)*2*amp,(rand()-.5)*2*amp,(rand()-.5)*2*amp)),line[i])}line=next;amp*=.52}
  const n=line.length-1
  const seg=(p,q,k,glow=true)=>{
   const l=p.distanceTo(q);if(l<1e-3)return
   const near=min(1,.16+p.distanceTo(r.cam.position)*.16),wide=(1.1+1.5*a.k)*k*near*(.35+.65*fade),mid=mix(p,q,.5)
   if(a.gold){const g=align(p,q),s=.05*wide;g.scale(v(s,1,s));r.draw(goldBolt(),g,mid,l,.2,false,.5+.8*fade);return}
   const core=align(p,q);core.scale(v(wide,1,wide));r.draw(prop('bolt'),core,mid,l,.2,false)
   if(glow){const halo=align(p,q);halo.scale(v(.24*near*k,1,.24*near*k));r.draw(haloMesh(),halo,mid,l,.2,false,.35+.65*fade)}
  }
  for(let i=0;i<n;i++)seg(line[i],line[i+1],1)
  for(let b=0;b<4;b++){
   let p=line[1+floor(rand()*(n-1))],k=.6;const way=sub(a.b,a.a).normalize().multiplyScalar(.22+.12*L*.2)
   for(let i=0;i<4;i++){const q=add(add(p,way),v((rand()-.5)*.34,(rand()-.6)*.34,(rand()-.5)*.34));seg(p,q,k,i<2);p=q;k*=.7}
  }
 }
}
