import {v,min,max,abs,hypot,floor,clamp,turn,planar,dist,sin,cos,PI} from './core'
import {gameHours} from './decay'
import {hour} from './days'
import {person,isChild} from './kin'
import {trail,onEastRoad,rack} from './layout'
import {wayAt,LANE,laneX} from './places'
import {C,N,SPAN} from './dirt'
import {putBack,lose} from './things'
import {roofed} from './impact'
// The people keep their ways clear. A trunk that lies across the road is cut up
// and carried off, a raft is taken apart when the water has gone, and what a flood
// has left on the street is picked up. A hole is filled only where it is really in
// the way: deep, and on a road or before a door. The earth for it is fetched from
// far off. Everywhere else a hole stays a hole, until grass has grown over it.
const DAY=[6.4,19.2],NEAR=62,WAIT={log:1.5,raft:.7,litter:1.2,hole:4,blood:2.5},DEEP=.32
const skip=new Set(['king','lady','captive','guard','soldier','merchant','bandit','wolf','wraith','magistra','healer'])
const fit={log:new Set(['forester','woodman','sawyer','joiner','settler','docker','smith']),raft:new Set(['forester','woodman','fisher','docker','mason']),hole:new Set(['farmer','mason','settler','miller','goodwife','docker','woodman']),litter:new Set(),blood:new Set(['goodwife','settler','innkeeper','miller'])}
// Where people walk and ride, with m metres to spare.
export function onWay(x,z,m=0){
 if(z>-97&&z<119&&abs(x-trail(z))<(abs(z)<20?1.9:1.45)+m)return true
 if(onEastRoad(x,z)<1.4+m)return true
 if(z>LANE.z0&&z<LANE.z1&&abs(x-laneX(z))<2.3+m)return true
 if(x>122&&x<164&&abs(z-4)<2.3+m)return true
 return wayAt(x,z).d<1.2+m
}
const atDoor=(w,x,z)=>(w.doors||[]).some(d=>!d.room.fallen&&hypot(d.c.x-x,d.c.z-z)<1.5)
const blocked=(w,x,z)=>onWay(x,z)||atDoor(w,x,z)
const logInWay=(w,b)=>{for(let k=-4;k<=4;k++)if(onWay(b.c.x+b.axis.x*b.len*k/8,b.c.z+b.axis.z*b.len*k/8,.1))return true;return false}
const litter=(w,b)=>b.sleep&&b.moved&&!b.hung&&!b.fire&&b!==w.hold?.b&&!b.claimed&&b.spec.carcass==null&&(b.spec.scrap?b.spec.mass>.25&&!(b.from&&w.s.ruins?.['0'+b.from]?.lost?.length):b.id[0]!=='x'&&!b.room)&&(blocked(w,b.c.x,b.c.z)||wreck(w,b))
// What an explosion or a fall has strewn about near houses is cleared too, once it has lain for a while.
const wreck=(w,b)=>!!b.spec.scrap&&b.broke!=null&&w.s.time-b.broke>75&&!b.claimed&&(w.town.rooms.some(o=>hypot(o.mid.x-b.c.x,o.mid.z-b.c.z)<(o.radius||4)+15)||(w.s.villages||[]).some(q=>hypot(q.x-b.c.x,q.z-b.c.z)<30))
const stranded=w=>{const D=w.s.deluge,r=D?.raft;return r&&r.built>=1&&D.stage<1&&(w.flood?.depth?.(r.x,r.z)||0)<.12?r:null}
// How much of a patch of ground is dug away or heaped up so far that it is in the way.
function wound(w,c){
 let n=0,x=0,z=0,worst=0;for(let j=0;j<N;j+=2)for(let i=0;i<N;i+=2){const d=c.loose[j*N+i]-c.cut[j*N+i];if(abs(d)<DEEP)continue;const X=(c.i*N+i)*C,Z=(c.j*N+j)*C;if(!blocked(w,X,Z))continue;n++;x+=X;z+=Z;worst=max(worst,abs(d))}
 return n*4*C*C>.35?{x:x/n,z:z/n,worst}:null
}
const find=(w,q)=>q.kind==='log'?w.timber.bodies.find(b=>b.id===q.log):null
// ---- what is in the way
function look(w){
 const s=w.s,all=s.chores??={},now=gameHours(s),p=w.p,seen=new Set(),note=(key,q)=>{seen.add(key);const o=all[key];
  // Work that has begun stays the same work. Whoever is still digging puts it off.
  if(o&&o.trips)return;if(o&&o.rev===q.rev){Object.assign(o,{x:q.x,z:q.z});return}all[key]={...q,at:now}}
 for(const b of w.timber.bodies)if(!b.tree&&b.sleep&&b!==w.timber.held&&!b.mark&&logInWay(w,b))note('log'+b.id,{kind:'log',log:b.id,x:b.c.x,z:b.c.z,slow:b.owner==='forester'?3:0})
 const r=stranded(w);if(r)note('raft',{kind:'raft',x:r.x,z:r.z})
 const heaps=new Map();for(const b of w.loose?.bodies||[])if(litter(w,b)){const k=floor(b.c.x/4)+','+floor(b.c.z/4);if(!heaps.has(k))heaps.set(k,b.c)}
 for(const [k,c] of heaps)note('litter'+k,{kind:'litter',x:c.x,z:c.z})
 for(const c of w.land.dirt.chunks.values()){const X=(c.i+.5)*SPAN,Z=(c.j+.5)*SPAN;if(c.calm===c.rev&&c.woundless||!onWay(X,Z,3.2)&&!(w.doors||[]).some(d=>hypot(d.c.x-X,d.c.z-Z)<4.5))continue;const q=wound(w,c);c.calm=c.rev;c.woundless=!q;if(q)note('hole'+c.i+','+c.j,{kind:'hole',x:q.x,z:q.z,rev:round1(q.worst)})}
 // Blood is no longer walked past. Whoever sees it fetches a cloth and a pail.
 const spots=new Map();for(const b of s.stains||[])if(b.zone===0&&b.surface==null&&s.time-b.born>5&&b.r>.055){const k=floor(b.x/2)+','+floor(b.z/2);if(!spots.has(k)&&!hindered(w,b))spots.set(k,b)}
 for(const [k,b] of spots){note('blood'+k,{kind:'blood',x:b.x,z:b.z});const q=all['blood'+k];if(!q.seen)q.seen=w.folk.some(a=>able(w,a,q)&&dist(a,b)<11&&w.space.line(v(a.x,a.y+1.5,a.z),v(b.x,w.land.floor(b.x,b.z)+.12,b.z),.02,null,true))}
 for(const k in all)if(!seen.has(k)&&!w.folk.some(a=>a.chore===k))delete all[k]
}
// Not while it still runs, while the dead lie in it, or while rain does the work.
const hindered=(w,b)=>(w.air?.rain||0)>.3&&!roofed(w,b)||w.s.actors.some(a=>a.fall&&!a.buried&&!a.fall.under&&!a.wrapped&&(a.zone||0)===0&&hypot(a.x-b.x,a.z-b.z)<2.6)||w.springs?.some(q=>q.a&&hypot(q.a.x-b.x,q.a.z-b.z)<3)
const round1=x=>Math.round(x*5)
const ripe=(w,q)=>q.kind==='blood'&&q.seen&&!(q.tries>1)||gameHours(w.s)-q.at>(WAIT[q.kind]+(q.slow||0))/(w.s.cheats?.haste?6:1)
// Free hands: grown up, awake, well, and not busy with anything else.
const able=(w,a,q)=>!a.chore&&!a.mend&&!a.abed&&(!a.within||q.kind==='blood'&&a.within===houseAt(w,q))&&a.hp>60&&person(a)&&!isChild(w.s,a)&&!skip.has(a.role)&&!a.far&&!a.duty&&!a.flood&&!a.reunion&&!a.infant&&!(a.scared>w.s.time)&&!a.actionLocked&&!a.carry&&!a.dish&&a.seat<0&&!(a.perch>0)&&!a.fall&&!a.tied&&!a.tumble&&!a.undead&&(q.kind!=='blood'||!houseAt(w,q)||a.within===houseAt(w,q))
const houseAt=(w,q)=>w.town.rooms.find(o=>abs(q.x-o.mid.x)<o.hx-.1&&abs(q.z-o.mid.z)<o.hz-.1)?.id||null
export function stepUpkeep(w){
 const s=w.s;if(s.zone||w.p.away||w.silent)return
 const now=gameHours(s),h=hour(s),day=h>DAY[0]&&h<DAY[1],gap=now-(s.upkeepAt??now);s.upkeepAt=now
 if(w.number%240===0||gap>.6)look(w)
 const all=s.chores||{};for(const a of w.folk)if(a.chore&&(!all[a.chore]||!day||a.hp<48||a.duty||a.mend||a.flood))quit(w,a)
 if(s.deluge?.stage>0)return
 // Hours slept through, or work beyond the horizon: one thing after the other.
 s.upkeepWork=min(24,(s.upkeepWork||0)+(gap>.6?light(now-gap,now):day?gap:0));for(const [k,q] of Object.entries(all)){if(s.upkeepWork<.5)break;const far=hypot(q.x-w.p.x,q.z-w.p.z)>NEAR;if(!far&&gap<=.6||!ripe(w,q)||w.folk.some(a=>a.chore===k))continue;s.upkeepWork-=.5;atOnce(w,k,q)}
 if(!day||w.number%60)return
 for(const [k,q] of Object.entries(all)){
  if(!ripe(w,q)||hypot(q.x-w.p.x,q.z-w.p.z)>NEAR||w.folk.filter(a=>a.chore).length>=(w.loose?.bodies.length>220?7:4))continue
  const gang=w.folk.filter(a=>a.chore===k).length;if(gang>=(q.kind==='raft'||q.trips>5?2:1))continue
  const a=w.folk.filter(a=>able(w,a,q)&&dist(a,q)<(q.kind==='blood'?40:75)).sort((x,y)=>dist(x,q)-(fit[q.kind].has(x.role)?30:0)-dist(y,q)+(fit[q.kind].has(y.role)?30:0))[0]
  if(!a)continue;a.chore=k;a.job={kind:'chore',step:'go'};a.route=[]
  if(!q.told&&dist(a,w.p)<14){q.told=true;w.say(a.name+': '+{log:'“Who leaves a whole tree on the road? Mind your feet.”',raft:'“She carried us well. Now she is firewood.”',litter:'“Look at this mess. Hand me that board.”',hole:'“A cart will break its axle in there. I will fetch some earth.”',blood:'“Blood, where people walk. Give me that cloth.”'}[q.kind],3.6)}
 }
}
function light(a,b){let sum=0;for(let d=floor(a/24);d<=floor(b/24);d++)sum+=max(0,min(b,d*24+DAY[1])-max(a,d*24+DAY[0]));return sum}
function quit(w,a){if(a.carry&&a.job?.kind==='chore'){w.timber.spawnLoad(v(a.x+sin(a.yaw)*.5,a.y+.7,a.z+cos(a.yaw)*.5),{...a.carry,axis:v(cos(a.yaw),0,-sin(a.yaw))},'village');a.carry=null}a.chore=null;if(a.job?.kind==='chore')a.job=null}
const stow=w=>{const s=w.s;w.stowed=(w.stowed||0)+1;if(s.stock<5)s.stock++;else s.fuel=min(24,(s.fuel||0)+2)}
function atOnce(w,k,q){
 if(q.kind==='log'){const b=find(w,q);if(b){for(let i=0;i<Math.ceil(b.len/2.01);i++)stow(w);w.timber.remove(b)}}
 else if(q.kind==='raft'){for(let i=0;i<6;i++)stow(w);sink(w)}
 else if(q.kind==='litter')for(const b of heap(w,q))clearOne(w,b)
 else if(q.kind==='blood')w.s.stains=(w.s.stains||[]).filter(b=>!mine(q,b))
 else for(const T of [.2,0])level(w,q,T)
 delete w.s.chores[k]
}
const mine=(q,b)=>b.zone===0&&b.surface==null&&hypot(b.x-q.x,b.z-q.z)<2.2
const sink=w=>{w.s.deluge.raft=w.land.raft=null}
const heap=(w,q)=>(w.loose?.near(q.x,q.z,4)||[]).filter(b=>litter(w,b))
function clearOne(w,b){if(b.spec.scrap||!putBack(w,b))lose(w,b)}
// Fills everything that belongs to this hole up to a rest of T metres, and planes the heaps beside it.
function level(w,q,T){
 const d=w.land.dirt;let V=0;d.each(q.x,q.z,3.4,(i,j)=>{const c=d.find(i,j);if(!c)return;const o=d.o,e=c.loose[o]-c.cut[o];if(c.cut[o]+c.loose[o]<.002||abs(e)<=T&&T>0)return;V+=max(0,-e-T);if(T<=0)c.cut[o]=c.loose[o]=0;else if(e<0){c.cut[o]=T+c.loose[o]*0;c.loose[o]=0}else c.loose[o]=T+c.cut[o];d.touch(c,i,j)});d.moved+=V+.001;return V*C*C
}
const volume=(w,q)=>{const d=w.land.dirt;let V=0,worst=0;d.each(q.x,q.z,3.4,(i,j)=>{const c=d.find(i,j);if(!c)return;const e=c.loose[d.o]-c.cut[d.o];V+=max(0,-e);worst=max(worst,abs(e))});return [V*C*C,worst]}
// Earth comes from open ground well away from houses and roads.
function pit(w,q,a){
 for(let k=0;k<60;k++){const u=k*2.4+a.seed,l=17+k*.35,x=q.x+sin(u)*l,z=q.z+cos(u)*l,y=w.land.base(x,z);if(y<.1||abs(y-w.land.base(q.x,q.z))>7||onWay(x,z,2.5)||w.land.deck(x,z)!=null||!w.space.free(x,z,.6)||w.town.rooms.some(o=>hypot(o.mid.x-x,o.mid.z-z)<o.radius+3)||w.land.wet?.(x,z,.6))continue;return {x,z}}
 return {x:q.x+17,z:q.z}
}
// Firewood goes to the rack, or behind the nearest house.
const store=(w,a)=>{if(w.s.stock<5&&hypot(a.x-rack.x,a.z-rack.z)<46)return v(-3.4,0,8);const o=w.town.rooms.filter(o=>!o.fallen).sort((x,y)=>dist(x.mid,a)-dist(y.mid,a))[0];if(!o)return v(a.x+5,0,a.z);for(let k=0;k<14;k++){const u=k*.9+2,l=(o.radius||4)*.75+1.1+.12*k,x=o.mid.x+sin(u)*l,z=o.mid.z+cos(u)*l;if(!onWay(x,z,.6)&&w.space.free(x,z,.4))return v(x,0,z)}return v(o.mid.x+o.radius+1,0,o.mid.z)}
// ------------------------------------------------------------- one pair of hands
export function upkeepWork(w,a,dt,walk,begin){
 const q=w.s.chores?.[a.chore];if(!q){quit(w,a);return false}
 const j=a.job?.kind==='chore'?a.job:a.job={kind:'chore',step:'go'},t=w.s.time,face=(x,z)=>{a.yaw=turn(a.yaw,planar(a,{x,z}),dt*5)},next=step=>{j.step=step;j.since=t;j.t=0;a.route=[]}
 if(t-(j.since??=t)>70){quit(w,a);q.at+=.5;q.tries=(q.tries||0)+1;return true}
 const done=()=>{delete w.s.chores[a.chore];for(const b of w.folk)if(b!==a&&b.chore===a.chore)quit(w,b);quit(w,a);w.event('cleared',q.kind);return true}
 // A log on the shoulder goes to the wood.
 if(j.step==='haul'){
  if(!walk(w,a,dt,j.to??=store(w,a),'Carrying wood away',.9,1.35))return true
  a.carry=null;j.to=null;stow(w);w.fx('thump',v(a.x,a.y+.3,a.z),3);next('go');return true
 }
 const shoulder=b=>{a.carry={len:min(b.len,2.2),rad:b.rad,axis:v(0,0,1)};j.to=null;next('haul')}
 if(q.kind==='log'){
  const parts=(j.parts||=[]).map(id=>w.timber.bodies.find(b=>b.id===id)).filter(b=>b&&b!==w.timber.held),b=parts.sort((x,y)=>dist(x.c,a)-dist(y.c,a))[0]||find(w,q);if(!b||b===w.timber.held)return done()
  // To the side of it, near its middle, or to the end that can be reached.
  const s=v(-b.axis.z,0,b.axis.x).normalize(),near=[0,.35,-.35].flatMap(k=>[1,-1].map(e=>v(b.c.x+b.axis.x*b.len*k+s.x*e*(b.rad+.62),0,b.c.z+b.axis.z*b.len*k+s.z*e*(b.rad+.62)))).filter(p=>w.space.free(p.x,p.z,.26)&&abs(w.land.floor(p.x,p.z)-w.land.floor(a.x,a.z))<9).sort((x,y)=>dist(x,a)-dist(y,a))[0]||v(b.c.x,0,b.c.z)
  if(!walk(w,a,dt,near,b.len>2.34?'Going to the trunk in the road':'Fetching a log',.3,1.5))return true
  if(a.actionLocked)return false
  face(b.c.x,b.c.z);if(b.len>2.34){j.cuts=(j.cuts||0)+1;if(j.cuts<=4){begin(w,a,'fell',1.2,v(a.x+(b.c.x-a.x)*.8,w.land.floor(a.x,a.z)+.45,a.z+(b.c.z-a.z)*.8),{});a.task='Cutting up the trunk';w.fx('chop',v(a.x+sin(a.yaw)*.7,a.y+.5,a.z+cos(a.yaw)*.7),5);j.since=t;return true}j.cuts=0;j.parts=w.timber.split(b,a).map(b=>(b.owner='village',b.id));next('go');return true}
  a.action='kneel';a.task='Lifting the log';j.t||=t;if(t-j.t>.8){w.timber.remove(b);shoulder(b)}return true
 }
 if(q.kind==='raft'){
  const r=stranded(w);if(!r)return done();for(const id of r.crew||[]){const b=w.folk.find(b=>b.id===id);if(b?.flood)b.flood=null}r.crew=[];r.riders=[];r.beached??=t
  const n=w.folk.filter(b=>b.chore===a.chore).indexOf(a),e=n%2?1:-1,c=cos(r.yaw),s=sin(r.yaw),at=v(r.x+c*1.75*e,0,r.z-s*1.75*e)
  if(!walk(w,a,dt,at,'Going to the raft',.35,1.5))return true
  if(a.actionLocked)return false;face(r.x,r.z);j.cuts=(j.cuts||0)+1
  if(j.cuts<=2){begin(w,a,'hammer',.95,v(r.x,r.y+.1,r.z),{site:1});a.task='Taking the raft apart';w.fx('tap',v(r.x+c*e*.8,r.y+.1,r.z-s*e*.8),3);j.since=t;return true}
  j.cuts=0;r.apart=(r.apart||0)+1;if(r.apart>=6){sink(w);w.record('The raft of Bellwick was taken apart for firewood.')}shoulder({len:2.2,rad:.16});return true
 }
 if(q.kind==='litter'){
  const b=heap(w,q).sort((x,y)=>dist(x.c,a)-dist(y.c,a))[0]
  if(j.step==='bring'){if(!walk(w,a,dt,j.to??=store(w,a),'Clearing the road',.9,1.4,'plank'))return true;j.to=null;next('go');return true}
  if(!b)return done();if(!walk(w,a,dt,b.c,'Clearing the road',.75+min(.8,b.rad*.5),1.5))return true
  face(b.c.x,b.c.z);a.action='kneel';a.task='Picking up '+b.spec.title.toLowerCase();j.t||=t;if(t-j.t>.8){for(const e of [b,...heap(w,q).filter(e=>e!==b&&e.spec.scrap&&dist(e.c,b.c)<2.3).slice(0,7)])clearOne(w,e);w.fx('thump',b.c,2);next('bring')}return true
 }
 // Down on the knees with a wet cloth, patch after patch, until the ground is clean.
 if(q.kind==='blood'){
  const l=(w.s.stains||[]).filter(b=>mine(q,b)),b=l.sort((x,y)=>dist(x,a)-dist(y,a))[0];if(!b){w.event('mopped',a.id);return done()}
  if(j.on!==b.born+b.x){if(!walk(w,a,dt,v(b.x,0,b.z),'Going to clean up the blood',.74,1.4))return true;j.on=b.born+b.x;j.since=t}
  face(b.x,b.z);a.action='mop';a.task='Washing away the blood';const n=l.filter(e=>hypot(e.x-b.x,e.z-b.z)<.45);for(const e of n)e.wash=min(1,(e.wash||0)+dt/(2.4+7*min(.6,e.r)))
  if(n.some(e=>e.wash>=1)){w.s.stains=w.s.stains.filter(e=>!(e.wash>=1));j.on=null;j.since=t}return true
 }
 // The hole. Earth comes in sacks, from far off, until the road is level.
 if(q.trips==null){const [V,worst]=volume(w,q);if(worst<.05)return done();q.trips=clamp(Math.ceil(V/.22),3,9);q.gone=0;q.deep=worst;q.pit=pit(w,q,a)}
 if(j.step==='go'||j.step==='dig'){
  if(!walk(w,a,dt,v(q.pit.x,0,q.pit.z),'Going for earth',.5,1.5))return true
  if(j.step==='go'){next('dig');return true}
  face(q.pit.x,q.pit.z);a.action='delve';a.task='Digging earth for the road';j.t||=t;if(w.number%48<2)w.fx('dig',v(q.pit.x,a.y+.1,q.pit.z),4);if(t-j.t>3){w.land.dirt.scoop(q.pit.x+sin(q.gone*2)*.5,q.pit.z+cos(q.gone*2)*.5,.62,.09);next('sack')}return true
 }
 if(j.step==='sack'){
  if(!walk(w,a,dt,j.to??=rim(w,q,a),'Carrying earth to the hole',.35,1.2,'shoulder'))return true
  j.to=null;next('tip');return true
 }
 face(q.x,q.z);a.action='delve';a.task='Filling the hole in the road';j.t||=t
 if(!j.tipped){j.tipped=true;q.gone++;w.fx('dig',v(q.x,w.land.floor(q.x,q.z)+.2,q.z),8);level(w,q,q.gone>=q.trips?0:q.deep*(1-q.gone/q.trips))}
 if(t-j.t>2.2){j.tipped=false;if(q.gone>=q.trips){if(hypot(q.x-w.p.x,q.z-w.p.z)<40)w.record('The hole in the road is filled.');return done()}next('go')}
 return true
}
function rim(w,q,a){let best=null,d0=1e9;for(let k=0;k<16;k++)for(const l of [1.2,1.9,2.7,3.5]){const x=q.x+sin(k*PI/8)*l,z=q.z+cos(k*PI/8)*l;if(abs(w.land.dirt.delta(x,z))>.14||!w.space.free(x,z,.27))continue;const d=dist(a,{x,z})+l*3;if(d<d0){d0=d;best=v(x,0,z)}break}return best||v(q.x,0,q.z)}
