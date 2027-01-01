import {v,at,add,sin,cos,abs,min,max,hypot,atan2,clamp,smooth,approach,angleDiff,turn,rng,tint,TAU,PI} from './core'
import {MAT as M} from './mesh'
import {LAIR} from './places'
import {gameHours} from './decay'
import {shake} from './combat'
import {remember} from './citizens'
// Hrim, the white bear of the heights. Three attacks, each with a warning:
// it rears and slams the ground (roll, or be out of reach), it lowers its head
// and charges (step aside and let it meet a tree), and it bites up close.
export const HP=520
export const hrimOf=w=>w.beasts?.find(b=>b.kind==='hrim')
export function wakeHrim(w,make){
 const p=w.p,s=w.s;if(s.hrim==='slain'||s.zone||hrimOf(w)||hypot(p.x-LAIR.x,p.z-LAIR.z)>62)return
 const b=make(w,'hrim',LAIR.x+1.5,LAIR.z+4.5,'hrim',rng(5),{x:LAIR.x+1.5,z:LAIR.z+4.5,r:5});b.size=1;b.hp=HP;b.yaw=.6;b.lie=1;b.act='sleep';w.beasts.push(b)
}
const snow=(w,p,n,k=1)=>{if(w.silent)return;for(let i=0;i<n&&w.fxList.length<90;i++){const a=Math.random()*TAU,u=(1+Math.random()*3)*k;w.fxList.push({kind:'snowdust',p:v(p.x+sin(a)*.4,p.y+.1,p.z+cos(a)*.4),v:v(sin(a)*u,1+Math.random()*2.6*k,cos(a)*u),age:0,life:.4+Math.random()*.5,s:.03+.05*Math.random()})}}
const start=(b,act,t,time)=>{b.act=act;b.actAt=t;b.actTill=t+time;b.done=false}
export function hrimMind(w,b,q,d,dt,go,make){
 const p=w.p,t=w.s.time,face=atan2(p.x-b.x,p.z-b.z),off=abs(angleDiff(b.yaw,face)),angry=b.hp<HP*.5,u=(t-(b.actAt||0))/max(.01,(b.actTill||0)-(b.actAt||0)),home=hypot(b.x-LAIR.x,b.z-LAIR.z)
 b.state='alert';b.fear=0;let rear=0
 const foe=!w.s.safe&&!p.stroll&&p.hp>0
 if(b.act==='sleep'){
  b.state='lie';if(b.hp<HP||foe&&d<(hypot(p.vx||0,p.vz||0)>4.6?17:10)){start(b,'roar',t,1.7);w.say('Hrim wakes.',2.4);w.event('hrim',b.id)}
 }else if(b.act==='roar'){
  rear=smooth(0,.3,u)*(1-smooth(.75,1,u));b.cry=rear;b.yaw=turn(b.yaw,face,dt*3);if(!b.done&&u>.25){b.done=true;w.fx('bearroar',v(b.x,b.y+2,b.z),0);shake(w,.5*clamp(1-d/26));snow(w,b,12)}
  if(u>=1){b.act='stalk';b.next=t+.6;if(angry&&!b.called){b.called=true;for(let i=0;i<2;i++){const a=face+PI+(i?1:-1)*.8,x=b.x+sin(a)*7,z=b.z+cos(a)*7;if(w.space.free(x,z,.4)){const o=make(w,'wolf',x,z,'hrim-wolf'+i,Math.random);o.rage=t+60;w.beasts.push(o)}}w.say('Wolves answer the roar.',2)}}
 }else if(b.act==='slam'){
  rear=smooth(0,.5,u)*(1-smooth(.62,.7,u));b.yaw=turn(b.yaw,face,dt*(u<.45?3.4:0));b.speed=approach(b.speed,0,6,dt)
  if(!b.done&&u>.68){b.done=true;w.fx('land',b,0);w.fx('thump',b,0);shake(w,.9*clamp(1.2-d/14));snow(w,{x:b.x+sin(b.yaw)*1.7,y:b.y,z:b.z+cos(b.yaw)*1.7},34,1.6);w.ripplesAt?.(b)
   const hit=hypot(p.x-b.x-sin(b.yaw)*1.5,p.z-b.z-cos(b.yaw)*1.5);if(hit<4.3&&!(p.air&&p.y-b.y>.45)&&foe){w.hitPlayer(hit<2.2?34:20,{id:b.id,x:b.x,z:b.z,crush:true});p.vx+=sin(face)*6;p.vz+=cos(face)*6}
   for(const o of w.loose?.near(b.x+sin(b.yaw)*1.7,b.z+cos(b.yaw)*1.7,3.4)||[]){w.loose.wake(o);const a=atan2(o.c.x-b.x,o.c.z-b.z);o.vx+=sin(a)*3;o.vz+=cos(a)*3;o.vy+=3}
   for(const a of w.folk)if(a.hp>0&&hypot(a.x-b.x,a.z-b.z)<4)w.damage(a,28,'slam',false,null,null,b)}
  if(u>=1){b.act='stalk';b.next=t+(angry?.9:1.5)}
 }else if(b.act==='aim'){
  // Head down, pawing the snow: this is the moment to pick a tree.
  b.graze=approach(b.graze,.6,6,dt);b.yaw=turn(b.yaw,face,dt*4);b.speed=approach(b.speed,0,6,dt);if(w.number%9===0)snow(w,b,2,.6);if(u>=1){start(b,'charge',t,2.1);b.way=face;w.fx('growl',b,0)}
 }else if(b.act==='charge'){
  b.graze=approach(b.graze,.25,6,dt);const x=b.x,z=b.z;go(w,b,b.way,11.2,dt,1.6);b.speed=max(b.speed,6);const moved=hypot(b.x-x,b.z-z);if(w.number%4===0)snow(w,b,2,.8)
  if(!b.done&&d<1.75&&foe){b.done=true;w.hitPlayer(30,{id:b.id,x:b.x,z:b.z,crush:true});p.vx+=sin(b.way)*9;p.vz+=cos(b.way)*9;shake(w,.6)}
  if(u>.12&&moved<11.2*dt*.35){start(b,'stunned',t,3.4);w.fx('thump',b,0);w.fx('crack',b,0);shake(w,.6*clamp(1-d/20));snow(w,b,22,1.3);w.say('Hrim is stunned!',1.8)}
  else if(u>=1||home>38){b.act='stalk';b.next=t+1.2}
 }else if(b.act==='stunned'){b.speed=0;b.graze=approach(b.graze,.85,4,dt);b.turn=.35*sin(t*5);if(u>=1){b.act='stalk';b.next=t+.4}}
 else if(b.act==='bite'){b.yaw=turn(b.yaw,face,dt*5);b.speed=approach(b.speed,0,5,dt);if(!b.done&&u>.42){b.done=true;b.lunge=t;if(d<3&&off<.8&&foe)w.hitPlayer(q.bite,{id:b.id,x:b.x,z:b.z})}if(u>=1){b.act='stalk';b.next=t+(angry?.35:.8)}}
 else{ // stalk
  if(!foe||home>34||d>34){const h=atan2(b.home.x-b.x,b.home.z-b.z);if(hypot(b.home.x-b.x,b.home.z-b.z)>2)go(w,b,h+((b.block||0)>.3?1.1:0),2.4,dt,3);else{b.speed=approach(b.speed,0,5,dt);if(d>30){b.act='sleep';b.hp=min(HP,b.hp+60);b.called=false;b.halved=false}}}
  else{
   if(angry&&!b.halved){b.halved=true;start(b,'roar',t,1.6)}
   else if(t>(b.next||0)&&off<.7){const r=Math.random();if(d<2.7)start(b,r<.45?'slam':'bite',t,r<.45?1.5:.75);else if(d<5&&r<.03)start(b,'slam',t,1.5);else if(d>6&&r<(angry?.05:.025))start(b,'aim',t,angry?.75:1.05)}
   if(b.act==='stalk'){const round=d<7&&t<(b.next||0)?1.25*(sin(t*.5+b.seed)>0?1:-1):0;if(d>2.3||round)go(w,b,face+round+((b.block||0)>.3?1.1:0),d>9?5.4:round?1.7:3.4,dt,3.6);else{b.yaw=turn(b.yaw,face,dt*4);b.speed=approach(b.speed,0,5,dt)}}
  }
 }
 if(b.act!=='roar')b.cry=0
 b.rear=-(rear*.92);b.wary=b.act!=='sleep'
}
export function slayHrim(w){
 const s=w.s;s.hrim='slain';s.hrimAt=gameHours(s);w.record('Hrim, the white bear of the heights, is dead. Frosthold can sleep.')
 for(const id of ['nils','sigrid','torvald','astrid']){const a=s.actors.find(a=>a.id===id);if(a){remember(a,'You killed Hrim.');a.trust=min(5,a.trust+3)}}
 w.say('Hrim has fallen. Bring word to Nils, and a tooth to Torvald.',4);w.event('slain','hrim')
}
// A boulder den with a black mouth and what is left of the goats.
export function lairModel(m){
 const y=LAIR.y,r=rng(61),c=v(LAIR.x,y,LAIR.z)
 for(let i=0;i<13;i++){const a=PI*.62+i*(TAU-PI*.76)/12+.38,R=3.1+.5*r(),s=1.15+.75*r();m.oval(v(c.x+sin(a+PI*.0)*R,y+s*.35,c.z-cos(a)*-R*.8-1.2),s,s*1.05,s*.9,tint(0x6d6c78,.8+.4*r()),8,6,M.rock)}
 m.oval(v(c.x,y+2.35,c.z-1.6),3.2,1.35,2.6,0x74737f,10,7,M.rock);m.oval(v(c.x-1.1,y+3.1,c.z-2.1),1.7,1,1.5,0x807f8a,9,6,M.rock)
 for(const s of [-1,1])m.oval(v(c.x+s*1.95,y+.9,c.z+.35),.85,1.5,.95,tint(0x686773,.95+.1*s),8,6,M.rock)
 m.face(v(c.x-1.4,y-.1,c.z+.05),v(c.x+1.4,y-.1,c.z+.05),v(c.x+1.2,y+1.9,c.z+.05),v(c.x-1.2,y+1.9,c.z+.05),0x0c0b10,M.black,v(0,0,1))
 const bone=0xe6dfcc;for(let i=0;i<22;i++){const a=r()*TAU,q=1.4+3.6*r(),p=v(c.x+sin(a)*q,y+.06,c.z+2.4+abs(cos(a))*q*.7),b=r()*TAU,L=.12+.22*r();m.rod(add(p,v(sin(b)*L,0,cos(b)*L)),add(p,v(-sin(b)*L,.02,-cos(b)*L)),.026,.02,bone,5,M.cloth);m.oval(add(p,v(sin(b)*L,0,cos(b)*L)),.04,.035,.04,bone,5,4,M.cloth)}
 for(const [x,z,a] of [[1.7,3.1,.4],[-1.4,4.2,2],[2.6,5,-1]])m.local(at(v(c.x+x,y+.1,c.z+z),a),()=>{m.oval(v(),.1,.09,.13,bone,7,5,M.cloth);m.oval(v(0,-.03,.15),.055,.045,.09,bone,6,4,M.cloth);for(const s of [-1,1]){m.line([v(s*.05,.07,-.02),v(s*.12,.2,-.1),v(s*.16,.2,-.24),v(s*.17,.1,-.31)],[.028,.024,.016,.005],0x5a5046,M.wood,5);m.oval(v(s*.05,.015,.1),.022,.022,.014,0x17141a,5,4,M.black)}})
}
