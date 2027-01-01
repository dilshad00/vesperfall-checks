import {shielded,helmed} from './duel'
import {lerp,hypot,Matrix4,Quaternion,v,add,sub,at,mul,xf,align,clamp,sin,cos,dist,max,min,abs,UP,Z,smooth,rng} from './core'
import {drawDead,drawLiving,bareRole,buildBody,skinFor,looks} from './body'
import {isChild} from './kin'
import {pose} from './motion'
import {prop} from './props'
import {touchBox} from './physics'
import {gameHours,hoursDead,rotOf,growOf,skeleton,drawNature,drawFlies,growthAt} from './decay'
import {splash} from './water'
import {spawn} from './things'
import {wriggle,noSpin,build,save,step,shove,jointAt,boneAt,partOf,OWNER} from './ragdoll'
import {waterNow} from './flood'
import {drawMaim} from './maim'
import {gush} from './gore'

export function strikePoint(w,a){
 const p=w.p,range=(a.x-p.x)*sin(p.yaw)+(a.z-p.z)*cos(p.yaw)
 const h=p.eye.clone().addScaledVector(w.forward,range/max(.15,cos(w.pitch)))
 h.y=clamp(h.y,a.y+.14,a.y+1.77)
 const dx=h.x-a.x,dz=h.z-a.z,k=min(1,.357/max(.001,Math.hypot(dx,dz)))
 h.x=a.x+k*dx;h.z=a.z+k*dz
 return h
}
// The middle of the breast, wherever it is: upright, on the ground or on a stone.
export const heartOf=a=>{const s=a.fall||a.tumble?.s;return s?.points?v(...s.points[1]):v(a.x,a.y+(a.role==='wolf'?.55:1.1),a.z)}
// Who is meant when a spell is aimed at somebody who stands, lies, or is bound to an altar.
export function aimedAt(w,t){if(!t)return null;const a=t.type==='npc'||t.type==='corpse'?t.obj:t.type==='altar'&&t.obj.who?w.folk.find(a=>a.id===t.obj.who):null;return a?.hp>0?a:null}
export function woundSite(a,p){
 const h=p.y-a.y,x=(p.x-a.x)*cos(a.yaw)-(p.z-a.z)*sin(a.yaw)
 if(h>1.516)return 'head'
 if(h<.81)return x<=0?'right leg':'left leg'
 if(abs(x)>.205)return x<=0?'right arm':'left arm'
 return 'chest'
}
export function markImpact(w,a,where,power,why,dir){
 const part=woundSite(a,where),age=w.s.time
 a.injury={part,at:age,kind:why,force:clamp(power/39,.32,1.66),dx:dir.x,dz:dir.z}
 a.bandagedUntil=0
 if(a.role==='wraith')return
 if(why!=='fire'&&why!=='curse'){
  stain(w,where.x+dir.x*.167,where.z+dir.z*.167,clamp(.094+power*.0047,.116,.321))
  if(!a.hp&&a.role==='wolf')stain(w,a.x,a.z,.54,true)
 }
}
function stain(w,x,z,r,pool=false,surface){
 const stains=w.s.stains??=[]
 stains.push({zone:w.s.zone,x,z,born:w.s.time,r,pool,surface})
 if(stains.length>44)stains.shift()
}
// Every drop that lands leaves its mark. What falls close to another mark feeds it.
export function mark(w,x,z,V,surface){
 const l=w.s.stains??=[],t=w.s.time;let s=null,d0=.2;for(let i=l.length-1,k=0;i>=0&&k<26;i--,k++){const q=l[i];if(!q.fed||q.zone!==w.s.zone||(q.surface??null)!==surface)continue;const d=Math.hypot(q.x-x,q.z-z)-q.r*.5;if(d<d0){d0=d;s=q}}
 if(s){const u=1/(1+s.fed);s.fed++;if(s.fed<30){s.x+=(x-s.x)*u*.6;s.z+=(z-s.z)*u*.6}s.r=min(surface==null?.62:.3,.05+.028*Math.sqrt(s.fed));s.born=t;return}
 l.push({zone:w.s.zone,x,z,born:t,r:.06,fed:1,...(surface==null?{}:{surface})});if(l.length>64)l.shift();void V
}
export function bleed(w,a,dir,wound){
 const cut=a.fall?.cut
 if(a.role==='wraith'||a.injury.kind==='fire'||w.silent)return
 // Sharp things open a wound that pours. Blunt ones leave spots.
 if(a.injury.kind==='blade'||a.injury.kind==='soldier'||a.injury.kind==='guard'||a.injury.kind==='bandit'){w.bleedOn??=(x,z,V,y)=>mark(w,x,z,V,y);gush(w,a,cut||a.injury.part,dir,a.injury.force*39,{severed:!!cut||!!a.injury.severed,at:cut?vector(a.fall.points[15]):wound});return}
 const r=rng((w.s.time*8697|0)+21611)
 const count=cut?46:a.hp>0?17:24
 const side=(cut||a.injury.part).startsWith('left')?-1:1
 let p=cut?vector(a.fall.points[15]):wound
 for(let i=0;i<count&&w.fxList.length<76;i++){
   let forward=r()*3.33-1.21,across=(.89+r()*2.86)*side+(r()-.5)*3.6
   const q=(i%3?p:wound).clone()
   const speed=v(dir.x*forward-dir.z*across,.14+r()*3.31,dir.z*forward+dir.x*across)
   w.fxList.push({kind:'blood',p:q,v:speed,age:0,life:.623+r()*.372,s:.007+.032*r()**1.72,splat:i%7===0})
 }
}
// Downward droplets land on a tabletop or a shelf before reaching the floor.
export function spatter(w,e,priorY){
 const p=e.p
 if(e.kind!=='blood')return false
 let surface,limit=Infinity
 if(priorY>=p.y)for(const a of w.space.around(p.x,p.z,.02)){
   if(a.rad||p.y>a.y1||priorY<a.y1||a.y1<=(surface??-Infinity))continue
   const room=min(p.x-a.minX,a.maxX-p.x,p.z-a.minZ,a.maxZ-p.z)
   if(room<0)continue
   surface=a.y1;limit=room*.827
 }
 if(surface==null&&p.y>w.land.floor(p.x,p.z))return false
 if(e.splat&&limit>.012)stain(w,p.x,p.z,min(e.s*4.32,limit),false,surface)
 return true
}
const LAST=420
// Rain and flood carry blood away: it grows thin and pale, and runs a little way downhill.
export function washStains(w,dt){
 const l=w.s.stains;if(!l?.length)return;const rain=w.s.zone?0:w.air?.rain||0;let gone=false
 for(const s of l){if(s.zone!==w.s.zone)continue;const under=!s.zone&&(w.flood?.depth?.(s.x,s.z)||0)>.03;if(!under&&(rain<.05||roofed(w,s)))continue
  s.wash=min(1,(s.wash||0)+dt*(under?.12:rain*.028)*(s.r<.12?2:1));if(s.surface==null){const n=w.land.slope(s.x,s.z);s.x+=n.x*dt*.05;s.z+=n.z*dt*.05}if(s.wash>=1)gone=true}
 if(gone)w.s.stains=l.filter(s=>!(s.wash>=1))
}
export const roofed=(w,q)=>w.town.rooms.some(o=>!o.fallen&&abs(q.x-o.mid.x)<o.hx&&abs(q.z-o.mid.z)<o.hz)
export function drawMarks(w,r){
 const now=w.s.time,eye=r.cam.position
 for(let s of w.s.stains||[]){
  if(s.zone!==w.s.zone||dist(s,eye)>21||now-s.born>LAST||r.pools&&dist(s,eye)<17)continue
  const deck=w.land.deck(s.x,s.z)
  const raised=s.surface!=null
  let p=v(s.x,raised?s.surface+.011:w.land.floor(s.x,s.z)+(deck==null?.012:.035),s.z)
  const surface=new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(UP,deck==null&&!raised?w.land.slope(s.x,s.z):UP))
  surface.setPosition(p)
  const size=s.r*(1-.75*(s.wash||0))*clamp((LAST-now+s.born)*.052)*(s.pool?.152+.848*smooth(0,3.55,now-s.born):1)
  r.draw(prop('stain'),mul(surface,at(v(),s.born*2.19,0,0,size)),p,1.2,1,false,1.29)
 }
}

// The dead are bodies with weight, see ragdoll.js. A fall keeps the bones of the
// last living moment (bind), where every part is now (rb), and fifteen joints in
// the world (points) for hands, earth and arrows to reach for.
const dolls=new WeakMap()
const rounded=x=>Math.round(x*100000)/100000
const array=p=>p.toArray().map(rounded)
const vector=n=>v(...n)
const origin=m=>v().setFromMatrixPosition(m)
const jointOf={head:1,'right arm':4,'left arm':7,'right leg':10,'left leg':13}
export const jointsOf=b=>joints(b)
function joints(bones){
 const p=bones.slice(0,15).map(origin)
 p[1]=origin(bones[2]);p[2]=xf(bones[2],v(0,.143,0))
 return p
}
// Knocked down, and alive: the body falls as the dead do, lies until it has its
// breath back, and comes up over one knee.
export const UP_AGAIN=1.7
export function tumble(w,a,dir,power=30,lift=.5){
 if(a.hp<=0||a.tumble||a.fall||a.abed||a.role==='wraith'||a.role==='wolf'||isChild(w.s,a)||a.infant||a.undead||w.silent||a.act==='kneel')return false
 const hp=a.hp,task=a.task,down=[a.disarmed,a.shieldless,a.bare];a.disarmed=a.shieldless=a.bare=true;beginFall(w,a,dir,power,'blow',null);[a.disarmed,a.shieldless,a.bare]=down;if(!a.fall)return false
 const s=a.fall;a.fall=null;a.hp=hp;a.task=task;s.soft=true;s.pooled=true;s.cut=null;const D=doll(s);for(const b of D.parts)b.v[1]+=lift*1.6;a.tumble={s,at:w.s.time,up:null};a.actionLocked=false;a.action='idle';a.gust=null;a.task='On the ground';w.event('tumbled',a.id);return true
}
export function stepTumble(w,a,dt){
 const q=a.tumble,t=w.s.time;if(!q)return;a.speed=0;a.walked=false;a.actionLocked=false;a.action='idle';a.gait=0;a.nextStrike=max(a.nextStrike||0,t+.6)
 if(q.up==null){const o={fall:q.s,x:a.x,z:a.z};stepFall(w,o,dt);a.x=o.x;a.z=o.z;a.y=w.land.floor(a.x,a.z);if(t-q.at>1.5&&(q.s.rest||t-q.at>2.9)||t-q.at>4.5){const p=q.s.points,face=Math.atan2(p[1][0]-p[0][0],p[1][2]-p[0][2]);a.yaw=face;q.bones=fallenPose(q.s).map(m=>m.clone());q.bones[21]=q.bones[2].clone();q.up=t}}
 else if(t-q.up>UP_AGAIN){a.tumble=null;a.task='Getting up'}
}
const TP=v(),TQ=new Quaternion(),TS=v(),TP2=v(),TQ2=new Quaternion(),TS2=v(),blendBone=(a,b,f)=>{a.decompose(TP,TQ,TS);b.decompose(TP2,TQ2,TS2);return new Matrix4().compose(TP.clone().lerp(TP2,f),TQ.clone().slerp(TQ2,f),TS.clone().lerp(TS2,f))}
export function drawTumble(r,a,t,ground,draw){
 const q=a.tumble,c=v(a.x,a.y+.6,a.z);if(!r.visible(c,2.2)&&(!r.map||!r.visible(c,2.2,r.shadowView.planes)))return;let bones
 if(q.up==null){bones=fallenPose(q.s);if(!q.s.rest)bones[21]=bones[2].clone();else bones=bones.map((b,i)=>i===21?bones[2]:b)}
 else{
  // From the ground to one knee, from the knee to the feet. The trunk leads, the legs follow under it.
  const u=clamp((t-q.up)/UP_AGAIN),still={...a,tumble:null,gait:0,speed:0,run:0,look:null,actionLocked:false,start:0},knee=pose({...still,action:'kneel'},t,ground).bones,stand=pose({...still,action:'idle'},t,ground).bones,late=i=>i>8&&i<15?.1:i>2&&i<9?.05:i>15&&i<21?.06:0
  bones=stand.map((m,i)=>{const k=smooth(0,.52,u-late(i)),s=smooth(.5,1,u-late(i)*.4),b=blendBone(q.bones[i]||m,knee[i]||m,k);return s>0?blendBone(b,m,s):b})
 }
 draw(r,a,skinFor(a,bones,(looks[a.role]||looks.mason).build),c);if(a.maim)drawMaim(r,a,bones,c,a.maim.now)
}
export function beginFall(w,a,dir,power,why){
 if(a.role==='wraith'||a.role==='wolf')return
 // Tied up, roped or bound: they die where they lie.
 if(a.fall&&!a.tumble){a.tumble={s:a.fall,at:w.s.time,up:null};a.fall=null}
 // Struck dead while still on the ground.
 if(a.tumble&&a.tumble.up==null){const s=a.tumble.s;Object.assign(s,{soft:false,pooled:false,kind:why,rest:false,life:0,quiet:0,died:gameHours(w.s),shove:{x:dir.x*2,y:.8,z:dir.z*2}});a.fall=s;a.tumble=null;a.task='Fallen';return}
 a.tumble=null
 const bones=pose(a,w.s.time,(x,z)=>w.land.floor(x,z)).bones
 const bind=bones.map(b=>b.toArray().map(rounded))
 const p=joints(bones)
 const injury=a.injury?.part||'chest'
 let cut=null
 if(why==='blade'&&power>=25){
   // Broad upper-body slashes catch the forearm on the entering side.
   // Long skirts cover the lower legs on the robe mesh.
   let robe=looks[a.role]?.female||a.role==='sage'||a.role==='king'
   let facing=dir.x*cos(a.yaw)-dir.z*sin(a.yaw)
   cut=injury==='chest'||(robe&&injury.endsWith('leg'))?
    (facing>=0?'right arm':'left arm'):injury
 }
 a.fall={bind,points:p.map(array),last:null,cut,life:0,age:0,rest:false,kind:why};const D=doll(a.fall),k=clamp(power/32,.5,1.9),pace=min(6,a.speed||0),struck=partOf(jointOf[injury]??1)
 // It goes on where it was going, and the blow takes hold where it struck.
 D.parts.forEach((b,i)=>{const high=b.x[1]-a.y,f=(.35+max(0,high)*.55)*k;b.v[0]=sin(a.yaw)*pace+dir.x*f;b.v[1]=.25*k;b.v[2]=cos(a.yaw)*pace+dir.z*f})
 {const b=D.parts[struck],f=(struck===1?1.5:3.6)*k;b.v[0]+=dir.x*f;b.v[1]+=.5*k;b.v[2]+=dir.z*f;const spin=(Math.random()-.5)*3*k;D.parts[1].o[1]+=spin;D.parts[0].o[1]+=spin*.6}
 if(cut){const l=D.links.find(l=>l.i===jointOf[cut]),b=D.parts[l.b],side=cut.startsWith('right')?-1:1;b.v[0]+=cos(a.yaw)*side*2.6;b.v[1]+=2.4;b.v[2]-=sin(a.yaw)*side*2.6;b.o[0]+=5;b.o[2]+=side*6}
 tell(a.fall,D);a.fall.rb=save(D)
 a.task='Fallen';a.fall.died=gameHours(w.s)
 // Whatever was in the hands and on the head is now just another object.
 if(w.loose&&!w.silent){
  const hand=p[5],R=()=>Math.random()-.5
  const let_go=(key,at,k)=>{const o=spawn(w,key,at,new Quaternion(R(),R(),R(),.6).normalize());o.sleep=false;o.moved=true;o.vx=dir.x*k+R();o.vy=1.2+R();o.vz=dir.z*k+R();o.wx=R()*8;o.wz=R()*8}
  if(['guard','soldier','bandit'].includes(a.role)&&!a.disarmed){a.disarmed=true;let_go('sword',add(hand,v(0,.1,0)),1.6)}
  if(shielded(a)){a.shieldless=true;let_go('shield',add(p[8]||p[5],v(0,-.1,0)),1.1)}
  if(helmed(a)&&(cut==='head'||power>30)){a.bare=true;if(cut!=='head')let_go('helm',add(p[1]||p[0],v(0,.12,0)),1.9)}
 }
}
function doll(s){
 let d=dolls.get(s);if(d)return d
 let bones=s.bind.map(a=>new Matrix4().fromArray(a));for(let j=0;j<2;j++){bones[24+j]??=align(xf(bones[1],v((j?1:-1)*.116,.498,0)),origin(bones[3+3*j]),Z,.102);bones[26+j]??=bones[2].clone()}
 // Falls saved before 7.7 knew only points. Their bones are read from those once.
 if(!s.rb&&s.points&&s.kind!=='grave'&&s.life>0)bones=stringPose(bones,s)
 d=build(bones,joints(bones),s.rb);dolls.set(s,d);if(!s.rb&&s.life>0){s.bind=bones.map(b=>b.toArray().map(rounded));s.rb=save(d)}
 return d
}
const tell=(s,d)=>{const cut=jointOf[s.cut]??-1,p=d.marks.map((_,i)=>jointAt(d,i));if(cut>=0){const l=d.links.find(l=>l.i===cut),b=d.parts[l.b],q=new Quaternion(...b.q),e=v(...l.lb).applyQuaternion(q);p.push([b.x[0]+e.x,b.x[1]+e.y,b.x[2]+e.z])}s.points=p.map(q=>q.map(rounded));s.last=s.points}
const spot=v()
// What a falling body can touch, gathered once for all its small steps.
function around(w,s,d){
 const c=d.parts[0].x,R=1.5*d.tall+.35,land=w.land,boxes=w.space.around(c[0],c[2],R),things=(w.loose?.near(c[0],c[2],R)||[]).filter(b=>b!==w.hold?.b&&!(b.spec.mass<1.2&&b.sleep)),logs=w.timber.bodies.filter(b=>b!==w.timber.held&&b.c.distanceToSquared(spot.set(...c))<(b.len*.5+R)**2),bare=land.dirt.chunks.size>0
 const env={buried:0,touch(x,y,z,r,hit){
  const g=land.floor(x,z);if(y<g+r){const n=land.slope(x,z),deep=(g+r-y)*max(.4,n.y);const held=deep>.05&&bare&&s.life>.8&&!s.pins&&land.dirt.looseAt(x,z)>.02;if(held)env.buried++;hit(n.x,n.y,n.z,deep,held)}
  for(const b of boxes){if(b.rad?hypot(x-b.x,z-b.z)>b.rad+r:x<b.minX-r||x>b.maxX+r||z<b.minZ-r||z>b.maxZ+r||y>b.y1+r)continue;const q=w.space.contactSphere(spot.set(x,y,z),r,b);if(!q)continue;if(q.n.y<-.7&&(b.rad||b.y0<=g+r*2)){const e=w.space.contact(x,z,y-r,r*2,r,b);if(e)hit(e.x,0,e.z,e.d)}else hit(q.n.x,q.n.y,q.n.z,q.d)}
  for(const b of things){if(abs(b.c.x-x)>b.rad+r||abs(b.c.z-z)>b.rad+r||abs(b.c.y-y)>b.rad+r)continue;const q=touchBox(b,x,y,z,r);if(!q)continue;if(!b.box&&(b.spec.mass>=8||b.sleep))hit(q.x,q.y,q.z,q.d);if(abs(q.y)<.7||!b.sleep){const k=min(1.2,q.d*22)*min(6,b.spec.mass)*.06;if(b.sleep&&k>.05)w.loose.wake(b);if(!b.sleep)w.loose.kick(b,spot.set(x,y,z),-q.x*k,-q.y*k,-q.z*k)}}
  for(const b of logs){const L=b.len*.5-b.rad*.74,t=clamp((x-b.c.x)*b.axis.x+(y-b.c.y)*b.axis.y+(z-b.c.z)*b.axis.z,-L,L),X=x-b.c.x-b.axis.x*t,Y=y-b.c.y-b.axis.y*t,Zz=z-b.c.z-b.axis.z*t,l=hypot(X,Y,Zz);if(l<r+b.rad&&l>1e-4){hit(X/l,Y/l,Zz/l,r+b.rad-l);if(Y/l>.29&&!s.on.includes(b.id))s.on.push(b.id)}}
 },water:w.s.zone?null:(x,y,z)=>{const q=waterNow(x,z);if(!q||y>q.y+.06)return null;return {k:clamp((q.y+.06-y)/.3),x:q.fx,z:q.fz}}}
 return env
}
export function stepFall(w,a,dt){
 const s=a.fall;if(!s)return
 if(s.rest&&!s.shove&&!s.pull&&!s.pins){if(!s.on?.some(id=>!w.timber.get(id)?.sleep))return;s.rest=false;s.life=0}
 const d=doll(s),cut=jointOf[s.cut]??-1;s.rest=false;s.on=[];s.life+=dt;s.age=(s.age||0)+dt
 if(s.shove){const q=s.shove;s.shove=null;s.quiet=0;shove(d,q.x*.72,q.y*.72,q.z*.72,q.i==null?-1:partOf(q.i))}
 // Set down from a horse it does not keep the speed of the ride.
 if(s.halt){s.halt=false;for(const b of d.parts)for(let j=0;j<3;j++){b.v[j]*=.12;b.o[j]*=.3}}
 if(s.wriggle){wriggle(d,s.wriggle);s.wriggle=0;s.quiet=0}
 const pins=s.pins?s.pins.map(([i,to,k])=>[i,[to.x,to.y,to.z],k]):s.pull?[[s.pull.i,[s.pull.p.x,s.pull.p.y,s.pull.p.z],s.pull.k*.6]]:null;if(pins)s.quiet=0;const slow=s.pull?.slow;s.pull=null
 if(s.ties&&!pins)noSpin(d)
 const env=around(w,s,d),was=d.parts[1].v[1];step(d,dt,env,{pins,ties:s.ties,age:s.age,cut,limp:s.kind==='grave'||s.kind==='curse',reach:s.pins?.09:slow||.03})
 // Into the water, and onto the floor.
 const pool=w.s.zone?null:waterNow(d.parts[1].x[0],d.parts[1].x[2]);if(pool&&!s.wet&&d.parts[1].x[1]<pool.y){s.wet=true;splash(w,spot.set(...d.parts[1].x).clone(),.8,pool.y)}
 if(!s.landed&&d.parts[1].touch&&was<-1.4){s.landed=true;w.fx('thump',spot.set(...d.parts[1].x).clone(),0)}
 tell(s,d);const p=s.points
 if(s.kind!=='fire'&&s.kind!=='curse'&&s.life>.51){
   // Only pool once the moving contact reaches the actual ground.
   const q=p[cut>=0?cut:1];if(!s.pooled&&q[1]-w.land.floor(q[0],q[2])<.371){stain(w,q[0],q[2],cut>=0?.571:.389,true);s.pooled=true}
   if(cut>=0&&!s.spilled&&p[15][1]-w.land.floor(p[15][0],p[15][2])<.139){stain(w,p[15][0],p[15][2],.283,true);s.spilled=true}
 }
 // Asleep only once nothing has stirred for a while. Any touch wakes it again.
 // Judged by how far it has come, not by the trembling of one step.
 const far=d.ref?max(...p.map((q,i)=>hypot(q[0]-d.ref[i][0],q[1]-d.ref[i][1],q[2]-d.ref[i][2]))):9,still=far<(s.life>9?.05:s.life>3.6?.035:.014);if(!still)d.ref=p.map(q=>[...q]);s.quiet=still||env.buried>=7*9?(s.quiet||0)+dt:0;s.rb=save(d)
 if(s.quiet>.45){s.rest=true;for(const b of d.parts){b.v.fill(0);b.o.fill(0)}}
 a.x=p[0][0];a.z=p[0][2]
}
// Of somebody who is down but wide awake.
// Whoever is bound to a stone is seen through a slow eye: what trembles in the ropes and joints is not drawn.
const eased=new WeakMap()
export const livingPose=s=>{const l=fallenPose(s).slice();l[21]=l[2];if(!s.pins||s.pins.length<8)return l;let q=eased.get(s);if(!q||q.length!==l.length){eased.set(s,l.map(m=>m.clone()));return l}
 for(let i=0;i<l.length;i++){const a=q[i].elements,b=l[i].elements;if((a[12]-b[12])**2+(a[13]-b[13])**2+(a[14]-b[14])**2>.06){q[i].copy(l[i]);continue}for(let k=0;k<16;k++)a[k]+=(b[k]-a[k])*.13}return q.map(m=>m)}
export function fallenPose(s){
 const d=doll(s);if(s.rest&&d.still)return d.still
 const bones=OWNER.map((_,k)=>boneAt(d,k)),p=d.marks.map((_,i)=>v(...jointAt(d,i))),initial=joints(d.rest)
 // Skirts and tunics follow the legs, round the knees too, and lie flat where the body lies.
 const H=p[0],K=add(p[10],p[13]).multiplyScalar(.5),T=add(p[11],p[14]).multiplyScalar(.5),side=sub(p[12],p[9]).normalize(),up0=sub(p[1],p[0]).normalize(),l1=max(.05,H.distanceTo(K)),l2=max(.05,K.distanceTo(T)),spread=min(1.5,max(1,(p[10].distanceTo(p[13])+.2)/.42))
 for(const k of [16,17,18,19,20]){
  if(!d.rest[k])continue;const h=sub(initial[0],origin(d.rest[k])),depth=h.dot(sub(initial[0],initial[1]).normalize().negate())*1,y=v(),at0=v()
  if(depth<=0){y.copy(up0);at0.copy(H).addScaledVector(up0,-depth)}else if(depth<l1){const u=depth/l1;at0.copy(H).lerp(K,u);y.copy(sub(H,K).normalize()).lerp(up0,.5*(1-min(1,u*2))).lerp(sub(K,T).normalize(),.5*max(0,u*2-1)).normalize()}else{const u=min(1.1,(depth-l1)/l2);at0.copy(K).lerp(T,u);y.copy(sub(K,T).normalize()).lerp(sub(H,K).normalize(),.5*max(0,1-u*2)).normalize()}
  const x=side.clone().addScaledVector(y,-side.dot(y)).normalize(),z=v().crossVectors(x,y),S=v().setFromMatrixScale(d.rest[k]),flat=1-.42*(1-abs(y.y))*clamp(depth*3),wide=depth>0?1+(spread-1)*clamp(depth/l1):1;bones[k]=new Matrix4().makeBasis(x.multiplyScalar(S.x*wide),y.multiplyScalar(S.y),z.multiplyScalar(S.z*flat)).setPosition(at0)
 }
 bones[21]=mul(bones[2],at(v(0,.123,0),0,0,0,v(1,.034,1)));d.still=s.rest?bones:null;return bones
}
// ---- how the old falls were read: directions between fifteen points
const dirs=(points,a,b)=>sub(points[b],points[a]).normalize()
function frame(pos,i,j){
 const up=dirs(pos,0,1),x=dirs(pos,i,j)
 const forward=x.clone().cross(up).normalize()
 if(forward.lengthSq()<.000001)return new Matrix4()
 x.crossVectors(up,forward).normalize()
 return new Matrix4().makeBasis(x,up,forward)
}
function stringPose(bind,s){
 const initial=joints(bind),p=s.points.map(vector),bones=[],turned=(a,b)=>new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(dirs(initial,a,b),dirs(p,a,b)))
 const set=(R,o,n,ids)=>{for(const id of ids)if(bind[id])bones[id]=mul(R,bind[id]).setPosition(sub(origin(bind[id]),o).applyMatrix4(R).add(n))}
 set(mul(frame(p,3,6),frame(initial,3,6).transpose()),initial[0],p[0],[1,15,24,25]);set(mul(frame(p,9,12),frame(initial,9,12).transpose()),initial[0],p[0],[0,16,17,18,19,20]);set(turned(1,2),initial[1],p[1],[2,21,22,23,26,27])
 for(const i of [3,6,9,12]){set(turned(i,i+1),initial[i],p[i],[i]);set(turned(i+1,i+2),initial[i+1],p[i+1],[i+1,i+2])}
 return bones
}
export function drawFall(r,a,w){
 const s=a.fall
 if(!s||a.wrapped||s.under)return
 s.died??=gameHours(w.s)
 const hours=hoursDead(w,s.died)*(s.char>.5?.6:1),rot=rotOf(hours),free=!s.pins&&!s.pull&&w.hold?.a!==a,grow=free&&s.points?growthAt(w,s,(s.points[0][0]+s.points[1][0])/2,(s.points[0][2]+s.points[1][2])/2,hours):0
 const p=doll(s)&&s.points.map(vector),cut=jointOf[s.cut]??-1,d=max(1,p[0].distanceTo(r.cam.position)-(r.stand||0))
 if(d>34||!r.visible(p[0],4)&&!r.visible(p[0],4,r.shadowView.planes))return
 const build=(looks[a.role]||looks.mason).build,sink=grow*.075
 let pose=fallenPose(s);if(sink>.002)pose=pose.map(m=>m.clone().setPosition(origin(m).add(v(0,-sink,0))))
 const bones=skinFor(a,pose,build)
 drawDead(r,a,bones,p[0],rot,grow,{near:d<12*r.p.detail?1:0,cut:s.cut,tone:.86*(1-.8*(s.char||0)),bone:1.04-.55*(s.char||0),hours})
 if(d<24){const g=w.land.floor(p[0].x,p[0].z),mid=v((p[0].x+p[1].x)/2,0,(p[0].z+p[1].z)/2);mid.y=w.land.floor(mid.x,mid.z)-.01;if(p[0].y-g<.5&&w.land.deck(mid.x,mid.z)==null)drawNature(r,mid,grow,a.seed||1,1.15,w.land.slope(mid.x,mid.z));drawFlies(r,p[0],w.s.time,smooth(.06,.3,rot)*(1-smooth(.8,1,rot)),a.seed||0)}
 if(a.maim)drawMaim(r,a,pose,p[0],hours===undefined?null:gameHours(w.s))
 if(rot>.35)return
 if(cut>=0)for(let i of [cut,15]){
  const stem=i===15?p[cut+1]:cut===1?p[0]:p[cut-1]
  const end=align(p[i],add(p[i],sub(p[i],stem)),Z,0)
  const radius=cut===1?.103:cut>7?.093:.079
  r.draw(prop('cut'),mul(end,at(v(),0,0,0,radius)),p[i],.18,1,false,1.31)
 }
}
