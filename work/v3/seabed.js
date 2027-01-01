import {v,add,sin,cos,abs,min,max,smooth,floor,hypot,rng,noise,rgb,PI,TAU,UP} from './core'
import {Mesh,MAT as M} from './mesh'
import {waterFull,waterAt} from './places'
import {may,made} from './spare'
// What grows under water. The bed is laid out in tiles of ten metres: meadows of seagrass,
// reefs where the corals crowd, forests of kelp in the deep, bare sand between them. Lakes
// and the river have weeds of their own. Everything soft is made of blades (M.blade), whose
// last number says how far the current moves them.
const T=10,mixc=(a,b,k)=>{a=rgb(a);b=rgb(b);return [0,1,2].map(i=>a[i]+(b[i]-a[i])*k)},dim=(c,k)=>rgb(c).map(x=>x*k)
const polar=(a,l,y=0)=>v(sin(a)*l,y,cos(a)*l)
// One blade: a strip that leans over, darker at the foot.
function blade(m,p,a,h,w,lean,c0,c1,sway=1,seg=3){
 const s=v(cos(a)*w,0,-sin(a)*w),n=v(sin(a)*.5,.8,cos(a)*.5).normalize(),k=m.count;for(let i=0;i<=seg;i++){const u=i/seg,q=v(p.x+sin(a)*lean*h*u*u,p.y+h*u*(1-.18*lean*u),p.z+cos(a)*lean*h*u*u),e=(1-u*.82)*(i?1:.7),c=mixc(c0,c1,u);m.vertex(v(q.x-s.x*e,q.y,q.z-s.z*e),n,c,M.blade,1,sway*h*u*u*.62);m.vertex(v(q.x+s.x*e,q.y,q.z+s.z*e),n,c,M.blade,1,sway*h*u*u*.62);if(i)m.i.push(k+i*2-2,k+i*2-1,k+i*2+1,k+i*2-2,k+i*2+1,k+i*2)}
}
export const grow={
 grass(m,p,r,h=.5,n=5,c=0){const C=[[0x123c2a,0x5f9a3c],[0x0f3a34,0x3f9a78],[0x25431c,0xa3b04a]][c];for(let i=0;i<n;i++){const a=r()*TAU;blade(m,add(p,polar(r()*TAU,.12*r())),a,h*(.6+.7*r()),.011+.011*r(),.35+.5*r(),dim(C[0],.8+.4*r()),dim(C[1],.75+.5*r()))}},
 // A soft bush of short plumes, pale at the tips: the carpet of a reef.
 plume(m,p,r,s=.3,c0=0x3a5a2c,c1=0xe8e6b0,n=16){for(let i=0;i<n;i++){const a=i*2.4+r(),e=Math.sqrt((i+.5)/n);blade(m,add(p,polar(a,s*.34*e)),a,s*(.75+.5*r())*(1.15-.4*e),s*.055,.25+.9*e,dim(c0,.7+.5*r()),dim(c1,.75+.4*r()),.5,2)}},
 kelp(m,p,r,H=4){const n=max(5,H*2.1|0),c0=0x2c3a16,c1=0x86883a,lean=(r()-.5)*.5,a0=r()*TAU,q=u=>v(p.x+sin(a0)*lean*u*u+.12*sin(u*9+a0),p.y+H*u,p.z+cos(a0)*lean*u*u+.12*cos(u*8+a0)),W=u=>H*u*u*.34;let k=m.count
  for(let i=0;i<=n;i++){const u=i/n,o=q(u);for(const s of [-1,1])m.vertex(v(o.x+s*.014,o.y,o.z),v(0,.4,1),mixc(c0,c1,u),M.blade,1,W(u));if(i)m.i.push(k+i*2-2,k+i*2-1,k+i*2+1,k+i*2-2,k+i*2+1,k+i*2)}
  for(let i=1;i<n*2;i++){const u=i/(n*2),o=q(u),a=i*2.4+a0,L=(.42+.3*r())*(1.1-.5*u),w=.05+.03*r();k=m.count;for(let j=0;j<=3;j++){const e=j/3,b=sin(PI*min(1,e*.9+.08)),z=v(o.x+sin(a)*L*e,o.y+L*(.5*e-.25*e*e),o.z+cos(a)*L*e),c=mixc(mixc(c0,c1,.4+.5*u),0xc2b04e,e*.4);for(const s of [-1,1])m.vertex(v(z.x+cos(a)*s*w*b,z.y+.03*sin(e*9),z.z-sin(a)*s*w*b),v(0,1,.2).normalize(),dim(c,.85+.3*r()),M.blade,1,W(u)+.12*e);if(j)m.i.push(k+j*2-2,k+j*2-1,k+j*2+1,k+j*2-2,k+j*2+1,k+j*2)}}},
 // Stony branches that fork and end in pale tips.
 branch(m,p,r,s=.5,c=0xd2553a,far=false){const go=(a,d,l,w,k)=>{const b=add(a,v(d.x*l,d.y*l,d.z*l));m.rod(a,b,w,w*.72,mixc(c,0xfff0dc,k*.22),far?3:5,M.skin,k>=(far?1:2));if(k>=(far?1:3)){return}const n=k?2:far?3:4;for(let i=0;i<n;i++){const t=i/n*TAU+r()*2,e=.62+.2*r();go(b,v(d.x*.55+sin(t)*e,d.y*.7+.3,d.z*.55+cos(t)*e).normalize(),l*(.74+.12*r()),w*.7,k+1)}};go(add(p,v(0,-.04,0)),v((r()-.5)*.3,1,(r()-.5)*.3).normalize(),s*.3,s*.085,0)},
 brain(m,p,r,s=.4,c=0xb98a4a,far=false){const A=far?9:18,R=far?4:9,k=m.count,o=r()*9;for(let j=0;j<=R;j++)for(let i=0;i<=A;i++){const a=TAU*i/A,e=j/R*1.75,g=abs(sin(a*7+3*sin(e*6+o))),q=s*(1+.05*g+.12*noise(sin(a)*2+o,e*2)),y=cos(e)*q*.72;m.vertex(v(p.x+sin(a)*sin(e)*q,p.y+y,p.z+cos(a)*sin(e)*q),v(sin(a)*sin(e),cos(e)+.2,cos(a)*sin(e)).normalize(),mixc(dim(c,.45),c,g),M.skin);if(i&&j){const n=m.count-1,N=A+1;m.i.push(n-N-1,n-1,n,n-N-1,n,n-N)}}void k},
 table(m,p,r,s=.7,c=0x6a8a9a,far=false){m.rod(p,add(p,v(0,s*.42,0)),s*.12,s*.16,dim(c,.6),6,M.skin,false);const A=far?9:20,k=m.count,o=r()*9;m.vertex(add(p,v(0,s*.46,0)),UP,c,M.skin);for(let i=0;i<=A;i++){const a=TAU*i/A,q=s*(.82+.3*noise(sin(a)*2+o,cos(a)*2));for(const [f,y,l] of [[.7,.48,1.05],[1,.44,1.45],[.95,.4,.55]])m.vertex(add(p,polar(a,q*f,s*y+.03*sin(a*5))),v(sin(a)*.2,1,cos(a)*.2).normalize(),dim(c,l*(.62+.5*r())*(i%2?.86:1.08)),M.skin);if(i){const e=k+1+i*3;m.i.push(k,e-3,e,e-3,e-2,e+1,e-3,e+1,e,e-2,e-1,e+2,e-2,e+2,e+1)}}},
 fan(m,p,r,s=.8,c=0x8a3f86,far=false){const yaw=r()*TAU,X=v(cos(yaw),0,-sin(yaw)),go=(a,t,l,w,k)=>{const b=add(a,v(X.x*sin(t)*l,cos(t)*l,X.z*sin(t)*l)),i=m.count,n=v(sin(yaw),.2,cos(yaw));for(const [q,e,h] of [[a,w,k],[b,w*.7,k+1]])for(const z of [-1,1])m.vertex(v(q.x+X.x*e*z*cos(t),q.y-e*z*sin(t),q.z+X.z*e*z*cos(t)),n,mixc(c,0xf0b8d8,h*.09),M.blade,1,h*.035*s);m.i.push(i,i+1,i+3,i,i+3,i+2);if(k<(far?3:5)){for(const e of k%2?[-.42,.4]:[-.5,-.02,.46])if(k<2||r()<.8)go(b,t+e*(.8+.4*r()),l*.8,w*.72,k+1)}};go(add(p,v(0,-.03,0)),0,s*.24,s*.028,0)},
 tubes(m,p,r,s=.5,c=0x3f7fb8,far=false){const n=far?3:6;for(let i=0;i<n;i++){const q=add(p,polar(i*2.4,s*.16*Math.sqrt(i))),h=s*(.55+.6*r()),w=s*(.09+.05*r()),L=v((r()-.5)*.3*h,h,(r()-.5)*.3*h),N=far?5:9,B=k=>add(q,v(L.x*k,L.y*k,L.z*k)),rings=[[0,w*.7],[.35,w*.92],[.8,w],[1,w*1.18],[.98,w*.84],[.6,w*.55]],k0=m.count;rings.forEach(([u,e],j)=>{for(let g=0;g<=N;g++){const a=TAU*g/N,o=B(u);m.vertex(v(o.x+sin(a)*e,o.y,o.z+cos(a)*e),v(sin(a)*(j>3?-1:1),.25,cos(a)*(j>3?-1:1)).normalize(),j>3?dim(c,.28):mixc(dim(c,.7),mixc(c,0xffffff,.25),u*(.9+.2*(g%2))),M.skin);if(g&&j){const e2=m.count-1,z=N+1;m.i.push(e2-z-1,e2-1,e2,e2-z-1,e2,e2-z)}}});void k0}},
 anemone(m,p,r,s=.22,c=0xd86a8a,n=34){m.rod(p,add(p,v(0,s*.4,0)),s*.42,s*.5,dim(c,.55),9,M.skin,true);for(let i=0;i<n;i++){const a=i*2.4,e=Math.sqrt((i+.5)/n);blade(m,add(p,polar(a,s*.46*e,s*.38)),a,s*(.75+.35*r()),s*.05,.35+1.1*e,c,mixc(c,0xfff6ea,.75),1.1,2)}},
 rock(m,p,r,s=.6,far=false){const A=far?6:9,R=far?3:5,o=r()*20,c=mixc(0x4a5058,0x6d6a60,r());for(let j=0;j<=R;j++)for(let i=0;i<=A;i++){const a=TAU*i/A,e=j/R*1.9,q=s*(.72+.55*noise(sin(a)*1.6+o,e*1.3+cos(a)*1.6)),up=cos(e);m.vertex(v(p.x+sin(a)*sin(e)*q,p.y+up*q*.68-.05,p.z+cos(a)*sin(e)*q),v(sin(a)*sin(e),up+.15,cos(a)*sin(e)).normalize(),mixc(c,mixc(0x5a6a3a,0x9a5a5a,noise(o,a)),smooth(.2,.9,up)*.7),M.rock);if(i&&j){const n=m.count-1,N=A+1;m.i.push(n-N-1,n-1,n,n-N-1,n,n-N)}}},
 milfoil(m,p,r,H=1){const c0=0x1f3a1c,c1=0x6f9a3e;for(let i=0;i<3;i++){const q=add(p,polar(r()*TAU,.12)),h=H*(.6+.5*r()),n=h*7|0;blade(m,q,r()*TAU,h,.008,.2,c0,c1,1);for(let j=1;j<n;j++)for(let k=0;k<3;k++){const u=j/n,a=k*2.1+j;blade(m,add(q,v(0,h*u*.95,0)),a,.09*(1.2-u*.6),.007,1.2,mixc(c0,c1,u),dim(c1,1.15),1+u*3,1)}}},
 shell(m,p,r){const c=[0xe8d8c0,0xd8a890,0xc8b0c0][r()*3|0],s=.05+.05*r(),a0=r()*TAU;for(let i=0;i<7;i++){const a=(i/7-.5)*2.2+a0,b=((i+1)/7-.5)*2.2+a0;m.tri(p,add(p,polar(a,s,.012+.02*(i%2))),add(p,polar(b,s,.012+.02*((i+1)%2))),dim(c,i%2?.8:1.05),M.skin,UP)}}
}
const CORAL=[0xd2553a,0xe88a3a,0xe06a8a,0xb04a9a,0xf0c86a,0x5a9ab0,0xe8e0d0]
// ---- what stands at a place: 0 to 1 for meadow, reef and forest
export function plantsAt(x,z,deep){const a=noise(x*.042+31,z*.042+7),b=noise(x*.06+5,z*.06+61),c=noise(x*.035+91,z*.035+17);return {meadow:smooth(.47,.6,a)*smooth(.7,1.6,deep)*(1-smooth(8.6,9.6,deep)*.4),reef:smooth(.5,.62,b)*smooth(1.6,3,deep),kelp:smooth(.54,.66,c)*smooth(4,5.6,deep)}}
export function tile(w,i,j,near){
 const m=new Mesh(),r=rng(((i*73856093)^(j*19349663))>>>0),x0=i*T,z0=j*T,land=w.land,G=(x,z)=>land.ground(x,z),far=!near
 const place=()=>{const x=x0+r()*T,z=z0+r()*T,q=waterFull(x,z);if(!q)return null;const y=G(x,z),deep=q.y-y;return deep>.45&&!(land.dirt.dug?.(x,z))?{p:v(x,y,z),deep,q}:null},seen=place()||place()||place()||place()||place();if(!seen)return m.pack()
 if(!seen.q.sea){
  // Fresh water: long weeds that lean with the river, feathery ones in the still.
  const flow=seen.q.still==='river',N=near?260:60;for(let k=0;k<N;k++){const o=place();if(!o)continue;const g=noise(o.p.x*.16+3,o.p.z*.16+9);if(g<.47)continue;const h=min(o.deep*.8,(flow?.5:.8)*(.5+r()));if(k%4===0&&near&&!flow)grow.milfoil(m,o.p,r,min(1.6,o.deep*.75));else grow.grass(m,o.p,r,h,near?4:3,k%5?0:1)}
  for(let k=0;k<(near?9:4);k++){const o=place();if(o)grow.rock(m,o.p,r,.12+.3*r(),far)}return m.pack()
 }
 const N=near?1150:230;for(let k=0;k<N;k++){const o=place();if(!o)continue;const f=plantsAt(o.p.x,o.p.z,o.deep);if(r()<f.meadow)grow.grass(m,o.p,r,(.32+.42*r())*(near?1:1.25),near?5:3,(noise(o.p.x*.09,o.p.z*.09+40)*3|0)%3);else if(near&&r()<.012)grow.shell(m,o.p,r)}
 for(let k=0;k<(near?105:24);k++){const o=place();if(!o)continue;const f=plantsAt(o.p.x,o.p.z,o.deep),u=r();if(u<f.reef)reefAt(m,o.p,r,far);else if(u<f.reef+f.meadow*.34)grow.plume(m,o.p,r,.22+.2*r(),0x3c5a2a,[0xd8d890,0xb8d8a8,0xe8c8a0][r()*3|0],near?14:7)}
 for(let k=0;k<(near?13:8);k++){const o=place();if(!o)continue;const f=plantsAt(o.p.x,o.p.z,o.deep);if(r()<f.kelp){const n=1+r()*3|0;for(let e=0;e<n;e++)grow.kelp(m,add(o.p,polar(r()*TAU,.5*r())),r,min(o.deep*(.55+.38*r()),6.5))}}
 for(let k=0;k<(near?7:4);k++){const o=place();if(!o)continue;const s=.18+.75*r()*r();grow.rock(m,o.p,r,s,far);if(s>.3)for(let e=0;e<(near?7:2);e++){const a=r()*TAU;coat(m,add(o.p,polar(a,s*.42*r(),s*.5)),r,far)}}
 return m.pack()
}
export const coat=(m,p,r,far)=>{const u=r();u<.5?grow.plume(m,p,r,.16+.16*r(),[0x35522a,0x5a3a2a,0x2a5048][r()*3|0],[0xdfe0a0,0xe8b890,0xa8e0c8][r()*3|0],far?6:12):u<.72?grow.grass(m,p,r,.25,far?3:6,1):u<.86?grow.branch(m,p,r,.2+.15*r(),CORAL[r()*7|0],far):grow.tubes(m,p,r,.2+.15*r(),[0x3f7fb8,0xe0b83a,0xc85a4a][r()*3|0],far)}
export function reefAt(m,p,r,far){const c=CORAL[r()*7|0],u=r();u<.3?grow.branch(m,p,r,.35+.5*r(),c,far):u<.4?grow.brain(m,p,r,.2+.4*r(),[0xb98a4a,0x8aa05a,0xb86a6a][r()*3|0],far):u<.445?grow.table(m,p,r,.35+.45*r(),[0x7a9aa8,0xb88a6a,0x8a7ab0][r()*3|0],far):u<.62?grow.fan(m,p,r,.6+.7*r(),[0x9a3f86,0xc8483a,0xd89a3a][r()*3|0],far):u<.74?grow.tubes(m,p,r,.35+.4*r(),[0x3f7fb8,0xe0b83a,0x9a5ab8][r()*3|0],far):u<.82?grow.anemone(m,p,r,.16+.16*r(),[0xd86a8a,0x6ab8a8,0xe8a050][r()*3|0],far?12:34):grow.plume(m,p,r,.25+.3*r(),[0x3a5a2c,0x6a3a2c,0x2c5a50][r()*3|0],[0xece8b4,0xf0c0a0,0xb0e8d0][r()*3|0],far?8:18)}
const tiles=new Map()
export function drawSeabed(w,r){
 if(w.s.zone||r.enclosed)return;const e=r.cam.position,q=waterAt(e.x,e.z)||waterAt(w.p.x,w.p.z),land=w.land;if(tiles.land!==land){tiles.clear();tiles.land=land}
 const under=q&&e.y<q.y,reach=under?(w.heavy?26:34):19,ci=floor(e.x/T),cj=floor(e.z/T),R=Math.ceil(reach/T)
 for(let i=ci-R;i<=ci+R;i++)for(let j=cj-R;j<=cj+R;j++){
  const c=v((i+.5)*T,0,(j+.5)*T),d=max(0,hypot(c.x-e.x,c.z-e.z)-T*.55);if(d>reach)continue;const key=i+','+j;let t=tiles.get(key);if(!t){let wet=false;for(let k=0;k<9&&!wet;k++){const x=(i+.17+.33*(k%3))*T,z=(j+.17+.33*(k/3|0))*T,f=waterFull(x,z);if(f&&f.y-land.ground(x,z)>.45)wet=true}tiles.set(key,t={wet})}
  if(!t.wet)continue;const want=under&&d<(w.heavy?7:11)?'near':'far';if(!t[want]&&(may('bed')||!t.near&&!t.far&&d<9))t[want]=made('bed',()=>tile(w,i,j,want==='near'));const m=t[want]||t.near||t.far;if(!m||!m.i.length)continue;c.y=land.ground(c.x,c.z)+1;r.draw(m,undefined,c,T*.95,1,under&&d<6)}
 if(tiles.size>420)for(const k of tiles.keys()){const [i,j]=k.split(',');if(abs(i-ci)>R+4||abs(j-cj)>R+4)tiles.delete(k)}
}
