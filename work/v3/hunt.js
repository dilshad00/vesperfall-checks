import {v,sin,cos,dist,planar,turn,hypot,min,max,lerp,clamp,angleDiff,abs,approach,Quaternion,UP,PI} from './core'
import {gameHours} from './decay'
import {hour} from './days'
import {make,hurtBeast,heartOf} from './fauna'
import {species} from './critters'
import {loose,lob,speedOf} from './bow'
import {spawn,lose} from './things'
import {remember} from './citizens'
import {BOW} from './equipment'
// The hunter's day. Garrick looks for game, creeps up to it, shoots, opens what
// he has killed, carries it on his shoulders to Goldleaf Lane and sells it to
// Hollis, who cuts it up on his table. s.larder counts what the butcher has.
const GAME=['deer','stag','boar','hare','rabbit','goat','elk'],TABLE={x:-84.36,z:21.4},SELL={x:-83.3,z:21.4}
export const larder=s=>s.larder??={meat:6,hides:0,sold:0}
const q0=new Quaternion()
const end=(w,a,rest)=>{if(a.prey?.body){a.prey.body.carried=null;a.prey.body.sleep=false}a.prey=null;a.wield=null;a.draw=0;a.raised=0;a.sneak=0;w.s.huntAt=gameHours(w.s)+rest}
export function hunting(w,a,dt,motion){
 const s=w.s,t=s.time,h=hour(s);if(s.zone||w.silent&&!w.wild||a.hp<89||a.needs||a.lost)return false
 let q=a.prey;if(q&&!q.live)q=null
 if(!q){if(h<6.6||h>16||(s.huntAt||0)>gameHours(s)||w.air?.storm>.7||w.p.away)return false;q=a.prey={live:true,step:'seek',at:t,shots:0};Object.defineProperty(a,'prey',{value:q,writable:true,enumerable:false,configurable:true})}
 a.wield=BOW;a.look=null;const b=q.beast,next=x=>{q.step=x;q.at=t},age=t-q.at
 a.sneak=approach(a.sneak||0,q.step==='stalk'&&q.close||q.step==='aim'?1:0,5,dt);a.raised=approach(a.raised||0,q.step==='aim'?1:0,8,dt)
 if(age>150||q.body?.gone||q.beast&&b.hp>0&&!w.beasts.includes(b)){end(w,a,1);return false}
 if(q.step==='seek'){
  const seen=(w.beasts||[]).filter(b=>b.hp>0&&!b.undead&&!b.home?.pen&&GAME.includes(b.kind)&&dist(a,b)<62&&dist(a,b)>7&&dist(b,w.p)>4&&abs(b.y-a.y)<9).sort((x,y)=>dist(a,x)-dist(a,y))[0]
  if(seen){q.beast=seen;next('stalk');return true}
  a.task='Reading tracks in the mud';a.action='idle';a.look=v(a.x+sin(a.yaw),a.y+.3,a.z+cos(a.yaw))
  // Nothing about: after a while something steps out between the trees, far from the traveller.
  if(age>7){for(let i=0;i<14;i++){const e=a.seed+i*2.4+t,R=20+i%4*3,x=a.x+sin(e)*R,z=a.z+cos(e)*R;if(hypot(x-w.p.x,z-w.p.z)<17||!w.space.free(x,z,.6)||w.land.wet(x,z)||w.land.deck(x,z)!=null||abs(w.land.floor(x,z)-a.y)>6)continue;const k=['deer','deer','hare','boar','stag'][Math.random()*5|0],o=make(w,k,x,z,'game'+(s.gameCount=(s.gameCount||0)+1),Math.random,{x,z,r:7});w.beasts.push(o);q.beast=o;next('stalk');return true}next('seek')}
  return true
 }
 if(q.step==='stalk'){
  const d=dist(a,b);q.close=d<24;if(b.hp<=0){next('fetch');return true}
  const clear=d<15&&w.space.line(v(a.x,a.y+1.45,a.z),v(b.x,b.y+(species[b.kind].h||.3)*.6,b.z),.05,null,true)
  if(clear){next('aim');w.fx('bowdraw',a,0);a.route=[];return true}
  motion(w,a,dt,b,'Stalking a '+species[b.kind].name.toLowerCase(),6,d>24?2.3:1.05);if(q.close&&d<6.5)b.fear=t+2;return true
 }
 if(q.step==='aim'){
  if(b.hp<=0){next('fetch');return true}
  const top=v(b.x+sin(b.yaw)*b.speed*.25,b.y+(species[b.kind].h||.3)*.72,b.z+cos(b.yaw)*b.speed*.25),from=v(a.x+sin(a.yaw)*.6,a.y+1.42,a.z+cos(a.yaw)*.6),V=lob(from,top,speedOf(.92)),u=V.clone().normalize()
  a.action='idle';a.task='Drawing the bow';a.yaw=turn(a.yaw,planar(a,b),dt*5);a.aim=-Math.asin(u.y);a.draw=clamp((age-.45)/1.05)
  if(age>1.75&&abs(angleDiff(a.yaw,planar(a,b)))<.12){V.x+=(Math.random()-.5)*.9;V.y+=(Math.random()-.5)*.7;V.z+=(Math.random()-.5)*.9;loose(w,from,V,a.id,.92);a.draw=0;q.shots++;next('watch')}
  return true
 }
 if(q.step==='watch'){a.action='idle';a.task='Listening';if(age>1.3){if(b.hp<=0)next('fetch');else if(q.shots>3){end(w,a,1.5);return false}else next('stalk')}return true}
 if(q.step==='fetch'){
  q.body??=[...w.loose.bodies].reverse().find(o=>o.beastId===b.id);if(!q.body){end(w,a,1);return false}
  const c=q.body.c;if(!motion(w,a,dt,v(c.x,0,c.z),'Going to the '+species[b.kind].name.toLowerCase(),.85,1.7)){if(a.stuck>1.4)end(w,a,1);return true}
  a.yaw=turn(a.yaw,planar(a,c),dt*6);next('open');return true
 }
 if(q.step==='open'){a.wield=null;a.action='skin';a.task='Opening the '+species[b.kind].name.toLowerCase();a.look=null;if(age>7){q.body.cuts=1;next('carry');remember(a,'A clean shot. '+species[b.kind].name+'.')}return true}
 if(q.step==='carry'){
  a.wield=null;q.body.carried=a.id;const got=motion(w,a,dt,v(SELL.x,0,SELL.z),'Carrying a '+species[b.kind].name.toLowerCase()+' to the butcher',.3,1.18,'yoke')
  shoulder(w,a,q.body)
  if(got||a.stuck>2.4&&dist(a,SELL)<3){const o=q.body;o.carried=null;o.c.set(TABLE.x,w.land.floor(TABLE.x,TABLE.z)+.92+o.spec.size[0]*.5,TABLE.z);o.q.setFromAxisAngle(UP,.1).multiply(new Quaternion().setFromAxisAngle(v(0,0,1),PI*.46));o.vx=o.vy=o.vz=o.wx=o.wy=o.wz=0;w.loose.place(o);o.sleep=true;o.forSale=true;w.fx('thump',o.c,0)
   const L=larder(s);L.block=(L.block||0)+1;const price=8+Math.round(o.spec.meat*4);a.coins=(a.coins||0)+price;y0(w,price);remember(a,'Hollis paid me '+price+' coins for a '+species[b.kind].name.toLowerCase()+'.');const y=w.folk.find(f=>f.id==='hollis'&&f.hp>0);if(y){y.chat={with:a.id,until:t+4};a.chat={with:y.id,until:t+4};remember(y,'Garrick brought me a '+species[b.kind].name.toLowerCase()+'.');if(!w.silent&&dist(w.p,a)<11)w.say('Hollis: “That is a fine one. '+price+' coins, and not one more.”',3.4)}
   q.body=null;end(w,a,2.6)}
  return true
 }
 return false
}
// Across both shoulders, the legs hanging down in front.
const y0=(w,n)=>{const h=w.s.actors.find(a=>a.id==='hollis');if(h)h.coins=max(0,(h.coins||0)-n*.4)}
function shoulder(w,a,o){
 const y=a.y+1.5+o.spec.size[1]*.28,c=v(a.x-sin(a.yaw)*.1,y,a.z-cos(a.yaw)*.1),mid=heartOf(o.spec.carcass).clone().applyQuaternion(o.q);c.x-=mid.x;c.z-=mid.z;if(o.c.distanceTo(c)>.4)o.c.lerp(c,.22);else o.c.copy(c)
 o.q.slerp(q0.setFromAxisAngle(UP,a.yaw+PI/2),.25);o.vx=o.vy=o.vz=o.wx=o.wy=o.wz=0;w.loose.unwall(o);o.sleep=true;o.still=9;o.moved=true;o.hung=false;w.loose.place(o)
}
// The butcher: what lies on the table is cut up, piece by piece.
export function butchering(w,a,dt,motion){
 const s=w.s;if(s.zone||hour(s)<7||hour(s)>18.5||w.silent&&!w.wild)return false
 const o=w.loose?.bodies.find(o=>o.forSale&&!o.gone&&!o.carried&&hypot(o.c.x-TABLE.x,o.c.z-TABLE.z)<1);if(!o){a.cutting=0;return false}
 if(!motion(w,a,dt,v(-85,0,21.4),'Coming to the table',.16,1.4))return true
 a.yaw=turn(a.yaw,PI/2,dt*4);a.cutting=(a.cutting||0)+dt;a.action=a.cutting<9?'flay':'cleave';a.task=(a.cutting<9?'Skinning':'Cutting up')+' a '+(o.spec.title||'carcass').toLowerCase()
 if(a.cutting>9&&!(o.cuts>1)){o.cuts=2;larder(s).hides++}
 if(a.cutting>24){a.cutting=0;larder(s).meat+=max(1,o.spec.meat*3);lose(w,o);w.fx('squelch',a,0);w.event('butchered',o.spec.carcass)}
 return true
}
