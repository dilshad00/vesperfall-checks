import {camps} from './craft'
import {v,at,sin,cos,abs,min,max,lerp,hypot,floor,rng,tint,PI,TAU,Z,UP} from './core'
import {Mesh,MAT as M} from './mesh'
import {SKIN as S,block,face,turned,beam} from './masonry'
import {sitesAround,siteAt,roadAt} from './beyond'
import {trail,gladePath} from './layout'
import {equipRoom,layYard} from './things'
import {drop} from './sink'
import {populate,depart} from './settlers'
import * as G from './goods'
// Hamlets, farms, ruins and camps of the wide country (beyond.js says where).
// They are raised when the traveller comes near and taken away behind them, one
// piece at a time, so the world may be as long as it likes.
const NEAR=230,GONE=300,oak=0x7a5436,field=0xa8a090,iron=0x3c3a42,half=PI/2
const lantern=(m,p)=>m.local(at(p),()=>{m.loft([[0,.09,.09],[.22,.12,.12]],0xffc35a,6,M.glow);m.loft([[.22,.15],[.36,.02]],iron,6,M.metal);m.loft([[-.03,.05],[0,.1]],iron,6,M.metal)})
const lamp=(m,x,y,z,a)=>m.local(at(v(x,y,z),a),()=>{block(m,v(0,1.4,0),.16,2.9,.16,oak,S.beam,{grain:'y'});block(m,v(0,2.72,.35),.12,.12,.9,oak,S.beam,{grain:'z'});beam(m,v(0,2.2,.05),v(0,2.66,.45),.08,.08,oak);m.rod(v(0,2.68,.68),v(0,2.5,.68),.01,.01,iron,4,M.metal);lantern(m,v(0,2.12,.68))})
const fence=(m,pts,land)=>{for(let i=0;i<pts.length;i++){const [x,z]=pts[i],y=land.ground(x,z);block(m,v(x,y+.42,z),.14,1.2,.14,oak,S.beam,{grain:'y'});if(i){const [a,b]=pts[i-1],q=land.ground(a,b);for(const h of [.38,.78])beam(m,v(a,q+h,b),v(x,y+h,z),.1,.07,tint(oak,1.1),S.beam,UP)}}}
const well=(m,x,y,z)=>{for(let i=0;i<10;i++){const a=i*TAU/10;m.local(at(v(x+sin(a)*.72,y+.38,z+cos(a)*.72),a),()=>block(m,v(),.47,.8,.26,tint(field,.9+.14*(i%2)),S.field))}m.loft([[y+.52,.6,.6,x,z],[y+.53,.01,.01,x,z]],0x2a4a55,12,M.metal,false);for(const s of [-1,1])block(m,v(x+s*.82,y+1.1,z),.13,2.2,.13,oak,S.beam,{grain:'y'});beam(m,v(x-.9,y+1.75,z),v(x+.9,y+1.75,z),.11,.11,oak,S.beam,UP);for(const s of [-1,1])face(m,s>0?[v(x-1.15,y+2,z+.75),v(x+1.15,y+2,z+.75),v(x+1.15,y+2.55,z),v(x-1.15,y+2.55,z)]:[v(x+1.15,y+2,z-.75),v(x-1.15,y+2,z-.75),v(x-1.15,y+2.55,z),v(x+1.15,y+2.55,z)],0x8a6444,S.shingle,v(0,.8,s*.6))}
const stack=(m,x,y,z,k,r)=>m.loft([[0,1.05],[.5,1.2],[1.15,.95],[1.7,.4],[1.95,.05]].map(([h,q])=>[y+h*k,q*k,q*k*.95,x,z]),tint(0xc9a34e,.85+.25*r()),11,M.cloth)
// What stands in the yard of each kind of place, and its solid blocks.
function yard(m,q,land,solid){
 const r=rng(floor(q.seed*1e6)),g=(x,z)=>land.ground(x,z),{x,z}=q,y=q.y,box=(x,z,a,b,h)=>solid.push([x,z,a,b,h])
 if(q.kind==='hamlet'||q.kind==='farm'){
  const road=t=>q.way==='south'?[trail(z+t),z+t]:[x+t,gladePath(x+t)],off=(t,s)=>{const [a,b]=road(t);return q.way==='south'?[a+s,b]:[a,b+s]}
  const free=(a,b,m)=>!q.houses.some(h=>hypot(h.x-a,h.z-b)<m)
  for(const [t,s] of [[-13,1],[1,-1],[14,1]]){const [a,b]=off(t,s*3.2);if(free(a,b,4.4)){lamp(m,a,g(a,b),b,q.way==='south'?(s>0?-half:half):(s>0?PI:0));box(a,b,.3,.3,4)}}
  for(const t of [0,-20,20,7])for(const s of [6,-6]){if(solid.well)break;const [a,b]=off(t,s);if(free(a,b,5.2)){solid.well=1;well(m,a,g(a,b),b);box(a,b,1.9,1.9,1)}}
  for(let i=0;i<9;i++){const a=x+(r()-.5)*2*(q.R-3),b=z+(r()-.5)*2*(q.R-3);if(hypot(a-x,b-z)>q.R-2||!free(a,b,6)||roadAt(a,b)<4.5)continue;const t=r();if(t<.45){stack(m,a,g(a,b)-.05,b,.8+.4*r(),r);box(a,b,1.7,1.7,1.5)}else if(t<.7)for(let k=0;k<2;k++)drop(m,'barrel',v(a+k*.8,g(a+k*.8,b),b),k);else drop(m,'crate:0.8',v(a,g(a,b),b),r())}
  for(const s of [-1,1]){const l=[];for(let t=-q.R+3;t<=q.R-3;t+=1.8){const [a,b]=off(t,s*3.3);if(q.houses.some(h=>q.way==='south'?abs(h.z-b)<1.7&&(h.x-a)*s>0:abs(h.x-a)<1.7&&(h.z-b)*s>0)||r()<.16){if(l.length>1)fence(m,l,land);l.length=0;continue}l.push([a,b])}if(l.length>1)fence(m,l,land)}
 }else if(q.kind==='camp'){
  for(let i=0;i<9;i++){const a=i*TAU/9;m.oval(v(x+sin(a)*.62,y+.08,z+cos(a)*.62),.16,.13,.15,tint(0x77727a,.8+.3*r()),6,4,M.rock)}for(let i=0;i<4;i++)m.rod(v(x+sin(i*1.6)*.42,y+.06,z+cos(i*1.6)*.42),v(x-sin(i*1.6)*.1,y+.3,z-cos(i*1.6)*.1),.06,.05,0x2c2220,6,M.wood)
  const a=q.seed*TAU,tx=x+sin(a)*3.4,tz=z+cos(a)*3.4;m.local(at(v(tx,g(tx,tz),tz),a+PI),()=>{const c=[0x9a6a3c,0x6a7a4a,0x8a3a34][floor(r()*3)];for(const s of [-1,1]){face(m,[v(s*1.35,0,1.5),v(s*1.35,0,-1.5),v(0,1.75,-1.5),v(0,1.75,1.5)],c,S.velvet,v(s*.8,.6,0));for(const e of [-1.5,1.5])m.rod(v(s*1.42,-.05,e),v(-s*.1,1.92,e),.04,.035,oak,6,M.wood)}m.tri(v(-1.35,0,-1.5),v(1.35,0,-1.5),v(0,1.75,-1.5),tint(c,.8),M.cloth);m.rod(v(0,1.77,-1.6),v(0,1.77,1.6),.04,.04,oak,6,M.wood);drop(m,'chest',v(.5,0,-.9),0,.8);G.sack(m,v(-.6,0,-.8),1)})
  box(tx,tz,abs(cos(a))>.7?2.4:3,abs(cos(a))>.7?3:2.4,1.2);for(const s of [1.4,3,4.6]){const X=x+sin(a+s)*1.7,Q=z+cos(a+s)*1.7;m.local(at(v(X,g(X,Q)+.19,Q),a+s+half,0,half),()=>turned(m,v(0,-.75,0),[[0,.19],[1.5,.18]],9,0x6a4a30,S.beam))}
 }else if(q.kind==='ruin'){
  const R=3.1,n=18;for(let i=0;i<n;i++){const a=i*TAU/n,h=i===4||i===5?0:max(.3,(1.2+3.6*r())*(.55+.45*sin(a*1.5+q.seed*6)));if(!h)continue;for(let k=0;k*.55<h;k++)m.local(at(v(x+sin(a)*R,y+.25+k*.55,z+cos(a)*R),a),()=>block(m,v(),1.13,.55,.75,tint(field,.8+.3*r()),S.field,{shift:k*.4+i*.17}));box(x+sin(a)*R,z+cos(a)*R,.95,.95,h)}
  for(let i=0;i<16;i++){const a=r()*TAU,d=1+5.6*r(),X=x+sin(a)*d,Q=z+cos(a)*d,s=.25+.4*r();m.local(at(v(X,g(X,Q)+s*.3,Q),r()*3,.4*(r()-.5),.4*(r()-.5)),()=>block(m,v(),s*1.5,s,s,tint(field,.75+.35*r()),S.field))}drop(m,'chest',v(x-.6,y,z-1.1),.6,.9)
 }else if(q.kind==='stones'){
  const n=7+floor(r()*4);for(let i=0;i<n;i++){const a=i*TAU/n,X=x+sin(a)*6,Q=z+cos(a)*6,h=1.6+1.7*r();m.local(at(v(X,g(X,Q),Q),a,.09*(r()-.5),.1*(r()-.5)),()=>m.loft([[-.5,.6,.38],[.4,.64,.4],[h*.7,.52,.32],[h,.3,.2],[h+.1,.1,.08]],tint(0x77798a,.8+.3*r()),7,M.rock));box(X,Q,1,1,h)}m.loft([[y-.3,1.1,.8,x,z],[y+.5,1,.72,x,z],[y+.62,.7,.5,x,z]],0x6a6c7c,9,M.rock);box(x,z,1.8,1.3,.6)
 }else if(q.kind==='shrine'){
  m.local(at(v(x,y,z),floor(q.seed*4)*half),()=>{block(m,v(0,.15,0),1.5,.3,1.3,field,S.ashlar);block(m,v(0,.85,-.15),.9,1.1,.7,field,S.field);for(const s of [-1,1])block(m,v(s*.42,1.75,-.12),.16,.75,.6,field,S.ashlar);block(m,v(0,1.75,-.38),.8,.75,.12,tint(field,.7),S.field);for(const s of [-1,1])face(m,s>0?[v(.72,2.05,.35),v(.72,2.05,-.6),v(0,2.7,-.6),v(0,2.7,.35)]:[v(-.72,2.05,-.6),v(-.72,2.05,.35),v(0,2.7,.35),v(0,2.7,-.6)],0x5f6a6c,S.slate,v(s*.67,.74,0));face(m,[v(-.6,2.1,.22),v(.6,2.1,.22),v(0,2.62,.22)],field,S.field,Z);lantern(m,v(0,1.44,-.05));for(let i=0;i<7;i++)m.oval(v(-.45+.15*i,.36,.42+.08*(i%2)),.06,.05,.06,[0xe070a0,0xf0d060,0xf4e8e0][i%3],6,4,M.cloth)});box(x,z,1.5,1.4,2.4)
 }
}
const drawn=q=>q.kind!=='hut'
function raise(w,q,h){ // One house, or the yard when h is missing.
 const t=w.town
 if(h){t.add(h);t.objects[t.objects.length-1].plot=true}else{const solid=[];t.fixed(q.id,m=>yard(m,q,w.land,solid),v(q.x,q.y+1.5,q.z),q.R+3,undefined,q.id);const o=t.objects[t.objects.length-1];
  // A yard that was built before is remembered with its blocks.
  const list=blocks.get(q.id)||solid;if(solid.length)blocks.set(q.id,solid);for(const [x,z,a,b,H] of list){const y=w.land.ground(x,z);t.boxes.push({id:q.id,x,z,minX:x-a/2,maxX:x+a/2,minZ:z-b/2,maxZ:z+b/2,y0:y-1,y1:y+H})}if(o.near.things)layYard(w,o)}
 t.land.rooms=t.rooms=[...t.rooms];t.land.roomList=null;t.revision=(t.revision||0)+1
}
const blocks=new Map()
function strike(w,q){const t=w.town,mine=id=>id===q.id||q.houses.some(h=>h.id===id);for(const k of ['objects','boxes','interactions'])t[k]=t[k].filter(o=>!mine(o.id)&&!(o.room&&mine(o.room.id||o.room)));t.land.rooms=t.rooms=t.rooms.filter(o=>!mine(o.id));for(const h of q.houses)delete t.doors[h.id];t.land.roomList=null
 for(const b of [...w.loose.bodies])if((mine(b.room)||b.yard===q.id)&&b!==w.hold?.b)w.loose.remove(b);t.revision=(t.revision||0)+1}
export function stepCountry(w){
 if(w.s.zone||w.p.away)return
 const p=w.p,up=w.sites??=new Map()
 for(const [id,s] of up)if(hypot(s.q.x-p.x,s.q.z-p.z)>GONE+s.q.R){depart(w,s.q);strike(w,s.q);up.delete(id)}
 let work=1
 for(const q of sitesAround(p.x,p.z,NEAR).sort((a,b)=>hypot(a.x-p.x,a.z-p.z)-hypot(b.x-p.x,b.z-p.z))){
  let s=up.get(q.id);if(!s)up.set(q.id,s={q,n:0,yard:!drawn(q),full:new Set()})
  // A traveller who appears in the middle of a place finds it complete.
  while((s.n<q.houses.length||!s.yard)&&(work>0||hypot(q.x-p.x,q.z-p.z)<70)){work--;if(s.n<q.houses.length)raise(w,q,q.houses[s.n++]);else{raise(w,q);s.yard=true}}
  if(!s.lived&&s.n>=q.houses.length&&s.yard&&hypot(q.x-p.x,q.z-p.z)<150){s.lived=true;populate(w,q)}
  // Rooms get their furniture when somebody could look in.
  for(const h of q.houses){const d=hypot(h.x-p.x,h.z-p.z),o=d<62&&!s.full.has(h.id)&&w.town.rooms.find(o=>o.id===h.id);if(o){equipRoom(w,o);s.full.add(h.id);if(d>30)break}else if(d>105&&s.full.has(h.id)){for(const b of [...w.loose.bodies])if(b.room===h.id&&!b.moved)w.loose.remove(b);s.full.delete(h.id)}}
 }
}
// Fires that burn in the camps.
export const campfires=w=>{const l=[];for(const {q,yard} of w.sites?.values()||[])if(yard&&q.kind==='camp'&&q.seed<.75)l.push(q);for(const c of camps(w))l.push({x:c.x,z:c.z,y:w.land.floor(c.x,c.z)});return l}
