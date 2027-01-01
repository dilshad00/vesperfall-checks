import {HIGH,HIGHFIRE,HOLLOW,snowAt} from './places'
import {poles} from './highland'
import {v,at,mul,Matrix4,clamp,min,max,abs,hypot,sin,cos,PI,TAU,round,smooth,dist,rng,atan2,lerp} from './core'
import {Mesh,MAT as M} from './mesh'
import {grassAt} from './meadow'
import {shatter,outrage} from './things'
import {firePit,brazier} from './layout'
import {campfires} from './country'
import {wheatAt} from './places'
import {braziers} from './school'
import {rooms} from './rooms'
import {blastLight} from './blast'
import {magicLight} from './magic'
import {stepSmoke,drawSmoke} from './smoke'
// Fire lives on one metre cells of grass, on loose things and on bodies. It
// spreads downwind, dies in rain and water, and leaves black ground behind.
const DAY=900,LIMIT=110
const id=(x,z)=>round(x)+','+round(z)
const burntOf=w=>((w.s.burnt??={})[w.s.zone]??={})
const rain=w=>w.s.zone===0?(w.air?.rain||0):0
export const burnt=(land,x,z)=>{const t=land.s.burnt?.[land.zone]?.[id(x,z)];return t!=null&&land.s.time-t<DAY}
function fuelAt(w,x,z){
 if(w.s.zone===1||burnt(w.land,x,z)||!grassAt(w.land,x,z)&&!(w.s.zone===0&&wheatAt(x,z)))return false
 const y=w.land.floor(x,z)
 return !w.space.around(x,z,.3).some(b=>!b.rad&&!b.body&&w.space.contact(x,z,y+.1,.6,.2,b))
}
export function ignite(w,x,z,owner=null,gen=0){
 w.fires??=new Map()
 x=round(x);z=round(z);const k=id(x,z)
 if(w.fires.has(k)||w.fires.size>=LIMIT||rain(w)>.55||!fuelAt(w,x,z))return false
 const r=Math.random();w.fires.set(k,{x,z,y:w.land.floor(x,z),born:w.s.time,life:3.4+2.6*r,next:.5+.4*r,gen,owner,r});return true
}
export function kindle(w,b,owner=null){
 // Only a few of the pieces of a broken house carry fire with them.
 if(b.spec.scrap){let n=0;for(const o of w.loose.bodies)if(o.fire&&o.spec.scrap&&++n>=5)return}
 if(b.fire||!b.spec.burn||b.gone||b.char>.85||rain(w)>.75&&!b.room||b.wet&&w.s.time-b.wet<6)return
 b.fire={born:w.s.time,life:clamp(4+b.spec.mass*.34,5,24)*(b.spec.mat==='paper'?.7:1),owner};b.owner=owner;b.moved=true;w.fx('ember',b.c,0)
}
// Trees catch from the grass below or from a neighbour, burn for a while from
// the bottom up, and come down as a trunk. Rain saves them, snow protects them.
const TREES=7,BURN=24,TONGUES=8
// How far flame number i up the tree has grown, when the fire is u through.
const caught=(u,i)=>smooth(0,.13,u-.055*i)
export function kindleTree(w,o,owner=null,gen=0){
 const all=w.treeFires??=new Map()
 if(!o?.rad||o.stone||o.felled||all.has(o.id)||all.size>=TREES||rain(w)>.4||gen>3)return false
 all.set(o.id,{o,born:w.s.time,life:BURN*(.8+.4*Math.random()),owner,gen,next:w.s.time+2});w.fx('ember',v(o.x,o.y+1,o.z),0);return true
}
const warmTree=(w,x,z,owner,gen,k)=>{for(const o of w.space.around(x,z,.75))if(o.rad&&!o.stone&&!o.felled&&!o.body){o.heat=(o.heat||0)+k*(snowAt(x,z)>.4?.3:1);if(o.heat>1.5){o.heat=0;kindleTree(w,o,owner,gen)}}}
function stepTrees(w,dt){
 const all=w.treeFires;if(!all?.size)return
 const t=w.s.time
 for(const [k,f] of all){
  const o=f.o,u=(t-f.born)/f.life;o.char=clamp(max(o.char||0,u*1.15))
  if(o.felled||rain(w)>.62){all.delete(k);if(!o.felled)for(let i=0;i<5;i++)puff(w,v(o.x,o.y+2+i,o.z),.7);continue}
  if(t>f.next){
   f.next=t+.5;puff(w,v(o.x,o.y+min(7,2+6*u)*o.size,o.z),.9,1)
   const a=Math.random()*6.283,q=1+3.4*Math.random();if(Math.random()<.34)ignite(w,o.x+sin(a)*q+.6,o.z+cos(a)*q+.3,f.owner,9)
   if(u>.3)for(const n of w.space.around(o.x+.8,o.z+.35,3.1))if(n!==o&&n.rad&&!n.stone&&!n.felled&&!n.body&&Math.random()<.045)kindleTree(w,n,f.owner,f.gen+1)
   for(const b of [...w.folk,w.p])if(b.hp>0&&hypot(b.x-o.x,b.z-o.z)<1.05&&b.y<o.y+2){b.lit=f.owner;scorch(w,b,o)}
  }
  if(u>=1){
   all.delete(k);const a=o.x*7.3+o.z;let near=0;for(const b of w.timber.bodies)if(!b.sleep||hypot(b.c.x-w.p.x,b.c.z-w.p.z)<50)near++
   if(near<9)w.timber.fall(o,{role:'fire',x:o.x-sin(a),z:o.z-cos(a)},v(sin(a),0,cos(a)),v(o.x,o.y+1,o.z));else{o.felled=true;o.cut=null;w.s.stumps[o.id]=true}
   if(f.owner==='player')outrage(w,o,'set the trees alight')
  }
 }
}
// A burst of fire at a point: spells and fire bolts.
export function burst(w,p,radius,owner){
 for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)if(hypot(x,z)<=radius)ignite(w,p.x+x,p.z+z,owner)
 for(const b of w.loose?.near(p.x,p.z,radius*.6)||[])if(abs(b.c.y-p.y)<1.4+b.rad)kindle(w,b,owner)
 for(const a of w.folk)if(a.fall&&dist(a,p)<radius+.4)a.fall.fire??={born:w.s.time,life:13}
 warmTree(w,p.x,p.z,owner,0,1.6)
}
function puff(w,p,s=.4,hot=0,pale=0){
 // The smoke of flames is in smoke.js. This is steam and dust.
 if(hot)return;const l=w.puffs??=[];if(l.length>74||w.silent)return
 l.push({p:v(p.x+(Math.random()-.5)*.4,p.y,p.z+(Math.random()-.5)*.4),s:s*(.7+.7*Math.random()),born:w.s.time,life:2.2+2.2*Math.random(),r:Math.random(),up:.75+.75*Math.random(),hot,pale})
}
const scorch=(w,a,p)=>{
 if((a.singed||0)>w.s.time)return;a.singed=w.s.time+.62
 if(a===w.p){w.hitPlayer(5);return}
 a.burning=w.s.time+2.6;w.damage(a,6,'fire',a.lit==='player',v(a.x,a.y+1,a.z),v(a.x-p.x,0,a.z-p.z))
}
export function stepFlames(w,dt){
 stepSmoke(w,dt)
 if(w.p.away)return
 stepTrees(w,dt)
 const t=w.s.time,fires=w.fires??=new Map(),wet=rain(w),wind=[.8,.35],emit=Math.random
 for(const [k,f] of fires){
  const age=t-f.born
  if(age>f.life||wet>.6&&age>1){fires.delete(k);burntOf(w)[k]=t;w.land.scorched=(w.land.scorched||0)+1;(w.land.sear??=new Set()).add(Math.floor(f.x/4)+','+Math.floor(f.z/4));continue}
  if(age>f.next){
   f.next+=.42
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if((i||j)&&f.gen<13){
    const p=(.2+.1*(i*wind[0]+j*wind[1]))*(1-wet)*(i&&j?.7:1)*(1-f.gen*.05);if(emit()<p)ignite(w,f.x+i,f.z+j,f.owner,f.gen+1)
   }
   for(const b of w.loose.near(f.x,f.z,.55))if(b.spec.burn&&!b.fire&&b.c.y-b.spec.size[1]*.5<f.y+1&&(b.heat=(b.heat||0)+.3+.3*emit())>clamp(b.spec.mass*.035,.5,1.4))kindle(w,b,f.owner)
   if(emit()<.3)puff(w,v(f.x,f.y+.9,f.z),.34,1)
   // Embers under a burning tree do not count as a new fire, or it would never end.
   if(f.gen<8)warmTree(w,f.x,f.z,f.owner,0,.32)
   if(emit()<.07)w.scorchWall?.(f.x,f.z,f.owner)
  }
  // Each fire looks round for people twelve times a second.
  if(((w.number+f.x*7+f.z*13)&3)===0||w.folk.length<9)for(const a of w.folk)if(a.hp>0&&hypot(a.x-f.x,a.z-f.z)<.72&&abs(a.y-f.y)<1){a.lit=f.owner;scorch(w,a,f)}else if(a.fall&&!a.fall.fire&&hypot(a.x-f.x,a.z-f.z)<.9)a.fall.fire={born:t,life:12}
  if(!w.p.mount&&hypot(w.p.x-f.x,w.p.z-f.z)<.62&&w.p.y<f.y+.6)scorch(w,w.p,f)
 }
 for(const b of [...w.loose.bodies]){
  const f=b.fire;if(!f)continue
  const age=t-f.born,u=age/f.life;b.char=max(b.char||0,min(.95,u*1.2))
  if(b.wet&&t-b.wet<.3||wet>.7&&!b.room&&u>.1){b.fire=null;for(let i=0;i<4;i++)puff(w,b.c,.3);continue}
  if(u>=1){b.fire=null;shatter(w,b,v(0,.2,0),true);continue}
  if((f.next||0)<age){
   f.next=age+.55
   ignite(w,b.c.x,b.c.z,f.owner);if(emit()<.1)w.scorchWall?.(b.c.x,b.c.z,f.owner)
   for(const o of w.loose.near(b.c.x,b.c.z,b.rad+.12))if(o!==b&&o.spec.burn&&!o.fire&&o.c.distanceTo(b.c)<o.rad+b.rad+.18&&(o.heat=(o.heat||0)+.22+.3*emit())>clamp(o.spec.mass*.03,.4,1.3))kindle(w,o,f.owner)
   if(emit()<.62)puff(w,v(b.c.x,b.c.y+b.spec.size[1]*.5+.5,b.c.z),.3+b.rad*.3,1)
   for(const a of [...w.folk,w.p])if(a.hp>0&&dist(a,b.c)<b.rad+.34&&abs(b.c.y-a.y-.8)<1.2&&w.hold?.b!==b){a.lit=f.owner;scorch(w,a,b.c)}
  }
 }
 for(const a of w.folk){
  if(a.hp>0&&a.burning>t&&!w.land.wet(a.x,a.z,.3)){if((a.singed||0)<t){a.singed=t+.8;w.damage(a,5,'fire',a.lit==='player',v(a.x,a.y+1.1,a.z),v(0,0,1))}if(emit()<dt*2)puff(w,v(a.x,a.y+1.9,a.z),.26,1)}
  const f=a.fall?.fire;if(f){const age=t-f.born;a.fall.char=max(a.fall.char||0,min(.88,age/f.life));if(age>f.life||wet>.7)a.fall.fire=null;else if(emit()<dt*1.6)puff(w,v(a.x,a.y+.8,a.z),.3,1);else if(emit()<dt*.8)ignite(w,a.x,a.z,'body')}
 }
 const l=w.puffs??=[];for(let i=l.length-1;i>=0;i--){const q=l[i];if(t-q.born>q.life){l.splice(i,1);continue}q.p.y+=q.up*dt;q.p.x+=wind[0]*.45*dt;q.p.z+=wind[1]*.45*dt}
 // Fires that stay lit: the camp, the brazier and the hearths.
 if(w.silent)return
 if(w.number%23===0){
  const p=w.p.eye
  if(!w.s.zone&&w.s.fuel>0&&dist(p,firePit)<26)puff(w,v(firePit.x,1.7,firePit.z),.15)
  if(!w.s.zone&&dist(p,HOLLOW)<34)puff(w,v(HOLLOW.x,HOLLOW.y+1.3,HOLLOW.z),.15,0,1)
  if(!w.s.zone&&dist(p,HIGHFIRE)<34)puff(w,v(HIGHFIRE.x,HIGH.y+2.1,HIGHFIRE.z),.34)
  if(!w.s.zone&&dist(p,brazier)<30)puff(w,v(brazier.x,3.3,brazier.z),.26)
 }
}
// ------------------------------------------------------------- drawing
// A card shows the shader where to look for a flame. low: fire that also licks
// downwards, on a body or a branch.
const sheet=(k,low,grow)=>{const m=new Mesh(),N=v(0,.4,1).normalize(),a=[[-.5*grow,low?-.42:-.16],[.5*grow,low?-.42:-.16],[.5*grow,1.42],[-.5*grow,1.42]].map(([x,y])=>m.vertex(v(x,y,0),N,0xffa030,k,low?.5:1,0));m.i.push(a[0],a[1],a[2],a[0],a[2],a[3]);m.vapor=m.soft=m.flame=true;return m.pack()}
export const flameCard=sheet(M.flame,false,2.9)
const card=sheet(M.flame,false,2.9),clinging=sheet(M.flame,true,2.9)
const plume=c=>Array.from({length:7},(_,k)=>{const m=new Mesh(),N=v(0,0,1),a=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,y])=>m.vertex(v(x*1.3,y*1.3,0),N,c,M.smoke,.08+k*.13,0));m.i.push(a[0],a[1],a[2],a[0],a[2],a[3]);m.vapor=true;m.soft=true;return m.pack()}),clouds=plume(0x2c2523),dusts=plume(0x4c4339)
const face=(p,eye)=>atan2(eye.x-p.x,eye.z-p.z)
// full: the width of the flame once it has grown. It sets how fast it flickers.
// vent: how much of its smoke is seen, see smoke.js.
let vent=1
export function blaze(r,p,wide,high,seed=0,hung=false,full=wide){
 const eye=r.cam.position,d=hypot(p.x-eye.x,p.z-eye.z)
 if(d<60&&high>.15&&r.hearths&&r.hearths.length<260)r.hearths.push({x:p.x,y:p.y,z:p.z,wide,high,vent})
 if(d>75||high<.02||!r.visible(v(p.x,p.y+high*.5,p.z),wide*1.4+high))return
 const s=abs(seed*.377)%1*6,key=1+s+10*round(clamp(1.24/full,.75,3.2)*20)
 r.draw(hung?clinging:card,at(p,face(p,eye),0,0,v(wide,high,key)),p,high+wide,0,false,min(1,(75-d)*.1))
}
// The strongest light near the camera, gathered from all the flames in sight.
export function fireLight(w,eye){
 let sum=0,x=0,y=0,z=0
 const put=(p,s)=>{const d2=(p.x-eye.x)**2+(p.z-eye.z)**2;if(d2>1600)return;const k=s/(1+d2*.03);sum+=k;x+=p.x*k;y+=(p.y+.7)*k;z+=p.z*k}
 for(const f of w.fires?.values()||[])put(f,1.3)
 for(const b of w.loose?.bodies||[])if(b.fire)put(b.c,.7+b.rad*2)
 for(const o of w.town.objects)if(o.blaze)for(const s of o.blaze.spots)put(s.clone().applyMatrix4(o.mat),2.2)
 for(const a of w.folk){if(a.burning>w.s.time&&a.hp>0)put(a,1);if(a.fall?.fire)put(a,1)}
 for(const b of w.bolts)if(b.owner==='player')put(b.p,1.6)
 for(const f of w.treeFires?.values()||[]){const u=(w.s.time-f.born)/f.life;put(v(f.o.x,f.o.y+lerp(.4,2.5,smooth(0,.4,u)),f.o.z),3.4*smooth(0,.3,u))}
 if(!w.s.zone)braziers.forEach((b,i)=>{if((w.s.school?.lit?.[i]||0)>w.s.time)put(b,1.2)})
 for(const a of w.arcs||[])if(w.s.time-a.born<.2)put(a.b,2.4)
 blastLight(w,put);magicLight(w,put)
 return sum>.02?{p:v(x/sum,y/sum,z/sum),heat:clamp(sum*1.9,.5,15)}:null
}
export function drawFlames(w,r){
 r.hearths=[];vent=1
 const t=w.s.time,eye=r.cam.position,inside=r.enclosed
 const seen=(p,m=.3)=>!inside||abs(p.x-inside.mid.x)<inside.hx+m&&abs(p.z-inside.mid.z)<inside.hz+m
 for(const f of w.fires?.values()||[]){
  if(!seen(f))continue
  const u=(t-f.born)/f.life,k=smooth(0,.16,u)*(1-smooth(.72,1,u));blaze(r,v(f.x+.3*sin(f.r*20),f.y-.1,f.z+.3*cos(f.r*20)),1.7,(.62+.85*f.r)*k+.08,f.r*9)
 }
 if(!inside)for(const f of w.treeFires?.values()||[]){
  // Fire climbs the trunk, then takes the crown. Every flame has a fixed place
  // and only grows there, once the fire has reached its height.
  const o=f.o,u=(t-f.born)/f.life
  for(let i=0;i<TONGUES;i++){
   const k=caught(u,i)*(1-.5*smooth(.85,1,u));if(k<.02)continue
   const h=(i+.3)/TONGUES*7.4*o.size,R=(o.kind?1.5:1.7)*o.size*(1-h/(8.6*o.size))*smooth(.6,2.4,h),a=i*2.4+o.seed,full=1.1+R*1.05
   blaze(r,v(o.x+sin(a)*R*.6,o.y+h-.2,o.z+cos(a)*R*.6),full*(.35+.65*k),(1.7+.3*sin(t*2.1+i*1.7))*k*o.size+.05,i*1.3+o.seed,i>0,full)
  }
 }
 for(const b of w.loose?.bodies||[])if(b.fire&&seen(b.c)){
  const u=(t-b.fire.born)/b.fire.life,k=smooth(0,.14,u)*(1-.6*smooth(.75,1,u)),R=b.R,s=b.spec.size,ext=i=>(abs(R[i])*s[0]+abs(R[i+1])*s[1]+abs(R[i+2])*s[2])
  const wide=max(ext(0),ext(6)),h=ext(3),n=wide>1.5?3:1,along=ext(6)>ext(0)?v(0,0,1):v(1,0,0)
  for(let i=0;i<n;i++){const q=b.c.clone().addScaledVector(along,n>1?(i-1)*wide*.33:0);q.y-=h*.42;blaze(r,q,(n>1?wide*.55:wide*1.35)+.14,(h*1.05+.35+wide*.3)*k+.05,b.rad*9+i)}
 }
 for(const o of w.town.objects)if(o.blaze){const u=t-o.blaze.born;o.blaze.spots.forEach((s,i)=>{const p=s.clone().applyMatrix4(o.mat);p.y-=.3;if(seen(p))blaze(r,p,2+.5*sin(i*3),(1.5+.7*sin(i*1.7+t*.8))*min(1,u*.5+.2),i)})}
 for(const a of w.folk){
  if(a.hp>0&&a.burning>t&&seen(a)){blaze(r,v(a.x,a.y+.1,a.z),.95,1.9*smooth(0,.5,a.burning-t)+.2,1)}
  const s=a.fall;if(s?.fire&&seen(a))for(const i of [0,4,10,2]){const p=s.points[i];if(p)blaze(r,v(p[0],p[1]-.14,p[2]),.62,.62+.2*sin(t*3+i),i)}
 }
 vent=.3
 if(!w.s.zone){
  if(w.s.fuel>0&&!inside&&dist(eye,firePit)<50)blaze(r,v(firePit.x,.1,firePit.z),.66,.62+.05*sin(t*5),3)
  if(!inside&&w.s.school)braziers.forEach((b,i)=>{if((w.s.school.lit?.[i]||0)>t&&dist(eye,b)<70)blaze(r,v(b.x,b.y+.06,b.z),.95,.95+.1*sin(t*5+i),i)})
  if(!inside&&dist(eye,HOLLOW)<60)blaze(r,v(HOLLOW.x,HOLLOW.y+.04,HOLLOW.z),1,1.15+.08*sin(t*4.7),4)
  if(!inside&&dist(eye,HIGHFIRE)<60){blaze(r,v(HIGHFIRE.x,HIGH.y+.06,HIGHFIRE.z),1.75,2.25+.12*sin(t*4.3),7);for(const [x,z] of poles)blaze(r,v(x,HIGH.y+2.68,z),.42,.6+.05*sin(t*6+x),x)}
  if(!inside&&dist(eye,brazier)<60)blaze(r,v(brazier.x,1.98,brazier.z),.95,1.15+.08*sin(t*4),5)
 }
 vent=0
 for(const o of w.town.rooms)if(!o.fallen&&(o.type==='tavern'||o.type==='quay'||o.type==='cottage'||rooms[o.type].hearth)&&(o.shown===r.frame||inside===o)){const p=v(o.fire.x,o.floor+.2,o.fire.z).addScaledVector(o.front,-.24*2);const low=o.type==='cottage'||rooms[o.type].small;blaze(r,p,low?.86:1.1,low?.72:.88,2)}
 for(const o of w.town.rooms)if(rooms[o.type].torches&&(o.shown===r.frame||inside===o)){for(const [x,y,z] of rooms[o.type].torches)blaze(r,v(x,y+.06,z).applyMatrix4(o.mat),.34,.5+.05*sin(t*7+x*3),x+z);for(const [x,y,z,wide,high] of rooms[o.type].fires)blaze(r,v(x,y+.06,z).applyMatrix4(o.mat),wide,high,z)}
 for(const q of w.puffs||[]){
  if(!seen(q.p,0)||dist(q.p,eye)>55||!r.visible(q.p,1.5))continue
  const u=(t-q.born)/q.life,s=q.s*(.7+2.1*Math.sqrt(u)),m=new Matrix4().copy(r.cam.matrixWorld).setPosition(q.p);r.draw((q.pale?dusts:clouds)[min(6,u*7|0)],mul(m,at(v(),0,0,q.r*6+u*.7,v(s,s,1))),q.p,s,1,false)
 }
 vent=.3
 if(!w.s.zone&&!inside)for(const q of campfires(w)){const d=hypot(q.x-eye.x,q.z-eye.z);if(d<70)blaze(r,v(q.x,q.y+.08,q.z),.6,.62+.05*sin(t*5+q.x),q.x)}
 vent=1;w.hearths=r.hearths;r.hearths=null;drawSmoke(w,r)
}
