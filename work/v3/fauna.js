import {outside,region,lakeNear} from './beyond'
import {hrimMind,wakeHrim,slayHrim} from './hrim'
import {callNerith,nerithMind,hurtNerith,drawNerith} from './nerith'
import {v,at,add,sub,scale,mul,xf,clamp,lerp,smooth,min,max,abs,hypot,sin,cos,atan2,PI,TAU,floor,rng,hash,dist,planar,turn,angleDiff,approach,Quaternion,Matrix4} from './core'
import {pace,species,frameOf,critter,critterPose,framePose,bonesOf,limpPose,frameLimp} from './critters'
import {clipped,fitted,strideOf,bonePose} from './herd'
import {limpSkin} from './limp'
import {fowl,bird,birdPose,birdBones,frog,trout} from './birds'
import {underCanopy,trail,river,shore,eastRoad,activity} from './layout'
import {HIGH,snowAt,LAKE,lakeR,waterAt,inPasture,wheatAt,PASTURE} from './places'
import {gameHours,hoursDead,rotOf,growOf,phase,drawNature,drawFlies,growthAt} from './decay'
import {splash} from './water'
import {raisedBeast,recallPack,beastFell} from './raise'
import {waterNow} from './flood'
// Wild and tame life. Every 28 m of country owns a den decided by its place on
// the map, so the same valley always holds the same kinds of creatures. Dens
// wake as the traveller comes near and sleep again when they have gone.
const CELL=28,REACH=3,LIMIT=84
const kindOf=k=>species[k]||fowl[k]||{}
export function biome(x,z){
 if(lakeR(x,z)<1.35)return 'lake'
 if(snowAt(x,z)>.4)return hypot(x-HIGH.x,z-HIGH.z)<24?'hold':'snow'
 if(x>34&&x<86&&z>-2&&z<42)return 'farm'
 if(abs(x)<15&&z>-19&&z<21)return 'village'
 if(x>122&&z>-18&&z<36)return 'port'
 if(outside(x,z)>60){const l=lakeNear(x,z);if(l&&l.d<1.4)return 'lake';const g=region(x,z);if(shore(z)-x>70)return abs(z-river(x))<15?'river':g==='mountains'?'crags':g==='plains'?'coast':g==='pines'?'pines':'wood'}
 if(underCanopy(x,z)>.3)return 'wood'
 if(z>48||z<-46&&x<34)return 'crags'
 if(x>96)return 'coast'
 if(abs(z-river(x))<15)return 'river'
 return 'pines'
}
const pick=(r,list)=>{let t=0;for(const q of list)t+=q[0];let u=r()*t;for(const q of list){u-=q[0];if(u<=0)return q[1]}return list[0][1]}
// Each entry: weight, then what lives there together.
const life={
 wood:[[5,r=>[['deer',2+r()*3|0],['fawn',r()*2|0]]],[2,()=>[['stag',1],['deer',2]]],[4,r=>[['rabbit',2+r()*3|0]]],[3,()=>[['fox',1]]],[3,r=>[['boar',1+r()*2|0]]],[2,()=>[['badger',1]]],[4,r=>[['squirrel',1+r()*2|0]]],[3,()=>[['owl',1]]],[.9,()=>[['wolf',3]]],[.35,()=>[['bear',1]]],[3,r=>[['sparrow',5+r()*4|0]]]],
 pines:[[4,r=>[['deer',2+r()*2|0]]],[1.5,r=>[['elk',1+r()*3|0]]],[.7,()=>[['moose',1]]],[2,()=>[['stag',1]]],[3,r=>[['hare',1+r()*2|0]]],[2,()=>[['fox',1]]],[1.1,r=>[['wolf',2+r()*2|0]]],[.5,()=>[['bear',1]]],[2.4,r=>[['boar',1+r()*3|0]]],[1.2,r=>[['crow',3+r()*2|0]]],[2,()=>[['owl',1]]],[3,r=>[['squirrel',2]]],[1.6,r=>[['horse',2+r()*3|0]]]],
 crags:[[5,r=>[['goat',2+r()*4|0]]],[3,r=>[['hare',2]]],[2,()=>[['eagle',1]]],[1,()=>[['wolf',2]]],[.45,()=>[['bear',1]]],[1.2,r=>[['crow',3]]],[2,()=>[['stag',1]]],[1,r=>[['elk',2]]]],
 coast:[[4,r=>[['rabbit',3+r()*3|0]]],[2,r=>[['goat',2]]],[2,()=>[['fox',1]]],[2,()=>[['eagle',1]]],[2,r=>[['horse',3]]],[3,r=>[['sparrow',6]]]],
 river:[[4,r=>[['trout',5+r()*4|0],['duck',2+r()*2|0]]],[3,r=>[['trout',6],['heron',1]]],[3,()=>[['deer',2],['trout',4]]],[2,r=>[['frog',3+r()*3|0],['trout',4]]],[1,()=>[['bear',1],['trout',7]]]],
 lake:[[1.2,()=>[['moose',1],['trout',5]]],[4,r=>[['trout',8+r()*5|0],['duck',4+r()*3|0]]],[3,r=>[['trout',7],['heron',1],['frog',4]]],[2,()=>[['deer',3],['trout',6]]]],
 port:[[3,()=>[['cat',1]]],[2,()=>[['dog',1],['crow',2]]],[3,()=>[['sparrow',6]]]],
 snow:[[1.4,r=>[['elk',2+r()*2|0]]],[4,r=>[['goat',2+r()*4|0]]],[3,r=>[['hare',2]]],[2,()=>[['stag',1],['deer',2]]],[2,r=>[['wolf',2+r()*2|0]]],[2,()=>[['eagle',1]]],[.7,()=>[['bear',1]]],[1.2,()=>[['owl',1]]]],
 hold:[[1,()=>[['dog',1],['crow',2]]],[1,()=>[['sparrow',5]]]],
 village:[[1,()=>[['hen',3],['dog',1]]],[1,()=>[['hen',4],['rooster',1],['cat',1]]],[1,()=>[['sparrow',6],['cat',1]]]]
}
// The farm keeps its own stock: kind, x, z, roam.
const stock=[['cow',63,23,6],['cow',70,25,6],['cow',76,22.5,5],['sheep',66,22,6],['sheep',72,24.5,6],['sheep',78,25.5,4],['sheep',68,25.5,5],['sheep',74,21.5,5],['horse',79.5,23.5,3],['goat',60.5,25,3],
 ['pig',51.5,29.5,2.2],['pig',50,31,2],['pig',53,31.5,2],['hen',51,14.5,3],['hen',52.5,16,3],['hen',50.5,17,3],['hen',53,13,3],['hen',51.5,19.5,3],['rooster',52.2,14.8,3],['dog',53.5,6.5,5],['cat',50.2,12.6,3],['duck',58.5,34.5,2]]
const swims=k=>k==='duck'||k==='trout'
function place(w,k,x,z,r){
 for(let i=0;i<14;i++){
  const a=r()*TAU,q=(i?2+r()*9:r()*3),X=x+sin(a)*q,Z=z+cos(a)*q,pool=waterAt(X,Z),wet=pool&&w.land.floor(X,Z)<pool.y-.12
  if(k==='trout'?wet&&pool.y-w.land.floor(X,Z)>.45:k==='duck'?wet||i>9&&!wet:!wet&&w.space.free(X,Z,.35)&&w.land.deck(X,Z)==null&&!(X>shore(Z)-2))return [X,Z]
 }
 return null
}
export function make(w,k,x,z,id,r,home){
 const q=kindOf(k),b={id,kind:k,x,z,y:w.land.floor(x,z),yaw:r()*TAU,home:home||{x,z,r:9},hp:q.hp||2,seed:r()*20,stride:r(),gait:0,run:0,graze:0,lie:0,state:'idle',until:w.s.time+r()*5,speed:0,size:.9+.2*r(),bird:!!fowl[k],air:q.soar?1:0,think:r()}
 if(q.soar)b.y+=24+8*r();return b
}
function wake(w){
 const p=w.p,dens=w.dens??=new Map(),list=w.beasts??=[],ci=floor(p.x/CELL),cj=floor(p.z/CELL),now=gameHours(w.s),dead=w.s.killed??={}
 const add1=(den,k,n,x,z,r,home)=>{if(k==='trout')return;for(let i=0;i<n&&(home||list.length<LIMIT);i++){const id=den+'/'+k+i;if(dead[id]!=null){if(now-dead[id]<60)continue;delete dead[id]}const q=home?[x,z]:place(w,k,x,z,r);if(q&&!(w.fauned&&hypot(q[0]-p.x,q[1]-p.z)<24))list.push(make(w,k,q[0],q[1],id,r,home))}}
 const cells=[];for(let i=ci-REACH;i<=ci+REACH;i++)for(let j=cj-REACH;j<=cj+REACH;j++)cells.push([i,j]);cells.sort((a,b)=>hypot(a[0]-ci,a[1]-cj)-hypot(b[0]-ci,b[1]-cj))
 for(const [i,j] of cells){
  const key=i+','+j;if(dens.has(key)||w.fauned&&dens.size&&w.woke>=2)continue
  dens.set(key,{i,j});w.woke=(w.woke||0)+1
  const r=rng((hash(i+77,j-31)*4e8)|0),x=(i+.5)*CELL,z=(j+.5)*CELL,b=biome(x,z);r()
  if(b==='farm'){for(let n=0;n<stock.length;n++){const [k,X,Z,R]=stock[n];if(floor(X/CELL)===i&&floor(Z/CELL)===j)add1('farm'+n,k,1,X,Z,r,{x:X,z:Z,r:R,pen:inPasture(X,Z)})}if(r()<.6)add1(key,'sparrow',6,x,z,r);continue}
  if(x>shore(z)-6)continue
  // One den in five is empty; a quarter hold two families.
  const n=b==='lake'||b==='village'?1:r()<.3?0:r()<.16?2:1
  for(let g=0;g<n;g++)for(const [k,c] of pick(r,life[b])(r))add1(key+'.'+g,k,c,x+(r()-.5)*CELL*.6,z+(r()-.5)*CELL*.6,r)
 }
 wakeHrim(w,make);callNerith(w);recallPack(w)
 w.woke=0
 const gone=q=>hypot(q.x-p.x,q.z-p.z)>CELL*(REACH+1.7)
 for(const [k,d] of dens)if(abs(d.i-ci)>REACH+1||abs(d.j-cj)>REACH+1){dens.delete(k)}
 w.beasts=list.filter(b=>!gone(b)||b.undead?.kind==='thrall');w.fauned=true
 // Crows find the dead.
 if(!w.s.night)for(const b of w.loose?.bodies||[])if(b.died!=null&&!b.crows&&hypot(b.c.x-p.x,b.c.z-p.z)<55){const h=hoursDead(w,b.died);if(h>3&&h<60){b.crows=1;for(let i=0;i<3;i++){const c=make(w,'crow',b.c.x+1.4*sin(i*2),b.c.z+1.4*cos(i*2),'crow'+b.id+i,Math.random,{x:b.c.x,z:b.c.z,r:1.6});c.y+=12;c.air=1;c.state='land';w.beasts.push(c)}}}
}
const go=(w,b,yaw,speed,dt,rate=4)=>{
 if(b.slow>w.s.time)speed*=.42
 b.yaw=turn(b.yaw,yaw,dt*rate);b.speed=approach(b.speed,speed,3.4,dt)
 const dx=sin(b.yaw)*b.speed*dt,dz=cos(b.yaw)*b.speed*dt,q=kindOf(b.kind),h=q.h||q.s*.6
 const x0=b.x,z0=b.z,ox=b.x,oz=b.z,a={x:b.x,z:b.z,y:b.y,role:null};w.space.move(a,dx,dz,min(.42,(q.rx||.1)+.06))
 const pool=waterNow(a.x,a.z),deep=pool?pool.y-w.land.floor(a.x,a.z):0
 if(deep>(swims(b.kind)?99:max(.12,h*.55))&&!b.swim||b.home.pen&&!inPasture(a.x,a.z)&&inPasture(ox,oz)){b.yaw+=dt*5*(b.seed>10?1:-1);b.block=(b.block||0)+dt*2;return 0}
 b.x=a.x;b.z=a.z;const moved=hypot(b.x-x0,b.z-z0);if(moved<abs(b.speed)*dt*.3)b.block=(b.block||0)+dt;else b.block=max(0,(b.block||0)-dt*.5)
 const len=clipped(b.kind)?strideOf(b.kind,b.run||0):q.h&&!q.hop?frameOf(b.kind).top*pace(b.run||0):(q.h?frameOf(b.kind).top:q.s*.45)*(b.speed>q.walk*1.8?4.2:1.7);b.stride+=moved/max(.08,len*(b.size||1));return moved
}
const cry=(w,b,t)=>{const c=kindOf(b.kind).call;if(c&&(b.cried||0)<t){b.cried=t+6+9*Math.random();if(c==='howl')b.howlAt=t;w.fx(c,v(b.x,b.y+.6,b.z),0)}}
export function hurtBeast(w,b,power,why,dir=null,owner=null,where=null){
 if(b.hp<=0)return
 // Out of reach it shrugs much off. Teeth in the planks, or lightning in wet skin, is another matter.
 if(b.kind==='nerith')power=Math.round(power*(why==='storm'?1.35:b.act==='held'?1.3:.9))
 const t=w.s.time,p=where||v(b.x,b.y+(kindOf(b.kind).h||.3)*.7,b.z);b.hp-=power;b.flash=t+.18;b.fear=t+9;b.rage=kindOf(b.kind).bite?t+16:0;b.lie=0;cry(w,b,t-99)
 if(b.kind!=='trout'&&!(b.undead?.rot>.85))for(let i=0;i<min(16,5+power*.4)&&w.fxList.length<76&&!w.silent;i++)w.fxList.push({kind:'blood',p:p.clone(),v:v((dir?.x||0)*2+(Math.random()-.5)*2.4,.5+Math.random()*2,(dir?.z||0)*2+(Math.random()-.5)*2.4),age:0,life:.6+.3*Math.random(),s:.007+.02*Math.random()**1.7,splat:i%6===0})
 if(b.hp<=0&&b.kind==='nerith'&&!b.undead)return hurtNerith(w,b)
 if(b.hp<=0){
  w.beasts=w.beasts.filter(o=>o!==b);(w.s.killed??={})[b.id]=gameHours(w.s)
  const lift=b.air?0:.02,o=w.dropCarcass?.(b,lift);beastFell(w,b,o);if(o&&dir){const k=min(o.spec.mass*2.2,120);o.vx=sin(b.yaw)*b.speed*.7+dir.x*1.4;o.vz=cos(b.yaw)*b.speed*.7+dir.z*1.4;o.vy=.6;const s=b.seed>10?1:-1;o.wx=cos(b.yaw)*0;o.wz=0;const roll=s*(2.6+1.4*Math.random());o.wx+=sin(b.yaw)*roll;o.wz+=cos(b.yaw)*roll;if(why==='fire'){o.char=.4}}
  w.event('hunted',b.id);if(b.kind==='hrim'&&!b.undead)slayHrim(w);if(owner==='player'){w.say(kindOf(b.kind).name+(kindOf(b.kind).tame?' · The farmer will not be pleased':' brought down'),1.8);if(kindOf(b.kind).tame)for(const a of w.folk)if(a.hp>0&&dist(a,b)<18&&a.role!=='bandit'){a.trust=max(-5,a.trust-1);a.scared=t+3}}
 }
}
export function stepFauna(w,dt){
 if(w.p.away||w.s.zone||w.silent&&!w.wild)return
 w.beasts??=[];const p=w.p,t=w.s.time
 if(w.number%16===1||!w.fauned)wake(w)
 const night=w.s.night,loud=p.mount?1.25:hypot(p.vx||0,p.vz||0)>4.6?1.35:hypot(p.vx||0,p.vz||0)<1?.55:.9,fires=w.fires?.size?[...w.fires.values()]:[]
 for(const b of [...w.beasts]){
  const q=kindOf(b.kind),d=hypot(b.x-p.x,b.z-p.z),away=atan2(b.x-p.x,b.z-p.z)
  if(b.kind==='nerith'){nerithMind(w,b,dt);continue}
  if(d>62&&w.number%3&&!b.undead)continue
  const k=d>62?dt*3:dt
  if(b.undead&&b.bird){raisedBeast(w,b,q,d,k,go);b.air=0;b.gait=approach(b.gait,clamp(b.speed/.3),8,k);b.y=w.land.floor(b.x,b.z);b.flutter=b.speed>1?1:0;continue}
  if(b.kind==='trout'){fishStep(w,b,k,d,away);continue}
  if(b.kind==='frog'){frogStep(w,b,k,d,away);continue}
  if(b.bird){birdStep(w,b,q,k,d,away,loud,night);continue}
  let near=null;if(fires.length&&w.number%6===0)for(const f of fires)if(hypot(f.x-b.x,f.z-b.z)<5){near=f;b.fear=t+5;b.from=f;if(hypot(f.x-b.x,f.z-b.z)<.8){b.singe=(b.singe||0)+1;if(b.singe%3===0)hurtBeast(w,b,6,'fire',null,f.owner)}break}
  if(b.hp<=0)continue
  // Fear, anger, hunger, then idleness.
  const seen=!p.stroll&&(!w.s.safe||b.fear>t),shy=(q.shy||0)*loud*(b.fear>t?1.9:1)
  if(b.undead)raisedBeast(w,b,q,d,k,go)
  else if(b.risen>t){b.speed=0;b.state='lie'}
  else if(b.kind==='hrim')hrimMind(w,b,q,d,k,go,make)
  else if(b.fear>t&&!(q.bite&&b.rage>t&&d<16&&!b.from)||shy&&d<shy&&!q.tame){
   if(b.state!=='flee'){b.state='flee';cry(w,b,t);for(const o of w.beasts)if(o!==b&&o.kind===b.kind&&hypot(o.x-b.x,o.z-b.z)<14)o.fear=max(o.fear||0,t+4)}
   const src=b.from&&b.fear>t?atan2(b.x-b.from.x,b.z-b.from.z):away,home=d>26?.25:0
   if((b.block||0)>.4){b.dodge=(b.seed>10?1:-1)*1.2;b.dodgeTill=t+.8;b.block=0}
   go(w,b,src+(b.dodgeTill>t?b.dodge:.35*sin(t*.9+b.seed)),q.run*(q.tame?.8:1),k,6);if(d>shy*1.7&&b.fear<t){b.from=null;b.state='alert';b.until=t+2+2*Math.random()}
  }else if(q.bite&&(b.rage>t||q.fierce&&seen&&d<q.fierce*(night?1.3:.62)&&!w.s.safe)&&d<24&&!p.swim){
   // Close, snap, back off, and come round again.
   if(b.state!=='attack'){b.state='attack';cry(w,b,t-9)}
   const face=atan2(p.x-b.x,p.z-b.z),reach=.95+q.rx*1.3
   if(d>reach){const swing=q.name==='Wolf'?.55*sin(b.seed)*smooth(2,7,d):0;go(w,b,face+swing+((b.block||0)>.3?1.1:0),q.run*(d>5?.92:.7),k,5)}else{go(w,b,face,.2,k,7);if((b.bitten||0)<t){b.bitten=t+(q.h>1?1.5:1.15);b.lunge=t;const [dmg]=[q.bite];w.pendingBite=null;b.hitAt=t+.22;b.dmg=dmg}}
   if(b.hitAt&&t>=b.hitAt){b.hitAt=0;if(d<reach+.5)w.hitPlayer(b.dmg,{id:b.id,x:b.x,z:b.z})}
   if(d>20)b.rage=0
  }else if(q.hunts&&(b.hunt||(b.hungry??=t+20+60*Math.random())<t)){
   // Hunters run down what they can.
   let g=b.hunt;if(!g||g.hp<=0||!w.beasts.includes(g)){g=null;let best=24;for(const o of w.beasts){const oq=kindOf(o.kind),s=o.bird?o.kind==='hen'&&!o.air:(oq.h<.3||q.hunts>1&&(o.kind==='deer'||o.kind==='fawn'||o.kind==='sheep'));if(!s||o.kind===b.kind||o.home.pen)continue;const e=hypot(o.x-b.x,o.z-b.z);if(e<best){best=e;g=o}}b.hunt=g;b.huntTill=t+11;if(!g)b.hungry=t+30}
   if(g){const e=hypot(g.x-b.x,g.z-b.z);b.state='hunt';if(e<9){g.fear=t+3;g.from=b}go(w,b,atan2(g.x-b.x,g.z-b.z),q.run*(e<10?1.08:.45),k,6);if(e<.9+q.rx){b.lunge=t;hurtBeast(w,g,30,'bite',v(sin(b.yaw),0,cos(b.yaw)));b.hunt=null;b.hungry=t+150;b.state='graze';b.until=t+16}if(t>b.huntTill){b.hunt=null;b.hungry=t+70}}
  }else{
   if(t>b.until){
    const u=Math.random(),far=hypot(b.x-b.home.x,b.z-b.home.z)>b.home.r;b.block=0
    if(night&&!q.night&&!q.bite&&u<.75||q.tame===2&&u<.3){b.state='lie';b.until=t+14+16*Math.random()}
    else if(far||u<.34){b.state='walk';const a=far?atan2(b.home.x-b.x,b.home.z-b.z)+(u-.5):Math.random()*TAU;b.go=a;b.until=t+2.4+4*Math.random()}
    else if(u<.82&&!q.bite||u<.5){b.state='graze';b.until=t+4+8*Math.random()}else{b.state='alert';b.until=t+2+3*Math.random();if(u>.93)cry(w,b,t)}
   }
   if(b.state==='walk'){if((b.block||0)>.35){b.go+=1.7;b.block=0}go(w,b,b.go,q.walk*(q.hop?1.6:1),k,1.8)}else{b.speed=approach(b.speed,0,5,k)}
   if(q.tame===2&&b.kind==='dog'&&d<7&&d>1.7&&b.state!=='lie'&&(b.bond||0)>0){go(w,b,away+PI,min(q.run*.7,d),k,5);b.state='follow'}
  }
  const s=b.speed;b.gait=approach(b.gait,clamp(s/(q.walk*.6)),7,k);b.run=approach(b.run,smooth(q.walk*1.6,q.run*.72,s),5,k)
  if(b.kind!=='hrim'||b.undead)b.graze=approach(b.graze,b.state==='graze'&&s<.2?1:0,3,k);b.lie=approach(b.lie,b.state==='lie'?1:0,1.6,k);b.alert=approach(b.alert||0,b.state==='alert'||d<shy*1.25&&!q.tame?1:0,4,k)
  b.turn=approach(b.turn||0,d<12&&b.lie<.5&&!b.graze?clamp(angleDiff(b.yaw,away+PI),-.8,.8):0,3,k);b.strike=b.lunge?sin(PI*clamp((t-b.lunge)/.5)):0;b.wag=q.tame===2&&d<6?1:0
  const gy=w.land.floor(b.x,b.z),L=q.l*.42,pool=waterNow(b.x,b.z);b.y=approach(b.y,pool&&gy<pool.y-q.h*.6?pool.y-q.h*.6:gy,16,k)
  if(w.number%2===0)b.slope=approach(b.slope||0,clamp(atan2(w.land.floor(b.x-sin(b.yaw)*L,b.z-cos(b.yaw)*L)-w.land.floor(b.x+sin(b.yaw)*L,b.z+cos(b.yaw)*L),L*2),-.6,.6),8,k*2)
  if(pool&&gy<pool.y-.05&&s>.4&&d<14){b.wade=(b.wade||0)+s*k;if(b.wade>.6){b.wade=0;splash(w,{x:b.x,z:b.z},.15+.05*s,pool.y)}}
 }
}
function birdStep(w,b,q,k,d,away,loud,night){
 const t=w.s.time,ground=w.land.floor(b.x,b.z),pool=waterNow(b.x,b.z),rest=b.kind==='duck'&&pool&&ground<pool.y-.1?pool.y-.03:ground
 b.swim=rest!==ground
 if(q.soar){const a=t*.16+b.seed,R=17+5*sin(b.seed);b.x=b.home.x+sin(a)*R;b.z=b.home.z+cos(a)*R;b.yaw=a+PI/2;b.bank=-.32;b.y=ground*.0+w.land.ground(b.home.x,b.home.z)+25+3*sin(t*.23+b.seed);return}
 const scare=(q.shy||3)*loud
 if(!b.air){
  b.y=rest;b.bank=b.pitch=0
  if((d<scare||b.fear>t)&&q.fly){b.air=1;b.vy=2.6;b.yaw=away+(b.seed%1-.5)*1.3;b.state='fly';b.until=t+3.4+3*(b.seed%1);cry(w,b,t);if(b.swim)splash(w,b,.3,pool.y);for(const o of w.beasts)if(o.kind===b.kind&&!o.air&&hypot(o.x-b.x,o.z-b.z)<9)o.fear=t+.4+.3*Math.random();return}
  if((d<scare*.6||b.fear>t)&&!q.fly){go(w,b,away+.5*sin(t*3+b.seed),q.run,k,8);b.flutter=1;b.state='flee'}
  else{b.flutter=0;if(t>b.until){const u=Math.random(),far=hypot(b.x-b.home.x,b.z-b.home.z)>b.home.r;b.block=0;b.state=u<.5||far?'walk':'graze';b.go=far?atan2(b.home.x-b.x,b.home.z-b.z):Math.random()*TAU;b.until=t+1+3.4*Math.random();if(u>.96)cry(w,b,t)}
   if(b.state==='walk'&&!(night&&q.tame)){if((b.block||0)>.3){b.go+=2;b.block=0}go(w,b,b.go,(q.walk||.4)*(b.swim?.9:1),k,3);if(b.swim&&w.number%14===0)w.ripples?.drop(b.x,b.z,.03,.2)}else b.speed=approach(b.speed,0,6,k)}
  if(b.kind==='duck'&&b.swim){const n=waterNow(b.x+sin(b.yaw)*.6,b.z+cos(b.yaw)*.6);if(!n||w.land.floor(b.x+sin(b.yaw)*.6,b.z+cos(b.yaw)*.6)>n.y-.1){b.go=atan2(b.home.x-b.x,b.home.z-b.z);b.yaw+=k*2.4}}
  b.gait=approach(b.gait,b.swim?.15:clamp(b.speed/.3),8,k);b.graze=approach(b.graze,b.state==='graze'?1:0,6,k);b.y=rest;return
 }
 // On the wing: climb, cruise, then glide down to a clear spot.
 const cruise=(q.fly||8),down=b.state==='land';b.graze=0;b.gait=0
 if(b.state==='fly'&&t>b.until){b.state='land';const r=()=>Math.random();let g=null;for(let i=0;i<10&&!g;i++){const R=b.home.r+(i<5?0:10),X=b.home.x+(r()-.5)*2*R,Z=b.home.z+(r()-.5)*2*R,n=waterNow(X,Z),wet=n&&w.land.floor(X,Z)<n.y-.1;if(hypot(X-w.p.x,Z-w.p.z)>scare*1.5&&(b.kind==='duck'?wet:!wet&&w.space.free(X,Z,.2)))g={x:X,z:Z}}b.goal=g;if(!g){b.state='fly';b.until=t+3}}
 if(down&&!b.goal)b.goal={x:b.home.x,z:b.home.z}
 const want=down?atan2(b.goal.x-b.x,b.goal.z-b.z):b.yaw+.25*sin(t*.7+b.seed)*k*3,D=down?hypot(b.goal.x-b.x,b.goal.z-b.z):99,old=b.yaw;b.yaw=turn(b.yaw,want,k*(down?3.4:1.6));b.bank=approach(b.bank||0,clamp(-angleDiff(old,b.yaw)/max(k,.001)*.4,-.8,.8),4,k)
 const speed=down?min(cruise,1+D*.9):cruise;b.x+=sin(b.yaw)*speed*k;b.z+=cos(b.yaw)*speed*k
 const g2=w.land.floor(b.x,b.z),n=waterNow(b.x,b.z),base=b.kind==='duck'&&n&&g2<n.y?n.y:g2,alt=down?base+min(9,D*.55):base+8+3*sin(b.seed);b.vy=approach(b.vy||0,clamp((alt-b.y)*1.1,-4,3.6),3,k);b.y+=b.vy*k;b.pitch=-clamp(b.vy*.09,-.4,.4);b.glide=down?.7:b.vy<0?.5:0
 if(b.y<base+.05){b.y=base;if(down&&D<1.5){b.air=0;b.state='graze';b.until=t+4;b.goal=null;if(b.kind==='duck'&&n)splash(w,b,.35,n.y)}}
}
function fishStep(w,b,k,d,away){
 const t=w.s.time,pool=waterNow(b.x,b.z);if(!pool)return
 const deep=pool.y-w.land.floor(b.x,b.z);b.depth??=min(.55,deep*.5)
 if(b.jump){const f=(t-b.jump)/.85;b.y=pool.y-.1+sin(PI*clamp(f))*.62;b.pitch=lerp(-.9,.9,clamp(f));b.x+=sin(b.yaw)*1.6*k;b.z+=cos(b.yaw)*1.6*k;if(f>=1){b.jump=0;b.pitch=0;splash(w,b,.45,pool.y)}return}
 if(d<3.2&&w.wading||b.fear>t){b.go=away;b.speed=3.4;b.until=t+1}
 else if(t>b.until){b.go=b.yaw+(Math.random()-.5)*2.4;b.until=t+1+3*Math.random();b.speed=.25+.6*Math.random();if(Math.random()<.022&&d<34){b.jump=t;splash(w,b,.3,pool.y)}}
 const nx=b.x+sin(b.yaw)*.6,nz=b.z+cos(b.yaw)*.6,n=waterNow(nx,nz);if(!n||n.y-w.land.floor(nx,nz)<.4)b.go=b.yaw+2
 b.yaw=turn(b.yaw,b.go??b.yaw,k*(b.speed>2?7:2.2));const m=waterNow(b.x+sin(b.yaw)*b.speed*k,b.z+cos(b.yaw)*b.speed*k);if(m&&m.y-w.land.floor(b.x,b.z)>.3){b.x+=sin(b.yaw)*b.speed*k;b.z+=cos(b.yaw)*b.speed*k}else{b.x+=(b.home.x-b.x)*k*.4;b.z+=(b.home.z-b.z)*k*.4}
 b.speed=approach(b.speed,.35,1,k);b.y=approach(b.y,pool.y-min(b.depth,deep*.6)-.04,3,k)
}
function frogStep(w,b,k,d,away){
 const t=w.s.time;if(b.leap){const f=(t-b.leap)/.42;b.x+=sin(b.yaw)*2.1*k;b.z+=cos(b.yaw)*2.1*k;const g=w.land.floor(b.x,b.z),n=waterNow(b.x,b.z),base=n&&g<n.y?n.y-.03:g;b.y=base+sin(PI*clamp(f))*.3;if(f>=1){b.leap=0;b.y=base;b.until=t+(d<4?.12:1.5+5*Math.random());if(n&&g<n.y)splash(w,b,.22,n.y)}return}
 if(t>b.until||d<2.6){let to=null;if(d<4)for(let i=0;i<8;i++){const a=i*PI/4;if(waterNow(b.x+sin(a)*1.6,b.z+cos(a)*1.6)){to=a;break}}b.yaw=to??(d<4?away:Math.random()*TAU);const X=b.x+sin(b.yaw)*.9,Z=b.z+cos(b.yaw)*.9;if(w.space.free(X,Z,.1)||waterNow(X,Z))b.leap=t;else b.until=t+.4;if(Math.random()<.2)w.fx('quack',v(b.x,b.y,b.z),0)}
}
// ------------------------------------------------------------- drawing
export function drawFauna(w,r){
 if(r.enclosed||w.s.zone)return
 const t=w.s.time,eye=r.cam.position,ground=(x,z)=>w.land.floor(x,z),f=r.p.detail
 for(const b of w.beasts||[]){
  if(b.kind==='nerith'){drawNerith(w,r,b);continue}
  const d=hypot(b.x-eye.x,b.z-eye.z),q=kindOf(b.kind),big=q.h||q.s||.2,far=b.kind==='trout'?22:clamp(26+big*48,24,88)*max(.65,f);if(d>far)continue
  const c=v(b.x,b.y+big*.6,b.z),R=big*1.3+.3;if(!r.visible(c,R)&&(d>24||!r.shadowView||!r.visible(c,R,r.shadowView.planes)))continue
  const tint=b.flash>t?1.7:1,shade=d<26&&big>.2
  if(b.kind==='trout')r.draw(trout(),mul(at(v(b.x,b.y,b.z),b.yaw+.24*sin(t*(5+b.speed*5)+b.seed),b.pitch||0),at(v(),0,0,0,b.size*1.25)),c,.4,.9,false)
  else if(b.kind==='frog')r.draw(frog(),at(v(b.x,b.y,b.z),b.yaw,b.leap?-.5:0,0,b.leap?v(1,.9,1.25):1),c,.3,1,false)
  else if(b.bird)r.draw(bird(b.kind,fitted(b.kind)&&d>7?'far':!!b.air),birdPose(b.kind,b,t),c,R*2,1,shade,tint,false,min(.93,b.undead?.rot||0))
  else if(b.mended&&t<b.mended.at+b.mended.len){
   // True life: decay runs backwards, heart and lungs first, then flesh and hide.
   const m=b.mended,u=clamp((t-m.at)/m.len),p=critterPose(b.kind,b,t,ground),old=smooth(0,.3,u),rot=lerp(max(m.rot,.2),0,smooth(.3,.96,u)),F=species[b.kind],e=p[0]?.elements
   if(rot<1)r.draw(critter(b.kind,d<14?1:0),p,c,R*1.5,1,shade,tint*(1+.2*(1-u)),false,rot);if(rot>.12)r.draw(bonesOf(b.kind,m.grow>.45&&u<.25),clipped(b.kind)?bonePose(b.kind,p):framePose(b.kind,b,t,ground),c,R*1.5,1,rot>.8&&shade,1.04+.15*old)
   const k=smooth(.08,.3,u)*(1-smooth(.75,1,u)),s=F.h*.16*b.size;if(d<24)r.puff(b.x+sin(b.yaw)*F.l*.2,b.y+F.h*.45*b.size+.1,b.z+cos(b.yaw)*F.l*.2,s*(1+.25*sin(t*7.2)**8)*2,0,0,0,0,.8*k,9)
  }
  else if(b.undead){const p=critterPose(b.kind,b,t,ground),rot=b.undead.rot;if(rot<1)r.draw(critter(b.kind,d<14?1:0),p,c,R*1.5,1,shade,tint*.9,false,rot);if(rot>.3)r.draw(bonesOf(b.kind,b.undead.grow>.45),clipped(b.kind)?bonePose(b.kind,p):framePose(b.kind,b,t,ground),c,R*1.5,1,rot>.8&&shade,1.04)}
  else r.draw(critter(b.kind,d<(f<.6?5:(big>.5?15:8)*f)?1:0),critterPose(b.kind,b,t,ground),c,R*1.5,1,shade,tint)
 }
}
// ------------------------------------------------------------- the dead
// The middle of the trunk, seen from the point the physics turns it about.
const hearts=new Map()
export function heartOf(k,spec){
 let q=hearts.get(k);if(q)return q
 const m=species[k]?critter(k,1,true):bird(k,false),V=m.v,l=[[1e9,-1e9],[1e9,-1e9],[1e9,-1e9]];for(let i=0;i<V.length;i+=12)for(let j=0;j<3;j++){l[j][0]=min(l[j][0],V[i+j]);l[j][1]=max(l[j][1],V[i+j])}
 hearts.set(k,q=v((l[0][0]+l[0][1])/2,0,(l[2][0]+l[2][1])/2*.9));return q
}
export function carcassSpec(k){
 const q=species[k];if(!q){const s=fowl[k].s;return {title:fowl[k].name,mat:'flesh',tough:99,float:1,burn:1,carcass:k,meat:fowl[k].meat||0,size:[s*.5,s*.46,s*.9],mass:max(.4,s*s*18),hp:99,mid:[0,fowl[k].long?s*1.05:fowl[k].flat?s*.3:s*.52,0]}}
 const F=frameOf(k);return {title:q.name,mat:'flesh',tough:99,float:1,burn:1,carcass:k,meat:q.meat||0,bounce:.02,size:[q.rx*1.75,q.ry*1.9,q.l+q.rx*1.4],mass:clamp(3800*q.rx*q.ry*q.l,1,170),hp:99,mid:[0,F.hips.y,0]}
}
export function drawCarcass(w,r,b,m){
 const k=b.spec.carcass,h=hoursDead(w,b.died??=gameHours(w.s))*(b.char>.5?.6:1),rot=rotOf(h),grow=b.sleep&&w.hold?.b!==b?growthAt(w,b,b.c.x,b.c.z,h):0,d=b.c.distanceTo(r.cam.position),M4=grow>.05?mul(at(v(0,-grow*.08*min(1,b.rad),0)),m):m,isBird=!species[k],p=b.c,tone=(.92)*(1-.8*(b.char||0))
 const skin=limpSkin(w,b,k,M4)
 if(rot<1){if(isBird)r.draw(bird(k,false),skin,p,b.rad+.3,1,true,tone,false,rot);else r.draw(critter(k,d<14?1:0),skin,p,b.rad+.8,1,true,tone,false,rot)}
 if(!isBird&&rot>.3&&d<34)r.draw(bonesOf(k,grow>.45),clipped(k)?bonePose(k,skin):skin,p,b.rad+.8,1,rot>.8,1.04-.55*(b.char||0))
 if(isBird&&rot>.3&&d<26&&k!=='trout'&&k!=='frog'){r.draw(birdBones(k),skin,p,b.rad+.3,1,rot>.8,1.04-.55*(b.char||0))}
 if(d<24){const g=w.land.floor(p.x,p.z);if(b.sleep&&p.y-g<b.rad&&w.land.deck(p.x,p.z)==null)drawNature(r,v(p.x,g-.01,p.z),grow,(b.c.x*7+b.c.z*3|0)&31,clamp(b.rad*1.05,.35,1.5),w.land.slope(p.x,p.z));drawFlies(r,p,w.s.time,smooth(.06,.3,rot)*(1-smooth(.8,1,rot)),b.rad*9)}
}
// The last living pose, from which the body goes limp.
export const lastPose=(w,b)=>b.kind==='nerith'||b.kind==='trout'||b.kind==='frog'?null:species[b.kind]?critterPose(b.kind,b,w.s.time,(x,z)=>w.land.floor(x,z)):fowl[b.kind]?birdPose(b.kind,b,w.s.time):null
export {phase}
