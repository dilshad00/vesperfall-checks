import {v,at,add,xf,sin,cos,abs,min,max,hypot,clamp,lerp,smooth,floor,planar,turn,dist,rng,approach,tint,PI,TAU} from './core'
import {Mesh,MAT as M} from './mesh'
import {SEA,river,trail} from './layout'
import {interrupt,remember} from './citizens'
import {isChild,person} from './kin'
import {getUp,leaveSeat} from './homelife'
import {own,news} from './routine'
import {rooms} from './rooms'
import {plan} from './shards'
import {ownerOf,strikeWall} from './destroy'
import {splash} from './water'
import {spray} from './drops'
import {shake} from './combat'
// When the river comes into the village. First somebody rings the bell. The
// strong ones carry sacks to the doors, the others leave for higher ground, and
// some wait too long and end up on their own roofs. If the water stands deep,
// those on dry land bind logs together, pole out, and fetch them one by one.
// Fast water carries off what is loose, and tears at what is not.
const R=Math.random,bell=a=>abs(a.home.x)<30&&a.home.z>-29&&a.home.z<34,says=(w,a,line,far=20)=>{if(!w.silent&&dist(w.p,a)<far&&(w.until||0)<w.s.time+.4)w.say(a.name+': '+line,3.6)}
export const levelOf=w=>SEA+(w.flood?.rise||0)
export const deluge=w=>w.s.deluge??={stage:0,bags:[],raft:null,saved:0}
const depthAt=(w,x,z)=>{const F=w.flood;if(F?.awake&&F.has(floor(x/.3),floor(z/.3))&&F.K[F.at(floor(x/.3),floor(z/.3))])return F.depth(x,z);const q=w.land.deck(x,z)??w.land.base(x,z);return abs(z-river(x))<70?max(0,levelOf(w)-q):0}
// The first dry place up the road, on the near side of the river.
export function refuge(w,north=false){const L=levelOf(w)+.75,s=north?-1:1;for(let z=north?-33:22;abs(z)<70;z+=s)if(w.land.base(trail(z),z)>max(L,1.5))return {x:trail(z),z:z+s*2};return {x:0,z:s*40}}
const landing=(w,north)=>{const L=levelOf(w),s=north?-1:1;for(let z=refuge(w,north).z;s*z>4;z-=s*.5)if(L-w.land.base(trail(z),z)>.42)return {x:trail(z),z};return null}
// ------------------------------------------------------------- what people do
const strong=new Set(['mason','forester','courier','guard','soldier','merchant','woodman','hunter','joiner','sawyer'])
const late={ansel:'college',una:'inn',sera:'inn',rin:'healer',iva:'inn'}
const doors=['inn','healer','college','sky','orrs','vales']
export function floodMind(w,a,dt,walk){
 const f=w.flood,t=w.s.time,D=w.s.deluge;if(!D||w.s.zone||a.undead||!person(a)||a.role==='captive'||a.role==='king'||a.summoned)return false
 // Whoever is still on the raft is set down first.
 if(D.stage<1&&a.flood?.job==='aboard'&&D.raft&&D.raft.beached==null&&(D.raft.riders.includes(a.id)||D.raft.crew.includes(a.id)))return true
 if(D.stage<1){if(a.flood){a.board=null;a.flood=null;a.swim=false;a.perch=0}return false}
 const here=depthAt(w,a.x,a.z),wet=here>.14,mine=bell(a);if(!a.flood){if(abs(a.x)>45||abs(a.z)>60||!wet&&!mine)return false;begin0(w,a,D)}
 const q=a.flood,L=levelOf(w),floorY=w.land.floor(a.x,a.z)
 if(a.seat>=0||a.carry||a.dish||a.perch>0&&!q.high&&!a.swim)interrupt(w,a);if(a.abed)getUp(w,a);if(a.indoors)leaveSeat(a);if(a.infant&&q.job==='bags')q.job='go'
 if(q.job==='raft'||q.job==='aboard'){if(!D.raft&&q.job==='aboard')a.flood={job:'go'};return true}
 // Going somewhere, wading or swimming.
 const go=(to,task,pace,reach=.6,anim)=>{const deep=depthAt(w,a.x,a.z),swim=deep>1.12*(a.size||1),done=walk(w,a,dt,v(to.x,0,to.z),swim?'Swimming for the shore':task,reach,swim?1.05:deep>.25?pace*lerp(1,.5,clamp((deep-.25)/.8)):pace,anim);a.swim=swim
  if(swim){a.perch=max(0,L-w.land.floor(a.x,a.z)-1.34*(a.size||1));a.y=w.land.floor(a.x,a.z)+a.perch;q.tired=(q.tired||0)+dt;if(q.tired>46){a.hp-=dt*1.1;if(a.hp<=0){w.damage(a,1,'water',false);return done}}if(w.number%50===a.seed%25)w.ripples?.drop(a.x,a.z,.05,.4)}else{a.perch=0;q.tired=max(0,(q.tired||0)-dt)}
  // The current takes hold of whoever stands in it.
  const c=f?.stream?.(a.x,a.z);if(c&&deep>.45){const k=clamp((deep-.4)*.6)*dt*.55;w.space.move(a,c.x*k,c.z*k,.24)}
  if(deep>.2&&!swim&&w.number%22===a.seed%11&&dist(a,w.p)<16)w.ripples?.drop(a.x,a.z,.03,.24);return done}
 if(q.job==='bags'){
  const d=D.bags[q.bag];if(!d||d.full>=1||here>.62||D.stage>1){q.job='go';return true}
  if(!go({x:d.x+sin(d.a+q.side*.7)*.95,z:d.z+cos(d.a+q.side*.7)*.95},'Carrying sacks to the door',1.6,.35,'shoulder')){q.at=0;return true}
  a.yaw=turn(a.yaw,planar(a,d),dt*5);a.action='crate';a.task='Stacking sacks against the water';q.at=(q.at||0)+dt;if(q.at>3.2){q.at=0;d.full=min(1,d.full+.17);w.fx('thump',v(d.x,floorY+.2,d.z),0);w.flood.dirtAt=null;w.flood.remeasure?.(d.x,d.z,1.2)}return true
 }
 if(q.job==='stay'){
  // The stubborn ones. They wait at home until the water is in the room.
  const o=w.town.rooms.find(o=>o.id===q.house&&!o.fallen);if(!o){q.job='go';return true}
  const inside=abs(a.x-o.mid.x)<o.hx&&abs(a.z-o.mid.z)<o.hz,water=L-o.floor;if(water>.32||inside&&here>.34){const r=roofOf(w,o,a);if(r===undefined&&(q.wait=(q.wait||0)+1)<400){a.action='idle';a.task='Carrying things upstairs';a.gait=0;return true}if(r){q.job='roof';q.high=r;q.from={x:a.x,y:a.y,z:a.z};q.at=0;says(w,a,'“It is in the house! Up, onto the roof!”')}else q.job='go';return true}
  if(!inside){if(go(o.mid,'Shutting the door on the water',2.2,1))return true;return true}a.action='idle';a.task='Listening to the water';a.gait=0;if(L<o.floor-.3&&D.stage<1)a.flood=null;return true
 }
 if(q.job==='roof'){
  // Out of the window and up. There one sits, waves and waits.
  q.at+=dt;const r=q.high,T=max(1.9,(r.y-q.from.y)*.8),u=smooth(T*.35,T*1.35,q.at);a.x=lerp(q.from.x,r.x,u);a.z=lerp(q.from.z,r.z,u);a.y=lerp(q.from.y,r.y,clamp(q.at/T));a.perch=a.y-w.land.floor(a.x,a.z);a.walked=false;a.speed=0;a.swim=false;a.route=[];a.within=null
  if(u<1){a.action='clamber';a.task='Climbing onto the roof';return true}
  const near=D.raft?.built>=1;a.task=near?'Waiting for the raft':'Stranded on the roof';a.action='idle';const o=near?D.raft:w.p;a.yaw=turn(a.yaw,planar(a,o),dt*2);if((t+a.seed)%5<2.2){a.wave=t-((t+a.seed)%5);a.look=v(o.x,L+1.4,o.z)}
  if((q.call||0)<t){q.call=t+13+9*R();says(w,a,['“Here! Up here!”','“Is anybody there? We cannot get down!”','“Bring something that floats!”'][floor(R()*3)],34)}
  if(L<w.land.base(r.x,r.z)-.05&&D.stage<2){a.x=q.from.x;a.z=q.from.z;const e=w.town.doors[q.house];if(e){a.x=e.x;a.z=e.z}a.perch=0;a.y=w.land.floor(a.x,a.z);q.high=null;q.job='go';remember(a,'I sat on my own roof until the water went.')}
  return true
 }
 // To higher ground, and there one counts heads.
 const n=(q.n??=floor(R()*1e3)),to=q.to&&w.land.base(q.to.x,q.to.z)>L+.35?q.to:q.to=(()=>{const e=refuge(w,a.z<-27);for(let k=0;k<12;k++){const s=(n+k)*2.4,x=e.x+sin(s)*(1.2+(n+k)%5*.8),z=e.z+cos(s)*(1+(n+k)%4*.8);if(w.land.base(x,z)>L+.4&&w.space.free(x,z,.3))return {x,z}}return {x:e.x,z:e.z}})()
 if(!q.safe){if(dist(a,to)<1.4){q.safe=true;if(q.wasDeep)remember(a,'I swam out of the flood.')}else{if(here>1)q.wasDeep=1;go(to,q.task||'Making for higher ground',here>.1?2.9:2.4,1.1);return true}}
 if(dist(a,to)>3.4||w.land.base(a.x,a.z)<L+.18){q.safe=false;if(w.land.base(a.x,a.z)<L+.18)q.to=null;return true}
 a.perch=0;a.swim=false;a.speed=0;a.action=(t+a.seed*3.1)%14<5?'warm':'idle';const c=(t*.13+a.seed)%3;a.task=c<1?'Watching the water rise':c<2?'Counting who is here':'Drying off';a.yaw=turn(a.yaw,planar(a,{x:0,z:-4})+.5*sin(a.seed),dt*2)
 if((q.call||0)<t){q.call=t+16+20*R();says(w,a,D.stage>1?['“Has anybody seen Iva? She was still inside.”','“I built that wall. Look at it. Just look at it.”','“Logs. Rope. We make a raft.”','“It took the fence, the bench and my good bucket.”'][floor(R()*4)]:['“It will not come this far. It never comes this far.”','“My grandmother told me about a year like this.”','“Stay up here until it falls.”'][floor(R()*3)])}
 return true
}
function begin0(w,a,D){
 const q=a.flood={job:'go',at:0};a.route=[];a.scared=0
 if(bell(a)&&!isChild(w.s,a)){
  if(strong.has(a.role)&&D.stage===1){const i=D.bags.findIndex((d,i)=>w.folk.filter(b=>b.flood?.bag===i&&b.flood.job==='bags').length<2);if(i>=0){q.job='bags';q.bag=i;q.side=R()<.5?-1:1;return}}
  // Some always wait too long: with their books, their patients, their barrels.
  if(late[a.id]&&w.town.rooms.some(o=>o.id===late[a.id]&&!o.fallen)){q.job='stay';q.house=late[a.id]}
 }
}
// The highest part of the roof, a little way from anybody else up there.
function roofOf(w,o,a){
 const b=w.town.objects.find(b=>b.id===o.id&&b.key);if(!b)return null;const P=plan(b.key,40);if(!P?.solid)return undefined;const tops=P.solid.filter(c=>c.hi[1]-c.ground>2.2).map(c=>({x:(c.lo[0]+c.hi[0])/2,y:c.hi[1],z:(c.lo[2]+c.hi[2])/2}));
 // The ridge is the highest line that runs along the house. A chimney is higher, but it is only a point.
 const centre=(k,l)=>{const m=l.reduce((s,q)=>s+q,0)/l.length,c=(min(...tops.map(q=>q[k]))+max(...tops.map(q=>q[k])))/2;return abs(c-m)<1.6?c:m};let ridge=null;for(const p of [...tops].sort((a,b)=>b.y-a.y)){const l=tops.filter(q=>abs(q.y-p.y)<.32),X=l.map(q=>q.x),Z=l.map(q=>q.z),wx=max(...X)-min(...X),wz=max(...Z)-min(...Z);if(l.length>3&&max(wx,wz)>2.4){ridge={y:p.y,along:wz>=wx,x:centre('x',X),z:centre('z',Z),span:max(wx,wz)*.4};break}}if(!ridge)return null
 const busy=q=>w.folk.some(b=>b!==a&&b.flood?.high&&hypot(b.flood.high.x-q.x,b.flood.high.z-q.z)<.95);let first=null;for(let i=0;i<9;i++){const u=(i%2?1:-1)*Math.ceil(i/2)*1.05;if(abs(u)>ridge.span)continue;const s=xf(b.mat,v(ridge.x+(ridge.along?0:u),ridge.y-.06,ridge.z+(ridge.along?u:0))),o0=xf(b.mat,v()),o1=xf(b.mat,ridge.along?v(1,0,0):v(0,0,1)),m={x:s.x,y:s.y,z:s.z,ex:o1.x-o0.x,ez:o1.z-o0.z,house:o.id};first??=m;if(!busy(m))return m}return first
}
// ------------------------------------------------------------- the raft
const LONG=3.3,WIDE=2.3,spots=[[-.62,-.9],[.62,-.9],[-.62,.1],[.62,.1],[0,-.4]]
export function onRaft(r,x,z){const dx=x-r.x,dz=z-r.z,c=cos(r.yaw),s=sin(r.yaw),f=dx*s+dz*c,q=dx*c-dz*s;return abs(f)<LONG/2&&abs(q)<WIDE/2}
export const raftTop=(land,x,z)=>{const r=land.raft;return r&&r.built>=1&&!(r.apart>3)&&onRaft(r,x,z)?r.y:null}
// Every step from a roof to a place on the raft, and from there ashore, is one
// that a person could take: down the tiles, over the eaves hand under hand, on
// board, or a few strokes through the water and up over the edge.
//   a.board = {legs:[{k,to|deck,T}], i, at, from, deck}
const onDeck=(r,q,f)=>{const c=cos(r.yaw),s=sin(r.yaw);return {x:r.x+q*c+f*s,y:r.y,z:r.z-q*s+f*c}}
const deckOf=(r,x,z)=>{const c=cos(r.yaw),s=sin(r.yaw),dx=x-r.x,dz=z-r.z;return [dx*c-dz*s,dx*s+dz*c]}
const edgeNear=(r,x,z,out=0)=>{let [q,f]=deckOf(r,x,z);q=clamp(q,-WIDE/2+.2,WIDE/2-.2);f=clamp(f,-LONG/2+.2,LONG/2-.2);if(WIDE/2-abs(q)<LONG/2-abs(f))q=Math.sign(q||1)*(WIDE/2-.2+out);else f=Math.sign(f||1)*(LONG/2-.2+out);return [q,f]}
const pace={walk:1.25,down:.85,swim:1.05}
function setOut(w,a,legs){a.stood=null;a.board={legs,i:0,at:w.s.time,from:[a.x,a.y,a.z],deck:null};a.route=[];a.jump=null;a.high=null}
// Where one leaves the roof: the eaves on the side of the raft.
function eavesOf(w,h,r){
 const o=w.town.rooms.find(o=>o.id===h.house);if(!o||h.ex==null)return null;const Q=rooms[o.type],s=Math.sign((r.x-o.mid.x)*h.ex+(r.z-o.mid.z)*h.ez)||1,deep=abs(h.ex)*o.hx+abs(h.ez)*o.hz,long=abs(h.ez)*o.hx+abs(h.ex)*o.hz,ax=h.ez,az=-h.ex,t=clamp((r.x-o.mid.x)*ax+(r.z-o.mid.z)*az,-long*.75,long*.75),X=k=>o.mid.x+h.ex*s*(deep+k)+ax*t,Z=k=>o.mid.z+h.ez*s*(deep+k)+az*t
 return {x:X(.35),z:Z(.35),y:min(h.y-.3,o.floor+Q.H+(Q.U||0)+.12),out:{x:X(1.75),z:Z(1.75)},wx:X(.85),wz:Z(.85),ridge:{x:h.x+(X(0)-h.x)*0+ax*(t-((h.x-o.mid.x)*ax+(h.z-o.mid.z)*az)),z:h.z+az*(t-((h.x-o.mid.x)*ax+(h.z-o.mid.z)*az))}}
}
// Moves whoever is on the way. True when the last step is done.
function under(w,r,a,dt){
 const b=a.board,l=b?.legs[b.i];if(!l)return true;const t=w.s.time,L=levelOf(w),from=b.deck?onDeck(r,...b.deck):{x:b.from[0],y:b.from[1],z:b.from[2]},to=l.deck?onDeck(r,...l.deck):{x:l.to[0],y:l.to[1]??w.land.floor(l.to[0],l.to[2]),z:l.to[2]};if(l.deck&&l.low)to.y=L-.95*(a.size||1);if(l.k==='swim'&&!l.deck)to.y=L-1.34*(a.size||1)
 const far=hypot(to.x-from.x,to.z-from.z);l.T??=l.k==='lower'?max(.9,(from.y-to.y)*.62):l.k==='up'?1.5:l.k==='sit'?.7:max(.35,far/(pace[l.k]||1.2));const u=clamp((t-b.at)/l.T),flat=l.k==='lower'?smooth(0,.4,u):l.k==='up'?smooth(.45,1,u):l.k==='walk'||l.k==='swim'||l.k==='down'?u:smooth(0,1,u),tall=l.k==='lower'?smooth(.12,1,u):l.k==='up'?smooth(0,.7,u):l.k==='step'?smooth(.2,.9,u):u
 const x=lerp(from.x,to.x,flat),z=lerp(from.z,to.z,flat),y=lerp(from.y,to.y,tall)+(l.k==='step'?.16*sin(PI*u):0),v0=far/l.T,way=far>.05?Math.atan2(to.x-from.x,to.z-from.z):a.yaw;a.x=x;a.z=z;a.y=y;a.perch=y-w.land.floor(x,z);a.within=null;a.route=[];a.swim=l.k==='swim';const going=l.k==='walk'||l.k==='step'||l.k==='swim'
 a.yaw=turn(a.yaw,l.k==='lower'?way+PI:way,dt*7);a.speed=going?v0:0;a.walked=going;if(going){a.gait=clamp(v0/.684);a.stride=(a.stride||0)+v0*dt/(a.stepLength||.62)}else a.gait=0
 a.action=l.k==='down'?'roofdown':l.k==='lower'||l.k==='up'?'clamber':l.k==='sit'?'huddle':'walk';a.task={down:'Coming down the roof',lower:'Climbing down to the raft',up:'Being pulled aboard',swim:'Swimming to the raft'}[l.k]||(l.ashore?'Stepping ashore':'Finding a place on the raft')
 if(l.k==='swim'&&w.number%18===0)w.ripples?.drop(x,z,.05,.4)
 if(u>=1){if(l.k==='lower'&&!l.deck||l.k==='up'){w.fx(l.k==='up'?'stepwater':'splash',v(x,L,z),0);w.ripples?.drop(x,z,.1,.8)}else if(l.k==='lower')w.fx('step',v(x,y,z),0);b.i++;b.at=t;b.deck=l.deck||null;b.from=[a.x,a.y,a.z];return b.i>=b.legs.length}
 return false
}
// Room for a raft: water under it, and nothing that stands higher than its bottom.
const afloat=(w,L,x,z,r=1.05)=>L-w.land.base(x,z)>.27&&!w.space.around(x,z,r).some(b=>{const top=b.rad?b.y+(b.felled?.65*b.size:b.h):b.y1;return top>L-.22&&(b.rad?b.y:b.y0)<L+1.3&&!(b.body&&b.body.spec.mass<50)&&hypot(x-clamp(x,b.rad?b.x-b.rad:b.minX,b.rad?b.x+b.rad:b.maxX),z-clamp(z,b.rad?b.z-b.rad:b.minZ,b.rad?b.z+b.rad:b.maxZ))<r})
// The way there over the water, in steps of a metre; to the nearest point if it cannot be reached.
function route(w,L,r,g){
 const X=floor(r.x),Z=floor(r.z),key=(i,j)=>i*512+j,from=new Map([[key(X,Z),null]]),q=[[X,Z]];let best=[X,Z],d0=hypot(X+.5-g.x,Z+.5-g.z);for(let n=0;n<q.length&&n<4200&&d0>1.2;n++){const [i,j]=q[n];for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,t=j+b,k=key(u,t);if(from.has(k)||abs(u)>42||abs(t)>44)continue;from.set(k,[i,j]);if(!afloat(w,L,u+.5,t+.5))continue;q.push([u,t]);const d=hypot(u+.5-g.x,t+.5-g.z);if(d<d0-.01){d0=d;best=[u,t]}}}
 const l=[];for(let c=best;c;c=from.get(key(...c)))l.push({x:c[0]+.5,z:c[1]+.5});l.reverse();
 // Straight lines where the water is open.
 const out=[];let i=0;while(i<l.length-1){let j=min(l.length-1,i+14);for(;j>i+1;j--){let ok=true;const n=Math.ceil(hypot(l[j].x-l[i].x,l[j].z-l[i].z)/.6);for(let k=1;k<n&&ok;k++)ok=afloat(w,L,lerp(l[i].x,l[j].x,k/n),lerp(l[i].z,l[j].z,k/n));if(ok)break}out.push(l[j]);i=j}return {way:out,gap:d0}
}
function stepRaft(w,dt){
 const D=deluge(w),L=levelOf(w),t=w.s.time;let r=D.raft;const get=id=>w.s.actors.find(a=>a.id===id&&a.hp>0),north=false
 if(!r){
  if(D.stage<2||L<.42||w.number%30)return;const hands=w.folk.filter(a=>a.flood?.safe&&strong.has(a.role)&&a.z>0&&a.hp>50).slice(0,2);if(hands.length<2)return;const e=landing(w);if(!e)return
  const y=w.land.base(trail(e.z+3),e.z+3);r=D.raft={x:trail(e.z+3),z:e.z+3,yaw:PI,y:y+.3,built:0,crew:hands.map(a=>a.id),riders:[],vx:0,vz:0,trips:0};for(const a of hands){a.flood.job='raft';a.route=[]}says(w,hands[0],'“Two of us, six logs, all the rope there is. Come on.”',40);w.event('raft',1);return
 }
 w.land.raft=r;const crew=r.crew.map(get).filter(a=>a?.flood);if(r.built<1){
  if(crew.length<2){D.raft=w.land.raft=null;return}
  crew.forEach((a,i)=>{const s=i?1:-1,X=r.x+cos(r.yaw)*s*1.5+sin(r.yaw)*.7*s,Z=r.z-sin(r.yaw)*s*1.5+cos(r.yaw)*.7*s;if(!a.ready){if(hypot(a.x-X,a.z-Z)<.5)a.ready=true;else{const l=hypot(X-a.x,Z-a.z);a.x+=(X-a.x)/l*dt*1.7;a.z+=(Z-a.z)/l*dt*1.7;a.yaw=turn(a.yaw,planar(a,{x:X,z:Z}),dt*5);a.action='walk';a.speed=1.7;a.gait=2.2;a.stride+=dt*2.1;a.y=w.land.floor(a.x,a.z);a.walked=true;a.task='Bringing logs';return}}a.yaw=turn(a.yaw,planar(a,r),dt*5);a.speed=0;a.action='kneel';a.task='Lashing a raft together';a.y=w.land.floor(a.x,a.z)});
  if(crew.every(a=>a.ready)){const was=floor(r.built*12);r.built=min(1,r.built+dt/20);if(floor(r.built*12)>was)w.fx(was%2?'chop':'tap',v(r.x,r.y,r.z),2)}if(r.built>=1){r.state='launch';for(const a of crew){a.ready=false;a.aboard=0;a.board=null;a.flood.job='aboard'}says(w,crew[0],'“She floats! Push!”',40);news(w,'saw them launch a raft',1)}return
 }
 // Where next: whoever is out there, nearest first; then home; then round the houses.
 const lost=w.folk.filter(a=>a.hp>0&&!r.riders.includes(a.id)&&!r.crew.includes(a.id)&&!a.board&&a.flood&&(a.flood.job==='roof'&&a.flood.at>11||a.swim)&&abs(a.x)<45&&abs(a.z)<42),deep=(x,z)=>L-w.land.base(x,z);
 const boarding=r.boarding&&get(r.boarding);if(r.boarding&&(!boarding?.board||t-r.boardAt>45)){if(boarding?.board)boarding.board=null;r.boarding=null;r.goal=null}
 if(!r.boarding&&!r.landing&&(!r.goal||t>r.think&&r.goal.kind!=='home')){r.think=t+2.5
  const full=r.riders.length>=3,next=!full&&lost.sort((a,b)=>dist(a,r)-dist(b,r))[0]
  if(L<.12||D.stage<1){r.goal={x:r.x,z:r.z,kind:'end'}}else if(next){const e=next.flood.high&&eavesOf(w,next.flood.high,r);r.goal={x:e?e.out.x:next.x,z:e?e.out.z:next.z,kind:'fetch',id:next.id}}else if(r.riders.length){const e=landing(w);r.goal=e?{...e,kind:'home'}:{x:r.x,z:r.z,kind:'home'}}
  else{r.round=(r.round||0);const k=doors.map(id=>w.town.doors[id]).filter(d=>d&&deep(d.x,d.z)>.3);const d=k.length&&k[r.round%k.length];r.goal=d?{x:d.x,z:d.z,kind:'look'}:{...(landing(w)||{x:r.x,z:r.z}),kind:'wait'}}
 }
 const g=r.goal||{kind:'wait',x:r.x,z:r.z};if(r.state==='launch'||r.boarding||r.landing){}else if(!r.way||r.wayFor!==g.kind+(g.id||g.x.toFixed(0)+g.z.toFixed(0))||t>(r.wayAt||0)+8){const q=route(w,L,r,g);r.way=q.way;r.wayAt=t;r.wayFor=g.kind+(g.id||g.x.toFixed(0)+g.z.toFixed(0))}
 const d=hypot(g.x-r.x,g.z-r.z),there=r.state!=='launch'&&!r.way?.length;let ax=0,az=0
 if(r.boarding||r.landing){}else if(!there&&d>(g.kind==='fetch'?.8:1.6)){
  // Poling from one point of the way to the next.
  if(r.state==='launch'){az=-1.5;if(deep(r.x,r.z)>.4)r.state='out'}else{const n=r.way[0],l=hypot(n.x-r.x,n.z-r.z);if(l<(r.way.length>1?.9:.5))r.way.shift();const s=2*min(1,.35+l*.4);ax=(n.x-r.x)/(l||1)*s;az=(n.z-r.z)/(l||1)*s}
  r.stuck=hypot(r.vx,r.vz)<.15?(r.stuck||0)+dt:0;if(r.stuck>9){r.goal=null;r.round=(r.round||0)+1;r.stuck=0;r.way=null}
 }else if(g.kind==='fetch'){
  const a=get(g.id);if(a&&!r.riders.includes(a.id)&&dist(a,r)<16){
   const spot=spots.find((_,i)=>!r.riders.some(id=>get(id)?.place===i))||spots[4],e=a.flood.high&&eavesOf(w,a.flood.high,r),legs=[];a.place=spots.indexOf(spot);let x=a.x,z=a.z
   if(e){legs.push({k:'walk',to:[e.ridge.x,a.y,e.ridge.z]},{k:'down',to:[e.x,e.y,e.z]});x=e.x;z=e.z}
   const deck=edgeNear(r,x,z),E=onDeck(r,...deck);if(e&&hypot(E.x-x,E.z-z)<1.9)legs.push({k:'lower',deck});else{if(e)legs.push({k:'lower',to:[e.wx,levelOf(w)-1.34*(a.size||1),e.wz]});const out=edgeNear(r,e?e.wx:x,e?e.wz:z,.45);legs.push({k:'swim',deck:out,low:true},{k:'up',deck:edgeNear(r,e?e.wx:x,e?e.wz:z)})}
   legs.push({k:'walk',deck:spot},{k:'sit',deck:spot});r.riders.push(a.id);a.flood={job:'aboard',rider:true};a.swim=false;setOut(w,a,legs);r.boarding=a.id;r.boardAt=t;says(w,a,['“I thought nobody would come.”','“Easy, easy. The tiles are slippery.”','“Thank the stars. And whoever tied those knots.”'][floor(R()*3)],30)}else r.goal=null
 }else if(g.kind==='home'||g.kind==='end'){
  // One after the other over the edge on the side of the land, the crew last of all.
  const e=refuge(w),ways=Math.atan2(e.x-r.x,e.z-r.z);let q=null;for(const m of [1.9,2.4,3,3.8]){const x=r.x+sin(ways)*m,z=r.z+cos(ways)*m;q={x,z};if(!onRaft(r,x,z)&&levelOf(w)-w.land.base(x,z)<.75&&w.space.free(x,z,.25))break}
  r.landing={kind:g.kind,x:q.x,z:q.z,next:t+.5,list:[...r.riders,...g.kind==='end'?r.crew:[]]}
 }else{r.goal=null;r.round=(r.round||0)+1;r.think=0}
 // Stepping ashore.
 if(r.landing){const N=r.landing;if(N.list.length&&t>N.next){const id=N.list.shift(),a=get(id);N.next=t+1.25;if(a?.flood){const i=N.list.length,deck=edgeNear(r,N.x,N.z);setOut(w,a,[{k:'walk',deck},{k:'step',to:[N.x+.35*sin(i*2.4),null,N.z+.35*cos(i*2.4)],ashore:true}]);a.flood.leaving=true}}
  for(const id of [...r.riders,...r.crew]){const a=get(id);if(!a?.flood?.leaving||a.board&&a.board.i<a.board.legs.length)continue
   const crew1=r.crew.includes(id);a.flood={job:'go',n:floor(R()*999)};a.perch=0;a.board=null;a.y=w.land.floor(a.x,a.z);if(crew1)r.crew=r.crew.filter(q=>q!==id);else{r.riders=r.riders.filter(q=>q!==id);a.place=null;remember(a,'The raft took me off my own roof.');a.trust=min(5,a.trust+(onRaft(r,w.p.x,w.p.z)?2:0));D.saved++}if(crew1)remember(a,'We built a raft and went from roof to roof.')}
  r.riders=r.riders.filter(id=>get(id)?.flood)
  if(!N.list.length&&![...r.riders,...r.crew].some(id=>get(id)?.flood?.leaving)){if(D.saved&&D.told!==D.saved){D.told=D.saved;w.record(D.saved===1?'The raft brought in the first one from the roofs of Bellwick.':'The raft has brought in '+D.saved+' people.')}if(N.kind==='end'){r.crew=[];r.beached=t}r.landing=null;r.goal=null;r.way=null}}
 if(r.beached!=null||r.boarding||r.landing){ax=az=0;}
 const c=w.flood?.stream?.(r.x,r.z)||{x:0,z:0},ground=deep(r.x,r.z)<.16&&r.state!=='launch',k=1-Math.exp(-dt*1.1);const held0=ground||r.boarding||r.landing;r.vx+=((held0?0:ax+c.x*.3)-r.vx)*k;r.vz+=((held0?0:az+c.z*.3)-r.vz)*k
 let dx=r.vx*dt,dz=r.vz*dt;if(r.state==='out'&&!afloat(w,L,r.x+dx,r.z+dz,.85)&&afloat(w,L,r.x,r.z,.85)){r.vx*=-.2;r.vz*=-.2;dx=dz=0;r.wayAt=min(r.wayAt||0,t-6)}
 const oldYaw=r.yaw,ox=r.x,oz=r.z,held=onRaft(r,w.p.x,w.p.z)&&abs(w.p.y-r.y)<.4;r.x+=dx;r.z+=dz;const speed=hypot(r.vx,r.vz);if(speed>.25)r.yaw=turn(r.yaw,Math.atan2(r.vx,r.vz),dt*.8);const g0=w.land.base(r.x,r.z),Y=max(L+.17,g0+.24);r.y=approach(r.y,Y+(L+.17>g0+.24?.025*sin(t*1.7):0),5,dt);r.roll=.022*sin(t*1.3);r.pitch=.02*sin(t*1.07+1);if(speed>.4&&w.number%14===0)w.ripples?.drop(r.x-sin(r.yaw)*1.4,r.z-cos(r.yaw)*1.4,.06,.5)
 const turnBy=Math.atan2(sin(r.yaw-oldYaw),cos(r.yaw-oldYaw)),carryOn=p=>{const X=p.x-ox,Z=p.z-oz,c=cos(turnBy),s=sin(turnBy);p.x=r.x+X*c+Z*s;p.z=r.z+Z*c-X*s};if(held&&!w.p.mount&&!w.p.broom){carryOn(w.p);w.p.yaw+=turnBy;w.p.y=max(w.p.y,r.y)}
 // Nobody is suddenly somewhere else on board: they walk there.
 const place=(a,[q,f],yaw,action,task)=>{const at=a.board?null:a.stood,far=at?hypot(q-at[0],f-at[1]):0,step=1.3*dt;let go=false;if(far>step){q=at[0]+(q-at[0])/far*step;f=at[1]+(f-at[1])/far*step;go=far>.22}a.stood=[q,f];const p=onDeck(r,q,f);if(go){const way=Math.atan2(p.x-a.x,p.z-a.z);a.x=p.x;a.z=p.z;a.y=p.y;a.perch=p.y-w.land.floor(p.x,p.z);a.yaw=turn(a.yaw,way,dt*8);a.speed=1.3;a.walked=true;a.gait=1;a.stride=(a.stride||0)+1.3*dt/(a.stepLength||.6);a.swim=false;a.route=[];a.within=null;a.action='walk';a.task=task;return}a.x=p.x;a.z=p.z;a.y=p.y;a.perch=p.y-w.land.floor(p.x,p.z);a.yaw=turn(a.yaw,yaw,dt*5);a.speed=0;a.walked=false;a.gait=0;a.swim=false;a.route=[];a.within=null;a.action=action;a.task=task;a.look=null}
 const guest=r.boarding&&get(r.boarding),leg=guest?.board?.legs[guest.board.i],moving=hypot(r.vx,r.vz)>.2
 const posts=[[.72,.95],[-.72,-1.2]];r.crew.map(get).filter(a=>a?.flood).forEach((a,i)=>{
  // They step aboard when she floats.
  if(a.flood.leaving){under(w,r,a,dt);return}
  if(!a.aboard){a.aboard=1;setOut(w,a,[{k:'walk',deck:edgeNear(r,a.x,a.z)},{k:'walk',deck:posts[i]}])}
  if(a.board){if(under(w,r,a,dt))a.board=null;else return}
  if(i)place(a,posts[1],r.yaw+(moving?.15:.5),moving||r.state==='launch'?'pole':'lookout',moving?'Poling the raft':'Holding the raft against the wall')
  else if(guest&&guest!==a&&leg&&['lower','up','swim','down'].includes(leg.k)){const e=edgeNear(r,guest.x,guest.z,-.32);place(a,e,planar({x:a.x,z:a.z},guest),leg.k==='down'?'lookout':'reach','Holding out a hand to '+guest.name)}
  else place(a,posts[0],r.yaw,'lookout',g.kind==='fetch'?'Looking for survivors':'Watching for walls under the water')})
 r.riders.map(get).filter(a=>a?.flood).forEach((a,i)=>{if(a.board){if(under(w,r,a,dt)&&!a.flood.leaving)a.board=null;return}const n=a.place??i;place(a,spots[n%5],r.yaw+PI+.7*sin(n*2.1),'huddle','Safe on the raft')});if(crew.length<1&&r.beached==null)r.beached=t
}
// ------------------------------------------------------------- what the water takes
function sweep(w){
 const F=w.flood,p=w.p;let awake=0;
 // What has drifted out of sight comes to lie on the ground there.
 for(const b of w.loose?.bodies||[])if(!b.sleep&&b.wet&&w.s.time-b.wet<2&&b!==w.hold?.b&&hypot(b.c.x-p.x,b.c.z-p.z)>27){b.c.y=w.land.floor(b.c.x,b.c.z)+b.spec.size[1]*.5;b.vx=b.vy=b.vz=b.wx=b.wy=b.wz=0;b.sleep=true;b.moved=true;w.loose.place(b)}
 for(const b of w.loose?.near(p.x,p.z,22)||[])if(!b.sleep)awake++
 for(const b of w.loose?.near(p.x,p.z,22)||[]){
  if(!b.sleep||awake>28||b===w.hold?.b)continue;const q=F.level(b.c.x,b.c.z);if(!q)continue;const [sx,sy,sz]=b.spec.size,low=b.c.y-sy/2,sub=clamp((q.y-low)/sy);if(sub<.12)continue
  // Drag against what weight is left after the water carries its share.
  const drag=600*max(sx,sz)*sy*sub*(q.fx*q.fx+q.fz*q.fz),lift=b.spec.float?1.7*b.spec.mass*9.81*sub:min(b.spec.mass*.4,1000*sx*sy*sz*.35*sub)*9.81,weight=max(0,b.spec.mass*9.81-lift);if(b.hung&&drag<900)continue
  if(drag>weight*.5||lift>b.spec.mass*9.81){b.hung=false;w.loose.wake(b);const m=min(1,drag/(b.spec.mass*30));b.vx+=q.fx*m;b.vz+=q.fz*m;awake++}
 }
 // Fast, deep water leans on walls. Wood gives way first; the pieces go with the current.
 for(let i=0;i<9;i++){const a=R()*TAU,l=22*Math.sqrt(R()),x=p.x+sin(a)*l,z=p.z+cos(a)*l;const q=F.level(x,z);if(!q)continue;const s=hypot(q.fx,q.fz),deep=q.y-w.land.ground(x,z);if(s<2||deep<.45)continue;const X=x+q.fx/s*.5,Z=z+q.fz/s*.5
  for(const b of w.space.around(X,Z,.35)){if(b.body)continue;if(b.rad)continue;const o=ownerOf(w,b);if(!o||!w.space.contact(X,Z,q.y-deep*.5,.3,.35,b))continue;const force=(s-1.6)**2*deep*17;if(strikeWall(w,o,v(X,q.y-deep*(.2+.5*R()),Z),force,'flood',v(q.fx/s,0,q.fz/s),.5)){shake(w,.12);w.fx('chop',v(X,q.y,Z),6)}spray(w,X,q.y,Z,5,.8);break}}
}
export function stepDeluge(w,dt){
 const F=w.flood;if(!F||w.s.zone)return;const D=w.s.deluge,rise=F.rise,L=levelOf(w),t=w.s.time;w.land.raft=D?.raft||null
 if(!D){if(rise>.3)deluge(w);return}
 const was=D.stage;D.stage=rise>.98?2:rise>.3||was>0&&rise>.18?1:0
 if(was<1&&D.stage===1){
  D.bags=doors.map(id=>w.town.doors[id]).filter(d=>d&&w.land.base(d.x,d.z)<.5).slice(0,4).map(d=>{const o=w.town.rooms.map(o=>({o,l:hypot(o.mid.x-d.x,o.mid.z-d.z)})).sort((a,b)=>a.l-b.l)[0].o;return {x:lerp(d.x,o.mid.x,.12),z:lerp(d.z,o.mid.z,.12),a:Math.atan2(d.x-o.mid.x,d.z-o.mid.z),full:0}});D.saved=0;F.bags=D.bags
  w.fx('bell',v(0,4,2),0);const a=w.folk.find(a=>a.id==='edric'&&a.hp>0);if(a)says(w,a,'“The river is coming! Sacks to the doors, the rest of you up the pass!”',60);w.event('flood',1)
 }
 F.bags=D.bags;if(was<2&&D.stage===2){w.fx('bell',v(0,4,2),0);w.say('Water stands in the streets of Bellwick.',3.2);w.event('flood',2);news(w,'saw Bellwick under water',0)}
 if(was>0&&D.stage===0){D.bags=F.bags=[];w.record('The water has gone down.'+(D.saved?' '+D.saved+' people were taken off the roofs.':''));w.event('flood',0)}
 // While the river is this high, a wave comes down the valley now and then.
 if(rise>1.35&&t>(D.wave||0)){if(D.wave){F.wave=t;w.say('A wave comes down the valley!',2.6);shake(w,.5);w.fx('rumble',v(w.p.x,1,-24),0);w.fx('splash',v(w.p.x,1,-20),0)}D.wave=t+52+40*R()}
 stepRaft(w,dt);if(w.number%12===0&&rise>.35)sweep(w)
}
// ------------------------------------------------------------- how it looks
let logs=null,bag=null
export function drawDeluge(w,r){
 const D=w.s.deluge;if(!D||w.s.zone)return;const e=r.cam.position
 if(!bag){bag=new Mesh();bag.loft([[0,.13,.27],[.05,.17,.33],[.13,.17,.32],[.18,.1,.24]],0xb49b70,9,M.cloth);bag.pack()}
 for(const b of D.bags){const n=Math.ceil(b.full*13);if(!n||hypot(b.x-e.x,b.z-e.z)>40)continue;const y=w.land.floor(b.x,b.z),q=rng(floor(b.x*91+b.z*17));for(let i=0;i<n;i++){const row=i<5?0:i<9?1:2,k=i<5?i-2:i<9?i-6.5:i-10.5,s=k*.5,p=v(b.x+cos(b.a)*s+sin(b.a)*.28,y+row*.165,b.z-sin(b.a)*s+cos(b.a)*.28);r.draw(bag,at(p,b.a+PI/2+.2*(q()-.5),0,.06*(q()-.5)),p,.4,1)}}
 const f=D.raft;if(!f||hypot(f.x-e.x,f.z-e.z)>90)return
 if(!logs){logs=[];const q=rng(77);for(let i=0;i<6;i++){const m=new Mesh(),x=(i-2.5)*.385;m.rod(v(x,-.13,-LONG/2+.12*q()),v(x,-.13,LONG/2-.12*q()),.19,.175,tint(0x7a5434,.85+.3*q()),9,M.wood);for(const s of [-1,1])m.oval(v(x,-.13,s*(LONG/2-.05)),.17,.17,.03,0xc79a62,9,5,M.wood);logs.push(m.pack())}
  const m=new Mesh();for(const z of [-1.2,0,1.2]){m.rod(v(-WIDE/2,.07,z),v(WIDE/2,.07,z),.055,.05,0x6a4a30,7,M.wood);for(let i=0;i<6;i++){const x=(i-2.5)*.385;for(const s of [-.05,.05])m.rod(v(x-.17,-.04,z+s),v(x+.17,.12,z-s),.017,.017,0xcdb37e,5,M.cloth)}}logs.push(m.pack())}
 const m=at(v(f.x,f.y,f.z),f.yaw,f.pitch||0,f.roll||0),p=v(f.x,f.y,f.z);logs.forEach((q,i)=>{if(f.built>=(i+1)/7.2&&(i<6?i>=(f.apart||0):!f.apart))r.draw(q,m,p,2.2,1)});
}
export const floodDeeds=[
 ['Flood Bellwick',w=>{const F=w.flood;w.s.weather={...w.s.weather,kind:'storm',until:w.s.time+260};if(F){F.soak=1;F.rise=max(F.rise,.28);F.rush=1.75}w.say('The river has begun to rise.',2.6)}],
 ['Let the water run off',w=>{const F=w.flood;w.s.weather={...w.s.weather,kind:'clear',until:w.s.time+200};if(F){F.rush=null;F.rise=min(F.rise,.3);F.soak=0;F.keep.clear();for(let k=0;k<F.D.length;k++)if(F.K[k]===1)F.D[k]*=.05}w.say('The valley drains.',2.2)}]
]
