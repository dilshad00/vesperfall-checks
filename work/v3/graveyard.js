import {v,abs,min,max,clamp,lerp,smooth,sin,cos,hypot,dist,hash,rng,PI,TAU,UP,tint,blend} from './core'
import {Mesh,MAT as M} from './mesh'
import {trail,onEastRoad,river,shore,trodden,bridges} from './layout'
import {wayAt,onLane,inPasture,wheatAt,waterAt,homes,LONE} from './places'
import {roadAt,siteAt} from './beyond'
import {gameHours} from './decay'
import {C} from './dirt'
import {scatterTree} from './wilds'
// Where the dead of a settlement lie. The people choose an open field outside
// the houses, fell what grows on it, pry out the stones, make it level and
// fence it, before the first grave is dug. A full field is followed by a
// larger one, farther away. Everything about a field is kept in s.fields.
export const HEARTS={bell:{x:13,z:11,name:'Bellwick'},salt:{x:132,z:21,name:'Saltmere'},farm:{x:38,z:12,name:'Harrow Farm'},high:{x:-115,z:-129,name:'Frosthold'},hollow:{x:-43,z:33.5,name:'Newhollow'},lane:{x:-70,z:36,name:'Goldleaf Lane'}}
export const YARDS={lone:{x:-17.9,z:25.75,name:'the hill',bare:true}}
export const DEEP=1.12
const ROW=3.2,COL=2.3
export function syncYards(s){for(const k in YARDS)if(k!=='lone'&&!s.fields?.[k])delete YARDS[k];for(const [k,f] of Object.entries(s.fields||{}))YARDS[k]=f}
export const spot=(yard,slot)=>{const q=YARDS[yard];if(!q)return {x:0,z:0};if(q.bare)return {x:q.x-2.1+(slot%4)*1.4,z:q.z-1.75+(Math.floor(slot/4)%3)*2.35};return {x:q.x+(slot%q.cols-(q.cols-1)/2)*COL,z:q.z-q.hz+1.9+Math.floor(slot/q.cols)*ROW}}
export const room=f=>f.cols*f.rows
export const gate=f=>({x:f.x,z:f.z+f.hz})
const inside=(f,x,z,m=0)=>abs(x-f.x)<f.hx+m&&abs(z-f.z)<f.hz+m
// Growth and stones give way as the work goes from the gate to the back.
export function cleared(s,x,z){for(const k in s.fields||{}){const f=s.fields[k];if(inside(f,x,z,1)&&(f.stage>1||f.stage===1&&z>f.z+f.hz-f.k*2*f.hz))return true}return false}
// The levelled field once it belongs to the land, with a soft edge.
export function padded(s,x,z,y){for(const k in s.fields||{}){const f=s.fields[k];if(!f.pad)continue;const e=max(abs(x-f.x)-f.hx,abs(z-f.z)-f.hz);if(e<3)y=lerp(f.y,y,smooth(0,3,e))}for(const f of s.lots||[]){const e=max(abs(x-f.x)-f.hx,abs(z-f.z)-f.hz);if(e<3.4)y=lerp(f.y,y,smooth(0,3.4,e))}return y}
// Building ground: what grows there is felled, and the slope becomes level with soft edges.
export function glade(w,x,z,R){for(const o of growing(w,{x,z,hx:R,hz:R}))if(hypot(o.x-x,o.z-z)<R)fellAt(w,o,true)}
export function prepare(w,f){(w.s.lots??=[]).push(f);for(const o of growing(w,f))fellAt(w,o,true);sow(w,f)}
function open(w,x,z){
 const l=w.land;if(l.deck(x,z)!=null||waterAt(x,z)||x>shore(z)-9||l.base(x,z)<.2)return false
 if(abs(z-river(x))<8||abs(x-trail(z))<4||onEastRoad(x,z)<4.5||roadAt(x,z)<4||wayAt(x,z).d<3||onLane(x,z,3)||trodden(x,z)||inPasture(x,z)||wheatAt(x,z)||siteAt(x,z))return false
 return true
}
// The best field round a settlement, or null.
export function seek(w,town,n){const q=search(w,town,n);let r;while(!(r=q.next()).done);return r.value}
// The search looks at hundreds of places. It is made ahead, a little in each step, the nearest
// settlement first, so that nobody's death makes the picture stand still.
export function seekAhead(w){
 const s=w.s;if(w.silent||s.zone||w.p.away)return;const fields=Object.keys(s.fields||{}).length;let q=w.ahead;if(!q||q.fields!==fields)q=w.ahead={fields,found:{},town:null,work:null,done:false}
 if(q.done)return;if(!q.work){const left=Object.keys(HEARTS).filter(t=>!(t in q.found)&&!s.fields?.[t]).sort((a,b)=>hypot(HEARTS[a].x-w.p.x,HEARTS[a].z-w.p.z)-hypot(HEARTS[b].x-w.p.x,HEARTS[b].z-w.p.z));if(!left.length){q.done=true;return}q.town=left[0];q.work=search(w,q.town,0)}
 const t=performance.now();do{const r=q.work.next();if(r.done){q.found[q.town]=r.value;q.work=null;return}}while(performance.now()-t<.35)
}
function* search(w,town,n){
 const H=HEARTS[town],cols=n?7:4,rows=n?6:3,hx=cols*COL/2+.35,hz=rows*ROW/2+1.1,all=[...w.town.objects.map(o=>({x:o.mid.x,z:o.mid.z,r:o.radius||3})),...homes.map(h=>({x:h.x,z:h.z,r:5})),...(LONE||[]).map(h=>({x:h.x,z:h.z,r:5}))],taken=Object.values(w.s.fields||{})
 let best=null
 for(let r=n?95:24;r<=(n?185:140);r+=n?9:5)for(let a=0;a<30;a++){
  yield
  const x=Math.round(H.x+sin(a*TAU/30)*r),z=Math.round(H.z+cos(a*TAU/30)*r);if(!open(w,x,z))continue
  if(all.some(o=>abs(o.x-x)<hx+o.r+3&&abs(o.z-z)<hz+o.r+3)||taken.some(f=>abs(f.x-x)<hx+f.hx+6&&abs(f.z-z)<hz+f.hz+6)||w.wilds.rocks.some(o=>abs(o.x-x)<hx+o.rad+1&&abs(o.z-z)<hz+o.rad+1))continue
  let lo=1e9,hi=-1e9,sum=0,k=0,ok=true;for(let i=-3;i<=3&&ok;i++)for(let j=-3;j<=4;j++){const X=x+i/3*(hx+1),Z=z+j/3*(hz+1);if(!open(w,X,Z)){ok=false;break}const y=w.land.base(X,Z);lo=min(lo,y);hi=max(hi,y);sum+=y;k++}
  if(!ok||hi-lo>(n?3.4:5.6)||best&&(hi-lo)*(n?7:4)+r*(n?.09:.3)>best.score)continue
  // The way there may not lead through water.
  for(let i=1;i<14&&ok;i++){const X=lerp(H.x,x,i/14),Z=lerp(H.z,z,i/14),q=waterAt(X,Z);if(q&&w.land.base(X,Z)<q.y-.25&&!bridges.some(b=>abs(X-b)<4)||abs(Z-river(X))<3)ok=false}
  if(!ok)continue
  const score=(hi-lo)*(n?7:4)+r*(n?.09:.3)+hash(x,z);if(!best||score<best.score)best={score,x,z,y:Math.round((lo+hi)*50)/100}
 }
 return best&&{key:town+(n?n+1:''),town,n,x:best.x,z:best.z,y:best.y,hx,hz,cols,rows,name:n?'the '+['','new','far','last'][min(3,n)]+' field of '+H.name:H.name,stage:0,k:0,cairn:0,at:gameHours(w.s)}
}
// A free place, founding a field when there is none.
export function plot(w,town){
 const s=w.s;s.fields??={}
 for(let n=0;n<9;n++){
  const key=town+(n?n+1:'');let f=s.fields[key]
  if(!f){const q=w.ahead,o=!n&&q?.fields===Object.keys(s.fields).length&&q.found[town];f=o?{...o,at:gameHours(s)}:seek(w,town,n);if(!f)break;s.fields[key]=f;syncYards(s);w.record(n?'The burial ground of '+HEARTS[town].name+' is full. Its people have chosen a larger field, farther out.':'The people of '+HEARTS[town].name+' have chosen a field for their dead.');w.event('field',key)}
  const used=new Set([...(s.graves||[]),...(s.burials||[]),...(s.opened||[])].filter(g=>g.yard===key).map(g=>g.slot));for(let i=0;i<room(f);i++)if(!used.has(i))return {yard:key,slot:i}
 }
 // No land left: the oldest grave makes room.
 const key=Object.keys(s.fields).filter(k=>s.fields[k].town===town).pop()||Object.keys(s.fields)[0];if(!key)return null
 const old=(s.graves||[]).findIndex(g=>g.yard===key);return {yard:key,slot:old<0?0:s.graves.splice(old,1)[0].slot}
}
// ---- shaping
// A crumb of loose earth stays on everything that was worked, so it looks and counts as bare.
function setTo(d,i,j,h){const c=d.make(i,j),o=d.o,e=h-(c.base||d.under(c))[o];c.cut[o]=max(0,-e)+.025;c.loose[o]=max(0,e)+.025;d.touch(c,i,j)}
const box=(x,z,a,b,f)=>{for(let j=Math.ceil((z-b)/C);j*C<=z+b;j++)for(let i=Math.ceil((x-a)/C);i*C<=x+a;i++)f(i,j,(i*C-x)/a,(j*C-z)/b)}
const bump=(i,j)=>(hash(i*.7,j*.9)-.5)
const flat=(w,f,x,z)=>f.pad||f.stage>=3?f.y:w.land.base(x,z)
// A real grave: straight walls, as deep as it has been dug, and the earth beside it.
export function trench(w,yard,slot,deep,full=0){
 const f=YARDS[yard],d=w.land.dirt,k=spot(yard,slot);if(!f||f.bare)return
 const e=deep*(1-full);box(k.x,k.z,.47,1.08,(i,j)=>setTo(d,i,j,flat(w,f,i*C,j*C)-DEEP*e+bump(i,j)*.05*min(1,e*4)))
 const heap=clamp(deep-full);box(k.x+1.14,k.z-.05,.62,1.1,(i,j,a,b)=>{const u=a*a+b*b;if(u<1)setTo(d,i,j,flat(w,f,i*C,j*C)+.62*heap*(1-u)**.8*(1+.5*bump(i,j)))})
 d.holds=(d.holds||[]).filter(h=>h.id!==yard+slot);if(e>.02)d.holds.push({id:yard+slot,x0:k.x-.9,x1:k.x+.9,z0:k.z-1.5,z1:k.z+1.5})
}
export function mound(w,yard,slot,have=true){
 const f=YARDS[yard],d=w.land.dirt,k=spot(yard,slot);if(!f||f.bare)return
 box(k.x+1.14,k.z-.05,.66,1.14,(i,j)=>{if(abs(i*C-k.x)>.6)setTo(d,i,j,flat(w,f,i*C,j*C))})
 box(k.x,k.z,.6,1.24,(i,j,a,b)=>{const u=a*a*a*a+b*b*b*b;setTo(d,i,j,flat(w,f,i*C,j*C)+(have&&u<1?.24*(1-u)**.6*(1+.4*bump(i,j)):have?0:-.0))})
 d.holds=(d.holds||[]).filter(h=>h.id!==yard+slot)
}
const tilesAnew=(w,f)=>{const l=w.land;for(const [k,t] of l.tiles)if(abs(t.x-f.x)<f.hx+12&&abs(t.z-f.z)<f.hz+12){t.dense=t.thin=t.sparse=null}l.shrubs?.clear();l.revision=(l.revision||0)+1}
// Work that nobody has to watch is done at once.
export function finish(w,f){
 for(const o of growing(w,f))fellAt(w,o,true)
 f.stage=4;f.k=1;f.cairn=max(f.cairn,8);f.done??=gameHours(w.s);sow(w,f)
}
// Grass grows back over the levelled field: from now on it is simply part of the land.
export function sow(w,f){
 const l=w.land,d=l.dirt;f.pad=true;l.H.clear();for(const c of d.chunks.values())c.base=null
 box(f.x,f.z,f.hx+3.2,f.hz+3.2,(i,j)=>{const c=d.find(i,j);if(c&&(c.cut[d.o]||c.loose[d.o])){c.cut[d.o]=c.loose[d.o]=0;d.touch(c,i,j)}})
 for(const [k,t] of l.tiles)if(abs(t.x-f.x)<f.hx+13&&abs(t.z-f.z)<f.hz+13)l.tiles.delete(k)
 l.shrubs?.clear();l.revision=(l.revision||0)+1
 for(const g of w.s.graves||[])if(g.yard===f.key)mound(w,g.yard,g.slot)
}
const growing=(w,f)=>{
 // The woods are only known round the traveller. Look up what grows here in any case.
 const W=w.wilds;for(let i=Math.floor((f.x-f.hx)/4.54)-1;i<=(f.x+f.hx)/4.54+1;i++)for(let j=Math.floor((f.z-f.hz)/4.54)-1;j<=(f.z+f.hz)/4.54+1;j++)if(!W.trees.has('0,'+i+','+j))W.plant(scatterTree(i,j,w.land))
 return [...w.wilds.trees.values()].filter(o=>inside(f,o.x,o.z,1.2))}
function fellAt(w,o,gone){w.s.stumps[o.id]='out';delete w.s.cuts[o.id];w.wilds.trees.delete(o.id);if(gone)for(const b of w.timber.bodies.filter(b=>b.tree?.id===o.id))w.timber.remove(b);w.wilds.revision=(w.wilds.revision||0)+1}
// ------------------------------------------------------------- the work, one pair of hands at a time
export function labour(w,a,dt,walk,f,i,n,tools){
 const {face,pause,begin}=tools,t=w.s.time,near=!w.silent&&dist(w.p,f)<110,quick=near?1:4
 if(f.stage===0){
  // Fell every tree, clear the trunk away, then grub out the stump.
  const all=growing(w,f);if(!all.length){f.stage=1;f.k=0;return false}
  let o=all.find(o=>o.id===a.job)||all.filter(o=>!w.folk.some(b=>b!==a&&b.job===o.id)).sort((p,q)=>dist(p,a)-dist(q,a))[0]||all[0];a.job=o.id;o.blows??=0
  const A=Math.atan2(a.x-o.x,a.z-o.z),R=o.rad+.75,to=v(o.x+sin(A)*R,0,o.z+cos(A)*R);if(!walk(w,a,dt,to,'Clearing the field',.3,1.7))return true
  face(o.x,o.z);if(a.actionLocked)return true
  if(!o.felled){
   if(o.blows<6){begin(w,a,'fell',1.2/quick,v(o.x,a.y+.85,o.z),{});a.task='Felling a tree for the burial ground';o.blows++;if(near)w.fx('chop',v(o.x,a.y+.9,o.z),4);return true}
   // It falls where nobody stands.
   let way=null,b=-1;for(let k=0;k<12;k++){const e=k*TAU/12,X=o.x+sin(e)*4.5,Z=o.z+cos(e)*4.5,g=min(9,...w.folk.map(p=>hypot(p.x-X,p.z-Z)),hypot(w.p.x-X,w.p.z-Z));if(g>b){b=g;way=v(sin(e),0,cos(e))}}
   // Trunks only move near the traveller. Elsewhere the tree is simply cut up.
   if(!near){fellAt(w,o,true);a.job=null;return true}
   w.timber.fall(o,a,way,o.p);o.fellAt=t;return true
  }
  if(t-(o.fellAt||0)<3.4/quick){pause('idle','Watching it fall');return true}
  if(o.blows<9){begin(w,a,'buck',1.7/quick,v(o.x,a.y+.45,o.z),{});a.task='Cutting it up';o.blows++;return true}
  if(o.blows<12){pause('delve','Digging out the stump');if(t-(a.lastDig||0)>1.6/quick){a.lastDig=t;o.blows++;w.land.dirt.scoop(o.x,o.z,.55,.14);if(near)w.fx('dig',v(o.x,a.y+.2,o.z),6)}return true}
  const x=o.x,z=o.z;fellAt(w,o,true);a.job=null;w.land.dirt.mend(x,z,.8);return true
 }
 if(f.stage===1){
  // Side by side towards the back, prying out stones and roots.
  const x=f.x+((i+.5)/n*2-1)*(f.hx-.8),z=f.z+f.hz-.8-f.k*(2*f.hz-1.6);if(!walk(w,a,dt,v(x,0,z+.5),'Clearing stones from the field',.35,1.5))return true
  face(x,z-1);pause('delve','Prying out stones');if(t-(a.lastDig||0)>1.9/quick){a.lastDig=t;f.k=min(1,f.k+.06/Math.sqrt(n));if(hash(Math.floor(t*3),i)>.45)f.cairn=min(26,f.cairn+1);if(near)w.fx(f.cairn%2?'tap':'dig',v(x,a.y+.2,z-.4),6);tilesAnew(w,f)}
  if(f.k>=1){f.stage=2;f.k=0;tilesAnew(w,f)}return true
 }
 if(f.stage===2){
  // The high side is dug away and thrown to the low side, bed after bed.
  const X=Math.max(4,Math.round(f.hx/1.15)),Z=Math.max(5,Math.round(f.hz/1.15)),beds=X*Z;if(a.bed==null&&dist(a,f)>26)return !walk(w,a,dt,v(gate(f).x,0,gate(f).z+1),'Going to work on the field',2,1.9)||true
  if(a.bed==null||a.bedOfField!==f.key){a.bed=min(beds,f.next??0);f.next=a.bed+1;a.bedOfField=f.key;a.dug=0}
  if(a.bed>=beds){if(!w.folk.some(b=>b!==a&&b.hp>0&&b.bedOfField===f.key&&b.bed<beds&&b.duty===a.duty&&dist(b,f)<34)){level(w,f,9);f.stage=3;f.k=0;f.next=0;for(const b of w.folk)b.bed=null;w.land.revision=(w.land.revision||0)+1}pause('idle','Resting on the spade');return true}
  const j=Math.floor(a.bed/X),q=j%2?X-1-a.bed%X:a.bed%X,x=f.x-f.hx+(q+.5)*2*f.hx/X,z=f.z+f.hz-(j+.5)*2*f.hz/Z
  if(!walk(w,a,dt,v(x,0,z+.9),'Levelling the field',.35,1.5))return true
  face(x,z);const y=w.land.floor(x,z);pause('delve',y>f.y+.05?'Digging the high side away':'Filling the low side');if(t-(a.lastDig||0)>1.15/quick){a.lastDig=t;a.dug++;grade(w,f,x,z,1.75,.34);if(near){w.fx('dig',v(x,y+.1,z),5);const d=w.land.dirt;for(let k=0;k<6;k++)d.fling(x,y+.35,z,(Math.random()-.5)*2.4,1.6+Math.random(),(Math.random()-.5)*2.4,.0009)}if(a.dug>=(quick>1?1:3)){a.bed=null;f.k=min(1,(f.next||0)/beds)}}
  return true
 }
 if(f.stage===3){
  const e=(f.k*4)%4,s=((i+.5)/n+f.k)%1*4,P=s<1?[-1+2*s,-1]:s<2?[1,-1+2*(s-1)]:s<3?[1-2*(s-2),1]:[-1,1-2*(s-3)],x=f.x+P[0]*(f.hx+.1),z=f.z+P[1]*(f.hz+.1)
  if(!walk(w,a,dt,v(x-P[0]*.7,0,z-P[1]*.7),'Setting the fence',.4,1.7))return true
  face(x,z);if(a.actionLocked)return true;begin(w,a,'hammer',.9/quick,v(x,a.y+.9,z),{});a.task='Setting the fence';if(near)w.fx('tap',v(x,a.y+.9,z),2);f.k=min(1,f.k+.055);if(f.k>=1){f.stage=4;f.done=gameHours(w.s);w.event('field ready',f.key)}return true
 }
 return false
}
const wantAt=(w,f,x,z)=>{const e=max(abs(x-f.x)-f.hx,abs(z-f.z)-f.hz);return e<=0?f.y:lerp(f.y,w.land.base(x,z),smooth(0,3,e))}
function grade(w,f,x,z,R,step){const d=w.land.dirt;d.each(x,z,R,(i,j)=>{const X=i*C,Z=j*C;if(!inside(f,X,Z,3))return;const c=d.make(i,j),o=d.o,b=(c.base||d.under(c))[o],now=b+c.loose[o]-c.cut[o],to=wantAt(w,f,X,Z)+bump(i,j)*.03;setTo(d,i,j,now+clamp(to-now,-step,step))})}
export function level(w,f,step){for(let x=-f.hx-3;x<=f.hx+3;x+=2)for(let z=-f.hz-3;z<=f.hz+3;z+=2)grade(w,f,f.x+x,f.z+z,1.5,step)}
// ------------------------------------------------------------- what is seen of it
const fences=new Map()
export function fence(w,f){
 const done=f.stage>3?1:f.stage===3?f.k:0,step=Math.round(done*20),key=f.key+','+f.x+','+f.z;let e=fences.get(key);if(e&&e.step===step&&e.cairn===f.cairn)return e.m
 const m=new Mesh(),r=rng(f.x*7+f.z*3|0),x0=f.x-f.hx,x1=f.x+f.hx,z0=f.z-f.hz,z1=f.z+f.hz,all=[];const run=(ax,az,bx,bz)=>{const n=max(1,Math.round(hypot(bx-ax,bz-az)/1.75));for(let i=0;i<n;i++)all.push([lerp(ax,bx,i/n),lerp(az,bz,i/n),lerp(ax,bx,(i+1)/n),lerp(az,bz,(i+1)/n)])}
 run(f.x-1,z1,x0,z1);run(x0,z1,x0,z0);run(x0,z0,x1,z0);run(x1,z0,x1,z1);run(x1,z1,f.x+1,z1)
 const Y=(x,z)=>w.land.ground(x,z);all.forEach(([a,b,c,d],i)=>{const t0=tint(0x6a4a34,.8+.4*r()),t1=tint(0x7f5c3e,.8+.4*r());if(i/all.length>=done)return;const p=v(a,Y(a,b),b),q=v(c,Y(c,d),d);m.box(v(a,p.y+.35,b),.12,1.1,.12,t0,M.wood);m.box(v(c,q.y+.35,d),.12,1.1,.12,t0,M.wood);for(const h of [.36,.72])m.beam(v(a,p.y+h,b),v(c,q.y+h,d),.07,.09,t1,M.wood,UP)})
 if(done>.97){for(const s of [-1,1]){const x=f.x+s*1,y=Y(x,z1);m.box(v(x,y+1.05,z1),.17,2.5,.17,0x5b4030,M.wood)}const y=Y(f.x,z1);m.beam(v(f.x-1.25,y+2.22,z1),v(f.x+1.25,y+2.22,z1),.15,.17,0x5b4030,M.wood,UP);m.rod(v(f.x,y+2.16,z1),v(f.x,y+1.96,z1),.01,.01,0x37343c,4,M.metal);m.loft([[y+1.72,.13,.13,f.x,z1],[y+1.8,.1,.1,f.x,z1],[y+1.94,.06,.06,f.x,z1],[y+1.98,.02,.02,f.x,z1]],0xb97936,10,M.metal)}
 // The stones of the field, stacked outside the corner.
 const cx=x1+1.1,cz=z1-.8;for(let i=0;i<f.cairn;i++){const l=Math.floor(Math.sqrt(i/2.4)),a=i*2.4,R=max(0,.72-.2*l)*Math.sqrt(hash(i,3)),s=.17+.13*hash(i,8);m.oval(v(cx+sin(a)*R,Y(cx,cz)+.1+l*.21,cz+cos(a)*R),s*1.2,s*.8,s,blend(0x6f6a70,0x98918c,hash(i,5)),6,4,M.rock)}
 m.pack();fences.set(key,{step,cairn:f.cairn,m});return m
}
