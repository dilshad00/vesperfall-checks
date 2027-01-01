import {v,at,xf,mul,sin,cos,abs,min,max,floor,hypot,dist,planar,turn,rng,tint,clamp,lerp,PI,TAU} from './core'
import {Mesh,MAT as M,ring} from './mesh'
import {models} from './goods'
import {bouquet} from './rooms'
import {rooms} from './rooms'
import {gameHours} from './decay'
import {hour} from './days'
import {plan} from './shards'
import {ruinOf} from './destroy'
import {equipRoom} from './things'
import {isChild,person,spouseOf,townOf} from './kin'
import {own} from './routine'
import {remember} from './citizens'
import {trouble} from './siting'
import {homes,LONE,waterAt,plots,snowAt,wayAt,onLane,wheatAt,inPasture} from './places'
import {villageBuildings,trodden,trail,onEastRoad,activity} from './layout'
import {STAGES} from './newhomes'
import {prepare} from './graveyard'
import {JUDGE} from './gallows'
import {unfinished} from './buildings'
import {coinsOf} from './money'
// What people do with their money. Who has nothing lives under a leaking roof
// until there is enough for boards. Who has some makes the house nicer, step by
// step. Who has more buys land and hires hands, and the richest build anew.
//   s.estates[house] = {level, work, owner}     s.farms = [{x,z,yaw,owner,hand,stage,at}]
//   s.built = [{id,x,z,angle,type,title,owner,stage}]
const POOR=['gold5','wrens','salt5'],COST=[45,95,190],LAND=110,WAGE=5,HOUSE=360,HX=3.4,HZ=2.5,MOST=18
const keepers=new Set(['royal','school','college','inn','quay','watch','chapel','farm','camp','hospital','ahall','arcane','letters'])
const oak=0x65422a,board=0x96653c,stone=0x9a978e
const cache=new Map(),model=(k,f)=>{let m=cache.get(k);if(!m){m=new Mesh();f(m);cache.set(k,m.pack())}return m}
// ---- round the house, in its own frame, the door towards +Z
const addition=(type,level)=>model('estate/'+type+level,m=>{
 const {w=3,d=3}=rooms[type]||{},r=rng(level*77+w*13),D=d+.62
 if(level===1){for(const s of [-1,1]){const x=s*(w*.5+.55),L=max(.8,w-1.35);m.box(v(x,.05,D),L,.2,.52,0x5a4230,M.wood);m.box(v(x,.12,D+.27),L+.06,.24,.05,board,M.wood);for(let i=0;i<7;i++)bouquet(m,v(x+(i/6-.5)*L*.86,.14,D+(r()-.5)*.24),.42+.22*r(),r,true)}
  m.box(v(-w*.5-.5,.44,D+.72),1.15,.055,.34,board,M.wood);for(const x of [-.45,.45])m.box(v(-w*.5-.5+x,.21,D+.72),.07,.44,.28,oak,M.wood)}
 if(level===2){const x=w+.95,z=-.2;for(const [a,b] of [[-.55,-1],[.55,-1],[-.55,1],[.55,1]])m.box(v(x+a,.85+(a<0?.22:0),z+b),.1,1.8+(a<0?.44:0),.1,oak,M.wood);m.local(at(v(x,1.94,z),0,0,-.36),()=>{m.box(v(),1.5,.06,2.5,0x8a5a34,M.wood);for(let i=-3;i<4;i++)m.box(v(0,.045,i*.34),1.52,.03,.05,oak,M.wood)});for(let k=0;k<4;k++)for(let i=0;i<9-k;i++)m.local(at(v(x,.1+k*.155,z-.86+i*.2+k*.1),0,0,0),()=>m.rod(v(-.42,0,0),v(.42,0,0),.085,.08,tint(0x7a5232,.8+.35*r()),8,M.wood));m.local(at(v(x+.1,0,z+1.65)),()=>models.bucket(m))}
 if(level===3){for(let i=0;i<4;i++)m.local(at(v((r()-.5)*.35,-.02,D+.1+i*.44),r()*3),()=>m.loft([[-.03,.34,.24],[.045,.32,.22]],tint(stone,.8+.3*r()),7,M.rock));for(const s of [-1,1]){const x=s*1.28,z=D+.85;m.box(v(x,.95,z),.12,2.1,.12,oak,M.wood);m.box(v(x,1.98,z),.34,.07,.34,oak,M.wood);m.loft([[1.62,.09,.09,x,z],[1.9,.11,.11,x,z]],0xffc668,6,M.glow);for(let k=0;k<4;k++){const a=k*PI/2+.78;m.rod(v(x+.13*sin(a),1.6,z+.13*cos(a)),v(x+.13*sin(a),1.95,z+.13*cos(a)),.012,.012,0x33312f,4,M.metal)}}
  for(const s of [-1,1])m.local(at(v(s*.98,0,D+.12),0,0,0,.9),()=>{m.loft([[0,.22],[.1,.26],[.42,.31],[.47,.33]],0xa85c3a,12,M.rock);bouquet(m,v(0,.42,0),1.1,r,true)})}
})
// ---- a field: turned earth, sprouts, green corn, ripe corn, stubble
export const CROP=['Turned earth','Sprouts','Green corn','Ripe corn']
const field=stage=>model('field'+stage,m=>{
 const r=rng(90+stage);m.box(v(0,-.06,0),HX*2,.16,HZ*2,0x5c4028,M.ground);for(let i=0;i<8;i++){const z=-HZ+.36+i*.615;m.loft([[0,.18,HX-.15],[.12,.06,HX-.2]].map(([y,a,b])=>[y,b,a,0,z]),tint(0x6a4a2e,.85+.25*r()),10,M.ground)
  if(stage)for(let k=0;k<(stage===1?24:34);k++){const x=-HX+.3+k*(2*HX-.6)/(stage===1?23:33)+(r()-.5)*.1,h=[0,.12,.55,.86][stage]*(.85+.3*r()),c=stage===3?blendTone(r):tint(stage===1?0x86b04a:0x5f9440,.8+.4*r()),lean=(r()-.5)*.16,z0=z+(r()-.5)*.14;for(const a of [0,PI/2]){const q=v(cos(a)*.03,0,sin(a)*.03);m.face(v(x-q.x,.08,z0-q.z),v(x+q.x,.08,z0+q.z),v(x+lean+q.x*.4,.08+h,z0+q.z*.4),v(x+lean-q.x*.4,.08+h,z0-q.z*.4),c,M.wood,v(0,.6,.8))}if(stage===3)m.oval(v(x+lean,.1+h,z0),.022,.085,.022,tint(0xe0b04a,.85+.3*r()),5,4,M.wood)}}
 for(const s of [-1,1]){for(let i=0;i<=5;i++)m.box(v(-HX-.25+i*(2*HX+.5)/5,.36,s*(HZ+.28)),.08,.9,.08,oak,M.wood);for(const y of [.36,.66])m.box(v(0,y,s*(HZ+.28)),2*HX+.5,.06,.045,board,M.wood)}
})
const blendTone=r=>tint(0xd8a83c,.8+.35*r())
export const farmAt=(s,x,z)=>{for(const f of s.farms||[]){const c=cos(f.yaw),k=sin(f.yaw),dx=x-f.x,dz=z-f.z;if(abs(dx*c-dz*k)<HX+.35&&abs(dx*k+dz*c)<HZ+.35)return true}for(const b of s.built||[]){if(b.stage>0&&abs(x-b.x)<4.2&&abs(z-b.z)<4.2)return true;if(b.village&&onPath(s,b,x,z)<.85)return true}for(const q of s.villages||[])if(hypot(x-q.x,z-q.z)<4.3+.5*sin(Math.atan2(x-q.x,z-q.z)*5))return true;return false}
// How far a point is from the path between a door and the green of its village.
const onPath=(s,b,x,z)=>{const q=s.villages?.find(q=>q.id===b.village);if(!q)return 99;const [X,Z]=pathEnd(b),dx=X-q.x,dz=Z-q.z,t=clamp(((x-q.x)*dx+(z-q.z)*dz)/(dx*dx+dz*dz));return hypot(x-q.x-dx*t,z-q.z-dz*t)}
export const pathEnd=b=>[b.x+sin(b.angle)*4.1,b.z+cos(b.angle)*4.1]
const inside=(f,x,z)=>v(f.x+x*cos(f.yaw)+z*sin(f.yaw),0,f.z-x*sin(f.yaw)+z*cos(f.yaw))
// Level, dry ground without trees, away from roads, houses and other fields.
// Ground that can be made fit for building: a gentle slope, whatever grows on it.
export function lotAt(w,x,z,rx,rz,most=3.3){
 if(hypot(x-JUDGE.x,z-JUDGE.z)<12+max(rx,rz))return null
 const L=w.land;let lo=99,hi=-99;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const X=x+i*(rx+1)/2,Z=z+j*(rz+1)/2,y=L.base(X,Z);lo=min(lo,y);hi=max(hi,y);if(hi-lo>most||y<.35||L.wet(X,Z)||L.deck(X,Z)!=null||waterAt(X,Z)||trodden(X,Z)||wayAt(X,Z)?.d<2.4||onLane(X,Z,1.6)||abs(X-trail(Z))<3.4||onEastRoad(X,Z)<3.4||wheatAt(X,Z)||inPasture(X,Z)||abs(X)<9&&activity(X,Z)||snowAt(X,Z)>.5||L.dirt.dug(X,Z))return null}
 if(w.wilds.rocks.some(o=>abs(o.x-x)<rx+o.rad+.6&&abs(o.z-z)<rz+o.rad+.6))return null
 for(const b of w.town.objects)if(hypot(b.mid.x-x,b.mid.z-z)<min(b.radius,8)*.8+max(rx,rz)&&!(b.fixture&&b.radius>14))return null
 for(const b of w.town.boxes)if(x+rx+.6>b.minX&&x-rx-.6<b.maxX&&z+rz+.6>b.minZ&&z-rz-.6<b.maxZ)return null
 for(const f of w.s.farms||[])if(hypot(f.x-x,f.z-z)<max(rx,rz)+HX+1.6)return null
 for(const f of [...Object.values(w.s.fields||{}),...(w.s.lots||[])])if(abs(f.x-x)<f.hx+rx+1.2&&abs(f.z-z)<f.hz+rz+1.2)return null
 return {x,z,hx:rx,hz:rz,y:Math.round((lo+hi)*50)/100,pad:true}
}
function open(w,x,z,rx,rz,others=true){
 if(hypot(x-JUDGE.x,z-JUDGE.z)<11+max(rx,rz))return false
 const L=w.land;let lo=99,hi=-99;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const X=x+i*rx/2,Z=z+j*rz/2,y=L.ground(X,Z);lo=min(lo,y);hi=max(hi,y);if(L.wet(X,Z)||L.deck(X,Z)!=null||waterAt(X,Z)||trodden(X,Z)||wayAt(X,Z)?.d<2.2||onLane(X,Z,1.4)||abs(X-trail(Z))<3||onEastRoad(X,Z)<3||wheatAt(X,Z)||inPasture(X,Z)||abs(X)<9&&activity(X,Z)||snowAt(X,Z)>.4||y<.3||!w.space.free(X,Z,.7))return false}
 if(hi-lo>.75)return false
 for(const o of w.wilds.trees.values())if(!o.felled&&abs(o.x-x)<rx+1.1&&abs(o.z-z)<rz+1.1)return false
 if(others)for(const b of [...w.town.objects])if(hypot(b.mid.x-x,b.mid.z-z)<min(b.radius,8)*.75+max(rx,rz)&&!b.fixture)return false
 for(const f of w.s.farms||[])if(hypot(f.x-x,f.z-z)<rx+HX+2)return false
 for(const f of Object.values(w.s.fields||{}))if(abs(f.x-x)<f.hx+rx+2&&abs(f.z-z)<f.hz+rz+2)return false
 return true
}
const objectOf=(w,id)=>w.town.objects.find(o=>o.id===id)
const homeOf=(w,a)=>{const id=own(a);return id&&!keepers.has(id)&&!/^(high|new|salt)/.test(id)?objectOf(w,id):null}
const lives=(s,a)=>a.hp>0&&!a.far&&person(a)&&!a.buried&&!a.garb&&!isChild(s,a)&&(a.zone||0)===0
// Money of a household is spent together.
const chest=(s,a)=>{const m=spouseOf(s,a),b=m&&s.actors.find(b=>b.id===m&&b.hp>0);return coinsOf(a)+(b?coinsOf(b):0)},take=(s,a,n)=>{const x=min(n,floor(a.coins));a.coins-=x;const m=spouseOf(s,a),b=m&&s.actors.find(b=>b.id===m);if(b)b.coins-=n-x}
// ------------------------------------------------------------- decisions, once a day at noon
export function stepEstates(w,dt){
 const s=w.s;if(s.zone||w.p.away||w.silent&&!w.wild)return
 if(w.number%30===7)leaks(w)
 if(w.number%120!==43)return
 const now=gameHours(s),E=s.estates??={},F=s.farms??=[],B=s.built??=[];if(!w.builtUp){w.builtUp=true;for(const b of B)stand(w,b);for(const f of F)wall(w,f);if(B.length||F.length)w.wilds.revision=(w.wilds.revision||0)+1}
 for(const f of F){const a=s.actors.find(a=>a.id===f.owner);if(f.stage<3&&now-f.at>11){f.at=now;f.stage++;if(near(w,f,60))w.event('grew',f.stage)}if(!a||!lives(s,a))f.owner=heir(s,f)}
 // Work on houses goes on by day, whether or not anybody looks.
 const day=hour(s)>7&&hour(s)<18,gap=min(12,now-(s.estateAt??now));s.estateAt=now
 for(const [id,e] of Object.entries(E))if(e.work>0){e.work-=day||gap>1?gap*(gap>1?.45:1):0;if(e.work<=0){e.work=0;e.level++;const o=objectOf(w,id);if(o){solid(w,o,e.level);if(near(w,o.mid,34))w.fx('thump',o.mid,4)}}}
 for(const b of B)if(b.stage<STAGES){b.work=(b.work||0)+(day||gap>1?gap*(gap>1?.45:1):0);while(b.work>=2.4&&b.stage<STAGES){b.work-=2.4;b.stage++;stand(w,b)}if(b.stage>=STAGES){const a=s.actors.find(a=>a.id===b.owner);if(a){a.house=b.id;a.home={x:b.x+sin(b.angle)*4,z:b.z+cos(b.angle)*4};remember(a,'I moved into a house of my own building.');w.record(a.name+' has moved into a new house.')}}}
 const today=floor(now/24);if(s.estateDay===today||hour(s)<10.5)return;s.estateDay=today
 const list=s.actors.filter(a=>lives(s,a)&&homeOf(w,a)).sort((x,y)=>chest(s,y)-chest(s,x));let farms=1,houses=1
 for(const a of list){
  const m=spouseOf(s,a);if(m&&m<a.id&&s.actors.find(b=>b.id===m)?.hp>0)continue
  const id=own(a),c=chest(s,a),r=ruinOf(w,id),e=E[id]??={level:0,work:0}
  if(r?.poor){if(c>=50){take(s,a,45);r.poor=false;r.at=now;for(const h of s.actors.filter(h=>lives(s,h)&&['joiner','sawyer','thatcher','mason'].includes(h.role)).slice(0,3))h.coins=coinsOf(h)+15;remember(a,'I bought boards for the roof at last.');w.record(a.name+' has saved enough to mend the roof.')}continue}
  if(r)continue
  if(c>=HOUSE&&houses&&B.filter(b=>b.stage<STAGES).length<3&&B.length<24&&!B.some(b=>b.owner===a.id)&&build(w,a)){take(s,a,HOUSE-60);houses--;continue}
  if(c>=LAND+70&&farms&&F.length<MOST&&!F.some(f=>f.owner===a.id)&&settleField(w,a)){take(s,a,LAND);farms--;continue}
  if(e.level<3&&!e.work&&c>=COST[e.level]+30){take(s,a,COST[e.level]);e.work=2.5+e.level;e.owner=a.id;remember(a,['I am planting flowers by the door.','I am building a shed for the winter.','I am laying a path and hanging lanterns.'][e.level]);w.event('improves',id)}
 }
 // Every field needs hands. The poorest are glad of the wage.
 for(const f of F){const h=s.actors.find(h=>h.id===f.hand);if(h&&lives(s,h)&&coinsOf(h)<90){const o=s.actors.find(o=>o.id===f.owner);if(o&&o.coins>=WAGE){o.coins-=WAGE;h.coins=coinsOf(h)+WAGE}continue}
  const n=s.actors.filter(h=>lives(s,h)&&h.id!==f.owner&&coinsOf(h)<40&&hypot(h.home.x-f.x,h.home.z-f.z)<75&&!F.some(g=>g.hand===h.id)&&['pauper','woodman','captive','una','docker','apprentice','youth'].includes(h.role)&&!(h.id==='wren'&&!s.wren)).sort((x,y)=>coinsOf(x)-coinsOf(y))[0];f.hand=n?.id||null;if(n){const o=s.actors.find(o=>o.id===f.owner);remember(n,(o?.name||'Somebody')+' hired me for the field.')}}
}
const near=(w,p,r)=>hypot(p.x-w.p.x,p.z-w.p.z)<r,heir=(s,f)=>s.actors.find(a=>lives(s,a)&&a.id===f.hand)?.id||f.owner
// A household that has just moved in breaks its first field.
export const breakField=(w,a,b)=>w.s.farms!==undefined&&w.s.farms.length<MOST&&settleField(w,a,{mid:{x:b.x,z:b.z}})
function settleField(w,a,o=homeOf(w,a)){
 const r=rng((a.seed||1)*131+floor(gameHours(w.s)));if(!o)return false
 for(let i=0;i<70;i++){const e=r()*TAU,R=11+r()*26,x=o.mid.x+sin(e)*R,z=o.mid.z+cos(e)*R,yaw=i%2?PI/2:0,[rx,rz]=yaw?[HZ,HX]:[HX,HZ];let lot=null;if(!open(w,x,z,rx+.5,rz+.5)&&!(lot=i>12&&lotAt(w,x,z,rx+.6,rz+.6)))continue;if(lot)prepare(w,lot);const f={x,z,yaw,owner:a.id,hand:null,stage:0,at:gameHours(w.s)};w.s.farms.push(f);wall(w,f);w.wilds.revision=(w.wilds.revision||0)+1;remember(a,'I bought a piece of land.');w.record(a.name+' has bought land and broken a field.');return true}
 return false
}
function wall(w,f){const s=[-1,1].map(k=>inside(f,0,k*(HZ+.28)));for(const p of s){const a=f.yaw?.12:2*HX+.5,b=f.yaw?2*HX+.5:.12,y=w.land.ground(p.x,p.z);w.town.boxes.push({id:'farm',x:p.x,z:p.z,minX:p.x-a/2,maxX:p.x+a/2,minZ:p.z-b/2,maxZ:p.z+b/2,y0:y-1,y1:y+.8})}w.town.revision=(w.town.revision||0)+1}
function solid(w,o,level){
 if(level<2||!o.mat)return;const {w:W=3}=rooms[o.type]||{},p=xf(o.mat,v(W+.95,0,-.2)),side=abs(o.mat.elements[0])<.5,a=side?2.2:1.3,b=side?1.3:2.2,y=w.land.ground(p.x,p.z);w.town.boxes.push({id:'shed',x:p.x,z:p.z,minX:p.x-a/2,maxX:p.x+a/2,minZ:p.z-b/2,maxZ:p.z+b/2,y0:y-1,y1:y+1.6});w.town.revision=(w.town.revision||0)+1
}
// ------------------------------------------------------------- a new house
const TYPES=['wood3','wood1','wood2']
// A house near a given place, between two distances from it.
export const raiseHouse=(w,a,p,R0,R1,village)=>build(w,a,{mid:p},R0,R1-R0,village)
function build(w,a,o=homeOf(w,a),R0=13,RW=30,village=null){
 const s=w.s,r=rng((a.seed||1)*77+floor(gameHours(s))),n=(s.built??=[]).length,others=[...homes,...LONE,...villageBuildings,...plots,...s.built];if(!o)return false
 for(let i=0;i<150;i++){const e=r()*TAU,R=R0+r()*RW,x=o.mid.x+sin(e)*R,z=o.mid.z+cos(e)*R,angle=village?((Math.round(Math.atan2(o.mid.x-x,o.mid.z-z)/(PI/2))+4)%4)*PI/2:floor(r()*4)*PI/2,h={id:'built'+n,x,z,angle,type:TYPES[n%3],title:a.name+'’s new house'};if(trouble(h,others))continue;let lot=null;if(!open(w,x,z,5,5)&&!(lot=(village||i>30)&&lotAt(w,x,z,4.3,4.3)))continue;if(lot)prepare(w,lot);const b={...h,owner:a.id,stage:1,work:0,...(village?{village}:{})};s.built.push(b);stand(w,b);w.wilds.revision=(w.wilds.revision||0)+1;remember(a,'I am building a bigger house.');w.record(a.name+' is building a new house.');return true}
 return false
}
function stand(w,b){
 const t=w.town,mine=o=>o.id!==b.id&&o.room?.id!==b.id;for(const k of ['objects','boxes','interactions'])t[k]=t[k].filter(mine);t.land.rooms=t.rooms=t.rooms.filter(o=>o.id!==b.id)
 if(b.stage>=STAGES){t.add(b);t.objects[t.objects.length-1].plot=true;t.land.rooms=t.rooms=[...t.rooms];t.land.roomList=null;const room=t.rooms.find(o=>o.id===b.id);if(room)equipRoom(w,room);w.doorRooms=null}
 else{const {w:W,d}=rooms[b.type],y=w.land.ground(b.x,b.z),swap=abs(sin(b.angle))>.95,a=swap?d*2:W*2,c=swap?W*2:d*2;if(b.stage>=5)t.boxes.push({id:b.id,x:b.x,z:b.z,minX:b.x-a/2,maxX:b.x+a/2,minZ:b.z-c/2,maxZ:b.z+c/2,y0:y-1,y1:y+2.4})}
 t.revision=(t.revision||0)+1
}
// ------------------------------------------------------------- leaking roofs
function leaks(w){
 const s=w.s;s.leaky??={};for(const id of POOR){if(s.leaky[id])continue;const o=objectOf(w,id);if(!o?.key||!near(w,o.mid,95)||ruinOf(w,id)){if(o&&ruinOf(w,id))s.leaky[id]=1;continue}
  const P=plan(o.key,9);if(!P)return;s.leaky[id]=1;const top=max(...P.solid.map(c=>c.hi[1]-c.ground)),roof=P.solid.filter(c=>c.mid[1]-c.ground>top*.62&&!c.anchor),r=rng(id.length*31+id.charCodeAt(id.length-1)),lost=new Set()
  for(let k=0;k<3&&roof.length;k++){const c=roof[floor(r()*roof.length)];for(const q of roof)if(hypot(q.mid[0]-c.mid[0],q.mid[1]-c.mid[1],q.mid[2]-c.mid[2])<(k?.62:.95))lost.add(q.id)}
  if(lost.size)(s.ruins??={})[s.zone+id]={lost:[...lost],hurt:{},at:gameHours(s),poor:true,pile:0};return}
}
// ------------------------------------------------------------- work that can be watched
const jobs=[['sow','Sowing the field'],['weed','Weeding the rows'],['weed','Weeding the rows'],['scythe','Bringing in the corn']]
export function fieldwork(w,a,dt,motion){
 const s=w.s,h=hour(s);if(w.staged||s.zone||h<7.6||h>17.4||a.needs||a.garb||a.prey||w.air?.storm>.7)return false
 const f=(s.farms||[]).find(f=>f.hand===a.id||f.owner===a.id&&!f.hand);if(f&&(a.role==='pauper'||a.calling||h>13||f.stage===3)){
  const t=s.time,k=floor(t/17)%8,p=inside(f,-HX+.7+(k%4)*1.8,(k<4?-1:1)*1.05);if(!motion(w,a,dt,p,'Going to the field',.35,1.35))return true
  a.yaw=turn(a.yaw,f.yaw+(k<4?0:PI),dt*3);const [act,task]=jobs[f.stage];a.action=act;a.task=task
  if(f.stage===3){f.reaped=(f.reaped||0)+dt;if(f.reaped>75){f.reaped=0;f.stage=0;f.at=gameHours(s);const o=s.actors.find(o=>o.id===f.owner);if(o)o.coins=coinsOf(o)+44;a.coins=coinsOf(a)+6;w.event('harvest',f.owner);if(near(w,f,30)&&!w.silent)w.say(a.name+': “That is the last sheaf.”',2.6)}}
  return true}
 const id=own(a),e=s.estates?.[id],o=e?.work>0&&objectOf(w,id);if(o?.mat&&e.owner===a.id&&h<16&&near(w,o.mid,80)){const {w:W=3,d=3}=rooms[o.type]||{},p=xf(o.mat,v(-W*.2-1.6,0,d+2.6));if(!motion(w,a,dt,p,'Going home to build',.35,1.4))return true;w.spots=(w.spots||[]).filter(q=>q.id!==a.id);w.spots.push({id:a.id,kind:'trestle',x:p.x,z:p.z,yaw:planar(p,o.mid),until:s.time+2});a.yaw=turn(a.yaw,planar(p,o.mid),dt*4);a.action='plane';a.task='Making the house nicer';return true}
 const b=(s.built||[]).find(b=>b.owner===a.id&&b.stage<STAGES);if(b&&h<16.5&&near(w,b,80)){const p=v(b.x+sin(b.angle)*5.4+cos(b.angle)*2.2,0,b.z+cos(b.angle)*5.4-sin(b.angle)*2.2);if(!motion(w,a,dt,p,'Going to the building site',.4,1.4))return true;w.spots=(w.spots||[]).filter(q=>q.id!==a.id);w.spots.push({id:a.id,kind:'trestle',x:p.x,z:p.z,yaw:planar(p,b),until:s.time+2});a.yaw=turn(a.yaw,planar(p,b),dt*4);a.action='plane';a.task='Building a new house';return true}
 return false
}
// ------------------------------------------------------------- the picture
export function drawEstates(w,r){
 const s=w.s;if(s.zone||r.enclosed)return
 const e=r.cam.position
 for(const [id,q] of Object.entries(s.estates||{}))if(q.level){const o=objectOf(w,id);if(!o?.mat||ruinOf(w,id)?.fallen)continue;const d=hypot(o.mid.x-e.x,o.mid.z-e.z);if(d<70)for(let l=1;l<=q.level;l++)r.draw(addition(o.type,l),o.mat,o.mid,8,1)}
 for(const f of s.farms||[]){const d=hypot(f.x-e.x,f.z-e.z);if(d>110)continue;const y=w.land.ground(f.x,f.z),c=v(f.x,y+.4,f.z),slope=q=>w.land.ground(...(p=>[p.x,p.z])(q)),px=slope(inside(f,2.4,0))-slope(inside(f,-2.4,0)),pz=slope(inside(f,0,1.8))-slope(inside(f,0,-1.8));r.draw(field(f.stage),at(v(f.x,y+.03,f.z),f.yaw,-Math.atan(pz/3.6),Math.atan(px/4.8)),c,5,1)}
 for(const b of s.built||[])if(b.stage>0&&b.stage<STAGES){const y=w.land.ground(b.x,b.z);if(hypot(b.x-e.x,b.z-e.z)<130)r.draw(unfinished(b.type,b.stage),at(v(b.x,y-.01,b.z),b.angle),v(b.x,y+2,b.z),7,1)}
}
export const wealthOf=(s,a)=>{const e=(s.farms||[]).filter(f=>f.owner===a.id).length,b=(s.built||[]).find(b=>b.owner===a.id);return [e?'owns a field':'',b?b.stage>=STAGES?'lives in a new house':'is building a house':''].filter(Boolean).join(' and ')}
