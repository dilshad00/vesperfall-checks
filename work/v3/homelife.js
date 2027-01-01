import {v,at,xf,mul,sin,cos,abs,min,max,hypot,clamp,lerp,floor,dist,planar,turn,smooth,rng,tint,atan2,PI,TAU,Matrix4} from './core'
import {Mesh,MAT as M} from './mesh'
import {rooms} from './rooms'
import {hour} from './days'
import {isChild,sizeOf} from './kin'
import {goUp,comeDown} from './upstairs'
// Life behind the front door. Everybody has a house of their own to go to. The
// furniture that really stands there decides what can be done in it: a bed is
// for sleeping, a chair for sitting, a table for eating at, the hearth for warm
// hands, a shelf for a book. Whoever has no bed gets a straw mattress.
export const homeOf=(w,a,beds)=>{const id=beds(a);return id&&w.town.rooms.find(o=>o.id===id&&!o.fallen)||null}
export const inside=(o,x,z,m=0)=>abs(x-o.mid.x)<o.hx+m&&abs(z-o.mid.z)<o.hz+m
// ------------------------------------------------------------- what a room offers
export function placesOf(w,o){
 const key=(w.town.revision||0)+'/'+(w.loose?.bodies.length||0),old=(w.places??=new Map()).get(o.id);if(old&&(old.key===key||w.s.time<old.next))return old
 const list=[],tables=[],high=b=>b.c.y>o.floor+3,bodies=(w.loose?.bodies||[]).filter(b=>b.room===o.id&&!b.moved&&!b.gone&&b.sleep&&(!high(b)||b.spec.name==='bed')),up=v(),put=(kind,p,yaw,more={})=>list.push({kind,x:p.x,z:p.z,y:p.y,yaw,id:o.id+list.length,...more})
 for(const b of bodies)if(b.spec.name==='table'&&b.spec.size[1]>.55||b.spec.name==='board'||b.spec.name==='feast'||b.spec.name==='desk'||b.spec.name==='worktop')tables.push(b.c)
 const table=(p,far=1.6)=>tables.filter(t=>hypot(t.x-p.x,t.z-p.z)<far).sort((a,b)=>hypot(a.x-p.x,a.z-p.z)-hypot(b.x-p.x,b.z-p.z))[0]
 for(const b of bodies){
  const m=mul(w.loose.matrix(b),b.spec.offset),n=b.spec.name,p0=xf(m,v()),way=d=>{const q=xf(m,d);return atan2(q.x-p0.x,q.z-p0.z)}
  if(n==='bed'){const wide=b.spec.size[0]>1.28,side=way(v(1,0,0));for(const s of wide?[-.31,.31]:[0])put('bed',xf(m,v(s,.64,-.02)),way(v(0,0,1)),{edge:xf(m,v((s||1)>0?b.spec.size[0]/2+.38:-b.spec.size[0]/2-.38,0,.3)),wide,side,up:high(b)})}
  else if(n==='chair'||n==='stool'||n==='seat'||n==='stall'||n==='armchair'){const back=n!=='stool',t=table(p0,n==='stall'||n==='seat'?3.2:1.6),q=xf(m,v(0,0,back?.02:-.06));put('seat',q,back&&n!=='chair'?way(v(0,0,1)):t?atan2(t.x-q.x,t.z-q.z):n==='chair'?way(v(0,0,1)):atan2(o.mid.x-q.x,o.mid.z-q.z),{table:!!t,body:b})}
  else if(n==='table'&&b.spec.size[1]<.55||n==='form'){const t=table(p0,n==='form'?1.9:1.5);for(const s of [-1,1]){const q=xf(m,v(0,0,s*b.spec.size[2]*.27));put('seat',q,t?n==='form'?way(v(cos(way(v(1,0,0))-atan2(t.x-p0.x,t.z-p0.z))>0?1:-1,0,0)):atan2(t.x-p0.x,t.z-p0.z):way(v(1,0,0)),{table:!!t,body:b})}}
  else if(n==='shelf'||n==='bookcase'){const q=xf(m,v(0,0,.72));put('shelf',q,way(v(0,0,-1)))}
 }
 if(rooms[o.type].hearth||['tavern','quay','cottage','lodge'].includes(o.type)){const f=o.front;for(const s of [-.5,.45]){const q=v(o.fire.x+f.x*1.05+f.z*s,o.floor,o.fire.z+f.z*1.05-f.x*s);put('fire',q,atan2(o.fire.x-q.x,o.fire.z-q.z))}}
 // Open floor: for standing, for play, and for mattresses.
 const swap=o.hx<o.hz,free=[];for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const x=o.mid.x+i*o.hx*.27,z=o.mid.z+j*o.hz*.27;if(w.space.free(x,z,.3)&&!nearDoor(o,x,z))free.push(v(x,o.floor,z))}
 for(const q of free)put('floor',q,atan2(o.mid.x-q.x,o.mid.z-q.z))
 const mats=[];for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)for(const t of [0,1]){const x=o.mid.x+i*(o.hx-.6)/6,z=o.mid.z+j*(o.hz-.6)/6,dx=t?1:0,dz=t?0:1;if(![-.8,-.3,.3,.8].every(k=>w.space.free(x+dx*k,z+dz*k,.4)&&inside(o,x+dx*k,z+dz*k,-.35))||nearDoor(o,x,z,1.25))continue;const edge=min(o.hx-abs(x-o.mid.x),o.hz-abs(z-o.mid.z));mats.push([edge,x,z,t])}
 mats.sort((a,b)=>a[0]-b[0]);const laid=[];for(const [,x,z,t] of mats){if(laid.length>=(o.hx*o.hz>90?16:6))break;if(laid.some(q=>t===q.t?abs(x-q.x)<(t?2.05:.92)&&abs(z-q.z)<(t?.92:2.05):abs(x-q.x)<1.5&&abs(z-q.z)<1.5))continue;laid.push({x,z,t});put('mat',v(x,o.floor+.16,z),t?PI/2:0,{edge:v(x+(t?0:.62),o.floor,z+(t?.62:0))})}
 // One gets in from the side that faces the middle of the room.
 for(const p of list)if(p.edge&&!p.up){const dx=cos(p.yaw),dz=-sin(p.yaw);let best=null,least=1e9;for(const r of [.62,.8,1,1.2,1.45,1.7])for(const s of [1,-1])for(const k of [0,.5,-.5,1,-1]){const e=v(p.x+dx*r*s+sin(p.yaw)*k,p.y,p.z+dz*r*s+cos(p.yaw)*k),d=hypot(e.x-o.mid.x,e.z-o.mid.z)+.8*r+.3*abs(k);if(d<least&&inside(o,e.x,e.z,-.2)&&w.space.free(e.x,e.z,.27)){least=d;best=e}}if(best)p.edge=best}
 const q={key,list,next:w.s.time+6};w.places.set(o.id,q);return q
}
function nearDoor(o,x,z,r=.95){const d=o.front.x?o.hx:o.hz,ax=o.mid.x+o.front.x*d,az=o.mid.z+o.front.z*d;return hypot(x-ax,z-az)<r}
// Each household shares out its beds, the grown-ups first. The same every night.
export function bedFor(w,a,o,beds){
 const all=placesOf(w,o).list,places=[...all.filter(p=>p.kind==='bed'),...all.filter(p=>p.kind==='mat')],who=w.s.actors.filter(b=>b.hp>0&&!b.buried&&!b.undead&&beds(b)===o.id&&!(b.born!=null&&b.bedOf&&sizeOf(w.s,b)<=.5)).sort((x,y)=>isChild(w.s,x)-isChild(w.s,y))
 return places[who.indexOf(a)]||null
}
const taken=(w,a,id)=>w.folk.some(b=>b!==a&&b.hp>0&&(b.indoors?.spot===id||b.abed===id))
// ------------------------------------------------------------- going to bed
// A bed is entered from its side: sit down, swing the legs in, lie back.
export function goToBed(w,a,dt,walk,o,beds){
 const p=bedFor(w,a,o,beds);if(!p)return false
 if(a.abed){a.action='slumber';a.task='Asleep';a.lie=p;a.x=p.x;a.z=p.z;a.speed=0;a.walked=false;return true}
 const e=p.edge||p;if(a.indoors?.seated){stand(a);return true}
 if(p.up){if(!goUp(w,a,dt,walk,o,e)&&a.abedAt==null)return true}else if(a.up){comeDown(w,a,dt,o);return true}else
 if(!walk(w,a,dt,v(e.x,0,e.z),'Going home to sleep',.34,1.42)){if(a.stuck>.5&&inside(o,a.x,a.z)&&dist(a,e)<1.6)a.abedAt??=w.s.time;else return true}
 a.abedAt??=w.s.time;a.yaw=turn(a.yaw,planar(a,p)+PI,dt*6);a.action='rest';a.task='Going to bed'
 if(w.s.time-a.abedAt>1.6){a.abed=p.id;a.lie=p;a.abedAt=null;a.indoors=null;a.route=[]}
 return true
}
export function getUp(w,a){
 const p=a.lie;a.abed=null;a.abedAt=null;a.lie=null;a.action='idle';a.actionLocked=false;a.route=[]
 if(p?.up){const e=p.edge;a.x=e.x;a.z=e.z;a.up={f:1,phase:'floor'};return}
 if(p){const e=p.edge||p;if(w.space.free(e.x,e.z,.24)){a.x=e.x;a.z=e.z}else{const q=placesOf(w,w.town.rooms.find(o=>inside(o,p.x,p.z))||{id:'-',mid:p,hx:1,hz:1,front:v(0,0,1),fire:p,type:'barn',floor:0}).list.find(q=>q.kind==='floor');if(q){a.x=q.x;a.z=q.z}}}a.y=w.land.floor(a.x,a.z)
}
const stand=a=>{if(a.indoors)a.indoors.seated=false;if(a.back){a.x=a.back.x;a.z=a.back.z;a.back=null}}
export const leaveSeat=a=>{stand(a);a.indoors=null}
// ------------------------------------------------------------- an evening at home
const words={study:['Reading by the light','Reading an old letter','Reading aloud'],rest:['Resting the legs','Watching the fire','Thinking about tomorrow'],eat:['Eating supper','Eating bread and soup'],warm:['Warming up'],sweep:['Sweeping the floor'],mend:['Darning a sock','Mending a shirt'],carve:['Carving a spoon'],read:['Looking for a book'],toast:['Drinking something warm'],play:['Playing on the floor','Building a tower of bread crusts'],tag:['Racing round the table'],talk:['Talking over the day']}
export function atHome(w,a,dt,walk,o){
 const s=w.s,t=s.time,child=isChild(s,a),list=placesOf(w,o).list
 let q=a.indoors;if(q&&q.home!==o.id){leaveSeat(a);q=null}
 if(!q||t>q.until){
  if(q?.seated){stand(a);a.indoors=null;return true}
  const seats=list.filter(p=>p.kind==='seat'&&!taken(w,a,p.id)),of=k=>list.filter(p=>p.kind===k&&!taken(w,a,p.id)),others=w.folk.filter(b=>b!==a&&b.hp>0&&b.indoors?.home===o.id&&!b.abed),any=l=>l[(Math.random()*l.length)|0],h=hour(s),r=Math.random(),acts=[]
  const add=(n,act,spot,more)=>{if(spot)acts.push([n,{act,spot,...more}])}
  const table=seats.filter(p=>p.table)
  add(h>17.5&&h<20.5||h>11.4&&h<13.6?3:1.2,'eat',any(table));add(1.6,child?'rest':'study',any(seats));add(1.2,'rest',any(seats));add(.8,'warm',any(of('fire')));add(child?0:.6,'sweep',any(of('floor')));add(child?0:.5,'mend',any(of('floor')));add(child?0:.4,'carve',any(of('floor')));add(.5,'read',any(of('shelf')));add(child?.2:.6,'toast',any(of('floor')))
  if(child){add(5,'play',any(of('floor')));if(others.some(b=>isChild(s,b)))add(3,'tag',any(of('floor')))}
  if(others.length)add(1.8,'talk',any(seats.length?seats:of('floor')))
  let sum=acts.reduce((n,e)=>n+e[0],0)*r,pick=acts[0]?.[1];for(const [n,e] of acts){sum-=n;if(sum<=0){pick=e;break}}
  if(!pick)return false
  const l=words[pick.act];a.indoors=q={home:o.id,act:pick.act,spot:pick.spot.id,p:pick.spot,until:t+16+24*Math.random(),task:l[(Math.random()*l.length)|0],seated:false};a.route=[]
 }
 const p=q.p
 if(p.body&&(p.body.gone||p.body.moved)){leaveSeat(a);return true}
 if(q.act==='tag'){
  if(q.hop&&dist(a,q.hop)<.5||!q.hop||t>q.turn){const l=list.filter(e=>e.kind==='floor'&&dist(e,a)>.8);q.hop=l[(Math.random()*l.length)|0]||p;q.turn=t+2.2}
  walk(w,a,dt,v(q.hop.x,0,q.hop.z),q.task,.4,2.3);return true
 }
 if(!q.seated){
  const sit=p.kind==='seat',near=sit?.72:.24
  if(!walk(w,a,dt,v(p.x,0,p.z),inside(o,a.x,a.z)?q.task:'Going home',near,1.3)){if(a.stuck>.55||inside(o,a.x,a.z)&&t>q.until-6){q.until=0;a.stuck=0}return true}
  if(sit){a.back={x:a.x,z:a.z};q.seated=true;q.from={x:a.x,z:a.z,at:t}}else{q.seated=true;q.from=null}
 }
 // Sitting down is a short glide between table and bench.
 if(q.from){const f=smooth(0,.55,t-q.from.at);a.x=lerp(q.from.x,p.x,f);a.z=lerp(q.from.z,p.z,f)}
 let yaw=p.yaw;const seat=p.kind==='seat';a.task=q.task;a.speed=0;a.walked=false
 if(q.act==='talk'){const b=w.folk.filter(b=>b!==a&&b.hp>0&&b.indoors?.home===o.id).sort((x,y)=>dist(x,a)-dist(y,a))[0];if(b){a.look=v(b.x,b.y+1.35,b.z);if(!seat)yaw=planar(a,b);if((q.said||0)<t){q.said=t+5+6*Math.random();a.chat={with:b.id,until:t+3};if(!w.silent&&dist(w.p,a)<5.5&&(w.until||0)<t)w.say(a.name+': '+gossip[(Math.random()*gossip.length)|0],3)}}}
 a.yaw=turn(a.yaw,yaw,dt*6)
 a.action={eat:'eat',study:'study',rest:'rest',warm:'warm',sweep:'sweep',mend:'sew',carve:'whittle',read:'read',toast:'toast',play:'kneel',talk:seat?'rest':'idle'}[q.act]
 if(q.act==='eat'){a.start=t-((t+a.seed)%2.42);a.duration=2.42}
 return true
}
const gossip=['“The door sticks again.”','“You should have seen the sky this morning.”','“Pass the bread, will you?”','“My knees say rain.”','“I heard something in the wood last night.”','“Tomorrow I will sleep in. You will see.”','“Who left mud on the floor?”','“It smells good in here.”']
// ------------------------------------------------------------- what is seen
let quilt,straw
const quilts=[0x8a4a34,0x4a6a5c,0x5a5f8a,0x9a7a3a,0x7a3f54,0x4f6a7a]
const quiltMesh=c=>(quilt??=new Map()).get(c)||(()=>{const m=new Mesh(),n=9;for(let j=0;j<=10;j++)for(let i=0;i<=n;i++){const x=(i/n-.5)*.94,z=-.42+j*.142,e=1-(2*abs(i/n-.5))**3,h=.09+.24*e*(j<1?.75:j>8?.86:1)-(1-e)*.16+.012*sin(i*2.1+j*1.7),k=((i>>1)+(j>>1))%2?1:.82;m.vertex(v(x,h,z),v(x*1.6,.8,0).normalize(),tint(j<2?0xe6dcc4:c,j<2?1:k),M.cloth);if(i&&j){const a=m.count-1;m.i.push(a-n-2,a-1,a-n-1,a-n-1,a-1,a)}}quilt.set(c,m.pack());return m})()
const strawMesh=()=>straw??=(()=>{const m=new Mesh(),r=rng(17);m.box(v(0,.07,0),.78,.13,1.86,0xb79a5c,M.cloth);m.box(v(0,.15,-.7),.52,.1,.32,0xd9cfb4,M.cloth);for(let i=0;i<40;i++){const x=(r()-.5)*.9,z=(r()-.5)*2;m.rod(v(x,.02,z),v(x+.12*(r()-.5),.05,z+.16*(r()-.5)),.006,.004,0xd8b868,3,M.wood)}return m.pack()})()
// Lying down: the whole standing body, laid on its back or on its side.
const LAID=new Matrix4().makeRotationX(-PI/2)
export function laid(a){const p=a.lie;if(p.tilt){const k=1-p.tilt;return mul(at(v(p.x,p.y+.12*k,p.z),p.yaw),mul(at(v(0,0,.9*(a.size||1)*k)),at(v(),0,-PI/2*k)))}const k=a.size||1,side=[0,.3,-.3,.15][(a.seed||0)%4];return mul(at(v(p.x,p.y+.12+.05*abs(side),p.z),p.yaw),mul(at(v(0,0,.9*k)),mul(LAID,at(v(),side))))}
export function drawBedding(w,r){
 if(w.s.zone)return
 const eye=r.cam.position
 for(const o of w.town.rooms){if(o.fallen||o.shown!==r.frame&&r.open!==o)continue;const q=w.places?.get(o.id);if(!q)continue;for(const p of q.list)if(p.kind==='mat'&&q.mats>p.n)r.draw(strawMesh(),at(v(p.x,o.floor,p.z),p.yaw),v(p.x,o.floor,p.z),1.3,.44)}
 for(const a of w.folk)if(a.abed&&a.abed!=='sky'&&a.lie&&hypot(a.x-eye.x,a.z-eye.z)<30){const p=a.lie;r.draw(quiltMesh(quilts[(a.seed||0)%6]),at(v(p.x,p.y+.02+.006*sin(w.s.time*1.4+a.seed),p.z),p.yaw,0,0,v(p.wide?.8:1,1,a.size||1)),v(p.x,p.y,p.z),1.2,.44)}
}
// Rooms remember how many mattresses are in use.
export function countMats(w,beds){for(const o of w.town.rooms){const q=w.places?.get(o.id);if(!q||q.mats!=null&&w.number%600)continue;let n=0;for(const p of q.list)if(p.kind==='mat')p.n=n++;const real=q.list.filter(p=>p.kind==='bed').length;q.mats=max(0,w.s.actors.filter(b=>b.hp>0&&!b.buried&&!b.undead&&beds(b)===o.id).length-real)}}
