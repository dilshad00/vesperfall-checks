import {cleared} from './graveyard'
import {farmAt} from './estates'
import {wildness,region,lakeNear} from './beyond'
import {v,UP,add,sub,scale,mix,at,mul,tint,blend,rng,hash,noise,clamp,lerp,smooth,TAU,PI,sin,cos,min,max,abs,floor,hypot,dist} from './core'
import {Mesh,MAT as M} from './mesh'
import {cluster,spray} from './meadow'
import {green,grown,plainly,strand} from './greens'
import {underCanopy,trail,onEastRoad,activity,trodden,shore,villageBed} from './layout'
import {beckAt,snowAt,lakeR,streamAt,waterAt,FARM,HILL,wayAt,swept,wheatAt,inPasture,homes,nearWater,onLane,cleared as kept} from './places'
import {river} from './layout'
import {burnt} from './flames'
const polar=(a,r,y)=>v(sin(a)*r,y,cos(a)*r),shade=(c,r,k=.3)=>tint(c,1-k/2+k*r())
// ------------------------------------------------------------- new trees
// kinds: 4 birch, 5 willow, 6 apple in blossom, 7 beech, 8 rowan
export const treeNames=['Pine','Oak','Pine','Great oak','Birch','Willow','Apple tree','Beech','Rowan']
export const treeTones={1:[0xa85a26,0xc48230,0x9b4427,0x9f8034],3:[0x31584c,0x3a6250,0x2c5349,0x42684e],4:[0x9aa84a,0xb5b04e,0x86a04a,0xc8b24a],5:[0x7f9a4c,0x8fa552,0x74924e,0x98a658],6:[0xf0c4cf,0xf6dde0,0xe9aebf,0xf4e6e0],7:[0x5f8a3c,0x6f963f,0x567f3a,0x7d9c46],8:[0x6d8a3e,0x7f8f3c,0x5f8240,0x8a8a3a]}
const lushTree={7:[0x5c8f2a,0x70a030,0x508428,0x82a83a],8:[0x648f30,0x7f9a34,0x588a34,0x92933a],5:[0x7a9c3c,0x8fae44,0x6f9640,0x9cae4a]}
export function newTree(m,kind,seed,lod){
 const r=rng(seed*911+kind*77),q=rng(seed*37+kind*131),tone=(green.leaves&&lushTree[kind]||treeTones[kind])[seed%4],n=[9,7,5,4][lod],fr=[12,6,2,0][lod]
 const limb=(a,b,w0,w1,c)=>lod<2?m.line([a,add(mix(a,b,.5),v(.1*sin(b.x*3),.12,.1*cos(b.z*3))),b],[w0,(w0+w1)/2,w1],c,M.wood,lod?4:6):m.rod(a,b,w0,w1,c,3,M.wood,false)
 const leaves=(p,R,h,c=tone)=>cluster(m,p,R,h,shade(c,r,.34),n,q,fr)
 if(kind===4){
  // White, peeling stem with dark scars; a light, airy, tapering crown.
  const lean=(r()-.5)*.6,T=y=>v(lean*(y/9)**1.6+.06*sin(y*1.3),y,.12*cos(y*.9+seed));m.loft([[.6,.215],[2,.18],[4.6,.13],[7.2,.075],[9.4,.02]].map(([y,w])=>[y,w,w,T(y).x,T(y).z]),0xe6e0d2,lod?5:9,M.wood)
  if(lod<2)for(let i=0;i<(lod?9:22);i++){const y=.7+r()*6.5,a=r()*TAU,w=lerp(.2,.09,y/8),p=add(T(y),polar(a,w,0)),u=polar(a+PI/2,.05+.07*r(),0);m.tri(sub(p,u),add(p,u),add(p,v(0,.03+.05*r(),0)),0x2a2522,M.wood,polar(a,1,0))}
  for(let i=0;i<[13,10,7,5][lod];i++){const f=i/[13,10,7,5][lod],y=3.1+f*5.9,a=i*2.4+seed,L=(1.75-1.15*f)*(.85+.3*r()),p=add(T(y),polar(a,L,.35-.2*f));limb(T(y-.5),p,.045,.012,0xb9b0a2);leaves(add(p,v(0,-.1,0)),(.92-.4*f)*(.85+.35*r()),.62-.2*f)}
  leaves(T(9),.62,.8);return
 }
 if(kind===5){
  // Leaning bole, broad low crown, and long curtains that trail to the water.
  const c=0x6a5a44,top=v(.35,3.1,.1);m.loft([[.6,.33],[1.7,.3,.3,.1,0],[3.1,.25,.25,.35,.1]],c,lod?6:10,M.wood)
  const N=[9,8,6,5][lod];for(let i=0;i<N;i++){const a=TAU*i/N+.3*r(),R=1.35+.9*r(),p=add(top,polar(a,R,1.9+1.2*r()));limb(top,p,.15,.05,c);leaves(p,1.25,.72)
   const S=[13,8,4,2][lod];for(let k=0;k<S;k++){const b=a+(r()-.5)*1.5,Q=R+.35+.75*r(),s=add(top,polar(b,Q,1.5+1.1*r())),L=2.2+2.1*r(),w=(lod>1?.34:.17)*(1+.5*r()),side=polar(b+PI/2,w,0),out=polar(b,.32,0),col=shade(blend(tone,0xb7bd62,.35*r()),r,.4),N2=polar(b,.9,.35).normalize(),J=lod>1?2:4;let i0=-1
    if(green.leaves){strand(m,s,out,L,w,side,N2,col,J);continue}
    for(let j=0;j<=J;j++){const f=j/J,p2=add(add(s,scale(out,sin(f*1.7))),v(0,-L*f,0)),t=w?(1-.55*f):0,id=m.vertex(sub(p2,scale(side,t)),N2,tint(col,.82+.35*f),M.bough,1,1);m.vertex(p2,N2,tint(col,.9+.35*f),M.bough,.8,j===J?.8:0);m.vertex(add(p2,scale(side,t)),N2,tint(col,1+.35*f),M.bough,1,1);if(i0>=0)m.i.push(i0,i0+1,id,i0+1,id+1,id,i0+1,i0+2,id+1,i0+2,id+2,id+1);i0=id}}}
  leaves(add(top,v(0,3,0)),1.9,1);return
 }
 const apple=kind===6,rowan=kind===8,c=apple?0x5a4438:rowan?0x7a7068:0x7d7568,H=apple?2.1:rowan?2.6:3.2,crown=apple?4.4:rowan?5.6:7.4,W=apple?1.8:rowan?1.6:2.6
 m.loft([[.6,.25],[H*.6,.21,.21,.05*sin(seed),0],[H,.17,.17,.12*sin(seed*2),.05]],c,lod?6:10,M.wood);const T=v(.12*sin(seed*2),H,.05)
 const N=[10,8,6,5][lod];for(let i=0;i<N;i++){const f=i/N,a=i*2.4+seed,y=lerp(.5,crown-H,f**.8),R=W*sin(lerp(.75,2.7,f))*(.85+.3*r()),p=add(T,polar(a,R,y));limb(T,p,.11*(1-.5*f),.03,c);leaves(p,W*(.52-.1*f)*(.9+.3*r()),W*(.36-.05*f))
  if(lod<2&&apple)for(let k=0;k<(lod?5:14);k++){const b=r()*TAU,s=add(p,polar(b,W*.5*r()**.5,W*.3*(r()-.35))),g=.07+.05*r();for(let e=0;e<2;e++)m.tri(add(s,polar(b+e*2,g,0)),add(s,polar(b+2.1+e*2,g,.03)),add(s,polar(b+4.2+e*2,g,.01)),r()<.5?0xfff4f4:0xf3b9c9,M.petal,polar(b,.6,.7))}
  if(lod<2&&rowan)for(let k=0;k<(lod?2:5);k++){const s=add(p,polar(r()*TAU,W*.42,-W*.12*r()));for(let e=0;e<(lod?3:6);e++)m.oval(add(s,polar(e*1.1,.06,-.03*(e%3))),.042,.042,.042,0xc9341f,5,3,M.skin)}}
 leaves(add(T,v(0,crown-H+.2,0)),W*.62,W*.42)
}
// Which tree belongs here. The old forest keeps its pines and oaks; groves of
// birch and beech break it up, willows stand by water, apples round the farm.
export function kindHere(o,i,j){
 if(o.kind===3)return 3
 if(snowAt(o.x,o.z)>.3)return o.kind===3?3:0
 const {x,z}=o,u=hash(i*31+7,j*17-3),g=noise(x*.031+40,z*.031-12),h=noise(x*.027-9,z*.027+60)
 if(x>28){const L=lakeR(x,z),s=streamAt(x,z);if((L<1.65||s&&s.d<9)&&u<.5)return 5;const f=max(abs(x-FARM.x)-FARM.hx,abs(z-FARM.z)-FARM.hz);if(f<13&&z>-3)return u<.42?6:u<.72?7:u<.86?8:o.kind}
 if(wildness(x,z)>.35){const L=lakeNear(x,z);if(L&&L.d<1.7&&u<.6)return 5;const g=region(x,z);if(g==='autumn')return u<.45?7:u<.55?8:u<.65?4:1;if(g==='birches')return u<.72?4:u<.84?1:0;if(g==='plains')return u<.35?1:u<.6?4:u<.75?7:0;return u<.09?8:u<.16?4:0}
 if(abs(z-river(x))<13&&abs(x)>9)return u<.26?5:u<.55?4:o.kind
 if(z>66||z<-58&&x<30)return u<.13?8:o.kind
 if(g>.57)return u<.66?4:o.kind
 if(h>.56)return u<.6?7:u<.74?8:o.kind
 return u<.08?8:u<.17?4:u<.25?7:o.kind
}
// ------------------------------------------------------------- bushes
// Bushes further off are built from the same recipe with less of everything.
let lean=false
const puff=(m,p,R,h,c,n,r,f)=>cluster(m,p,R,h,c,lean?4:n,r,lean?0:f),few=k=>lean?Math.ceil(k*.34):k
const shapes={
 hazel:(m,r)=>{for(let i=0;i<7;i++){const a=i*.9,p=polar(a,.36+.2*r(),.42+.42*r());m.rod(v(),p,.03,.014,0x5a4634,4,M.wood,false);puff(m,p,.46+.14*r(),.4,shade(0x5e8a3c,r,.4),6,r,6)}puff(m,v(0,.86,0),.44,.36,0x7ba046,6,r,6)},
 berry:(m,r)=>{for(let i=0;i<6;i++){const a=i*1.05,p=polar(a,.34,.4+.3*r());m.rod(v(),p,.024,.012,0x5a3d30,4,M.wood,false);puff(m,p,.42,.34,shade(0x3f6d36,r,.4),6,r,5);for(let k=0;k<few(9);k++)m.oval(add(p,polar(r()*TAU,.36+.08*r(),.3*(r()-.35))),.032,.032,.032,k%4?0xc22f2a:0x7a1f34,5,3,M.skin)}},
 gorse:(m,r)=>{for(let i=0;i<6;i++){const p=polar(i*1.05,.34*r()+.12,.28+.36*r());puff(m,p,.38,.32,shade(0x4f6b34,r,.3),6,r,3);for(let k=0;k<few(22);k++){const a=r()*TAU,q=add(p,polar(a,.3+.12*r(),.36*(r()-.25))),g=.035+.025*r();m.tri(add(q,polar(a+1,g,0)),add(q,polar(a+3,g,.02)),add(q,polar(a+5,g,.05)),r()<.7?0xf5c62c:0xffdf5e,M.petal,polar(a,.7,.7))}}},
 heather:(m,r)=>{for(let i=0;i<(lean?18:90);i++){const a=r()*TAU,q=Math.sqrt(r())*.62,b=polar(a,q,-.02),h=.16+.2*r(),e=add(b,v((r()-.5)*.12,h,(r()-.5)*.12)),c=blend(0x9a4f96,0xd08cc4,r());m.rod(b,e,.008,.005,0x4a5a34,3,M.wood,false);m.loft([[b.y+h*.4,.018,.018,mix(b,e,.4).x,mix(b,e,.4).z],[b.y+h*.75,.03,.03,mix(b,e,.75).x,mix(b,e,.75).z],[e.y+.03,.006,.006,e.x,e.z]],c,4,M.petal,false)}},
 rose:(m,r)=>{for(let i=0;i<6;i++){const p=polar(i*1.05,.36,.36+.34*r());puff(m,p,.4,.34,shade(0x47733a,r,.35),6,r,5);for(let k=0;k<(lean?1:5);k++){const a=i*1.05+(r()-.5)*1.4,q=add(p,polar(a,.38,.3*(r()-.3))),n=polar(a,.8,.5).normalize(),u=polar(a+PI/2,1,0),w=v().crossVectors(n,u),c=r()<.6?0xe77fa0:0xf8c3cf;for(let e=0;e<5;e++){const t=e*TAU/5,d=add(scale(u,cos(t)*.075),scale(w,sin(t)*.075)),s=add(scale(u,cos(t+.62)*.05),scale(w,sin(t+.62)*.05)),s2=add(scale(u,cos(t-.62)*.05),scale(w,sin(t-.62)*.05));m.tri(q,add(q,s),add(add(q,d),scale(n,.02)),c,M.petal,n);m.tri(q,add(add(q,d),scale(n,.02)),add(q,s2),tint(c,1.1),M.petal,n)}m.oval(add(q,scale(n,.016)),.018,.018,.018,0xf4c542,5,3,M.petal)}}},
 hydrangea:(m,r)=>{for(let i=0;i<7;i++){const p=polar(i*.9,.32+.12*r(),.34+.32*r());puff(m,add(p,v(0,-.14,0)),.36,.26,shade(0x4d7a40,r,.3),6,r,3);const c=blend(0x7d9be8,0xe49ac8,r());for(let k=0;k<few(26);k++){const a=k*2.4,h=1-k/26*1.35,s=Math.sqrt(max(0,1-h*h)),q=add(p,v(sin(a)*s*.16,h*.13+.05,cos(a)*s*.16)),n=v(sin(a)*s,h,cos(a)*s),g=.042;m.tri(add(q,polar(a,g,0)),add(q,polar(a+2.1,g,.01)),add(q,polar(a+4.2,g,0)),tint(c,.85+.35*r()),M.petal,n)}}},
 elder:(m,r)=>{for(let i=0;i<7;i++){const p=polar(i*.9,.5,.7+.6*r());m.rod(v(),p,.035,.015,0x6a5a48,4,M.wood,false);puff(m,p,.52,.42,shade(0x567f3c,r,.35),6,r,6);if(i%2===0){const q=add(p,polar(i*.9,.3,.36));for(let k=0;k<few(30);k++){const a=k*2.4,s=Math.sqrt(k/30)*.2;m.tri(add(q,polar(a,s,0)),add(q,polar(a+.25,s+.035,.01)),add(q,polar(a-.2,s+.03,.02)),0xfbf6e6,M.petal,UP)}}}},
 fern:(m,r)=>{for(let j=0;j<few(13)+2;j++){const a=j*2.4,L=.55+.4*r(),c=blend(0x2f6b38,0x7ea640,r());let l=v(0,.02,0);for(let k=1;k<=7;k++){const f=k/7,p=polar(a,L*f*.95,L*(.95*f-.72*f*f)),w=.15*sin(f*PI*.9+.15)*L+.012,u=polar(a+PI/2,w,-.02);for(const s of [-1,1])m.tri(l,p,add(mix(l,p,.75),scale(u,s)),tint(c,.8+.4*f),M.blade,UP);l=p}}},
 juniper:(m,r)=>{for(let i=0;i<6;i++)puff(m,v(.1*sin(i*2),.25+i*.32,.1*cos(i*2)),.42-.055*i,.34,shade(0x3a5f50,r,.25),6,r,4)},
 plume:(m,r)=>{for(let i=0;i<few(34);i++){const a=r()*TAU,L=.7+.6*r(),b=polar(a,.1*r(),0),t=polar(a,L*.45,L*.8),w=polar(a+PI/2,.012,0),c=blend(0x7f9348,0xc6b86a,r()),j=m.vertex(sub(b,w),UP,tint(c,.6),M.blade,.7,0);m.vertex(add(b,w),UP,tint(c,.65),M.blade,.7,0);m.vertex(t,UP,tint(c,1.15),M.blade,1,L*.6);m.i.push(j,j+1,j+2);if(i%4===0){const h=polar(a,.18,1.15+.35*r());m.rod(b,h,.006,.004,0xb8a868,3,M.wood,false);for(let k=0;k<7;k++){const q=add(h,v(0,-.05*k+.14,0)),e=k*2.4;m.tri(q,add(q,polar(e,.05+.006*k,-.06)),add(q,polar(e+1,.045,-.045)),0xeadfc2,M.petal,polar(e,.6,.6))}}}},
 foxglove:(m,r)=>{for(let i=0;i<7;i++){const b=polar(i*.95,.14+.22*r(),0),H=.75+.45*r(),c=[0xb05fb0,0xd58ac0,0xf0dcec][i%3];m.rod(b,add(b,v(.03,H,0)),.011,.006,0x5c7f3c,4,M.wood,false);for(let k=0;k<few(14);k++){const f=k/14,q=add(b,v(.03*f,H*(.35+.62*f),0)),a=k*2.4,L=.075*(1-.55*f),e=add(q,polar(a,L,-L*.75));m.rod(q,e,.011,L*.42,tint(c,.85+.3*f),5,M.petal,false)}for(let k=0;k<5;k++){const a=k*1.26,e=add(b,polar(a,.24,.07));m.tri(add(b,polar(a+1.4,.03,.02)),add(b,polar(a-1.4,.03,.02)),e,0x568040,M.leaves,UP)}}},
 lavender:(m,r)=>{for(let i=0;i<few(46);i++){const a=r()*TAU,b=polar(a,.2*r(),0),h=.32+.2*r(),e=add(b,polar(a,.2*r()+.05,h));m.rod(b,e,.005,.004,0x7d9468,3,M.wood,false);const d=scale(sub(e,b).normalize(),.1);m.rod(e,add(e,d),.017,.008,blend(0x7a5fc0,0xa78ae0,r()),4,M.petal,false)}},
 sunflower:(m,r)=>{for(let i=0;i<4;i++){const b=polar(i*1.7,.28*r()+.08,0),H=1.35+.5*r(),h=add(b,v(.06,H,.05)),n=v(.25,.35,.9).normalize(),u=v(1,0,-.28).normalize(),w=v().crossVectors(n,u);m.rod(b,h,.022,.016,0x5c7f36,5,M.wood,false);for(let k=0;k<5;k++){const a=k*2.4,p=mix(b,h,.25+.14*k);m.tri(p,add(p,polar(a-.4,.2,.05)),add(p,polar(a,.32,-.02)),0x5f8f3c,M.leaves,UP);m.tri(p,add(p,polar(a,.32,-.02)),add(p,polar(a+.4,.2,.05)),0x6f9f44,M.leaves,UP)}for(let k=0;k<few(16);k++){const t=k*TAU/16,d=q=>add(h,add(scale(u,cos(q)),scale(w,sin(q))).multiplyScalar(1)),pt=(q,R)=>add(add(h,scale(u,cos(q)*R)),scale(w,sin(q)*R));m.tri(pt(t-.2,.09),pt(t+.2,.09),pt(t,.2),k%2?0xf6bf2a:0xffd548,M.petal,n)}const c=add(h,scale(n,.015));for(let k=0;k<few(10);k++){const t=k*TAU/10,pt=(q,R)=>add(add(c,scale(u,cos(q)*R)),scale(w,sin(q)*R));m.tri(c,pt(t,.105),pt(t+TAU/10,.105),k%2?0x5a3a1e:0x6d4726,M.petal,n)}}},
 parsley:(m,r)=>{for(let i=0;i<5;i++){const b=polar(i*1.26,.2*r(),0),H=.6+.4*r(),t=add(b,v((r()-.5)*.2,H,(r()-.5)*.2));m.rod(b,t,.009,.006,0x6f8f4a,4,M.wood,false);for(let k=0;k<few(9);k++){const a=k*2.4,s=Math.sqrt(k/9)*.19,q=add(t,polar(a,s,.07-.02*k/9));m.rod(t,q,.003,.002,0x7f9a55,3,M.wood,false);for(let e=0;e<3;e++)m.tri(add(q,polar(e*2,.035,0)),add(q,polar(e*2+2.1,.035,.01)),add(q,polar(e*2+4.2,.035,0)),0xfaf7ec,M.petal,UP)}}}
}
const names=Object.keys(shapes),made=new Map()
export function shrub(k,seed,low=false){const key=k+seed+low+(green.leaves?'L':'');let m=made.get(key);if(!m){m=new Mesh();lean=low;grown(low?2:1,true,()=>shapes[k](m,rng(names.indexOf(k)*977+seed*131+5)));lean=false;m.pack();if(green.leaves)m.shade=plainly(()=>shrub(k,seed,low));made.set(key,m)}return m}
const STEP=3.4
const mown=(land,x,z)=>land.s.fields&&cleared(land.s,x,z)||land.bare(x,z)||land.s.farms&&farmAt(land.s,x,z)
function shrubAt(land,i,j){
 const r=rng((hash(i-211,j+97)*4e8)|0);r();const x=(i+.15+.7*r())*STEP,z=(j+.15+.7*r())*STEP,u=r(),t=r(),n=noise(x*.07+3,z*.07-8)
 if(land.zone||kept(x,z)||(beckAt(x,z)?.e??9)<.7||mown(land,x,z)||swept(x,z)&&wayAt(x,z).d<1.6||land.deck(x,z)!=null||trodden(x,z)||x<-64&&x>-100&&onLane(x,z,1.1)||abs(x-trail(z))<2.1||onEastRoad(x,z)<2.5||wheatAt(x,z)||land.wet(x,z)||land.floor(x,z)<-.5||x>shore(z)-2)return null
 if(snowAt(x,z)>.35){if(u>.1||swept(x,z))return null;const y=land.ground(x,z),s=.8+.55*r();return {k:'juniper',seed:(u*97|0)%3,x,z,y,m:at(v(x,y-.03,z),t*TAU,0,0,s),s,c:v(x,y+.5*s,z)}}
 let k=null,s=.8+.55*r();const near=homes.some(h=>hypot(h.x-x,h.z-z)<8.5&&hypot(h.x-x,h.z-z)>4.7),wood=underCanopy(x,z),town=activity(x,z)
 if(inPasture(x,z))return null
 if(hypot(x+52,z-24)<18.5)k=u<.13&&hypot(x+52,z-24)>6?['foxglove','fern','lavender'][t*3|0]:null
 else if(near)k=u<.5?['hydrangea','rose','lavender','hydrangea','foxglove'][t*5|0]:null
 else if(town){if(villageBed(x,z,0)<.3||u>.3)return null;k=['rose','lavender','hydrangea','foxglove'][t*4|0];s*=.72}
 else if(x>34&&x<86&&z>0&&z<41)k=u<.13?(z<4.6||x>84?'sunflower':['parsley','lavender','hazel','rose'][t*4|0]):null
 else if(x>28&&(lakeR(x,z)<1.5||(streamAt(x,z)?.d??9)<6))k=u<.42?['fern','plume','foxglove','elder','parsley','plume'][t*6|0]:null
 else if(hypot(x-HILL.x,z-HILL.z)<34)k=u<.44?(n>.46?'heather':t<.6?'gorse':'juniper'):null
 else if(wood>.3)k=u<.4?['fern','fern','foxglove','hazel','berry','fern'][t*6|0]:null
 else if(z>46||z<-46)k=u<.36?(n>.5?'heather':['juniper','gorse','berry','juniper'][t*4|0]):null
 else if(x>98)k=u<.4?(n>.5?'gorse':t<.5?'plume':'heather'):null
 else k=u<.36?(n>.55?['hazel','elder','berry'][t*3|0]:n<.42?['plume','parsley','foxglove','fern'][t*4|0]:['rose','berry','hazel','parsley','fern'][t*5|0]):null
 if(!k)return null
 const y=land.ground(x,z);return {k,seed:(u*97|0)%3,x,z,y,m:at(v(x,y-.03,z),t*TAU,0,0,s),s,c:v(x,y+.5*s,z)}
}
export function shrubsNear(land,x,z,R){const l=[],n=Math.ceil(R/STEP)+1,a=floor(x/STEP),b=floor(z/STEP),map=land.shrubs??=new Map();for(let i=a-n;i<=a+n;i++)for(let j=b-n;j<=b+n;j++){const key=i*8192+j;let o=map.get(key);if(o===undefined)map.set(key,o=shrubAt(land,i,j));if(o&&(o.x-x)**2+(o.z-z)**2<R*R)l.push(o)}return l}
export function drawShrubs(w,r){
 const land=w.land;if(land.zone)return
 const eye=r.cam.position,R=r.p.detail<.6?13:34*min(1.1,r.p.detail),ci=floor(eye.x/STEP),cj=floor(eye.z/STEP),n=Math.ceil(R/STEP),map=land.shrubs??=new Map()
 for(let i=ci-n;i<=ci+n;i++)for(let j=cj-n;j<=cj+n;j++){
  const key=i*8192+j;let o=map.get(key);if(o===undefined)map.set(key,o=shrubAt(land,i,j));if(!o)continue
  const d=hypot(o.x-eye.x,o.z-eye.z);if(d>R||!r.visible(o.c,1.5*o.s)||land.sear?.size&&burnt(land,o.x,o.z))continue
  r.draw(shrub(o.k,o.seed,d>6.5*r.p.detail),o.m,o.c,1.4*o.s,1,d<13)
 }
 if(map.size>9000)map.clear()
}
// ------------------------------------------------------------- wild flowers
// Species keep to their own patches, so a meadow changes as one walks through.
export function wildflower(m,p,h,kind,r,lod){
 const a=r()*TAU,top=add(p,polar(a,h*.18,h)),stem=(c=0x5a7a38)=>{const w=polar(a+1.5,.007,0),j=m.vertex(sub(p,w),UP,tint(c,.7),M.petal,1,0);m.vertex(add(p,w),UP,c,M.petal,1,0);m.vertex(top,UP,tint(c,1.2),M.petal,1,h*.6);m.i.push(j,j+1,j+2)}
 const petal=(q,b,R,up,c,w=.5)=>{const j=m.vertex(q,UP,tint(c,.8),M.petal,1,h*.6);m.vertex(add(q,polar(b-w,R*.72,up*.6)),UP,c,M.petal,1,h*.6);m.vertex(add(q,polar(b,R,up)),UP,tint(c,1.14),M.petal,1,h*.6);m.vertex(add(q,polar(b+w,R*.72,up*.6)),UP,c,M.petal,1,h*.6);m.i.push(j,j+1,j+2,j,j+2,j+3)}
 stem();const n=lod>1?3:5
 if(kind===0){const c=r()<.85?0xe2402c:0xf0785a;for(let i=0;i<4;i++)petal(top,a+i*PI/2,.075,.05,c,.75);if(!lod)petal(top,a,.02,.03,0x221a1c,2)}
 else if(kind===1){for(let i=0;i<(lod?4:8);i++){const f=i/(lod?4:8),q=mix(p,top,.5+.5*f);petal(q,a+i*2.4,.055*(1-.4*f),-.035,blend(0x5a6fd8,0x9a8cf0,f),.7)}}
 else if(kind===2){for(let k=0;k<(lod?2:4);k++){const q=add(top,polar(a+k*1.6,.07*k*.6,-.03*k));for(let i=0;i<n;i++)petal(q,i*TAU/n+k,.034,.012,0xf8d02e,.6)}}
 else if(kind===3){for(let i=0;i<(lod?5:9);i++)petal(top,i*TAU/(lod?5:9),.062,.035,i%2?0x3f63d0:0x5f86ea,.24)}
 else if(kind===4){for(let i=0;i<5;i++)petal(top,i*TAU/5,.042,.085,[0xf2657c,0xf7a63c,0xc55bd0,0xf5efe6][p.x*7+99&3],.75)}
 else if(kind===5){for(let i=0;i<(lod?6:14);i++){const t=i*2.4,y=1-i/(lod?6:14)*1.7,s=Math.sqrt(max(0,1-y*y));petal(add(top,v(sin(t)*s*.045,y*.045,cos(t)*s*.045)),t,.02,.012,0xf6f4ec,.8)}}
 else{for(let i=0;i<(lod?5:10);i++)petal(add(top,v(0,-.02*(i%3),0)),i*2.4,.05,.03,blend(0xd06ad0,0xf0a0e0,r()),.3)}
}
export const patchKind=(x,z)=>{const n=noise(x*.047+17,z*.047-5),q=noise(x*.061-30,z*.061+44);return n>.58?0:n<.36?3:q>.57?1:q<.4?2:n>.5?6:q>.5?4:5}
