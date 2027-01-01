import {v,at,floor,sin,cos,hash,hypot,planar,turn,tint,rng,TAU,PI} from './core'
import {Mesh,MAT as M} from './mesh'
import {gameHours} from './decay'
import {hour} from './days'
import {person,isChild,spouseOf,childrenOf,yearsOf} from './kin'
import {looks} from './body'
import {stranger,childOf} from './crowd'
import {posts} from './citizens'
import {workOf,callings} from './settlers'
import {raiseHouse,breakField,lotAt,pathEnd} from './estates'
import {STAGES} from './newhomes'
import {newName,note,YEAR} from './lives'
import {HEARTS,prepare,glade} from './graveyard'
import {outside,roadAt,siteAt} from './beyond'
import {natureOf} from './law'
import {itemMesh} from './icons'
// The Vale fills up. Families come over the passes, the newly wed want a roof of
// their own, and when the old villages are full a few of them take their tools
// and found a new one. Every household breaks a field. People of a village the
// traveller is not near live on in numbers only, so the Vale stays light.
//   s.villages = [{id,name,x,z,at}]     a.village: where somebody belongs    a.away: too far off to be seen
const NAMES=['Ashford','Larkmoor','Honeywell','Fernhollow','Stonebrook','Wrenfield'],FULL=5,NEAR=165,CROWD=80
const get=(s,id)=>s.actors.find(a=>a.id===id)
export const villagesOf=s=>s.villages??=[]
const living=s=>s.actors.filter(a=>a.hp>0&&!a.far&&person(a)&&!a.buried)
const builtBy=(s,vid)=>(s.built||[]).filter(b=>(b.village||null)===vid)
const tell=(w,text)=>{w.record(text);if(!w.silent&&!w.p.away&&!w.p.stroll)w.say(text,5)}
export function settle1(w,role,name,p,more={}){
 const s=w.s,n=s.comers=(s.comers||0)+1,a={id:'n'+n,name,role,x:p.x,z:p.z,y:0,home:{x:p.x,z:p.z},yaw:0,zone:0,hp:100,maxHP:100,memory:['I came over the pass to begin again.'],trust:0,scared:0,task:'Looking round',seed:900+n*7,action:'idle',start:0,duration:0,actionLocked:false,stride:0,gait:0,route:[],speed:0,stuck:0,hunger:20,seat:-1,bites:0,meals:0,carry:null,tree:null,work:0,leg:n,coins:20+n*11%40,...more}
 a.y=w.land.floor(a.x,a.z);s.actors.push(a);w.folkChanged=true;return a
}
// Two grown-ups, and often a child.
function family(w,p,vid){
 const s=w.s,k=(s.comers||0),now=gameHours(s),u=i=>hash(k*3.7+i,now*.01+i*5),a=settle1(w,stranger(false,false,u(1)),newName(w,false,k*5+3),p,{village:vid||undefined,calling:callings.his[floor(u(2)*4)],dob:now-(20+10*u(3))*YEAR}),b=settle1(w,stranger(true,false,u(4)),newName(w,true,k*7+1),{x:p.x+.9,z:p.z+.4},{village:vid||undefined,calling:callings.hers[floor(u(5)*4)],dob:now-(19+9*u(6))*YEAR});(s.pairs??=[]).push([a.id,b.id])
 if(u(7)<.55){const girl=u(8)<.5;settle1(w,childOf(looks,b.role,a.role,girl,u(9)),newName(w,girl,k*11+2),{x:p.x-.8,z:p.z+.5},{village:vid||undefined,born:now-(50+70*u(10)),walks:true,parents:[a.id,b.id],girl,skills:{},bedOf:b.id})}
 return [a,b]
}
// ------------------------------------------------------------- where there is room
export function seekVillage(w){
 const s=w.s,taken=[...Object.values(HEARTS),...villagesOf(s)];let best=null
 // The Vale is steep and full. Beyond its rim, beside the two roads, there is land for everybody.
 for(let R=128;R<=330;R+=11)for(let i=0;i<44;i++){
  const a=i*TAU/44+R*.013,x=Math.round(sin(a)*R),z=Math.round(cos(a)*R),d=outside(x,z)>16?roadAt(x,z):99;if(d<9||d>46||siteAt(x,z,34)||taken.some(q=>hypot(q.x-x,q.z-z)<74))continue
  if(!lotAt(w,x,z,5,5,2.2))continue
  let lots=0;for(let k=0;k<12;k++){const e=k*TAU/12,r=13+6*(k%2);if(lotAt(w,x+sin(e)*r,z+cos(e)*r,4.3,4.3,3.2))lots++}
  if(lots<6)continue;const score=-lots*.7+R*.045+d*.04;if(!best||score<best.score)best={x,z,score,lots}
 }
 return best
}
export function found(w){
 const s=w.s,V=villagesOf(s),q=seekVillage(w);if(!q)return null
 const v0={id:'v'+(V.length+1),name:NAMES[V.length%NAMES.length],x:q.x,z:q.z,at:gameHours(s)};V.push(v0);glade(w,v0.x,v0.z,21);prepare(w,lotAt(w,v0.x,v0.z,5,5,2.2));green(w,v0)
 // Young couples without a house of their own go first. If there are none, strangers come.
 const young=living(s).filter(a=>!a.village&&!a.law&&(s.wish||[]).includes(a.id)&&get(s,spouseOf(s,a))?.hp>0).slice(0,2),lead=[]
 for(const a of young){const b=get(s,spouseOf(s,a));for(const c of [a,b,...childrenOf(s,a).filter(k=>isChild(s,k))]){c.village=v0.id;c.house=null;c.home={x:v0.x,z:v0.z}}s.wish=s.wish.filter(id=>id!==a.id&&id!==b.id);lead.push(a)}
 while(lead.length<2)lead.push(family(w,{x:v0.x+lead.length*2,z:v0.z+2},v0.id)[0])
 for(const a of lead)raiseHouse(w,a,v0,10,24,v0.id)
 note(w,'village','The village of '+v0.name+' was founded by '+lead.map(a=>a.name).join(' and ')+'.');tell(w,'A new village is being built: '+v0.name+', founded by '+lead.map(a=>a.name).join(' and ')+'.');w.event('founded',v0.id);return v0
}
// ------------------------------------------------------------- once a second
const TOWNS=[['bell',{x:0,z:2}],['lane',{x:-80,z:26}],['farm',{x:46,z:14}],['hollow',{x:-52,z:24}]]
export function stepGrowth(w){
 const s=w.s,now=gameHours(s),h=hour(s);if(s.zone||w.staged)return
 const V=villagesOf(s);if(!w.greened){w.greened=true;for(const q of V)green(w,q)}
 // Who is near enough to be seen?
 for(const q of V){const near1=!w.p.away&&hypot(w.p.x-q.x,w.p.z-q.z)<NEAR+(q.live?14:0);if(near1!==!!q.live){q.live=near1;for(const a of s.actors)if(a.village===q.id){a.away=!near1;if(near1){const d=w.town.doors[a.house];a.x=d?.x??q.x+1.5*sin(a.seed);a.z=d?.z??q.z+3+1.5*cos(a.seed);a.y=w.land.floor(a.x,a.z);Object.assign(a,{route:[],asleep:false,abed:null,indoors:null,action:'idle',actionLocked:false,seat:-1})}}w.folkChanged=true}}
 for(const a of s.actors)if(a.village&&a.away===undefined){a.away=!V.find(q=>q.id===a.village)?.live;w.folkChanged=true}
 // Everybody with a door has something to do in front of it.
 for(const a of w.folk)if(a.calling&&!a.far&&!a.trade&&a.house&&!posts[a.id]&&w.town.doors[a.house]&&!isChild(s,a)){const b=(s.built||[]).find(b=>b.id===a.house)||{id:a.house,x:a.home.x,z:a.home.z,angle:0},q=V.find(q=>q.id===a.village)||{x:b.x,z:b.z};const l=workOf(w,{id:'-',x:q.x,z:q.z,seed:.4,i:1,j:1},b,a);if(l.length)posts[a.id]=l}
 G_houses(w,s)
 if(s.cheats?.haste&&s.growAt-now>6)s.growAt=now+6
 s.growAt??=now+16;if(now<s.growAt||h<8||h>17)return
 s.growAt=now+30+16*hash(floor(now),3)
 const folk=living(s).filter(a=>!a.village).length,open=V.find(q=>builtBy(s,q.id).length<FULL&&builtBy(s,q.id).every(b=>b.stage>=STAGES)),old=builtBy(s,null).length,idle=(s.built||[]).filter(b=>b.stage<STAGES).length<3;if(!idle)return
 if(open){const [a]=family(w,{x:open.x+2,z:open.z+2},open.id);if(raiseHouse(w,a,open,10,26,open.id))tell(w,a.name+' has come to '+open.name+' with the family, and is building a house.');return}
 if(V.length<NAMES.length&&(old>=2+V.length*2||folk>CROWD-6)){if(found(w))return}
 if(folk<CROWD){const [id,p]=TOWNS[(s.comers||0)%TOWNS.length],[a,b]=family(w,p,null);if(raiseHouse(w,a,p,13,46,null)){a.house=b.house='inn';for(const c of childrenOf(s,a))c.house='inn';tell(w,a.name+' and '+b.name+' have come over the pass. They are building a house near '+HEARTS[id].name+'.')}else{a.house=b.house='inn'}}
}
// Whoever wished for a house gets help with it; a finished house gets a family and a field.
function G_houses(w,s){
 for(const id of [...(s.wish||[])]){const a=get(s,id);if(!a||a.hp<=0||a.law){s.wish=s.wish.filter(x=>x!==id);continue}if((s.built||[]).filter(b=>b.stage<STAGES).length>=3||a.away)continue;s.wish=s.wish.filter(x=>x!==id);const q=villagesOf(s).find(q=>q.id===a.village);if(!raiseHouse(w,a,q||a.home,q?10:11,q?26:44,a.village||null)&&!s.built?.some(b=>b.owner===a.id))(s.later??=[]).push(id)}
 for(const b of s.built||[]){if(b.stage<STAGES||b.moved)continue;b.moved=true;const a=get(s,b.owner);if(!a||a.hp<=0)continue
  const all=[a,get(s,spouseOf(s,a)),...childrenOf(s,a).filter(c=>isChild(s,c))].filter(c=>c&&c.hp>0);for(const c of all){c.house=b.id;c.home={x:b.x+sin(b.angle)*4,z:b.z+cos(b.angle)*4};delete posts[c.id]}
  if(!(s.farms||[]).some(f=>f.owner===a.id))breakField(w,a,b)}
}
// Work and evenings of those who have no roof yet.
export function pioneerMind(w,a,dt,walk){
 const s=w.s;if(!a.village||a.house||s.zone)return false
 const q=villagesOf(s).find(q=>q.id===a.village);if(!q)return false;const h=hour(s),t=s.time,b=(s.built||[]).find(b=>(b.owner===a.id||b.owner===spouseOf(s,a))&&b.stage<STAGES)
 if(b&&h>7&&h<18&&!isChild(s,a)){const e=(a.seed||0)%4,p=v(b.x+sin(b.angle+e*1.4)*5.2,0,b.z+cos(b.angle+e*1.4)*5.2);if(!walk(w,a,dt,p,'Going to the building site',.5,1.4))return true;a.yaw=turn(a.yaw,planar(a,b),dt*4);a.action=['plane','split','delve','plane'][(floor(t/23)+e)%4];a.task='Building the new house';return true}
 const i=(a.seed||0)%7,p=v(q.x+sin(i*.9)*2.1,0,q.z+cos(i*.9)*2.1);if(!walk(w,a,dt,p,'Going to the fire',.3,1.3))return true;a.yaw=turn(a.yaw,planar(a,q),dt*4);a.action=h>21||h<6?'rest':(floor(t/14)+i)%3?'warm':'toast';a.task=h>21||h<6?'Sleeping by the fire':'Sitting by the fire';return true
}
// ------------------------------------------------------------- the green in the middle
const oak=0x5d432e,board=0x8a6a48,stone=0x8d8a86
function green(w,q){
 const L=w.land,y=L.base(q.x,q.z),g=(x,z)=>L.base(q.x+x,q.z+z)-y,r=rng(q.x*7+q.z)
 w.town.fixed('green'+q.id,m=>{
  // A well with its little roof, benches of split logs, a sign, and trodden earth.
  m.local(at(v(3.6,g(3.6,-1.6),-1.6)),()=>{for(let i=0;i<10;i++){const a=i*TAU/10;m.local(at(v(sin(a)*.72,.36,cos(a)*.72),a),()=>m.box(v(),.47,.8,.24,tint(stone,.75+.4*r()),M.rock))}m.rod(v(0,.4,0),v(0,.42,0),.6,.6,0x1c2830,12,M.rock);for(const e of [-1,1])m.box(v(e*.86,1.1,0),.11,2.2,.11,oak,M.wood);m.rod(v(-.86,1.75,0),v(.86,1.75,0),.05,.05,board,7,M.wood);for(const e of [-1,1])m.local(at(v(0,2.2,e*.36),0,e*.75),()=>m.box(v(),2.1,.05,1,tint(board,.85+.2*r()),M.wood))})
  for(const [x,z,a] of [[-2.4,.4,PI/2],[.4,2.7,0],[-1.4,-2.3,.6]])m.local(at(v(x,g(x,z),z),a),()=>{m.rod(v(-.85,.33,0),v(.85,.33,0),.17,.17,tint(oak,1.2),8,M.wood);for(const e of [-.6,.6])m.box(v(e,.1,0),.16,.24,.34,oak,M.wood)})
  m.local(at(v(-4.4,g(-4.4,3.6),3.6),-.7),()=>{m.box(v(0,1.1,0),.14,2.3,.14,oak,M.wood);m.box(v(0,1.8,.09),1.5,.46,.05,board,M.wood);m.box(v(0,2.12,.05),1.65,.07,.2,oak,M.wood);for(let i=0;i<6;i++)m.box(v(-.5+i*.2,1.8,.12),.1,.05+.1*(i%3),.012,0x3a2a1c,M.wood)})
  for(let i=0;i<8;i++){const a=i*TAU/8;m.local(at(v(sin(a)*.62,.04,cos(a)*.62),i*2),()=>m.loft([[0,.15,.13],[.13,.11,.09],[.18,.02,.02]],tint(stone,.6+.4*r()),6,M.rock))}
 },v(q.x,y+1.5,q.z),7,at(v(q.x,y,q.z)))
 w.town.boxes.push({id:'well'+q.id,x:q.x+3.6,z:q.z-1.6,minX:q.x+2.7,maxX:q.x+4.5,minZ:q.z-2.4,maxZ:q.z-.8,y0:y-1,y1:y+1});w.town.interactions.push({id:'village',village:q.id,title:q.name,x:q.x-4.4,y:y+1.7,z:q.z+3.6,rad:.7});w.town.revision=(w.town.revision||0)+1;w.wilds.revision=(w.wilds.revision||0)+1
}
let hearth
const ways=new Map()
// Trodden earth: the green, and a way to every door.
function wayMesh(w,q,b){
 const key=b?b.id:q.id,old=ways.get(key);if(old)return old
 const m=new Mesh(),L=w.land,r=rng(q.x*3+(b?b.x*5:0)),h=(x,z)=>L.ground(x,z)+.022,put=(x,z,e)=>m.vertex(v(x,h(x,z)-.03*e,z),v(0,1,0),tint(0x6b4f36,(.82+.3*r())*(1-.12*e)),M.ground,1)
 if(!b){const N=26,mid=put(q.x,q.z,0),A=[],B=[];for(let i=0;i<N;i++){const a=i*TAU/N,R=4+.5*sin(a*5);A.push(put(q.x+sin(a)*R*.55,q.z+cos(a)*R*.55,0));B.push(put(q.x+sin(a)*R,q.z+cos(a)*R,1))}for(let i=0;i<N;i++){const j=(i+1)%N;m.i.push(mid,A[i],A[j],A[i],B[i],B[j],A[i],B[j],A[j])}}
 else{const [X,Z]=pathEnd(b),dx=X-q.x,dz=Z-q.z,l=hypot(dx,dz),nx=-dz/l,nz=dx/l,n=Math.ceil(l/1.1);let last=null;for(let i=0;i<=n;i++){const t=i/n,k=.5*sin(t*PI*2.2+b.x),x=q.x+dx*t+nx*k*sin(t*PI),z=q.z+dz*t+nz*k*sin(t*PI),W=.62+.14*r(),row=[-1,-.5,.5,1].map(e=>put(x+nx*e*W,z+nz*e*W,Math.abs(e)>.8?1:0));if(last)for(let k=0;k<3;k++)m.i.push(last[k],row[k],row[k+1],last[k],row[k+1],last[k+1]);last=row}}
 // Facing up, whichever way the strip was wound.
 const V=m.v;for(let t=0;t<m.i.length;t+=3){const [a,b1,c]=[0,1,2].map(k=>m.i[t+k]*12);if((V[b1+2]-V[a+2])*(V[c]-V[a])-(V[b1]-V[a])*(V[c+2]-V[a+2])<0){const e=m.i[t+1];m.i[t+1]=m.i[t+2];m.i[t+2]=e}}
 ways.set(key,m.pack());return m
}
export function drawGrowth(w,r){
 if(w.s.zone||r.enclosed)return;const e=r.cam.position;for(const q of villagesOf(w.s)){if(hypot(q.x-e.x,q.z-e.z)>70)continue;const y=w.land.floor(q.x,q.z);r.draw(wayMesh(w,q),undefined,v(q.x,y,q.z),6,1,false);for(const b of w.s.built||[])if(b.village===q.id&&b.stage>1)r.draw(wayMesh(w,q,b),undefined,v((q.x+b.x)/2,y,(q.z+b.z)/2),hypot(q.x-b.x,q.z-b.z)/2+1,1,false);hearth??=itemMesh('fire',1.05);r.draw(hearth,at(v(q.x,y,q.z),1.3),v(q.x,y,q.z),1)}
}
// For the book: how many live where.
export function census(s){
 const l=living(s),towns=[['Bellwick and the old villages',l.filter(a=>!a.village).length],...villagesOf(s).map(q=>[q.name,l.filter(a=>a.village===q.id).length])];return {total:l.length,children:l.filter(a=>isChild(s,a)).length,old:l.filter(a=>yearsOf(s,a)>=60).length,wicked:l.filter(a=>natureOf(a)<-.4).length,towns,houses:(s.built||[]).filter(b=>b.stage>=STAGES).length,building:(s.built||[]).filter(b=>b.stage<STAGES).length,fields:(s.farms||[]).length}
}
