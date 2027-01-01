import {v,at,add,sub,cos,sin,abs,min,max,hypot,floor,lerp,smooth,noise,clamp,PI,TAU,tint,blend,rng,Z,atan2} from './core'
import {MAT as M} from './mesh'
import {SKIN as S,face,block,turned} from './masonry'
import {VIADUCT,FALLS,beckAt} from './places'
import {lionBanner} from './stronghold'
// Rock faces, the arched bridge and the waterfall under the castle.
const stone=0xaea99f,pale=0xbdb7ab,dark=0x7c7870
const rock=(r,wet=0)=>tint(blend(0xa9aaa8,0x838482,r()),(.86+.26*r())*(1-.35*wet))
const FALL=FALLS[0],LOW=FALLS[1]
// The land itself, once more, wherever it is steep: as broken stone instead of soil.
// A steep cell would be one long slab, so it is divided until no edge is long, and
// every corner is pushed out by the same field of lumps and ledges: no gaps.
const key=p=>Math.round(p.x*50)+','+Math.round(p.y*50)+','+Math.round(p.z*50)
function cliff(m,land,x0,x1,z0,z1,s=1.25,L=2.3){
 const r=rng((x0*31+z0*7)|0),nx=Math.ceil((x1-x0)/s),nz=Math.ceil((z1-z0)/s),P=[],h=(x,z)=>land.ground(x,z)
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const x=x0+i*s+(r()-.5)*.5,z=z0+j*s+(r()-.5)*.5,y=h(x,z),gx=h(x-.6,z)-h(x+.6,z),gz=h(x,z-.6)-h(x,z+.6),l=hypot(gx,gz)||1,g=l/1.2,k=smooth(.7,1.4,g)
  P.push({p:v(x,y-1.3*(1-smooth(.55,.95,g)),z),o:v(gx/l,0,gz/l),k,g})
 }
 const mid=(a,b)=>({p:add(a.p,b.p).multiplyScalar(.5),o:add(a.o,b.o).multiplyScalar(.5),k:(a.k+b.k)/2}),long=(a,b)=>a.p.distanceTo(b.p)>L,tris=[]
 const cut=(a,b,c,n)=>{
  const ab=n<6&&long(a,b),bc=n<6&&long(b,c),ca=n<6&&long(c,a),q=ab+bc+ca;n++
  if(!q)return tris.push([a,b,c])
  if(q===3){const d=mid(a,b),e=mid(b,c),f=mid(c,a);cut(a,d,f,n);cut(d,b,e,n);cut(f,e,c,n);cut(d,e,f,n);return}
  if(q===1){if(ab){const d=mid(a,b);cut(a,d,c,n);cut(d,b,c,n)}else if(bc)cut(b,c,a,n-1);else cut(c,a,b,n-1);return}
  if(!ab){const d=mid(b,c),e=mid(c,a);cut(d,c,e,n);cut(a,b,d,n);cut(a,d,e,n)}else if(!bc)cut(b,c,a,n-1);else cut(c,a,b,n-1)
 }
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const a=P[j*(nx+1)+i],b=P[j*(nx+1)+i+1],c=P[(j+1)*(nx+1)+i+1],d=P[(j+1)*(nx+1)+i];if(max(a.g,b.g,c.g,d.g)<.8)continue
  if((i+j)%2){cut(a,d,c,0);cut(a,c,b,0)}else{cut(a,d,b,0);cut(b,d,c,0)}
 }
 const seen=new Map(),place=e=>{const id=key(e.p);let q=seen.get(id);if(!q){
  const p=e.p,u=p.x*.8+p.z*.6,w=p.z*.8-p.x*.6,big=noise(u*.23+3,p.y*.2+w*.11),lump=noise(u*.62+w*.2,p.y*.5+11),ledge=abs(((p.y*.24+.9*noise(u*.17,w*.17+5))%1+1)%1-.5)*2,calm=min(smooth(1.4,4,abs(p.x-FALL.x)+(p.z<-58?0:9)),smooth(1.5,3.6,abs(p.z-LOW.z)+(abs(p.x-32)<4?0:9)))*smooth(.2,2,beckAt(p.x,p.z)?.e??9)
  q={p:add(p,e.o.clone().multiplyScalar(e.k*(1.7*big+.85*lump+.6*ledge-.3)*(.25+.75*calm))),n:v()};q.p.y+=.7*e.k*(lump-.5);seen.set(id,q)}return q}
 const out=tris.map(t=>{const q=t.map(place),n=sub(q[1].p,q[0].p).cross(sub(q[2].p,q[0].p)),o=t[0].o;if(n.y+.6*(n.x*o.x+n.z*o.z)<0)n.multiplyScalar(-1);for(const e of q)e.n.add(n);return [q,n.normalize()]})
 // Half rounded, half broken.
 for(const [q,n] of out){const c=q.reduce((a,e)=>add(a,e.n.clone().normalize()),v()).normalize().lerp(n,.45).normalize(),X=(q[0].p.x+q[1].p.x+q[2].p.x)/3,Y=(q[0].p.y+q[1].p.y+q[2].p.y)/3,Zz=(q[0].p.z+q[1].p.z+q[2].p.z)/3,wet=max((1-smooth(1.6,3.4,abs(X-FALL.x)))*(Zz<-55?1:0),(1-smooth(1.4,3,abs(Zz-LOW.z)))*(abs(X-32)<4?1:0)),t=.84+.3*noise(X*.3+Zz*.2,Y*.35);face(m,q.map(e=>e.p),tint(blend(0xb0aca4,0x8b8780,r()),t*(1-.35*wet)),S.crag,c)}
}
function boulder(m,r,x,y,z,s){
 const n=7,rows=[[-.55,.55],[-.1,1],[.42,.82],[.78,.34]].map(([h,k])=>Array.from({length:n},(_,i)=>{const a=(i+.4*r())*TAU/n,q=s*k*(.8+.36*r());return v(x+sin(a)*q,y+h*s+.12*s*(r()-.5),z+cos(a)*q)})),c=rock(r)
 for(let j=0;j<3;j++)for(let i=0;i<n;i++){const k=(i+1)%n;for(const t of [[rows[j][i],rows[j][k],rows[j+1][k]],[rows[j][i],rows[j+1][k],rows[j+1][i]]]){const q=t.reduce((a,b)=>add(a,b),v()).multiplyScalar(1/3),o=v(q.x-x,q.y-y,q.z-z).normalize();face(m,t,tint(c,.92+.16*r()),S.crag,o)}}
 face(m,rows[3],tint(c,1.06),S.crag,v(0,1,0))
}
// Where one is on the bridge after s metres.
const legs=VIADUCT.slice(1).map((b,i)=>{const a=VIADUCT[i];return {a,b,l:hypot(b[0]-a[0],b[1]-a[1])}}),LONG=legs.reduce((n,e)=>n+e.l,0)
function along(s){s=clamp(s,0,LONG);for(const e of legs){if(s<=e.l+1e-6){const t=s/e.l;return {x:lerp(e.a[0],e.b[0],t),z:lerp(e.a[1],e.b[1],t),y:lerp(e.a[2],e.b[2],t),yaw:atan2(e.b[0]-e.a[0],e.b[1]-e.a[1])}}s-=e.l}const e=legs.at(-1);return {x:e.b[0],z:e.b[1],y:e.b[2],yaw:atan2(e.b[0]-e.a[0],e.b[1]-e.a[1])}}
function viaduct(m,land,put,fine=12){
 const r=rng(881),W=2.25,arches=4,span=LONG/arches,N=arches*fine,side=(p,o)=>v(p.x+cos(p.yaw)*o,p.y,p.z-sin(p.yaw)*o)
 // How far below the road the masonry reaches: round arches between piers.
 const belly=s=>{const t=(s%span)/span,u=abs(t-.5)*2,open=.76;if(u>open)return 99;return 1.15+(1-Math.sqrt(max(0,1-(u/open)**2)))*span*.5*open}
 for(let i=0;i<N;i++){
  const s0=i/N*LONG,s1=(i+1)/N*LONG,a=along(s0),b=along(s1),mid=(s0+s1)/2,pier=belly(mid)>50,c=tint(stone,.92+.14*r()),n=v(cos((a.yaw+b.yaw)/2),0,-sin((a.yaw+b.yaw)/2))
  const down=(p,s,e)=>{const q=side(p,e);q.y=pier?min(land.ground(q.x,q.z),land.ground(p.x,p.z))-1.4:p.y-belly(clamp(s,floor(mid/span)*span+span*.121,floor(mid/span)*span+span*.879));return q}
  for(const e of [-1,1]){const A=side(a,e*W),B=side(b,e*W),o=n.clone().multiplyScalar(e);face(m,[down(a,s0,e*W),down(b,s1,e*W),B,A],c,S.castle,o)
   // A course of dressed stone at the road, then the parapet with its teeth.
   const q=side(along(mid),e*(W+.06));m.local(at(v(q.x,q.y,q.z),along(mid).yaw),()=>{block(m,v(0,-.08,0),.42,.3,(s1-s0)+.03,pale,S.ashlar);block(m,v(0,.46,0),.34,.86,(s1-s0)+.02,tint(c,1.03),S.castle,{skip:'u'});if(i%2)block(m,v(0,1.14,0),.34,.56,(s1-s0)*1.05,tint(c,1.03),S.castle,{skip:'u'})})
   const w=side(along(mid),e*(W+.02));put('ward',w.x,w.z,.62,.62,a.y-1.2,max(a.y,b.y)+1)}
  if(!pier)face(m,[down(a,s0,-W),down(a,s0,W),down(b,s1,W),down(b,s1,-W)],tint(dark,1.05),S.castle,v(0,-1,0))
  else for(const [p,s] of [[a,s0],[b,s1]])if(belly(s===s0?s0-LONG/N/2:s1+LONG/N/2)<50){const o=v(sin(p.yaw),0,cos(p.yaw)).multiplyScalar(s===s0?-1:1);face(m,[down(p,s,-W),down(p,s,W),side(p,W),side(p,-W)],tint(c,.9),S.castle,o)}
  face(m,[side(a,-W),side(b,-W),side(b,W),side(a,W)],tint(0x9a9388,.9+.16*r()),S.flag,v(0,1,0))
  // Voussoirs round every opening.
  if(!pier)for(const e of [-1,1]){const A=down(a,s0,e*(W+.05)),B=down(b,s1,e*(W+.05)),d=sub(B,A),l=d.length();const u=v(0,1,0).addScaledVector(d.clone().normalize(),-d.y/l).normalize();face(m,[A,B,add(B,u.clone().multiplyScalar(.55)),add(A,u.clone().multiplyScalar(.55))],tint(pale,.9+.2*r()),S.ashlar,n.clone().multiplyScalar(e))}
 }
 // Buttresses run up the piers, and a banner hangs on the middle one.
 for(let k=0;k<=arches;k++){const p=along(k*span);for(const e of [-1,1]){const q=side(p,e*(W+.42)),g=land.ground(q.x,q.z)-1.4,h=p.y-1-g;if(h<1)continue;m.local(at(v(q.x,g,q.z),p.yaw),()=>{block(m,v(0,h/2,0),.85,h,1.5,tint(stone,.95+.1*r()),S.castle);block(m,v(-e*.12,h+.18,0),.7,.36,1.6,pale,S.ashlar)});put('ward',q.x,q.z,1.3,1.3,g,p.y-1)}}
 const p=along(LONG*.5),q=side(p,W+.92);m.local(at(v(q.x,p.y-.6,q.z),p.yaw+PI/2),()=>lionBanner(m,0,0,0,1.5,4.6,r))
}
// Seen from far away: larger facets, and the bridge without its small stones.
export function farCrags(m,land){for(const q of [[5.5,44,-68.5,-44],[28,44,-94,-68.5],[-31,-6.5,-79.5,-45]])cliff(m,land,...q,3.6,8);viaduct(m,land,()=>{},2)}
export function crags(m,land,put){
 cliff(m,land,5.5,44,-68.5,-44);cliff(m,land,28,44,-94,-68.5);cliff(m,land,-31,-6.5,-79.5,-45);const r=rng(77)
 for(let i=0;i<26;i++){const right=i%2,x=right?8+22*r():-26+15*r(),z=right?-62.5+8*r():-68+16*r(),y=land.ground(x,z);if((beckAt(x,z)?.e??9)<1.6||abs(z-LOW.z)<3&&x>29)continue;const s=.7+1.5*r()*r()+.2;boulder(m,r,x,y+.1,z,s);if(s>1)put('ward',x,z,s*1.5,s*1.5,y-1,y+s*.7);else if(s>.45)put('ward',x,z,s*1.35,s*1.35,y-1,y+s*.78)}
 // Rocks frame both lips and stand round the pools, half in the water.
 const X=FALL.x,wade=(x,z,s)=>{boulder(m,r,x,land.ground(x,z)+.12*s,z,s);if(s>.42)put('ward',x,z,s*1.35,s*1.35,land.ground(x,z)-1,land.ground(x,z)+s*.82)};for(const [x,z,s] of [[-2,-.9,.85],[2.1,-1,1],[-2.4,-2.8,.7],[2.3,-3.2,.8]])wade(X+x,FALL.z+z,s);for(const [x,z,s] of [[-.6,-1.9,.75],[-.5,2,.85],[-2.6,-2.1,.6]])wade(LOW.x+x,LOW.z+z,s)
 for(let i=0;i<12;i++){const a=.95+i/12*(TAU-1.2),q=3.25+.7*r();wade(X+sin(a+.6)*q,-60+cos(a+.6)*q*.95,.4+.6*r()*r())}
 for(let i=0;i<8;i++){const a=PI*.75+i/8*PI*1.5+.2*r(),q=2.6+.6*r();if(abs(cos(a+PI*.0))>2)continue;wade(34.3+sin(a)*q,-58+cos(a)*q,.3+.5*r()*r())}
 for(const [x,z,s] of [[21.9,-59.1,.5],[23.6,-60.9,.38],[26.2,-58.9,.34],[28.3,-57.4,.3],[35.4,-57.2,.36],[38.6,-59.2,.34],[22.9,-72.9,.32],[24.9,-79.6,1.1],[23.1,-79.2,.8],[26,-78.4,.7],[17.7,-61.6,1.5],[17.4,-63.4,1.7],[18.3,-59.4,.9]])wade(x,z,s)
 viaduct(m,land,put)
}
