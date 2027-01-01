import {v,at,mul,xf,sub,add,scale,clamp,min,max,abs,hypot,floor,sin,cos,PI,TAU,rng,tint,Matrix4,Quaternion,UP,smooth} from './core'
import {Mesh,MAT as M} from './mesh'
import {rooms} from './rooms'
import {gameHours} from './decay'
import {sendPlan,plan,planned,gather} from './shards'
// Buildings come apart. shards.js divides each into cells that carry their own
// piece of wall, window, beam and roof. What is hit breaks out. What has lost
// its support hangs for a moment, then comes down in slabs, and breaks again
// where it lands. s.ruins remembers which cells are gone; everything drawn or
// walked into follows from that.
export const stuff={tavern:'timber',quay:'timber',cottage:'timber',farm:'timber',barn:'wood',hut:'wood',mere:'wood',sea0:'wood',sea1:'wood',sea2:'wood',lodge:'wood',alp0:'wood',alp1:'wood',alp2:'wood',alp3:'stone',wood0:'wood',wood1:'timber',wood2:'wood',wood3:'wood',wood0b:'wood',wood1b:'timber',wood2b:'wood',wood2c:'wood',hall:'stone',mill:'stone',keep:'stone',castle:'stone',tower:'stone',lamp:'stone',school:'stone',hospital:'stone',ahall:'stone',arcane:'stone',letters:'stone'}
const firm={wood:1,timber:1.25,stone:2.6},dense={wood:210,timber:330,stone:760}
// How far a floor or wall may reach out over nothing before it gives way.
const reach={wood:3.3,timber:3.1,stone:2.5}
const tones={wood:[0x7a5232,0x94683e,0x5f4028],timber:[0x6a4730,0xcdb48c,0x8a5a38],stone:[0x8f8894,0x7e7887,0xa79c9c]}
// Yards, stalls and fences are one model with many separate blocks to walk into.
const yards={ward:'ward',stall:'market',fire:'market',rack:'market',hull:'quayside',crates:'quayside',crane:'quayside',palisade:'tools',pot:'camp',yard:'highyard',pole:'highpoles',stone:'stones',brazier:'schoolyard',target:'schoolyard',lamp:'schoolyard'}
export const kindOf=o=>stuff[o.type]||(/highyard|farmyard|tools|market|quayside|jetty|hollow|camp|highpoles/.test(o.id)?'wood':'stone')
export const ruinOf=(w,id)=>(w.s.ruins??={})[w.s.zone+id]
const book=(w,id)=>(w.s.ruins??={})[w.s.zone+id]??={lost:[],at:gameHours(w.s)}
const inverse=o=>o.inv??=(o.mat||new Matrix4()).clone().invert()
const placed=(o,p)=>o.mat?xf(o.mat,p):v(p.x,p.y,p.z)
const turnOf=o=>new Quaternion().setFromRotationMatrix(o.mat||new Matrix4())
const planOf=(o,ms)=>o.key?plan(o.key,ms):null
const R=Math.random
export const objectOf=(w,id)=>w.town.objects.find(o=>o.id===id&&o.key)
// Which building or yard a block in the collision grid belongs to.
export function ownerOf(w,b){
 if(!b||b.body||b.rad)return null
 return objectOf(w,b.id)||yards[b.id]&&objectOf(w,yards[b.id])||null
}
const gone=(w,o)=>{const q=ruinOf(w,o.id);if(!q)return none;if(o.goneOf!==q||o.goneN!==q.lost.length){o.goneOf=q;o.goneN=q.lost.length;o.gone=new Set(q.lost)}return o.gone},none=new Set()
const gapTo=(c,L)=>hypot(max(c.lo[0]-L.x,0,L.x-c.hi[0]),max(c.lo[1]-L.y,0,L.y-c.hi[1]),max(c.lo[2]-L.z,0,L.z-c.hi[2]))
// ------------------------------------------------------------- blows
export function wallAt(w,eye,dir,far=2.7){
 for(let t=.25;t<far;t+=.06){const x=eye.x+dir.x*t,y=eye.y+dir.y*t,z=eye.z+dir.z*t;for(const b of w.space.around(x,z,.05)){if(b.body||b.rad||!b.id||x<b.minX||x>b.maxX||z<b.minZ||z>b.maxZ||y<b.y0||y>b.y1)continue;const o=ownerOf(w,b);return o?{type:'wall',obj:o,pos:v(x,y,z),len:t}:null}}
 return null
}
// One blow. The cell that is struck takes it, its neighbours feel some of it.
export function strikeWall(w,o,p,power,owner='player',dir=null,wide=.25){
 const P=planOf(o);if(!P)return false
 if(owner==='player'&&w.s.cheats?.might)power*=5
 const kind=kindOf(o),L=xf(inverse(o),p),q=book(w,o.id),off=gone(w,o),size=clamp((P.span/1.2)**1.2,.8,3),hurt=q.hurt??={},near=[]
 for(const c of P.solid){if(off.has(c.id)||c.anchor&&c.hi[1]-c.ground<.35)continue;const d=gapTo(c,L);if(d<wide+.3)near.push([d,c])}
 q.at=gameHours(w.s);if(!near.length)return false
 near.sort((a,b)=>a[0]-b[0]);const dead=[]
 near.slice(0,wide>.5?12:3).forEach(([d,c],i)=>{const f=i?wide>.5?clamp(1.1-d/(wide+.3)):.3:1;hurt[c.id]=(hurt[c.id]||0)+power*f/firm[kind]/size;if(hurt[c.id]>=(c.area<.4?20:38))dead.push(c.id)})
 w.fx(kind==='stone'?'tap':'chop',p,kind==='stone'?5:9)
 if(!dead.length){if(!q.lost.length&&Object.keys(hurt).length>40)q.hurt={};return false}
 breakOut(w,o,dead,{dir,owner,force:power>40?1.6:.7});return true
}
// Everything within r of a point, in the building's own space.
export function breach(w,o,L,r,owner=null,dir=null,quiet=false){
 const P=planOf(o);if(!P)return;const off=gone(w,o),ids=[]
 for(const c of P.solid)if(!off.has(c.id)&&!(c.anchor&&c.hi[1]-c.ground<.35)&&hypot(c.mid[0]-L.x,c.mid[1]-L.y,c.mid[2]-L.z)<r+.25)ids.push(c.id)
 if(!ids.length){let best=null,d0=1.6;for(const c of P.solid)if(!off.has(c.id)&&!(c.anchor&&c.hi[1]-c.ground<.35)){const d=gapTo(c,L);if(d<d0){d0=d;best=c.id}}if(best)ids.push(best)}
 if(ids.length)breakOut(w,o,ids,{dir,owner,force:1,quiet})
}
// An explosion tears a crater into whatever stands near it, and further out its wave rips off
// what holds least. This happens at the moment of impact: the nearest house at once, the rest in
// the same step while there is time for it, or in the steps right after. Whoever aims or throws has
// the houses over there taken apart in thought beforehand (foreseeWalls), so nothing has to wait.
const craterOf=size=>1.25+1.25*size,waveOf=size=>craterOf(size)*(size>.8?1.9:1.3),WAIT=.35,PATIENCE=1.5
export function blowWalls(w,p,size,owner,dir=null){
 const far=waveOf(size),l=[];for(const o of w.town.objects)if(o.key){const d=hypot(o.mid.x-p.x,o.mid.z-p.z);if(d<=o.radius+far+2)l.push([d-o.radius,o])}l.sort((a,b)=>a[0]-b[0])
 const t0=performance.now();let any=false,n=0;for(const [,o] of l){
  const ready=planned(o.key)||!sendPlan(o.key,true);if(ready&&(!any||performance.now()-t0<5)){if(blowOne(w,o,p,size,owner))any=true}
  else (w.waitingWalls??=[]).push({id:o.id,key:o.key,p:v(p.x,p.y,p.z),size,owner,late:w.s.time+(any||n++?PATIENCE:WAIT)})}
 return any
}
function blowOne(w,o,p,size,owner){
 const P=planOf(o);if(!P)return false;const r=craterOf(size),far=waveOf(size)
 const L=xf(inverse(o),p),kind=kindOf(o),q=ruinOf(w,o.id),off=gone(w,o),hurt=q?.hurt||{},dead=[],k=clamp((P.span/1.2)**1.2,.8,1.5)
 for(const c of P.solid){if(off.has(c.id)||c.anchor&&c.hi[1]-c.ground<.35)continue;const d=gapTo(c,L);if(d>far)continue;if(d>r){if(R()<.55*(1-(d-r)/(far-r))/(1+(firm[kind]-1)*.8))dead.push(c.id);continue}const h=(hurt[c.id]||0)+112*size*(1-.75*d/r)/(1+(firm[kind]-1)*.72)/k;if(h>=38)dead.push(c.id);else{(book(w,o.id).hurt??={})[c.id]=h}}
 if(dead.length){breakOut(w,o,dead,{owner,force:2.4*size,from:L,hot:true});return true}return false
}
function stepWaitingWalls(w){
 const l=w.waitingWalls;if(!l?.length)return;const t=w.s.time,t0=performance.now()
 for(let i=0;i<l.length&&performance.now()-t0<5;){const q=l[i];if(!planned(q.key)&&q.late>t&&sendPlan(q.key,true)){i++;continue}l.splice(i,1);const o=w.town.objects.find(o=>o.id===q.id&&o.key===q.key);if(o)blowOne(w,o,q.p,q.size,q.owner)}
}
// Along a line of sight or flight: the houses that may be struck are prepared on the second thread.
export function foreseeWalls(w,from,vel,fall=0,time=3){
 if(w.silent||w.p.away)return;const seen=new Set();for(let t=0;t<time;t+=.08){const x=from.x+vel.x*t,y=from.y+vel.y*t-.5*fall*t*t,z=from.z+vel.z*t;for(const o of w.town.objects)if(o.key&&!seen.has(o)&&hypot(o.mid.x-x,o.mid.z-z)<o.radius+5){seen.add(o);if(!planned(o.key))sendPlan(o.key,true)}if(y<w.land.floor(x,z)-.2)break}
}
// ------------------------------------------------------------- coming apart
const dustAt=(w,p,r,n=5,tone=0)=>{if(w.silent||w.p.away)return;const t=w.s.time;w.dusts?.(p,r,w.heavy?n*.5:n,t)}
function breakOut(w,o,ids,{dir=null,owner=null,force=1,from=null,hot=false,quiet=false}={}){
 const P=planOf(o),q=book(w,o.id),off=gone(w,o),fresh=ids.filter(id=>!off.has(id)&&P.cells.has(id));if(!fresh.length)return
 const c0=P.cells.get(fresh[0]),mid=placed(o,v(...c0.mid)),t=w.s.time
 if(!quiet){w.fx('crack',mid,10);w.fx('land',mid,6)}
 const back=dir?v(dir.x,0,dir.z).normalize():null
 take(w,o,fresh)
 if(!w.p.away)slabs(w,o,groups(P,fresh,hot?3:1),(c,b,i)=>{
  // Away from the blast, or along with the blow.
  let d=from?sub(placed(o,c),placed(o,from)):back||v();if(from){d.y=max(.1,d.y*.6);d.normalize()}
  const s=force*(1.4+2.4*R());b.vx=d.x*s+(R()-.5);b.vz=d.z*s+(R()-.5);b.vy=from?.8+2*R()*force*.6:.3;b.wx=(R()-.5)*3*force;b.wy=(R()-.5)*2*force;b.wz=(R()-.5)*3*force;b.owner=owner;b.char=hot&&R()<.4?.55:0
 },{shatter:hot?.35:.85,owner})
 if(!quiet)for(const id of fresh.slice(0,hot?14:6)){const c=P.cells.get(id);dustAt(w,placed(o,v(...c.mid)),.7+.3*P.span,hot?3:2)}
 if(owner==='player'&&!quiet&&!o.fixture)w.wrecked?.(mid,'broke into a house')
 o.check=t+.1;o.brokeAt=t;q.at=gameHours(w.s)
}
// Cells leave the building: models, walls and rooms follow.
function take(w,o,ids){
 const q=book(w,o.id),off=gone(w,o);for(const id of ids){if(!off.has(id))q.lost.push(id);if(q.hurt)delete q.hurt[id]}
 const P=planOf(o),left=gone(w,o);let up=0;for(const c of P.solid)if(!left.has(c.id)&&!(c.anchor&&c.hi[1]-c.ground<.4))up+=c.area
 if(!q.fallen&&up<P.total*.46){q.fallen=1;w.event('collapse',o.id);if(w.loose){let n=0;for(const b of w.loose.bodies.filter(b=>b.room===o.id&&b.sleep&&!b.gone&&b.spec.mass<40).sort((a,b)=>b.spec.mass-a.spec.mass)){if(n++<(w.heavy?10:22)){b.lite=true;w.loose.wake(b)}else w.buryThing?.(b)}}}
 mend(w,o)
}
// Neighbouring cells that lie in one plane make one slab.
function groups(P,ids,most=7){
 const left=new Set(ids),out=[];const side=c=>{const a=c.n.map(abs),k=a.indexOf(max(...a));return k===1&&a[1]<.94?(c.n[0]*c.n[1]>0?5:4)+(a[2]>a[0]?2:0):k===1?1:k*10+(c.mid[k]>0?1:0)}
 for(const id of ids){
  if(!left.has(id))continue;left.delete(id)
  const a=P.cells.get(id),g=[id],s=side(a),lo=[...a.lo],hi=[...a.hi],todo=[id]
  while(todo.length&&g.length<most){const c=P.cells.get(todo.shift());for(const [n,l] of [...c.links].sort((x,y)=>y[1]-x[1])){if(!left.has(n)||g.length>=most||l<.1)continue;const b=P.cells.get(n);if(b.area>.15&&side(b)!==s)continue;if([0,1,2].some(m=>max(hi[m],b.hi[m])-min(lo[m],b.lo[m])>P.span*3.3))continue;left.delete(n);g.push(n);todo.push(n);for(let m=0;m<3;m++){lo[m]=min(lo[m],b.lo[m]);hi[m]=max(hi[m],b.hi[m])}}}
  out.push(g)
 }
 return out
}
// Only what is in the air counts. Rubble that lies still never keeps the next wall from flying;
// how much may lie about is the business of tidy() in things.js.
const scraps=w=>{let n=0;for(const b of w.loose?.bodies||[])if(b.spec.scrap&&!b.sleep)n++;return n}
const roomFor=()=>120
function slabs(w,o,list,move,{shatter=0,owner=null}={}){
 const P=planOf(o),turn=turnOf(o),kind=kindOf(o);let n=scraps(w);const cap=roomFor(w)
 list.sort((a,b)=>b.length-a.length)
 for(const g of list){
  const cells=g.map(id=>P.cells.get(id)),area=cells.reduce((s,c)=>s+c.area,0),mid=[0,1,2].map(m=>(min(...cells.map(c=>c.lo[m]))+max(...cells.map(c=>c.hi[m])))/2),c=v(...mid)
  if(area<.05)continue
  if(n>=cap||area<.3||g.length===1&&R()<shatter){if(n<cap+20&&(n<cap||R()<.4))n+=debris(w,o,c,.5*P.span,v(),kind,area>.9?2:1,cells[0].tone);crumbs(w,placed(o,c),kind,4);continue}
  const key='slab:'+o.key+'~'+g.join('.'),spec=w.specFor(key),p=placed(o,v(...spec.at)),b=w.spawnThing(key,p,turn.clone().multiply(spec.lean));if(!b)continue
  b.sleep=false;b.moved=true;b.lite=true;b.broke=w.s.time;b.from=o.id;move(c,b,n);n++
 }
}
// ------------------------------------------------------------- support
// Weight goes straight down for nothing and sideways at a price. Whatever is
// too far from the ground by that reckoning cannot stay. When a storey has lost
// most of its walls, all that rests on it follows.
export function unsupported(w,o){
 const P=planOf(o),off=gone(w,o)
 // Trim that touches nothing even in a whole house stays while its surroundings do.
 P.floats??=new Set(reachless(P,o,none));return reachless(P,o,off).filter(id=>!P.floats.has(id)||!P.solid.some(c=>!off.has(c.id)&&c.id!==id&&!P.floats.has(c.id)&&hypot(...[0,1,2].map(m=>c.mid[m]-P.cells.get(id).mid[m]))<P.span*1.5))
}
function reachless(P,o,off){
 const kind=kindOf(o),far=reach[kind]*max(1,P.span/1.3)*(P.q.reach||1),cost=new Map(),open=[]
 for(const c of P.solid)if(!off.has(c.id)&&c.anchor){cost.set(c.id,0);open.push(c)}
 // Storeys: how much wall is left at each height, against how much there was.
 const H=P.sy,base=min(...P.solid.map(c=>c.ground)),rows=new Map();for(const c of P.solid){const k=floor((c.mid[1]-base)/H);if(abs(c.n[1])>.5)continue;let r=rows.get(k);if(!r)rows.set(k,r=[0,0]);r[1]+=c.area;if(!off.has(c.id))r[0]+=c.area}
 let limit=1e9;if(!o.fixture)for(const [k,[a,b]] of [...rows].sort((x,y)=>x[0]-y[0]))if(b>3&&a<b*.33){limit=base+(k+1)*H;break}
 while(open.length){
  let m=0;for(let i=1;i<open.length;i++)if(cost.get(open[i].id)<cost.get(open[m].id))m=i
  const c=open[m];open[m]=open[open.length-1];open.pop();const k=cost.get(c.id)
  for(const [n,l] of c.links){if(off.has(n))continue;const b=P.cells.get(n);if(b.area<=.02||b.mid[1]>limit)continue
   const dy=b.mid[1]-c.mid[1],flat=hypot(b.mid[0]-c.mid[0],b.mid[2]-c.mid[2]),e=k*(dy>.5*P.sy&&flat<.5*P.span?.8:1)+(dy>=0?flat*(dy>flat?.35:1):flat+1.5*-dy)*(l<.2?1.4:1);if(e>far)continue
   if(!(cost.get(n)<=e+1e-6)){const was=cost.has(n);cost.set(n,e);if(!was||!open.includes(b))open.push(b)}}
 }
 return P.solid.filter(c=>!off.has(c.id)&&!cost.has(c.id)).map(c=>c.id)
}
function settle(w,o){
 const P=planOf(o),ids=unsupported(w,o);if(!ids.length)return
 // Each part that hangs loose falls as a whole, one after the other.
 const left=new Set(ids),t=w.s.time;let k=0
 while(left.size){const [first]=left,g=[first],todo=[first];left.delete(first);while(todo.length)for(const n of P.cells.get(todo.pop()).links.keys())if(left.has(n)){left.delete(n);g.push(n);todo.push(n)}
  ;(o.falls??=[]).push({at:t+(g.length>12?.5:.12)+.18*R()+.08*k++,ids:g,big:g.length>12})
  if(g.length>12){const c=placed(o,v(...P.cells.get(first).mid));w.fx('crack',c,14);w.fx('strain',c,0)}}
}
function fall(w,o,f){
 const P=planOf(o),off=gone(w,o),ids=f.ids.filter(id=>!off.has(id));if(!ids.length)return
 // It tips to where it has the least under it.
 const cells=ids.map(id=>P.cells.get(id)),mid=[0,1,2].map(m=>cells.reduce((s,c)=>s+c.mid[m],0)/cells.length),low=min(...cells.map(c=>c.lo[1]));let tx=0,tz=0,n=0;for(const c of P.solid)if(!off.has(c.id)&&!ids.includes(c.id)&&c.hi[1]<low+P.sy*1.4){tx+=c.mid[0];tz+=c.mid[2];n++}
 const lean=n?v(mid[0]-tx/n,0,mid[2]-tz/n):v(R()-.5,0,R()-.5);lean.applyQuaternion(turnOf(o)).normalize()
 take(w,o,ids)
 if(w.p.away)return
 const turn=turnOf(o),c0=placed(o,v(mid[0],low,mid[2]))
 slabs(w,o,groups(P,ids,f.big?9:6),(c,b)=>{const out=v(c.x-mid[0],0,c.z-mid[2]).applyQuaternion(turn),h=max(0,c.y-low),k=f.big?.32:.15;b.vx=lean.x*(.3+k*h)+out.x*.12+(R()-.5)*.25;b.vz=lean.z*(.3+k*h)+out.z*.12+(R()-.5)*.25;b.vy=-.2;b.wx=lean.z*k*1.1+(R()-.5)*.35;b.wz=-lean.x*k*1.1+(R()-.5)*.35;b.wy=(R()-.5)*.25;b.owner=null},{shatter:.1})
 w.fx('land',c0,16);if(f.big){w.fx('thunder',c0,0);w.jar?.(clamp(1.1-hypot(c0.x-w.p.x,c0.z-w.p.z)/30))}
 for(let i=0,m=f.big?16:4;i<m;i++){const c=cells[R()*cells.length|0];dustAt(w,placed(o,v(c.mid[0],max(c.ground+.3,c.mid[1]*(i%2)),c.mid[2])),f.big?1.7:1,2)}
 // Whoever is under it is hit by the slabs themselves. Those inside have no time.
 if(f.big&&!o.fixture){const hit=a=>{const L=xf(inverse(o),v(a.x,a.y,a.z));return cells.some(c=>c.mid[1]>L.y+1&&abs(c.mid[0]-L.x)<P.span*.6&&abs(c.mid[2]-L.z)<P.span*.6)};for(const a of w.folk)if(a.hp>0&&hit(a))w.damage(a,60,'timber',false,v(a.x,a.y+1.3,a.z),v(.1,-1,0));if(hit(w.p))w.hitPlayer(30)}
 o.check=w.s.time+.3
}
export function collapse(w,o,n=v()){
 // The ground floor gives way, and everything above it has nothing left to stand on.
 const P=planOf(o);if(!P||ruinOf(w,o.id)?.fallen)return
 const off=gone(w,o),r=rng((o.mid.x*31+o.mid.z*17)|0),ids=P.solid.filter(c=>!off.has(c.id)&&c.mid[1]-c.ground<3&&c.hi[1]-c.ground>.7&&r()<.82).map(c=>c.id)
 breakOut(w,o,ids,{dir:n,force:.6});const rest=unsupported(w,o);if(rest.length)fall(w,o,{ids:rest,big:true})
 const q=ruinOf(w,o.id);if(!q.fallen){q.fallen=1;w.event('collapse',o.id);mend(w,o)}
}
// Chips that fly off and are gone. They cost next to nothing.
const crumbs=(w,p,kind,n)=>{if(w.silent)return;for(let i=0;i<n&&w.fxList.length<110;i++)w.fxList.push({kind:kind==='stone'?'dirt':'chip',p:v(p.x+(R()-.5)*.8,p.y+(R()-.5)*.8,p.z+(R()-.5)*.8),v:v((R()-.5)*5,1+3*R(),(R()-.5)*5),age:0,life:.7+.8*R(),s:.03+.07*R()})}
// Loose pieces of the right material, thrown from a place in the building.
function debris(w,o,L,r,n,kind,count,tone=null){
 const T=tones[kind],yaw=o.mat?Math.atan2(o.mat.elements[8],o.mat.elements[10]):0,own=tone?(min(255,tone[0]*255|0)<<16)+(min(255,tone[1]*255|0)<<8)+min(255,tone[2]*255|0):null
 for(let i=0;i<count;i++){
  const stone=kind==='stone'||kind==='timber'&&i%2===1,p=placed(o,v(L.x+(R()-.5)*r*1.7,max(.2,L.y+(R()-.5)*r*1.6),L.z+(R()-.5)*r*1.7)),near=c=>own!=null&&i%2===0?own:c
  const key=stone?'block:'+[(.2+.06*(R()*6|0)).toFixed(2),(.14+.05*(R()*4|0)).toFixed(2),(.18+.06*(R()*5|0)).toFixed(2),near(kind==='stone'?T[i%3]:0xcdb48c),kind==='stone'?1:0]:'beam:'+[(.08+.04*(R()*4|0)).toFixed(2),(.05+.03*(R()*3|0)).toFixed(2),(clamp(r*(.7+R()*.9),.4,2.2)).toFixed(1),near(T[i%3===0?0:2])]
  const b=w.spawnThing(key,p,new Quaternion().setFromAxisAngle(v(R()-.5,R()-.5,R()-.5).normalize(),yaw+R()*2));b.sleep=false;b.moved=true;b.lite=true;b.broke=w.s.time;b.from=o.id;b.vx=n.x*(1+2.6*R())+(R()-.5)*2;b.vz=n.z*(1+2.6*R())+(R()-.5)*2;b.vy=.4+1.4*R();b.wx=(R()-.5)*6;b.wy=(R()-.5)*5;b.wz=(R()-.5)*6
 }
 return count
}
// A slab that lands hard breaks along its cells. A single cell goes to pieces.
export function slabLands(w,b,speed){
 if(b.gone||b.spec.name!=='slab'||w.s.time-(b.broke||0)<.18||speed<(b.spec.cells.length>1?3.6:6.2))return
 ;(w.cracks??=[]).push([b,speed])
}
// A weapon, a spell or a blast breaks what already lies about still smaller.
export const smashSlab=(w,b)=>{if(b.spec.name==='slab'&&!b.gone&&w.s.time-(b.broke||0)>.15)(w.cracks??=[]).push([b,7])}
function crackSlab(w,b,speed){
 if(b.gone)return
 const {plan:P,cells,okey}=b.spec,ids=cells,many=scraps(w)>roomFor(w),o={key:okey,mat:null,type:null,id:b.from||'',mid:b.c}
 const e=w.loose.matrix(b),whole=mul(e,b.spec.offset),kind=kindOf(objectOf(w,b.from)||o),spin=b.q.clone().multiply(b.spec.lean.clone().invert())
 w.fx(kind==='stone'?'tap':'crack',b.c,6);dustAt(w,b.c.clone(),.8+.2*ids.length,2)
 if(ids.length===1||many&&ids.length<3){const T=P.cells.get(ids[0]);w.loose.remove(b);if(!many||R()<.4)debris(w,{...o,mat:at(b.c.clone().add(v(0,.1,0)))},v(),.45*P.span,v(b.vx*.12,0,b.vz*.12),kind,many?1:2,T.tone);crumbs(w,b.c,kind,5);return}
 // Split in two or three along the longer side.
 const list=ids.map(id=>P.cells.get(id)),span=[0,1,2].map(m=>max(...list.map(c=>c.mid[m]))-min(...list.map(c=>c.mid[m]))),ax=span.indexOf(max(...span));list.sort((a,c)=>a.mid[ax]-c.mid[ax]);const n=many?2:min(speed>6?3:2,list.length),parts=Array.from({length:n},(_,i)=>list.slice(floor(i*list.length/n),floor((i+1)*list.length/n)).map(c=>c.id))
 w.loose.remove(b);for(const g of parts){const key='slab:'+okey+'~'+g.join('.'),s=w.specFor(key),p=v(...s.at).applyMatrix4(whole),c=w.spawnThing(key,p,spin.clone().multiply(s.lean)),r=sub(p,b.c);c.sleep=false;c.moved=true;c.lite=true;c.broke=w.s.time;c.from=b.from;c.char=b.char;c.vx=b.vx*.5+b.wy*r.z-b.wz*r.y+r.x*.5;c.vy=b.vy*.25+.3;c.vz=b.vz*.5+b.wx*r.y-b.wy*r.x+r.z*.5;c.wx=b.wx*.7+(R()-.5);c.wy=b.wy*.5;c.wz=b.wz*.7+(R()-.5)}
}
// ------------------------------------------------------------- walls and rooms
export function mend(w,o){
 const q=ruinOf(w,o.id),room=w.town.rooms.find(r=>r.id===o.id),t=w.town;o.torn=null
 const own=o.fixture?b=>!b.body&&yards[b.id]===o.id&&hypot(b.x-o.mid.x,b.z-o.mid.z)<o.radius+6:b=>b.id===o.id&&!b.body
 if(!o.walls)o.walls=t.boxes.filter(b=>own(b)&&!b.furniture&&!b.cut)
 if(!o.solids)o.solids=t.boxes.filter(b=>own(b)&&b.furniture)
 const all=new Set([...o.walls,...o.solids,...(o.stand||[])])
 o.stand=q?.lost.length?standing(w,o):o.walls
 t.boxes=t.boxes.filter(b=>!all.has(b)).concat(o.stand,q?.fallen?[]:o.solids)
 if(room){room.breached=!!q?.lost.length;room.fallen=!!q?.fallen;const d=room.door;if(d&&!d.gone&&q?.lost.length){const P=planOf(o),c=xf(inverse(o),d.c),s=P.solid.filter(e=>abs(e.mid[0]-c.x)<1.3&&abs(e.mid[2]-c.z)<.9&&e.mid[1]<3.2&&e.hi[1]-e.ground>.5),off=gone(w,o);if(s.filter(e=>off.has(e.id)).length>s.length*.34){d.gone=true;w.unhinge?.(d)}}else if(d?.gone&&!q?.lost.length)d.gone=false}
 t.revision=(t.revision||0)+1
}
// The blocks people walk into, cut by the same cells as what is seen.
function standing(w,o){
 const P=planOf(o),off=gone(w,o),out=[],inv=inverse(o),solid=P.solid
 const lost=(x,y,z,thick)=>{const L=xf(inv,v(x,y,z)),s=P.nearest(L.x,L.y,L.z);if(P.cells.get(s[3])?.area>.02)return off.has(s[3]);let best=null,d0=thick?1e9:2.2;for(const c of solid){const d=hypot(c.mid[0]-L.x,c.mid[1]-L.y,c.mid[2]-L.z);if(d<d0){d0=d;best=c}}return best?off.has(best.id):false}
 for(const b of o.walls){
  const lx=b.maxX-b.minX,lz=b.maxZ-b.minZ,ground=max(b.y0,w.land.ground(b.x,b.z)),tall=b.y1-ground,step=tall>9?2:.8,thick=min(lx,lz)>1.2,unit=thick?1:.38,nx=lx>=lz||thick?max(1,Math.ceil(lx/unit)):1,nz=lz>lx||thick?max(1,Math.ceil(lz/unit)):1,bands=max(1,Math.ceil(tall/step));let was=null,open=[]
  for(let j=0;j<bands;j++){
   const y0=j?ground+j*tall/bands:b.y0,y1=ground+(j+1)*tall/bands,ym=ground+(j+.5)*tall/bands,runs=[]
   for(let k=0;k<nz;k++){let from=-1;for(let i=0;i<=nx;i++){const stays=i<nx&&!lost(b.minX+(i+.5)*lx/nx,ym,b.minZ+(k+.5)*lz/nz,thick);if(stays&&from<0)from=i;if(!stays&&from>=0){runs.push([from,i,k,k+1]);from=-1}}}
   // Rows of equal length join up again, and so do storeys.
   const rows=[];for(const r of runs){const l=rows.find(l=>l[0]===r[0]&&l[1]===r[1]&&l[3]===r[2]);if(l)l[3]=r[3];else rows.push(r)}
   const key=rows.join(';');if(key===was){for(const q of open)q.y1=y1;continue}
   was=key;open=rows.map(([a,c,d,e])=>{const minX=b.minX+a*lx/nx,maxX=b.minX+c*lx/nx,minZ=b.minZ+d*lz/nz,maxZ=b.minZ+e*lz/nz;return {...b,cut:1,minX,maxX,minZ,maxZ,x:(minX+maxX)/2,z:(minZ+maxZ)/2,y0,y1}});out.push(...open)
  }
 }
 return out
}
// ------------------------------------------------------------- what is seen
const paint=(t,k)=>(min(255,t[0]*k*255|0)<<16)+(min(255,t[1]*k*255|0)<<8)+min(255,t[2]*k*255|0)
// Under every place that fell lies a heap in the colours of what fell there.
function heap(m,P,off,kind){
 const r=rng(991),piles=new Map()
 for(const c of P.solid){
  if(!off.has(c.id)||c.area<.25)continue
  const k=floor(c.mid[0]/1.1)+','+floor(c.mid[2]/1.1),n=piles.get(k)||0;piles.set(k,n+1);if(n>5)continue
  const h=min(.62,.13*n),g=c.ground,count=n?4:7
  for(let i=0;i<count;i++){
   const a=r()*TAU,q=.95*Math.sqrt(r()),x=c.mid[0]*1.06+sin(a)*q,z=c.mid[2]*1.06+cos(a)*q,y=g+h*(1-.5*q)+.03,col=paint(c.tone,.55+.6*r())
   if(kind!=='stone'&&i%3===0){const l=.35+.9*r(),b=r()*TAU,t=(r()-.5)*.5;m.beam(v(x-sin(b)*l/2,y+.05-t*l*.4,z-cos(b)*l/2),v(x+sin(b)*l/2,y+.09+t*l*.4,z+cos(b)*l/2),.07+.09*r(),.05+.06*r(),tint(tones[kind][i%2?0:2],.6+.5*r()),M.wood)}
   else clod(m,r,x,y,z,.1+.24*r()*r()+.05,col)
  }
 }
}
const clod=(m,r,x,y,z,k,c)=>m.local(at(v(x,y,z),r()*TAU,(r()-.5)*1.4,(r()-.5)*1.4),()=>{const a=k*(.8+.5*r()),b=k*(.5+.4*r()),d=k*(.7+.5*r()),P=[[-a,0,-d*.7],[a*.8,0,-d],[a,0,d*.6],[-a*.6,0,d]].map(p=>v(...p)),t=v(a*(r()-.5),b*1.5,d*(r()-.5)),u=v(a*(r()-.5),-b,d*(r()-.5));for(let i=0;i<4;i++){m.tri(P[(i+1)%4],P[i],t,tint(c,.85+.3*r()),M.rock);m.tri(P[i],P[(i+1)%4],u,c,M.rock)}})
export function tornMesh(w,o,which){
 const P=planOf(o),off=gone(w,o),store=o.torn??={};if(store[which])return store[which]
 const m=new Mesh()
 if(which==='heap'){heap(m,P,off,kindOf(o));return store.heap=m.pack()}
 const g=gather(P,which,[...P.cells.keys()].filter(id=>!off.has(id)));m.v=g.v;m.i=g.i
 if(which==='glass')m.vapor=true
 return store[which]=m.pack()
}
// ------------------------------------------------------------- rebuilding
// Puts one cell back, always from the ground up. True when the house is whole.
export function restore(w,o,peek=false,skip=0,only=null){
 const q=ruinOf(w,o.id);if(!q)return true
 const P=planOf(o),off=gone(w,o),order=[];let best=null
 for(const id of only!=null&&q.lost.includes(only)?[only]:q.lost){const c=P.cells.get(id);if(!c){q.lost=q.lost.filter(x=>x!==id);o.goneN=-1;return false}let held=c.anchor;if(!held)for(const n of c.links.keys())if(!off.has(n)&&P.cells.get(n).area>.02){held=true;break}const k=c.mid[1]-c.ground+(held?0:50)+c.id%7*.02;order.push([k,c])}
 order.sort((a,b)=>a[0]-b[0]);best=order[min(skip,order.length-1)]?.[1]||null;if(peek)return best
 if(best){q.lost=q.lost.filter(id=>id!==best.id);o.goneN=-1}
 if(q.fallen){const left=gone(w,o);let up=0;for(const c of P.solid)if(!left.has(c.id)&&!(c.anchor&&c.hi[1]-c.ground<.4))up+=c.area;if(up>P.total*.7){q.fallen=0;w.refurnish?.(o.id)}}
 if(!q.lost.length){delete w.s.ruins[w.s.zone+o.id];mend(w,o);w.event('mended',o.id);return true}
 mend(w,o);return best
}
// Older saves kept round holes instead of cells.
export function convert(w,o){
 const q=ruinOf(w,o.id);if(!q||q.lost)return
 const P=planOf(o);q.lost=[];if(q.fallen)q.lost=P.solid.filter(c=>c.hi[1]-c.ground>1).map(c=>c.id);else for(const [x,y,z,r] of q.cuts||[])for(const c of P.solid)if(!(c.anchor&&c.hi[1]-c.ground<.35)&&hypot(c.mid[0]-x,c.mid[1]-y,c.mid[2]-z)<r&&!q.lost.includes(c.id))q.lost.push(c.id)
 delete q.cuts;delete q.soft;q.hurt={};q.fallen=q.fallen?1:0;if(!q.lost.length)delete w.s.ruins[w.s.zone+o.id]
}
// ------------------------------------------------------------- houses on fire
export function torch(w,o,p,owner){
 const kind=stuff[o.type];if(!kind||!rooms[o.type]||kind==='stone'||(w.air?.rain||0)>.45||o.blaze||ruinOf(w,o.id)?.fallen)return false
 o.warm=(o.warm||0)+1;if(o.warm<2)return false
 o.blaze={born:w.s.time,owner,spots:[xf(inverse(o),p)],next:2.4,eat:12};w.fx('ember',p,8);return true
}
export function stepBlazes(w,dt){
 const t=w.s.time
 stepWaitingWalls(w)
 // The next house is taken apart in thought while the traveller walks up to it.
 if((w.spare==null?w.number%2===0:w.spare>0)&&!w.silent){let best=null,d0=30;for(const o of w.town.objects)if(o.key&&!planned(o.key)){const d=hypot(o.mid.x-w.p.x,o.mid.z-w.p.z)-o.radius*.7;if(d<d0){d0=d;best=o}}if(best&&!sendPlan(best.key))plan(best.key,w.spare??(w.heavy?2:3.5));if(w.spare!=null)w.spare=0}
 // So are the pieces its furniture would break into, one kind at a time.
 if(w.number%8===4&&!w.silent&&w.loose){const b=w.loose.near(w.p.x,w.p.z,11).find(b=>b.room&&!b.spec.scrap&&!b.spec.carcass&&!w.warmed?.has(b.kind));if(b){(w.warmed??=new Set()).add(b.kind);w.warmThing?.(b.kind)}}
 if(w.cracks?.length){const l=w.cracks;w.cracks=[];for(const [b,s] of l.slice(0,5))crackSlab(w,b,s)}
 for(const o of w.town.objects){
  if(o.falls?.length){const due=o.falls.filter(f=>f.at<=t);if(due.length){o.falls=o.falls.filter(f=>f.at>t);for(const f of due)fall(w,o,f)}}
  if(o.check&&o.check<=t){o.check=0;settle(w,o)}
  const f=o.blaze;if(!f)continue
  const Q=rooms[o.type],age=t-f.born,rain=w.air?.rain||0,U=Q.U||0,top=Q.H+U
  if(rain>.5){f.wet=(f.wet||0)+dt;if(f.wet>9){o.blaze=null;o.warm=0;continue}}
  if(age>f.next&&f.spots.length<20){f.next=age+max(.7,2.3-f.spots.length*.09);const s=f.spots[R()*f.spots.length|0],a=R()*TAU;let x=s.x+sin(a)*1.3,z=s.z+cos(a)*1.3,y=min(top+Q.R*.8,s.y+.35+1.1*R());if(y<top){if(abs(abs(x)-Q.w)<abs(abs(z)-Q.d)){x=Math.sign(x)*(Q.w+.1);z=clamp(z,-Q.d,Q.d)}else{z=Math.sign(z)*(Q.d+.1);x=clamp(x,-Q.w,Q.w)}}else{const k=1-(y-top)/(Q.R+.01);x=clamp(x,-Q.w*k-.3,Q.w*k+.3);z=clamp(z,-Q.d,Q.d)}f.spots.push(v(x,y,z))}
  if(age>f.eat){f.eat=age+.9;const s=f.spots[R()*f.spots.length|0];breach(w,o,v(s.x,s.y,s.z),.6+.6*R()+min(.6,age/90),null,null)
   // The frame burns through in the end, wherever the flames have been.
   if(age>50){const e=f.spots[R()*f.spots.length|0];breach(w,o,v(e.x,e.y,e.z),.7,null,null,true)}if(age>105)collapse(w,o)
   if(ruinOf(w,o.id)?.fallen){for(const s of f.spots.slice(0,8)){const p=xf(o.mat,s);w.igniteAt?.(p.x,p.z,f.owner)}o.blaze=null;continue}}
  if(w.number%40===0){for(const s of f.spots)if(s.y<1.6){const p=xf(o.mat,s);w.igniteAt?.(p.x,p.z,f.owner);for(const b of w.loose.near(p.x,p.z,1))w.kindleThing?.(b,f.owner)}const c=xf(o.mat,v());for(const a of w.folk)if(a.hp>0&&hypot(a.x-c.x,a.z-c.z)<13)a.scared=t+6;const L=xf(inverse(o),v(w.p.x,w.p.y,w.p.z));if(age>9&&abs(L.x)<Q.w&&abs(L.z)<Q.d)w.hitPlayer(5)}
 }
}
