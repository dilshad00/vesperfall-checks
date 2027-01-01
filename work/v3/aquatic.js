import {v,sin,cos,abs,min,max,clamp,lerp,smooth,floor,hypot,hash,rng,turn,approach,atan2,PI,TAU} from './core'
import {water,fishMesh,fishPose} from './fish'
import {waterFull} from './places'
import {waterNow} from './flood'
import {splash} from './water'
import {cloud} from './blast'
import {plantsAt} from './seabed'
import {places} from './sunken'
// Life in the water. Every 22 metres of water own a haunt, decided by the place on the map,
// so a pool always holds the same company. Haunts wake as the traveller comes near. Small
// fish keep to their shoal, hunters follow them, whales and dolphins come up for air. Where
// the water sinks they crowd together in what is left, and on a bare bed they lie and gasp.
//   w.haunts: key -> {shoals}      shoal {kind,l,x,z,yaw,home}      l: the animals themselves
const CELL=22,REACH=3,MOST=230
const seaDepth=(w,x,z)=>{const q=waterNow(x,z);return q?q.y-w.land.ground(x,z):0}
const homeOf=(w,x,z)=>{const q=waterFull(x,z);if(!q)return null;const d=q.y-w.land.ground(x,z);if(q.sea&&d>1.4&&(plantsAt(x,z,d).reef>.4&&hash(x|0,z|0)<.75||places.some(o=>hypot(o.x()-x,o.z-z)<o.R+3)))return 'reef';if(q.sea)return d>5?'deep':d>.8?'coast':null;if(d<.35)return null;return q.still==='pond'?'pond':q.still==='river'?'river':q.still==='beck'?null:'still'}
// What lives where: weight, kind. Big ones are rare.
const company={
 river:[[5,'minnow'],[4,'bleak'],[4,'trout'],[3,'perch'],[3,'roach'],[2.5,'grayling'],[1.6,'salmon'],[1.4,'eel'],[1.6,'pike'],[2,'crayfish'],[2,'stickleback']],
 still:[[4,'minnow'],[4,'perch'],[4,'roach'],[3.5,'carp'],[2.5,'trout'],[2,'pike'],[1.6,'eel'],[1.3,'wels'],[1,'sturgeon'],[2.5,'stickleback'],[2,'crayfish']],
 pond:[[3,'goldfish'],[1,'stickleback']],
 reef:[[6,'damsel'],[4,'clown'],[2.6,'angel'],[3,'parrot'],[1.6,'moray'],[1.5,'octopus'],[2,'seahorse'],[1.5,'bass'],[1.6,'starfish'],[1.4,'crab'],[1,'turtle'],[1.2,'mackerel']],
 coast:[[4,'herring'],[3,'mackerel'],[3.5,'bass'],[2.5,'cod'],[3,'flounder'],[4,'crab'],[3.5,'starfish'],[2.5,'jelly'],[1.2,'turtle'],[1.3,'ray'],[.8,'salmon']],
 deep:[[4,'herring'],[3.5,'mackerel'],[2.4,'cod'],[2.4,'tuna'],[1.5,'swordfish'],[1.4,'sunfish'],[2,'ray'],[1.3,'shark'],[1.5,'blueshark'],[1.4,'angler'],[2.6,'dolphin'],[1.1,'whale'],[1.3,'turtle'],[2.6,'jelly'],[2.4,'squid']]
}
const pick=(r,l)=>{let t=0;for(const q of l)t+=q[0];let u=r()*t;for(const q of l)if((u-=q[0])<=0)return q[1];return l[0][1]}
const need=q=>q.bed?.25:max(.3,q.L*(q.kind==='ray'?.5:q.whale?.42:.34)+.12)
export function makeSwimmer(w,kind,x,z,r=Math.random,shoal=null){
 const q=water[kind],b={kind,x,z,y:0,yaw:r()*TAU,pitch:0,roll:0,curl:0,beat:r()*TAU,speed:q.speed*.5,go2:.3,size:.82+.36*r(),seed:r()*20,hp:q.hp,until:0,shoal,o:[(r()-.5)*2,(r()-.5)*2,(r()-.5)*2]}
 const s=waterNow(x,z);b.y=s?lerp(s.y-.1-q.L*.15,w.land.ground(x,z)+(q.bed?.01:q.L*.12),q.deep):w.land.floor(x,z);return b
}
function wake(w){
 const H=w.haunts??=new Map(),p=w.p,ci=floor(p.x/CELL),cj=floor(p.z/CELL),dead=w.s.fished??={},day=(w.s.day||0)*24+(w.s.clock||0);let n=0;for(const h of H.values())for(const s of h)n+=s.l.length
 const cells=[];for(let i=ci-REACH;i<=ci+REACH;i++)for(let j=cj-REACH;j<=cj+REACH;j++)if(!H.has(i+','+j))cells.push([hypot(i-ci,j-cj),i,j]);cells.sort((a,b)=>a[0]-b[0])
 for(const [,i,j] of cells.slice(0,w.aquatic?2:99)){
  const key=i+','+j,l=[];H.set(key,l);if(n>MOST)continue;const r=rng((hash(i+311,j-97)*4e8)|0);r()
  for(let g=0;g<4;g++){let at=null,where=null;for(let k=0;k<7&&!at;k++){const x=(i+r())*CELL,z=(j+r())*CELL;where=homeOf(w,x,z);if(where)at={x,z}}if(!at)continue;if(g&&r()<.35)continue
   const kind=pick(r,company[where]),q=water[kind],D=waterFull(at.x,at.z),deep=D.y-w.land.ground(at.x,at.z);if(deep<need(q)+.1)continue;const id=key+'.'+g;if(dead[id]!=null&&day-dead[id]<30)continue
   const count=max(1,Math.round(q.shoal*(.55+.75*r()))),s={id,kind,x:at.x,z:at.z,home:at,yaw:r()*TAU,l:[],until:0,start:count};for(let e=0;e<count;e++)s.l.push(makeSwimmer(w,kind,at.x+(r()-.5)*q.L*4,at.z+(r()-.5)*q.L*4,r,s));n+=count;l.push(s)}
 }
 for(const [k] of H){const [i,j]=k.split(',');if(abs(i-ci)>REACH+1||abs(j-cj)>REACH+1)H.delete(k)}
 w.aquatic=true
}
export const swimmers=w=>{const l=[];if(w.haunts)for(const h of w.haunts.values())for(const s of h)for(const b of s.l)l.push(b);return l}
const mist=(w,p,k)=>{for(let i=0;i<14;i++)cloud(w,{p:v(p.x+(Math.random()-.5)*.2,p.y+.2,p.z+(Math.random()-.5)*.2),v:v((Math.random()-.5)*1.3*k,(4+4*Math.random())*k,(Math.random()-.5)*1.3*k),born:w.s.time+.02*i,life:1.1+.8*Math.random(),r0:.12*k,r1:(.5+.5*Math.random())*k,heat:0,cool:0,kind:1,alpha:.42,drag:2.2,rise:-.8,hold:.2})}
export function stepAquatic(w,dt){
 if(w.s.zone||w.p.away||w.silent&&!w.wild)return;if(w.number%20===7||!w.aquatic)wake(w)
 const p=w.p,t=w.s.time,inside=p.swim||waterNow(p.x,p.z)&&w.land.floor(p.x,p.z)<waterNow(p.x,p.z).y-.15,noise=inside?2.6+hypot(p.vx||0,p.vz||0)*.5:hypot(p.vx||0,p.vz||0)>3?1.6:.7
 const all=[];for(const h of w.haunts.values())for(const s of h)if(s.l.length&&hypot(s.x-p.x,s.z-p.z)<64)all.push(s)
 for(const s of all){
  const q=water[s.kind],far=hypot(s.x-p.x,s.z-p.z)>38;if(far&&(w.number+s.start)%3)continue;const k=far?dt*3:dt
  // The shoal wanders about its haunt and turns where the water ends.
  if(t>s.until){s.until=t+3+5*Math.random();s.yaw+=(Math.random()-.5)*2.2;const d=hypot(s.x-s.home.x,s.z-s.home.z);if(d>CELL*(q.L>1.5?1.6:.7))s.yaw=atan2(s.home.x-s.x,s.home.z-s.z)}
  const v0=q.speed*.55,look=.8+q.L*1.2,nx=s.x+sin(s.yaw)*look,nz=s.z+cos(s.yaw)*look;if(seaDepth(w,nx,nz)<need(q)+.08){s.yaw+=k*2.6*(s.start%2?1:-1);if(seaDepth(w,s.x,s.z)<need(q)){let best=null,m=0;for(let i=0;i<8;i++){const a=i*PI/4,x=s.x+sin(a)*3,z=s.z+cos(a)*3,d=seaDepth(w,x,z);if(d>m){m=d;best=a}}if(best!=null&&m>.05){s.yaw=best;s.x+=sin(best)*k*1.5;s.z+=cos(best)*k*1.5}}}else{s.x+=sin(s.yaw)*v0*k;s.z+=cos(s.yaw)*v0*k}
  for(const b of s.l)swim(w,b,s,q,k,t,p,noise,all)
  if(s.l.some(b=>b.gone)){s.l=s.l.filter(b=>!b.gone);if(!s.l.length)(w.s.fished??={})[s.id]=(w.s.day||0)*24+(w.s.clock||0)}
 }
}
function swim(w,b,s,q,k,t,p,noise,all){
 const W=waterNow(b.x,b.z),g=w.land.ground(b.x,b.z),deep=W?W.y-g:0,L=q.L*b.size
 // Dead ones drift belly up and are gone after a while.
 if(b.hp<=0){b.died??=t;b.roll=approach(b.roll,PI,2,k);b.pitch=approach(b.pitch,0,2,k);b.go2=0;b.y=approach(b.y,W&&deep>.05?W.y-.03-L*.04:g+L*.05,W?1.2:9,k);if(t-b.died>90)b.gone=true;return}
 // No water: it lies on its side and beats the ground with its tail.
 if(!b.leap&&deep<max(.05,L*.05)&&!(q.kind==='crab')){b.dry=(b.dry||0)+k;const live=1-smooth(28,45,b.dry);b.hop=max(0,(b.hop||0)-k);if(live>0&&L<4&&Math.random()<k*1.6*live){b.hop=.32;b.yaw+=(Math.random()-.5)*2}const u=b.hop>0?sin(PI*(1-b.hop/.32)):0;b.y=w.land.floor(b.x,b.z)+L*.05+u*min(.22,L*.35);b.roll=approach(b.roll,q.bed||q.kind?0:PI/2*(b.seed>10?1:-1),6,k);b.pitch=0;b.beat+=k*(4+20*(b.hop>0))*live;b.go2=live;if(b.dry>46)b.hp=0;return}
 b.dry=max(0,(b.dry||0)-k*3);b.roll=approach(b.roll,0,4,k)
 // In the air.
 if(b.leap){const f=b.leap;b.vy-=9.8*k;b.x+=f.x*k;b.z+=f.z*k;b.y+=b.vy*k;b.pitch=atan2(b.vy,hypot(f.x,f.z));b.beat+=k*8;if(q.whale&&q.L>6)b.roll=approach(b.roll,1.4,.8,k);if(b.vy<0&&b.y<W?.y-L*.1){b.leap=null;for(let i=0;i<(q.L>6?7:2);i++)splash(w,{x:b.x+(Math.random()-.5)*L*.5,z:b.z+(Math.random()-.5)*L*.5},min(2.4,.25+L*.32),W.y)}return}
 let want=q.speed*(.45+.3*sin(t*.6+b.seed)),aim=null,quick=2.2
 const px=b.x-p.x,pz=b.z-p.z,pd=hypot(px,pz)
 // Whoever comes too near is fled from, by all but the great ones and the curious.
 if(b.fear>t||pd<noise+L*.3&&q.L<3&&!q.bite&&s.kind!=='dolphin'&&s.kind!=='jelly'){if(!(b.fear>t)){b.fear=t+.7+.6*Math.random();b.away=atan2(px,pz)+(Math.random()-.5)*1.1;for(const o of s.l)if(o!==b&&hypot(o.x-b.x,o.z-b.z)<2.5&&!(o.fear>t)){o.fear=t+.5+.5*Math.random();o.away=b.away+(Math.random()-.5)*.6}}aim=b.away;want=q.rush;quick=9}
 else if(q.hunts){
  if(q.bite&&p.swim&&pd<16&&!w.s.safe&&p.hp>0){aim=atan2(-px,-pz);want=pd<6?q.rush:q.speed*1.4;quick=4;b.level=p.y+.2;if(pd<L*.55+.6&&!(b.bitten>t)){b.bitten=t+3.4;b.fear=t+1.6;b.away=atan2(px,pz)+1.2;w.hitPlayer(q.bite,{id:'shark',x:b.x,z:b.z});splash(w,{x:p.x,z:p.z},.8,W.y)}}
  else{if(!b.prey||b.prey.gone||t>b.giveUp){b.prey=null;if(t>(b.hungry||0)){b.hungry=t+4+9*Math.random();let m=4+L*4;for(const o of all)if(water[o.kind].L<q.L*.42&&!water[o.kind].bed)for(const c of o.l){const d=hypot(c.x-b.x,c.z-b.z);if(c.hp>0&&!c.leap&&d<m){m=d;b.prey=c}}b.giveUp=t+4.5}}
   if(b.prey){const c=b.prey,d=hypot(c.x-b.x,c.z-b.z);aim=atan2(c.x-b.x,c.z-b.z);b.level=c.y;want=d<2+L*1.6?q.rush:q.speed;quick=6;if(d<1.6+L){c.fear=t+.6;c.away=aim+(Math.random()-.5)}if(d<L*.42){c.gone=true;b.prey=null;b.hungry=t+30+50*Math.random();if(W&&W.y-b.y<.8)splash(w,b,min(1,.3+L*.2),W.y)}}else b.level=null}
 }
 // Up for air.
 if(q.breath){b.air??=t+6+14*Math.random();if(t>b.air){b.level=W.y+(q.whale?-L*.02:0);if(b.y>W.y-L*.11){b.air=t+(q.L>6?26:11)+12*Math.random();b.level=null;w.ripples?.drop(b.x,b.z,.12,.8);if(q.whale){const h=v(b.x+sin(b.yaw)*L*.32,W.y,b.z+cos(b.yaw)*L*.32);if(!w.silent&&pd<70)mist(w,h,q.L>6?1:.28);if(pd<60)w.fx('splash',h,0)}}}}
 if(aim==null){const a=t*.23+b.seed,R=(.5+.55*Math.sqrt(s.start))*q.L*1.5,ox=s.x+(b.o[0]*cos(a*.4)+b.o[1]*sin(a*.4))*R,oz=s.z+(b.o[1]*cos(a*.4)-b.o[0]*sin(a*.4))*R,d=hypot(ox-b.x,oz-b.z);aim=d>q.L*.6?atan2(ox-b.x,oz-b.z):s.yaw;want=clamp(want+d*.35,0,q.rush*.55)}
 if(q.speed===0)want=0
 // The bottom, the bank and the surface.
 const reach=.35+L*.55,D=seaDepth(w,b.x+sin(b.yaw)*reach,b.z+cos(b.yaw)*reach);if(D<need(q)*b.size){const A=seaDepth(w,b.x+sin(b.yaw+1.2)*reach,b.z+cos(b.yaw+1.2)*reach),B=seaDepth(w,b.x+sin(b.yaw-1.2)*reach,b.z+cos(b.yaw-1.2)*reach);aim=b.yaw+(A>B?1.6:-1.6);quick=max(quick,5);want*=.6}
 const yaw0=b.yaw,agile=quick/(1+L*.35);b.yaw=turn(b.yaw,aim,k*agile);const bent=clamp(Math.atan2(sin(b.yaw-yaw0),cos(b.yaw-yaw0))/max(k,.001)*.5,-1.6,1.6);b.curl=approach(b.curl,-bent,6,k);if(q.whale||q.gills||q.kind==='ray')b.roll=approach(b.roll,-bent*.3,3,k)
 b.speed=approach(b.speed,want,want>b.speed?5:1.6,k);const side=q.kind==='crab'?PI/2:0,mx=sin(b.yaw+side)*b.speed*k,mz=cos(b.yaw+side)*b.speed*k;if(seaDepth(w,b.x+mx,b.z+mz)>max(.06,L*.08)){b.x+=mx;b.z+=mz}else b.speed*=.5
 // Water that runs carries them a little.
 if(W&&!q.bed&&W.fx&&q.L<.4){const c=.12*k;if(seaDepth(w,b.x+W.fx*c,b.z+W.fz*c)>.2){b.x+=W.fx*c;b.z+=W.fz*c}}
 const top=W.y-L*(q.kind==='ray'||q.kind==='flat'?.1:.16)-.03,low=g+(q.bed?.004:L*.13+.03),rest=clamp(lerp(top,low,q.deep)+(q.bed?0:b.o[2]*min(.6,deep*.16)),min(low,top),max(low,top)),Y=b.level!=null?clamp(b.level,min(low,top),top+(q.breath?L*.14:0)):rest,dy=clamp((Y-b.y)*(b.level!=null?1.3:.7),-1.6,1.6)*(q.L>6?.7:1);b.y=q.bed?approach(b.y,Y,9,k):b.y+dy*k
 {const S=waterNow(b.x,b.z),G=w.land.ground(b.x,b.z);if(S&&!q.bed)b.y=clamp(b.y,G+L*.1+.01,max(G+L*.1+.01,S.y-L*(q.breath?-.02:.06)))}
 b.pitch=approach(b.pitch,clamp(atan2(dy,max(.5,b.speed)),-.7,.7)*(q.bed||q.kind==='jelly'?0:1),3,k);b.go2=approach(b.go2,clamp(b.speed/(q.rush||1)*1.3),4,k);b.beat+=k*(q.kind==='jelly'?1.9:q.kind==='crab'?9*b.speed*4:(1.6+b.speed/max(.12,L)*2.6)/(1+L*.12))
 // Out of the water, for joy or after a fly.
 if(q.leaps&&!far0(pd)&&Math.random()<k*.018*q.leaps&&deep>L*.6&&b.y>W.y-L*1.6-1){const s0=q.L>6?3.4:3+L*.6;b.leap={x:sin(b.yaw)*s0,z:cos(b.yaw)*s0};b.vy=q.L>6?7.2:3.4+min(2.6,L*1.1);b.y=W.y-L*.12;splash(w,b,min(1.8,.25+L*.25),W.y)}
 else if(q.L<.6&&q.L>.2&&!q.bed&&!q.kind&&pd<30&&Math.random()<k*.004&&deep>.5){b.leap={x:sin(b.yaw)*1.5,z:cos(b.yaw)*1.5};b.vy=2.6;b.y=W.y-.06;splash(w,b,.3,W.y)}
}
const far0=d=>d>90
// A blow in or on the water: a blast, or lightning that runs through it.
export function stunWater(w,x,z,r,power){
 for(const b of swimmers(w)){const d=hypot(b.x-x,b.z-z);if(b.hp<=0||d>r)continue;const f=1-d/r;b.fear=w.s.time+3;b.away=atan2(b.x-x,b.z-z);b.hp-=power*f;if(b.hp<=0)w.event('fishkilled',b.kind)}
}
// An arrow that goes into the water still flies on for an arm's length.
export function shotIntoWater(w,p,d,dmg){
 let best=null,m=1.5;for(const b of swimmers(w)){if(b.hp<=0||abs(b.x-p.x)>3+water[b.kind].L||abs(b.z-p.z)>3+water[b.kind].L)continue;const L=water[b.kind].L*b.size;for(const k of [-.3,-.1,.1,.3]){const x=b.x+sin(b.yaw)*L*k-p.x,y=b.y-p.y,z=b.z+cos(b.yaw)*L*k-p.z,t=x*d.x+y*d.y+z*d.z,o=hypot(x-d.x*t,y-d.y*t,z-d.z*t);if(t>-.2&&t<m&&o<L*.11+.09){m=t;best=b}}}
 if(!best)return null;best.hp-=dmg;best.fear=w.s.time+4;best.away=atan2(d.x,d.z);w.fx('arrowsoil',v(best.x,best.y,best.z),0);if(best.hp<=0){w.event('fishkilled',best.kind);w.say(water[best.kind].name+' hit',1.4)}return best
}
// What floats dead, or lies on a dry bed, may be taken: the great ones are too heavy.
export const withinReach=(w,b)=>(b.hp<=0||b.dry>.5)&&water[b.kind].L*b.size<1.7&&hypot(b.x-w.p.x,b.z-w.p.z)<2.6
export function takeFish(w,b){const q=water[b.kind],n=max(1,Math.round(q.L*b.size*1.7)),bag=w.s.provisions??={};b.gone=true;for(const h of w.haunts.values())for(const s of h)if(s.l.includes(b))s.l=s.l.filter(o=>o!==b);if(['jelly','starfish'].includes(b.kind)){w.say(q.name+'. You put it back.',1.6);return}bag.fish=(bag.fish||0)+n;w.fx('soft',v(b.x,b.y,b.z),0);w.say(q.name+' · +'+n+' fish',1.8);w.event('fishtaken',b.kind)}
export function drawAquatic(w,r){
 if(w.s.zone||!w.haunts||r.enclosed)return;const e=r.cam.position,t=w.s.time,f=r.p.detail
 for(const h of w.haunts.values())for(const s of h){const q=water[s.kind],far=clamp(12+q.L*24,14,130)*max(.7,f);if(hypot(s.x-e.x,s.z-e.z)>far+16)continue
  for(const b of s.l){const d=hypot(b.x-e.x,b.z-e.z);if(d>far)continue;const c=v(b.x,b.y,b.z),R=q.L*b.size*(q.kind==='ray'?1.1:.75)+.1;if(!r.visible(c,R))continue;r.draw(fishMesh(s.kind,d<2.2+q.L*4.5*f?1:0),fishPose(s.kind,b,t),c,R*1.4,1,b.leap||b.dry>0?true:false);if(q.lure)r.puff(b.x+sin(b.yaw)*q.L*b.size*.67,b.y+q.L*b.size*.22,b.z+cos(b.yaw)*q.L*b.size*.67,.42+.06*sin(t*2.3+b.seed),0,1,0,0,.8,9)}}
}
void cos;void abs
