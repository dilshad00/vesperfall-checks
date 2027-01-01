import {v,at,add,sub,sin,cos,abs,min,max,lerp,clamp,floor,hypot,PI,TAU,tint,rng,Z,UP} from './core'
import {Mesh,MAT as M} from './mesh'
import {SKIN as S,face,block,turned,beam} from './masonry'
import {rooms} from './rooms'
import {hearth,ringLight,wick} from './banquet'
import {skin,gap,frame,rug,lancet,rose,shieldOnWall,crest,cushion} from './throne'
import {drop,fixed} from './sink'
import {LANE,laneX} from './places'
import * as G from './goods'
import * as J from './joinery'
// Goldleaf Lane in Mothlight Wood, after the user's pictures of an autumn street:
// a big inn with a tavern hall, an attic bedroom and a cellar, a smithy with an
// open forge, a chapel, and timbered houses under slate and thatch.
const half=PI/2,oak=0x7a5436,dark=0x4a2f1e,walnut=0x5a3823,board=0x85562f,cream=0xffeec8,field=0xa8a090,pale=0xb8b0a2,slate=0x5f6a6c,straw=0xc6a154,iron=0x3c3a42,gold=0xd8a13c,lit=0xffc063,red=0x7c1820,brick=0xa8644a
const met={k:M.metal,size:1}
export const JET=.52
// ------------------------------------------------------------- outside walls
// A flat piece of outside wall in the frame of its side, z out of the house.
export const pane=(m,a,b,y0,y1,z,c,s,far,size)=>{const q=far?2.4:1.1,n=max(1,Math.ceil((b-a)/q)),k=max(1,Math.ceil((y1-y0)/q));for(let i=0;i<n;i++)for(let j=0;j<k;j++)face(m,[v(lerp(a,b,i/n),lerp(y0,y1,j/k),z),v(lerp(a,b,(i+1)/n),lerp(y0,y1,j/k),z),v(lerp(a,b,(i+1)/n),lerp(y0,y1,(j+1)/k),z),v(lerp(a,b,i/n),lerp(y0,y1,(j+1)/k),z)],c,s,Z,size?{size}:{})}
export const post=(m,x,y0,y1,z,w=.2,t=.12,c=oak)=>block(m,v(x,(y0+y1)/2,z+t/2-.02),w,y1-y0,t,tint(c,.84+.2*sin(x*7.3+y0)**2),S.beam,{grain:'y',shift:x*.7,skip:'b'})
const rail=(m,a,b,y,z,h=.18,t=.13,c=oak)=>block(m,v((a+b)/2,y,z+t/2-.02),b-a,h,t,tint(c,.9+.14*sin(y*9)**2),S.beam,{grain:'x',shift:y*.37,skip:'b'})
const strut=(m,a,b,bow,z,w=.16)=>{let l=null;for(let i=0;i<=4;i++){const t=i/4,d=sub(b,a),n=v(-d.y,d.x,0).normalize(),p=v(lerp(a.x,b.x,t)+n.x*bow*sin(t*PI),lerp(a.y,b.y,t)+n.y*bow*sin(t*PI),z+.03);if(l)beam(m,l,p,w,.1,tint(oak,.95));l=p}}
// Timber framing with curved braces. open: [x0,x1,y0,y1] of windows and doors.
export function framing(m,a,b,y0,y1,z,step,open,far){
 const n=max(1,Math.round((b-a)/step)),X=i=>lerp(a+.1,b-.1,i/n);rail(m,a,b,y0+.1,z,.2);rail(m,a,b,y1-.1,z,.2)
 for(let i=0;i<=n;i++){const x=X(i),o=open.find(o=>x>o[0]-.02&&x<o[1]+.02);if(!o)post(m,x,y0+.2,y1-.2,z);else{if(o[2]-y0>.4)post(m,x,y0+.2,o[2],z,.14);if(y1-o[3]>.4)post(m,x,o[3],y1-.2,z,.14)}}
 for(const o of open){for(const x of [o[0]-.09,o[1]+.09])if(x>a+.2&&x<b-.2&&!Array.from({length:n+1},(_,i)=>X(i)).some(q=>abs(q-x)<.2))post(m,x,y0+.2,y1-.2,z,.16)}
 if(!far)for(const s of [-1,1]){const x=s<0?a+.22:b-.22,e=x-s*min(1.05,(b-a)*.3);if(!open.some(o=>max(o[0],min(x,e))<min(o[1],max(x,e))-.05))strut(m,v(x,y1-.25,0),v(e,y0+.25,0),s*.16,z)}
}
// Four walls: draw(side, half length, distance of the wall)
export const sides=(w,d,draw)=>{for(const [k,a,l,z] of [['f',0,w,d],['b',PI,w,d],['r',half,d,w],['l',-half,d,w]])draw(k,a,l,z)}
const flowers=(m,x,y,z,w)=>{const r=rng(x*91+y*17|0);block(m,v(x,y,z+.12),w,.17,.22,board,S.beam,{grain:'x'});for(let i=0;i<26;i++){const p=v(x+(r()-.5)*w*.94,y+.12+.13*r(),z+.05+.2*r()),a=r()*3,q=.05+.03*r(),u=v(cos(a)*q,.3*q,sin(a)*q),k=v(-.2*q,q,.4*q);m.face(sub(p,u),sub(p,k),add(p,u),add(p,k),tint(i%3?0x4f7a35:0x6a9040,.8+.4*r()),M.cloth,v(0,.5,.86));if(i%2){const f=add(p,v(.02,.05,.05)),e=.03;m.face(v(f.x-e,f.y,f.z),v(f.x,f.y-e,f.z),v(f.x+e,f.y,f.z),v(f.x,f.y+e,f.z),[0xe070a0,0xf0d060,0xd04858,0xf4e8e0][(i>>1)%4],M.cloth,v(0,.4,.9))}}}
// Where a hearth stands behind the wall there is no window: two closed shutters.
const shutters=(m,x,y,w,h,far)=>{for(const s of [-1,1]){block(m,v(x+s*w/4,y+h/2,.05),w/2-.02,h,.06,board,S.beam,{grain:'y',skip:'b'});if(!far){for(const e of [.2,.8])m.box(v(x+s*w/4,y+h*e,.09),w/2-.1,.05,.02,iron,M.metal);m.oval(v(x+s*.06,y+h*.5,.1),.03,.03,.015,iron,7,4,M.metal)}block(m,v(x+s*(w/2+.05),y+h/2,.05),.12,h+.1,.12,oak,S.beam,{grain:'y',skip:'b'})}for(const e of [0,h])block(m,v(x,y+e,.05),w+.24,.12,.14,oak,S.beam,{grain:'x',skip:'b'})}
const window=(m,x,y,z,w,h,far,{box=false,n=2,c=lit,shut=false}={})=>m.local(at(v(0,0,z)),()=>{if(shut){shutters(m,x,y,w,h,far);return}if(far){m.view(x,y+h/2,.03,w,h);for(const s of [-1,1])block(m,v(x+s*w/2,y+h/2,.05),.12,h+.1,.1,oak,S.beam,{skip:'b'});block(m,v(x,y,.05),w+.2,.1,.14,oak,S.beam);block(m,v(x,y+h,.05),w+.2,.1,.1,oak,S.beam);return}J.casement(m,x,y,w,h,n,{sill:.2,c,clear:true});if(box)flowers(m,x,y-.16,.06,w*.96)})
const lantern=(m,p,k=1)=>m.local(at(p,0,0,0,k),()=>{m.loft([[0,.075,.075],[.02,.085,.085],[.2,.1,.1]],0xffc35a,6,M.glow);for(let i=0;i<6;i++){const a=i*TAU/6;m.rod(v(sin(a)*.086,0,cos(a)*.086),v(sin(a)*.104,.21,cos(a)*.104),.009,.009,iron,4,M.metal)}m.loft([[.2,.125],[.25,.09],[.31,.02]],iron,6,M.metal);m.loft([[-.03,.05],[0,.092]],iron,6,M.metal);m.rod(v(0,.3,0),v(0,.4,0),.008,.008,iron,4,M.metal)})
export const wallLamp=(m,x,y,z,k=1)=>{m.line([v(x,y,z),v(x,y+.12,z+.2),v(x,y+.02,z+.32)],[.014,.012,.01],iron,M.metal,5);lantern(m,v(x,y-.38*k,z+.32),k)}
export const steps=(m,w,z,n=2)=>{for(let i=0;i<n;i++)block(m,v(0,.1*(n-i)-.12,z+.2+i*.27),w+i*.2,.2,.42,tint(pale,.92+.08*i),S.ashlar)}
const doorway=(m,z,far)=>{for(const s of [-1,1])block(m,v(s*.8,1.16,z+.04),.17,2.32,.2,oak,S.beam,{grain:'y'});block(m,v(0,2.38,z+.05),1.95,.2,.24,tint(oak,1.1),S.beam,{grain:'x'})}
// Leaves climbing a corner. Its own frame, x along the wall.
export const ivy=(m,x,y0,y1,z,w,seed,gold=.25)=>{const r=rng(seed);for(let i=0;i<Math.round((y1-y0)*w*42);i++){const t=r(),X=x+(r()-.5)*w*(1.1-.6*t)+.12*sin(t*9),Y=lerp(y0,y1,t),q=.05+.045*r(),a=r()*TAU,c=r()<gold?0xb8782c:[0x3f6630,0x587a35,0x2f5228][floor(r()*3)],p=(k,l)=>v(X+cos(a+k)*q*l,Y+sin(a+k)*q*l,z+.008+.03*r());m.face(p(0,1),p(half,.7),p(PI,1),p(-half,.7),tint(c,.75+.5*r()),M.cloth,Z)}}
// ------------------------------------------------------------- roofs
// Ridge along z. Slate with moss, or thick thatch.
export function roof(m,{w,D,E,R,over=.42,eave=.45,thatch=false,c=null},far){
 const col=c||(thatch?straw:slate),s=thatch?S.beam:S.slate,T=thatch?.3:.1,n=far?2:5,k=far?3:Math.ceil(2*(D+over)/1.1),r=rng(w*97|0),sag=z=>.1*(1-(z/(D+over))**2),W=w+eave
 const P=(t,z,o)=>{const x=lerp(W,0,t),y=E+R*(1-x/w)+(thatch?.05*sin(t*PI):0)-sag(z)*(.4+.6*t);return v(x,y+o,z)}
 for(const e of [-1,1]){const F=(p)=>v(p.x*e,p.y,p.z),N=v(R*e,w,0).normalize()
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=i/n,b=(i+1)/n,z0=lerp(-D-over,D+over,j/k),z1=lerp(-D-over,D+over,(j+1)/k),moss=!thatch&&r()<.34,q=moss?tint(0x6b7a48,.85+.3*r()):tint(col,.84+.32*r());face(m,[F(P(a,z1,T)),F(P(a,z0,T)),F(P(b,z0,T)),F(P(b,z1,T))],q,s,N,thatch?{turn:half,size:.8}:{});if(!far||i===0)face(m,[F(P(a,z1,-.04)),F(P(a,z0,-.04)),F(P(b,z0,-.04)),F(P(b,z1,-.04))],0x5a3d28,S.plank,N.clone().multiplyScalar(-1))}
  for(let j=0;j<k;j++){const z0=lerp(-D-over,D+over,j/k),z1=lerp(-D-over,D+over,(j+1)/k);face(m,[F(P(0,z0,T)),F(P(0,z1,T)),F(P(0,z1,-.04)),F(P(0,z0,-.04))],tint(col,.7),s,v(e,-.2,0).normalize())}
  // Barge boards, with the rafters showing under the edge.
  for(const f of [-1,1]){const z=f*(D+over);for(let i=0;i<4;i++)beam(m,F(P(i/4,z,.0)),F(P((i+1)/4,z,.0)),thatch?.3:.26,.1,tint(oak,.95),S.beam,Z);if(thatch)for(let i=0;i<n;i++)face(m,[F(P(i/n,z,T)),F(P((i+1)/n,z,T)),F(P((i+1)/n,z,-.04)),F(P(i/n,z,-.04))],tint(straw,.8),S.beam,v(0,0,f))}
  if(!far)for(let j=0;j<k*2;j++){const z=lerp(-D-over+.2,D+over-.2,j/(k*2-1));beam(m,F(P(.02,z,-.1)),F(P(.3,z,-.1)),.09,.1,oak)}
 }
 const top=z=>E+R+T-sag(z);for(let j=0;j<k;j++){const z0=lerp(-D-over-.12,D+over+.12,j/k),z1=lerp(-D-over-.12,D+over+.12,(j+1)/k);beam(m,v(0,top(z0)+.02,z0),v(0,top(z1)+.02,z1),thatch?.5:.26,thatch?.16:.2,thatch?tint(straw,.85):tint(oak,1.05),S.beam,v(1,0,0))}
}
export const stack=(m,x,y0,y1,z,w=.8,d=.66,far=false)=>{block(m,v(x,(y0+y1)/2,z),w,y1-y0,d,brick,S.brick,{skip:'ut'});block(m,v(x,y1-.12,z),w+.14,.12,d+.14,pale,S.ashlar);block(m,v(x,y1+.05,z),w+.2,.14,d+.2,tint(pale,1.05),S.ashlar);if(!far)for(const s of [-1,1])turned(m,v(x+s*w*.24,y1+.1,z),[[0,.12],[.1,.13],[.34,.1],[.38,.12]],9,tint(brick,1.05),{k:M.rock,size:1})}
const gables=(m,w,D,E,R,far,{win=true,back=true}={})=>{for(const f of back?[0,PI]:[0])m.local(at(v(),f),()=>{const n=far?2:6;for(let i=0;i<n;i++)for(const s of [-1,1]){const a=i/n,b=(i+1)/n,Y=t=>E+R*(1-t);face(m,[v(s*w*a,E,D),v(s*w*b,E,D),v(s*w*b,Y(b),D),v(s*w*a,Y(a),D)],cream,S.plaster,Z)}
 rail(m,-w,w,E+.02,D,.24,.17);rail(m,-w*.52,w*.52,E+R*.46,D,.16);post(m,0,win&&f===0?E+R*.46:E,E+R-.15,D,.18);for(const s of [-1,1]){strut(m,v(s*w*.72,E+.1,0),v(s*w*.12,E+R*.8,0),-s*.12,D);if(!far)strut(m,v(s*w*.36,E+.1,0),v(s*w*.36,E+R*.5,0),0,D,.13)}
 if(win&&f===0)window(m,0,E+.16,D+.02,.62,R*.27,far,{n:2})})}
// ------------------------------------------------------------- the houses
function timberHouse(m,q,far){
 const {w,d,H,R,loft:U,thatch,stone,side}=q,D=U?d+JET*.7:d,E=H+(U||0),foot=stone?H:.62
 sides(w,d,(k,a,l,z)=>m.local(at(v(),a),()=>{
  const door=k==='f',o=(k==='f'?[[-.85,.85,0,2.3],[w*.62-.42,w*.62+.42,1.1,2.05],...(w>2.7?[[-w*.62-.42,-w*.62+.42,1.1,2.05]]:[])]:k==='b'?[[-.45,.45,1.2,2.1]]:[[-.5,.5,1.2,2.1]])
  pane(m,-l,door?-.72:0,0,H,z,stone?field:cream,stone?S.field:S.plaster,far);pane(m,door?.72:0,l,0,H,z,stone?field:cream,stone?S.field:S.plaster,far);if(door)pane(m,-.72,.72,2.28,H,z,stone?field:cream,stone?S.field:S.plaster,far)
  if(!stone){for(const [x0,x1] of door?[[-l-.06,-.9],[.9,l+.06]]:[[-l-.06,l+.06]])block(m,v((x0+x1)/2,foot/2-.2,z+.02),x1-x0,foot+.4,.2,field,S.field,{skip:'bu'});framing(m,-l,l,foot,H,z,far?2.2:1.25,o,far)}
  else for(const s of [-1,1])for(let i=0;i<(far?2:5);i++){const n=far?2:5;block(m,v(s*(l-.12),H*(i+.5)/n,z+.02),i%2?.44:.32,H/n-.02,.12,tint(pale,.9+.14*(i%2)),S.ashlar,{shift:i*.3})}
  for(const [i,c] of o.entries())if(!(door&&!i))window(m,(c[0]+c[1])/2,c[2],z+.02,c[1]-c[0],c[3]-c[2],far,{n:2,shut:k==='b'})
  if(door){doorway(m,z,far);steps(m,1.7,z);if(!far){wallLamp(m,1.12,2.1,z+.04);ivy(m,-w+.3,.1,H-.2,z+.02,.8,w*31|0)}}
 }))
 if(U){
  // The storey above leans out over the street on its joists.
  for(const f of [0,PI])m.local(at(v(),f),()=>{const o=[[-.62,.62,H+.62,H+1.62]];pane(m,-w,w,H,E,D,cream,S.plaster,far);framing(m,-w,w,H,E,D,far?2.2:1.15,o,far);window(m,0,H+.62,D+.02,1.24,1,far,{box:f===0,n:3});face(m,[v(-w,H,d),v(w,H,d),v(w,H,D),v(-w,H,D)],oak,S.plank,v(0,-1,0));for(let i=0,n=far?4:9;i<=n;i++)block(m,v(lerp(-w+.1,w-.1,i/n),H-.1,d+(D-d)/2),.14,.17,D-d+.22,tint(oak,.85+.15*(i%2)),S.beam,{grain:'z'});if(!far)for(const s of [-1,1])strut3(m,s*(w-.1),H,d,D)})
  for(const f of [half,-half])m.local(at(v(),f),()=>{pane(m,-D,D,H,E,w,cream,S.plaster,far);framing(m,-D,D,H,E,w,far?2.6:1.3,[[-.45,.45,H+.7,H+1.55]],far);window(m,0,H+.7,w+.02,.9,.85,far,{n:2})})
 }
 roof(m,{w,D,E,R,thatch,c:q.tile},far);gables(m,w,D,E,R,far);stack(m,side*w*.55,E+R*.1,E+R+.75,-D*.35,.78,.62,far)
}
const strut3=(m,x,H,d,D)=>{let l=null;for(let i=0;i<=4;i++){const a=half*i/4,p=v(x,H-.85+.72*sin(a),d+.06+(D-d+.05)*(1-cos(a)));if(l)beam(m,l,p,.15,.15,oak,S.beam,v(1,0,0));l=p}}
const signboard=(m,x,y,z,draw)=>{m.line([v(x,y,z),v(x,y+.05,z+1.15)],[.022,.018],iron,M.metal,6);m.line([v(x,y-.5,z),v(x,y-.12,z+.4),v(x,y,z+.75)],[.014,.013,.012],iron,M.metal,5);for(const q of [.35,.98])m.rod(v(x,y+.02,z+q),v(x,y-.16,z+q),.008,.008,iron,4,M.metal);block(m,v(x,y-.53,z+.665),.06,.74,.92,board,S.beam,{grain:'z'});for(const s of [-1,1]){block(m,v(x,y-.53+s*.37,z+.665),.09,.06,.98,walnut,S.beam);block(m,v(x,y-.53,z+.665+s*.46),.09,.76,.06,walnut,S.beam);m.local(at(v(x+s*.036,y-.53,z+.665),s*half),()=>draw(m))}}
function inn(m,far){
 const q=rooms.lion,{w,d,H,U,R}=q,D=d+JET,E=H+U
 sides(w,d,(k,a,l,z)=>m.local(at(v(),a),()=>{
  const door=k==='f',o=door?[[-.85,.85,0,2.3],[1.75,3.25,1.05,2.3],[-3.25,-1.75,1.05,2.3]]:k==='b'?[]:k==='r'?[[1.7,2.9,1.15,2.25],[-3.1,-2,1.15,2.25]]:[[-.6,.6,1.15,2.25]]
  const cut=k==='b'?[[-3.72,-2.28]]:door?[[-.72,.72]]:[];let x=-l;for(const [e,f] of cut){pane(m,x,e,0,H,z,cream,S.plaster,far);pane(m,e,f,2.28,H,z,cream,S.plaster,far);x=f}pane(m,x,l,0,H,z,cream,S.plaster,far)
  for(const [x0,x1] of door?[[-l-.08,-.9],[.9,l+.08]]:k==='b'?[[-l-.08,-3.72],[-2.28,l+.08]]:[[-l-.08,l+.08]])block(m,v((x0+x1)/2,.26,z+.03),x1-x0,1.3,.24,field,S.field,{skip:'bu'})
  framing(m,-l,l,.88,H,z,far?2.6:1.3,k==='b'?[[-3.8,-2.2,0,2.3]]:o,far);for(const [i,c] of o.entries())if(!(door&&!i))window(m,(c[0]+c[1])/2,c[2],z+.02,c[1]-c[0],c[3]-c[2],far,{n:door?3:2,box:door})
  if(door){doorway(m,z,far);steps(m,2.2,z,2);if(!far){for(const s of [-1,1])wallLamp(m,s*1.2,2.2,z+.04,1.15);ivy(m,-w+.5,.2,E,z+.05,1.3,77);ivy(m,w-.35,.2,H,z+.05,.7,78)}}
 }))
 for(const f of [0,PI])m.local(at(v(),f),()=>{const o=[[-3.4,-2,H+.6,H+1.7],[-.75,.75,H+.6,H+1.7],[2,3.4,H+.6,H+1.7]];pane(m,-w,w,H,E,D,cream,S.plaster,far);framing(m,-w,w,H,E,D,far?2.6:1.15,o,far);for(const c of o)window(m,(c[0]+c[1])/2,c[2],D+.02,c[1]-c[0],c[3]-c[2],far,{n:3,box:f===0});face(m,[v(-w,H,d),v(w,H,d),v(w,H,D),v(-w,H,D)],oak,S.plank,v(0,-1,0));for(let i=0,n=far?6:16;i<=n;i++)block(m,v(lerp(-w+.1,w-.1,i/n),H-.1,d+JET/2),.14,.18,JET+.22,tint(oak,.85+.15*(i%2)),S.beam,{grain:'z'});if(!far)for(const x of [-w+.1,-1.05,1.05,w-.1])strut3(m,x,H,d,D)})
 for(const f of [half,-half])m.local(at(v(),f),()=>{pane(m,-D,D,H,E,w,cream,S.plaster,far);framing(m,-D,D,H,E,w,far?2.8:1.35,[[-2.6,-1.6,H+.65,H+1.6],[1.6,2.6,H+.65,H+1.6]],far);for(const x of [-2.1,2.1])window(m,x,H+.65,w+.02,1,.95,far,{n:2})})
 roof(m,{w,D,E,R,over:.5},far);gables(m,w,D,E,R,far);stack(m,w-.55,E+.2,E+R+.9,-.3,1.05,.8,far)
 if(!far)signboard(m,3.9,H+.75,D+.05,m=>{m.local(at(v(0,.02,.006)),()=>crest(m,.26,gold))})
 // The head of the cellar stair at the back, under a lean-to of its own.
 const V=rooms.vault,cx=4,z0=-d-.02,z1=-d-2*V.d,x0=cx-V.w-.15,x1=cx+V.w+.15,hi=2.75,lo=1.5
 for(const [x,s] of [[x0,-1],[x1,1]])face(m,s<0?[v(x,-.4,z1),v(x,-.4,z0),v(x,hi,z0),v(x,lo,z1)]:[v(x,-.4,z0),v(x,-.4,z1),v(x,lo,z1),v(x,hi,z0)],field,S.field,v(s,0,0));face(m,[v(x1,-.4,z1-.1),v(x0,-.4,z1-.1),v(x0,lo,z1-.1),v(x1,lo,z1-.1)],field,S.field,v(0,0,-1))
 const n=far?2:5;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const X=t=>lerp(x0-.25,x1+.25,t),Q=t=>v(0,lerp(hi+.12,lo-.02,t),lerp(z0,z1-.45,t)),a=Q(i/n),b=Q((i+1)/n);face(m,[v(X(j/n),b.y,b.z),v(X(j/n),a.y,a.z),v(X((j+1)/n),a.y,a.z),v(X((j+1)/n),b.y,b.z)],(i+j)%3?slate:0x66744a,S.slate,v(0,.95,-.3).normalize())}beam(m,v(x0-.25,lo-.02,z1-.45),v(x1+.25,lo-.02,z1-.45),.16,.1,oak)
 // Flags round it close the ground.
 for(const [a,b,e,f] of [[x0-1.2,x0,z1-1.2,z0],[x1,x1+1.2,z1-1.2,z0],[x0,x1,z1-1.2,z1-.1]])face(m,[v(a,.05,f),v(b,.05,f),v(b,.05,e),v(a,.05,e)],field,S.flag,UP)
}
function smithy(m,far){
 const q=rooms.smithy,{w,d,H,R}=q,U=1.9,D=d+.3,E=H+U
 sides(w,d,(k,a,l,z)=>m.local(at(v(),a),()=>{const door=k==='f';pane(m,-l,door?-.72:0,0,H,z,field,S.field,far);pane(m,door?.72:0,l,0,H,z,field,S.field,far);if(door)pane(m,-.72,.72,2.28,H,z,field,S.field,far)
  for(const s of [-1,1])for(let i=0,n=far?2:5;i<n;i++)block(m,v(s*(l-.12),H*(i+.5)/n,z+.02),i%2?.46:.32,H/n-.02,.14,tint(pale,.9+.14*(i%2)),S.ashlar,{shift:i*.3})
  if(door){for(let i=0,n=far?5:9;i<n;i++){const t=(i+.5)*PI/n;m.local(at(v(cos(t)*.9,2.1+sin(t)*.5,z+.05),0,0,t-half),()=>block(m,v(),1*PI/n,.26,.2,tint(pale,.88+.2*(i%2)),S.ashlar))}doorway(m,z-.05,far);steps(m,1.6,z,1);window(m,-1.75,1.25,z+.02,.5,.75,far,{n:1})}else if(k!=='r')window(m,0,1.25,z+.02,.7,.8,far,{n:2,shut:k==='b'})}))
 for(const f of [0,PI])m.local(at(v(),f),()=>{pane(m,-w,w,H,E,D,cream,S.plaster,far);framing(m,-w,w,H,E,D,far?2:1.2,[[-.55,.55,H+.55,H+1.45]],far);window(m,0,H+.55,D+.02,1.1,.9,far,{n:2,box:f===0});face(m,[v(-w,H,d),v(w,H,d),v(w,H,D),v(-w,H,D)],oak,S.plank,v(0,-1,0));for(let i=0,n=far?4:9;i<=n;i++)block(m,v(lerp(-w+.1,w-.1,i/n),H-.09,d+.18),.15,.18,.5,tint(oak,.85+.15*(i%2)),S.beam,{grain:'z'})})
 for(const f of [half,-half])m.local(at(v(),f),()=>{pane(m,-D,D,H,E,w,cream,S.plaster,far);framing(m,-D,D,H,E,w,far?2.6:1.3,[],far)})
 roof(m,{w,D,E,R},far);gables(m,w,D,E,R,far);if(!far){m.loft([[E+R*.5,.12,.12,-w*.4,-1],[E+R+.5,.11,.11,-w*.4,-1],[E+R+.52,.2,.2,-w*.4,-1],[E+R+.72,.02,.02,-w*.4,-1]],iron,8,M.metal);signboard(m,-w+.3,H+1.1,D+.05,m=>{m.face(v(-.22,-.05,.006),v(.2,-.05,.006),v(.3,.08,.006),v(-.3,.08,.006),0x1c1a20,M.metal,Z);m.face(v(-.1,-.2,.006),v(.1,-.2,.006),v(.06,-.05,.006),v(-.06,-.05,.006),0x1c1a20,M.metal,Z);m.beam(v(-.05,.12,.008),v(.12,.24,.008),.03,.01,0x1c1a20,M.metal)});m.local(at(v(),half),()=>{for(const [x,y] of [[-1.7,1.9],[-1.45,2.2],[-1.2,1.85]])for(let i=0;i<8;i++){const a=i*PI*1.5/8-PI*.25,b=a+PI*1.5/8,P=t=>v(x+cos(t)*.13,y+sin(t)*.15,w+.05);m.beam(P(a),P(b),.04,.03,iron,M.metal)}})}
 // ---- the open forge beside the house
 const x0=w,x1=w+4.9,z0=-2.3,z1=2.4,h=2.65,rr=1.75,X=(x0+x1)/2
 // Roof with its ridge along x, a few shingles gone.
 const n=far?2:6,k=far?3:7,r=rng(9),W=(z1-z0)/2+.45,zc=(z0+z1)/2;for(const e of [-1,1])for(let i=0;i<n;i++)for(let j=0;j<k;j++){const P=(t,u,o)=>v(lerp(x0-.05,x1+.45,u),h+rr*t+o-.06*sin(u*PI),zc+e*lerp(W,0,t)),a=i/n,b=(i+1)/n,u=j/k,g=(j+1)/k,N=v(0,W,e*rr).normalize();if(!far&&e>0&&(i===3&&j===4||i===2&&j===5))continue;face(m,[P(a,u,.08),P(a,g,.08),P(b,g,.08),P(b,u,.08)],r()<.2?0x6d7446:tint(0x8a6444,.8+.4*r()),S.shingle,N);face(m,[P(a,u,-.02),P(a,g,-.02),P(b,g,-.02),P(b,u,-.02)],0x4a3222,S.plank,N.clone().multiplyScalar(-1))}
 beam(m,v(x0,h+rr+.08,zc),v(x1+.5,h+rr+.08,zc),.22,.2,oak,S.beam,UP);for(const z of [z0,z1]){beam(m,v(x0,h-.08,z),v(x1+.3,h-.08,z),.2,.22,oak,S.beam,UP)}
 beam(m,v(x1,h-.08,z0-.2),v(x1,h-.08,z1+.2),.2,.22,oak,S.beam,UP);for(const e of [-1,1]){beam(m,v(x1,h,zc+e*(W-.4)),v(x1,h+rr-.05,zc),.16,.14,oak,S.beam,v(1,0,0));beam(m,v(x1,h,zc+e*.8),v(x1,h+rr*.62,zc+e*.2),.13,.12,oak,S.beam,v(1,0,0))}beam(m,v(x1,h,zc),v(x1,h+rr,zc),.16,.14,oak,S.beam,v(1,0,0))
 for(const [x,z] of [[x1,z1],[x1,z0],[x0+.12,z1]]){block(m,v(x,.18,z),.46,.36,.46,field,S.ashlar);block(m,v(x,h/2+.1,z),.27,h-.3,.27,oak,S.beam,{grain:'y'});for(const [dx,dz] of [[x>x0+1?-1:1,0],[0,z>0?-1:1]])beam(m,v(x+dx*.1,h-.95,z+dz*.1),v(x+dx*.75,h-.16,z+dz*.75),.13,.13,oak)}
 // Back wall of plaster and stone, brick floor.
 m.local(at(v(X,0,z0)),()=>{const L=(x1-x0)/2;pane(m,-L,L,0,h,.02,cream,S.plaster,far);block(m,v(0,.4,.04),2*L,.9,.18,field,S.field,{skip:'bu'});if(!far){post(m,0,.8,h,.02);for(const s of [-1,1])strut(m,v(s*.1,h-.1,0),v(s*.95,1,0),0,.03)}pane(m,-L,L,0,h,-.12,cream,S.plaster,true)})
 {const a=far?2:5;for(let i=0;i<a;i++)for(let j=0;j<a;j++){const A=lerp(x0,x1+.2,i/a),B=lerp(x0,x1+.2,(i+1)/a),e=lerp(z0,z1+.2,j/a),f=lerp(z0,z1+.2,(j+1)/a);face(m,[v(A,.045,f),v(B,.045,f),v(B,.045,e),v(A,.045,e)],(i+j)%3?0x9a5e48:0x8a857c,(i+j)%3?S.brick:S.flag,UP)}}
 // The forge: a brick hearth under a hood, with a chimney through the roof.
 const fx=x0+2.55,fz=z0+.1;m.local(at(v(fx,0,fz)),()=>{
  block(m,v(0,.42,.62),1.75,.84,1.15,brick,S.brick,{skip:'u'});block(m,v(0,.88,.62),1.9,.1,1.3,0x8a857c,S.ashlar);for(const s of [-1,1])block(m,v(s*.72,1.4,.5),.34,.98,.9,brick,S.brick);m.face(v(-.55,.94,.1),v(.55,.94,.1),v(.55,2,.1),v(-.55,2,.1),0x2a1a16,M.rock,Z)
  for(let i=0,n=far?5:9;i<n;i++){const t=(i+.5)*PI/n;m.local(at(v(cos(t)*.66,1.66+sin(t)*.42,.93),0,0,t-half),()=>block(m,v(),.72*PI/n,.24,.26,tint(brick,.85+.3*(i%2)),S.brick,{shift:i*.2}))}
  for(let i=0;i<5;i++){const a=i/5,b=(i+1)/5,A=t=>lerp(.9,.5,t),B=t=>lerp(1.02,.68,t),y=t=>lerp(1.98,3.1,t);for(const s of [-1,1])face(m,[v(s*A(a),y(a),0),v(s*A(a),y(a),B(a)),v(s*A(b),y(b),B(b)),v(s*A(b),y(b),0)],tint(brick,.92),S.brick,v(s,.2,0).normalize());face(m,[v(-A(a),y(a),B(a)),v(A(a),y(a),B(a)),v(A(b),y(b),B(b)),v(-A(b),y(b),B(b))],tint(brick,.9+.12*(i%2)),S.brick,v(0,.25,1).normalize())}
  block(m,v(0,4.35,.34),1.02,2.5,.72,field,S.field,{skip:'u'});block(m,v(0,5.62,.34),1.24,.18,.92,pale,S.ashlar);
  // A bed of coals.
  const r=rng(4);for(let i=0;i<(far?8:34);i++)m.oval(v((r()-.5)*.95,.95+.07*r(),.42+(r()-.5)*.6),.06+.03*r(),.045,.06,r()<.5?[0xff8a2a,0xff5a1a,0xffc04a][i%3]:0x2a2224,5,4,r()<.5?M.glow:M.rock)
  if(far)return
  // Bellows on their frame, a chain, hanging tools.
  m.local(at(v(-1.55,0,.75),.25),()=>{for(const s of [-1,1])for(const z of [-.3,.35])block(m,v(s*.3,.45,z),.08,.9,.08,oak,S.beam,{grain:'y'});const c=[[0,.03],[.1,.26],[.5,.32],[.95,.2],[1.1,.05]];for(const [y,w] of [[.86,1],[1.22,.95]])m.local(at(v(0,y,-.45),0,y>1?-.18:.05),()=>{const p=c.map(([z,x])=>v(-x*w,0,z)).concat([...c].reverse().map(([z,x])=>v(x*w,0,z)));face(m,p,board,S.beam,UP,{turn:half});face(m,[...p].map(q=>v(q.x,-.04,q.z)),board,S.beam,v(0,-1,0));for(let i=0;i<p.length;i++)face(m,[v(p[i].x,-.04,p[i].z),v(p[(i+1)%p.length].x,-.04,p[(i+1)%p.length].z),p[(i+1)%p.length],p[i]],walnut,S.beam)});for(let i=0;i<4;i++)m.loft([[.9+i*.08,.24,.36],[.94+i*.08,.3,.44],[.98+i*.08,.24,.36]].map(([y,a,b])=>[y,a,b,0,.05]),0x6a3c26,10,M.cloth,false);m.rod(v(.0,.95,.62),v(1.0,.98,.2),.045,.03,iron,8,M.metal)})
  m.rod(v(1.3,2.6,.7),v(1.3,1.7,.7),.012,.012,iron,5,M.metal)})
 if(far)return
 // Tongs on the house wall, hammers at the back, a trough and coals.
 m.local(at(v(x0+.02,0,.6),half),()=>{block(m,v(0,1.75,.05),1.5,.09,.06,board,S.beam,{grain:'x'});for(let i=0;i<6;i++){const x=-.62+i*.25;m.beam(v(x-.02,1.78,.09),v(x+.03,1.15,.09),.018,.014,iron,M.metal);m.beam(v(x+.03,1.78,.1),v(x-.02,1.15,.1),.018,.014,iron,M.metal);m.oval(v(x,1.82,.09),.035,.05,.014,iron,7,4,M.metal)}})
 m.local(at(v(x1-1,0,z0+.16)),()=>{block(m,v(0,1.8,.05),1.2,.09,.06,board,S.beam,{grain:'x'});for(let i=0;i<4;i++){const x=-.42+i*.28;m.rod(v(x,1.86,.1),v(x,1.4,.1),.014,.014,board,6,M.wood);block(m,v(x,1.88,.1),.15,.09,.075,iron,S.iron)}for(let i=0;i<9;i++){const a=i*TAU/10+.3,b=a+TAU/10,P=t=>v(cos(t)*.12,2.25+sin(t)*.14,-.13);m.beam(P(a),P(b),.035,.025,iron,M.metal)}})
}
function chapel(m,far){
 const q=rooms.chapel,{w,d,H,R}=q
 sides(w,d,(k,a,l,z)=>m.local(at(v(),a),()=>{const door=k==='f';pane(m,-l,door?-.72:0,-.2,H,z,field,S.field,far);pane(m,door?.72:0,l,-.2,H,z,field,S.field,far);if(door)pane(m,-.72,.72,2.28,H,z,field,S.field,far);block(m,v(0,.18,z+.06),2*l+.2,.7,.2,tint(field,.9),S.field,{skip:'bu'})
  for(const s of door?[]:k==='b'?[]:[-1,0,1]){lancet(m,s*2.4,1.85,z+.05,0,.8,1.15,s+5+(k==='r'?9:0),far)}if(k!=='f'&&k!=='b')for(const x of [-3.7,-1.2,1.2,3.7]){block(m,v(x,1.1,z+.28),.4,2.4,.6,pale,S.ashlar);face(m,[v(x-.2,2.3,z+.58),v(x+.2,2.3,z+.58),v(x+.2,2.8,z+.04),v(x-.2,2.8,z+.04)],pale,S.ashlar,v(0,.7,.7))}
  for(const s of [-1,1])for(let i=0,n=far?2:6;i<n;i++)block(m,v(s*(l-.14),H*(i+.5)/n,z+.03),i%2?.5:.36,H/n-.02,.16,tint(pale,.9+.14*(i%2)),S.ashlar,{shift:i*.3})}))
 // Stone gables, the round window, a little porch.
 for(const f of [0,PI])m.local(at(v(),f),()=>{const n=far?2:6;for(let i=0;i<n;i++)for(const s of [-1,1]){const a=i/n,b=(i+1)/n,Y=t=>H+R*(1-t);face(m,[v(s*w*a,H,d),v(s*w*b,H,d),v(s*w*b,Y(b),d),v(s*w*a,Y(a),d)],field,S.field,Z)}for(const s of [-1,1])for(let i=0;i<5;i++)beam(m,v(s*w*(1-i/5)*1.03,H+R*i/5+.1,d+.02),v(s*w*(1-(i+1)/5)*1.03,H+R*(i+1)/5+.1,d+.02),.24,.34,tint(pale,.94+.1*(i%2)),S.ashlar)})
 rose(m,0,H+.75,d+.06,0,.52,far);lancet(m,0,2.3,-d-.05,PI,1.2,1.7,3,far);roof(m,{w,D:d-.12,E:H,R,over:0,eave:.35},far)
 m.local(at(v(0,0,d)),()=>{const W=1.25,L=1.35;for(const s of [-1,1]){block(m,v(s*W,1.2,L/2),.34,2.6,L,field,S.field,{skip:'u'});face(m,s>0?[v(W+.35,2.3,L+.2),v(W+.35,2.3,0),v(0,3.6,0),v(0,3.6,L+.2)]:[v(-W-.35,2.3,0),v(-W-.35,2.3,L+.2),v(0,3.6,L+.2),v(0,3.6,0)],slate,S.slate,v(s*1.3,1.6,0).normalize());face(m,[v(s*.72,2.45,L-.02),v(s*(W+.17),2.45,L-.02),v(0,3.5,L-.02)],field,S.field,Z);beam(m,v(s*(W+.36),2.3,L+.16),v(0,3.62,L+.16),.2,.16,pale,S.ashlar,Z)}for(let i=0,n=far?5:11;i<n;i++){const t=(i+.5)*PI/n;m.local(at(v(cos(t)*.92,2.05+sin(t)*.75,L),0,0,t-half),()=>block(m,v(),.95*PI/n+.04,.28,.24,tint(pale,.88+.2*(i%2)),S.ashlar))}steps(m,2,L,3)})
 // Bell-cote with two bells over the front gable.
 const y=H+R-.35,z=d-.55;block(m,v(0,y+.5,z),1.7,1.3,.9,field,S.field,{skip:'u'});block(m,v(0,y+1.2,z),1.9,.14,1.05,pale,S.ashlar);for(const x of [-.72,0,.72])block(m,v(x,y+1.9,z),.24,1.3,.8,field,S.field);for(const s of [-1,1]){for(let i=0;i<4;i++){const a=i*PI/4,b=(i+1)*PI/4,P=t=>v(s*.36+cos(t)*.26,y+2.25+sin(t)*.26,z+.41);for(const e of [1,-1])m.face(P(a),P(b),v(P(b).x,y+2.56,P(b).z),v(P(a).x,y+2.56,P(a).z),field,M.rock,Z)}m.loft([[0,.17],[.04,.18],[.12,.13],[.24,.1],[.3,.03]].map(([h,r])=>[y+1.85+h,r,r,s*.36,z]),0xb98a3a,far?7:12,M.metal);m.rod(v(s*.36,y+2.15,z),v(s*.36,y+2.5,z),.012,.012,iron,4,M.metal)}
 block(m,v(0,y+2.6,z),1.9,.14,1.02,pale,S.ashlar);for(const s of [-1,1]){face(m,s>0?[v(1.1,y+2.62,z+.65),v(1.1,y+2.62,z-.65),v(0,y+3.6,z-.65),v(0,y+3.6,z+.65)]:[v(-1.1,y+2.62,z-.65),v(-1.1,y+2.62,z+.65),v(0,y+3.6,z+.65),v(0,y+3.6,z-.65)],slate,S.slate,v(s,1.1,0).normalize());face(m,[v(-.95,y+2.66,z+s*.5),v(.95,y+2.66,z+s*.5),v(0,y+3.5,z+s*.5)],field,S.field,v(0,0,s))}
 if(!far){m.beam(v(0,y+3.55,z),v(0,y+4.25,z),.06,.06,iron,M.metal);m.beam(v(-.2,y+4,z),v(.2,y+4,z),.05,.05,iron,M.metal);m.local(at(v(),half),()=>ivy(m,-2.4,.1,3.1,w+.03,1.1,5,.6))}
}
export const laneShell=(m,type,detail)=>{const far=!detail;if(type==='lion')inn(m,far);else if(type==='smithy')smithy(m,far);else if(type==='chapel')chapel(m,far);else timberHouse(m,rooms[type],far)
 // Under the tall trees of the wood the lane needs lighter walls than Bellwick.
 if(type!=='lion'){const V=m.v;for(let i=0;i<V.length;i+=12)if(V[i+9]!==M.glow&&V[i+9]!==M.view&&V[i+9]!==M.outlook)for(let k=6;k<9;k++)V[i+k]*=1.45}}
// ------------------------------------------------------------- insides
// Light from fires, lamps and windows, laid on the walls once.
export function lightUp(m,lamps,base=[.62,.62,.64],k=.42){const V=m.v;for(let i=0;i<V.length;i+=12){const q=V[i+9];if(q===M.glow||q===M.candle||q===M.flare||q===M.view||q===M.outlook)continue;let [r,g,b]=base;for(const [x,y,z,p,c] of lamps){const dx=x-V[i],dy=y-V[i+1],dz=z-V[i+2],d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2)+.01,f=max(0,(dx*V[i+3]+dy*V[i+4]+dz*V[i+5])/d*.72+.28)*p/(1.1+d2*.34);r+=c[0]*f;g+=c[1]*f;b+=c[2]*f}const l=max(1,(r+g+b)/3/1.6);V[i+6]*=r/l*k;V[i+7]*=g/l*k;V[i+8]*=b/l*k*1.08}return m}
const warm=[1,.78,.54],fire=[1,.64,.38],day=[.84,.86,.86]
export const room=(q,top)=>({x0:-q.w+.09,x1:q.w-.09,z0:-q.d+.09,z1:q.d-.1,top})
export const entry={o:0,w:.72,lo:0,hi:()=>2.3}
export const onSides=(m,b,f)=>{for(const s of 'nesw')J.onWall(m,b,s,X=>f(s,X))}
export const range=(b,s,X)=>{const [a,c]='we'.includes(s)?[b.z0,b.z1]:[b.x0,b.x1];return [min(X(a),X(c)),max(X(a),X(c))]}
function mantel(m,k){if(!k)return;for(const [x,h] of [[-1.35,.2],[-1.15,.14],[1.2,.22],[1.42,.13]])wick(m,x,2.54,1.1,h,.036);J.pot(m,v(-.7,2.54,1.1),1,0x5f7468,0);J.pot(m,v(.75,2.54,1.12),.9,0xa8583a,1);for(const x of [-.3,.05])drop(m,'cup',v(x,2.54,1.1))}
const LION={stair:{x:-4.66,w:.42,z0:2.3,z1:-1.95},hole:{x0:-5.2,x1:-4.16}}
// The tavern hall: bar and casks at the back, the great hearth on the right.
function tavern(m,r,q,far){
 const b=room(q,q.H-.05),h=new Mesh();h.matrix=null
 J.floorOf(h,b,S.plank,0x8c6c50,far,{size:1.7});if(!far)J.floorOf(h,{x0:2.6,x1:b.x1,z0:-2.1,z1:1.7},S.flag,0xa8a094,far,{y:.02})
 J.ceiling(h,b,far,{well:(a,c,e,f)=>a<LION.hole.x1&&e<LION.stair.z0&&f>LION.stair.z1?[[max(a,LION.hole.x1),c,e,f]].filter(t=>t[1]-t[0]>.02):null,step:1.15})
 onSides(h,b,(s,X)=>{const [l,e]=range(b,s,X),g=s==='n'?[entry]:s==='s'?[{o:X(3),w:.72,lo:0,hi:()=>2.2}]:[];J.timbered(h,l,e,q.H-.07,g,far,{panel:false,foot:1.02,step:1.9,brace:s!=='w',clear:s==='n'?[[X(2.5),1.6],[X(-2.5),1.6]]:s==='e'?[[X(-2.3),1.3],[X(2.55),1.2]]:[]});if(!far)for(let x=l;x<e-.05;x+=1.1)if(!g.some(k=>x+1.1>k.o-k.w&&x<k.o+k.w))face(h,[v(x,0,.03),v(min(e,x+1.1),0,.03),v(min(e,x+1.1),1,.03),v(x,1,.03)],0x9a948a,S.field,Z)
  if(s==='n')for(const x of [2.5,-2.5])J.casement(h,X(x),1.05,1.5,1.25,3,{c:0xa9c6da});if(s==='e')J.casement(h,X(-2.3),1.15,1.2,1.1,2,{c:0xa9c6da})})
 h.local(at(v(b.x1+.03,0,-.25),-half,0,0,.84),()=>hearth(h,far,{top:(q.H-.1)/.84,slab:1.36,hood:S.brick,arms:()=>mantel(h,false)}))
 stairs(h,q,far)
 if(!far){h.local(at(v(b.x1+.03,0,-.25),-half,0,0,.84),()=>J.cauldron(h,v(0,1.12,.6),1.05,.8));barrelWall(h);cabinet(h);rug(h,-2.1,-1.35,2.6,1.3,0x7c2028,false,.026);rug(h,3.6,2.85,2.6,1.5,0x35506a,false,.026)}
 lightUp(h,[[3.9,1,-.25,5.2,fire],[1.1,2.6,.7,4.4,warm],[-2.6,2.5,-2.2,3,warm],[2.5,1.8,3,2.6,day],[-2.5,1.8,3,2.6,day],[-3.6,2.2,2.4,1.6,warm]]);m.append(h)
 if(far)return
 fixed(()=>{ringLight(m,1.1,2.3,.65,.78,8,q.H-.02);J.onWall(m,b,'e',X=>{J.wallCandles(m,X(2.55),1.95)});J.onWall(m,b,'s',X=>{J.wallCandles(m,X(.45),1.95);antlers(m,X(1.0),2.3)});J.onWall(m,b,'n',X=>{shieldOnWall(m,X(4.3),2.1,.06,0,.95,0x31553f,0xd3c08a);shieldOnWall(m,X(-4.4),2.1,.06,0,.95,0x8a2028,0xd3c08a)})
  J.onWall(m,b,'e',X=>picture2(m,X(2.55),0));for(const [x,z,k] of [[-4.1,-3.2,1],[-3.6,-3.3,.9],[-3.1,-3.25,1.05]])J.herbs(m,v(x,2.75,z),k,0x6b8a3a,x*9|0);J.logPile(m,4.55,1.75,0,3,.5);m.rod(v(4.75,.05,-2.15),v(4.95,1.5,-2.3),.016,.014,board,6,M.wood);m.loft([[.03,.1,.05,4.75,-2.14],[.2,.05,.04,4.77,-2.16]],0xb89a52,8,M.cloth)})
 layTavern(m)
}
const picture2=()=>{}
const antlers=(m,x,y)=>{m.oval(v(x,y,.03),.14,.18,.03,walnut,10,5,M.wood);m.loft([[-.16,.03,.04],[-.05,.055,.07],[.08,.06,.06],[.14,.03,.03]].map(([h,a,b])=>[y+h,a,b,x,.12]),0x8a6444,9,M.cloth);for(const s of [-1,1])for(const [p,q] of [[[.03,.1],[.2,.26]],[[.2,.26],[.24,.48]],[[.12,.19],[.1,.36]],[[.21,.32],[.33,.42]]])m.rod(v(x+s*p[0],y+p[1],.12),v(x+s*q[0],y+q[1],.2),.017,.01,0xd8c8a4,6,M.wood)}
// Six casks on a rack, and the cabinet of bottles behind the bar.
function barrelWall(m){m.local(at(v(-3.45,0,-3.55)),()=>{for(const x of [-.86,.02,.9])for(const z of [-.24,.24])block(m,v(x,1.02,z),.09,2.04,.09,oak,S.beam,{grain:'y'});for(const y of [.16,.84,1.52])for(const z of [-.24,.24])block(m,v(.02,y,z),1.86,.08,.09,oak,S.beam,{grain:'x'});for(let j=0;j<3;j++)for(const x of [-.42,.46])m.local(at(v(x,.5+.68*j,0),0,half),()=>{const c=tint(0x9a6636,.9+.14*((j+(x>0))%2));turned(m,v(0,-.36,0),[[0,.24],[.1,.275],[.36,.3],[.62,.275],[.72,.24]],16,c,S.beam,{size:.7});for(const h of [-.27,-.13,.13,.27])turned(m,v(0,h-.02,0),[[0,.283-.05*abs(h)],[.04,.283-.05*abs(h)]].map(([y,r])=>[y,r+.012]),16,iron,met,{caps:false});m.rod(v(0,.34,.12),v(0,.46,.12),.018,.014,gold,7,M.metal)})})}
function cabinet(m){m.local(at(v(-1.05,0,-3.72)),()=>{const w=2.5,h=2.45;block(m,v(0,h/2,-.15),w,h,.04,tint(walnut,.62),S.beam,{grain:'y'});for(const x of [-w/2,.35,w/2])block(m,v(x,h/2,0),.09,h,.36,walnut,S.beam,{grain:'y'});block(m,v(0,h,.02),w+.2,.1,.46,tint(walnut,1.2),S.beam,{grain:'x'});for(const y of [.95,1.38,1.81])block(m,v(0,y,0),w,.045,.34,board,S.beam,{grain:'x'});block(m,v(0,.46,.02),w,.92,.36,walnut,S.beam,{grain:'x'})})}
function stairs(m,q,far){const s=q.stair,F=q.H+.024,n=far?8:17,w=s.w*2,L=s.z0-s.z1;for(let i=0;i<n;i++){const z=lerp(s.z0,s.z1,(i+.5)/n),y=F*(i+1)/n;block(m,v(s.x,y-.03,z),w,.06,L/n+.05,tint(board,.85+.2*(i%2)),S.beam,{grain:'x',shift:i*.3});block(m,v(s.x,y-.15,z+L/n/2),w-.02,.2,.03,tint(oak,.85),S.beam,{grain:'x'})}for(const e of [-1,1])beam(m,v(s.x+e*(s.w+.03),-.02,s.z0+.12),v(s.x+e*(s.w+.03),F-.12,s.z1),.07,.3,oak,S.beam,v(1,0,0));const X=s.x+s.w+.05;beam(m,v(X,.95,s.z0),v(X,F+.9,s.z1),.07,.07,tint(board,1.05),S.beam,v(1,0,0));for(let i=0;i<=6;i++){const t=i/6;turned(m,v(X,F*t,lerp(s.z0,s.z1,t)),[[0,.03],[.1,.04],[.3,.026],[.6,.04],[.92,.026]],7,oak,S.beam,{caps:false})}block(m,v(X,.6,s.z0+.06),.13,1.2,.13,oak,S.beam,{grain:'y'})}
function layTavern(m){
 const d=(key,x,z,yaw=0,y=.026,s=1)=>drop(m,key,v(x,y,z),yaw,s),Y=.826
 d('feast:2.9',1.5,.75);for(const s of [-1,1])d('form:2.4',1.5+s*.92,.75);for(const s of [-1,1])if(s<0)d('seat',1.5,.75+s*1.95,0);for(const [i,z] of [-.25,.55,1.35].entries())for(const s of [-1,1]){d('platter',1.5+s*.38,z,0,Y);d('cup',1.5+s*.33,z+.25,i,Y)}d('branch:1',1.5,.15,0,Y);d('branch:1',1.45,1.7,0,Y);d('loaf',1.5,.6,.4,Y,1.2);d('loaf',1.45,.95,1.6,Y);G.cheese(m,v(1.55,Y,1.3));d('jug',1.45,-.25,0,Y)
 d('worktop:0.9,1.4,4',-2.2,2.45,half);for(const s of [-1,1])d('seat',-2.2+s*1.05,2.45,-s*half);const T=.898;d('jug',-1.95,2.55,1,T);d('branch:1',-2.2,2.35,0,T);d('platter',-2.5,2.4,0,T);d('cup',-1.9,2.25,0,T);G.cheese(m,v(-2.45,T,2.65))
 d('worktop:0.85,1.3,6',4.2,2.85,half);d('seat',3.15,2.85,half);d('branch:1',4.2,2.85,0,T);d('cup',4.5,2.75,0,T);d('cup',3.9,2.95,0,T)
 d('counter:3.4',-2.25,-2.25,half);for(let i=0;i<3;i++)d('barstool',-3.55+i*.85,-1.45);const C=1.09;for(const [i,x] of [-3.6,-3.35,-2.4,-3.1].entries())d(i%2?'jug':'cup',x,-2.2,i,C);d('branch:1',-1.7,-2.3,0,C);d('flask:4',-2.8,-2.35,0,C);d('flask:2',-2.62,-2.25,0,C,.8)
 for(let j=0;j<3;j++)for(let i=0;i<9;i++){const x=-2.15+i*.245;if(abs(x+.7)<.08)continue;d((i+j)%3?'bottle:'+(i+j*2)%6:'flask:'+(i+j)%5,x,-3.72,i,[.975,1.405,1.835][j],.95)}for(let i=0;i<5;i++)d('flask:'+(i*2+1)%5,-2.0+i*.42,-3.7,i,2.505,1.15)
 d('barrel',4.7,-3.45);d('barrel',-4.75,-3.2,.5);d('kegstand',1.35,-3.62)
}
// Above it: one big room under the rafters, after the picture of the attic bedroom.
export const atticOf=q=>({F:q.H+.024,D:q.d+JET-.16,E:q.H+q.U})
function attic(m,r,q,far){
 const {F,D,E}=atticOf(q),h=new Mesh(),b={x0:-q.w+.09,x1:q.w-.09,z0:-D,z1:D},up=(f)=>h.local(at(v(0,F,0)),f),top=E+q.R-.34,W=q.w-.09,s=LION
 up(()=>{const n=far?4:12,k=far?4:10;for(let i=0;i<n;i++)for(let j=0;j<k;j++){let a=lerp(b.x0,b.x1,i/n);const c=lerp(b.x0,b.x1,(i+1)/n),e=lerp(b.z0,b.z1,j/k),f=lerp(b.z0,b.z1,(j+1)/k);const put=(a,c,e,f)=>c-a>.01&&f-e>.01&&face(h,[v(a,0,f),v(c,0,f),v(c,0,e),v(a,0,e)],0x8c6c50,S.plank,UP);const z0=s.stair.z1,z1=s.stair.z0;if(a<s.hole.x1&&f>z0&&e<z1){put(max(a,s.hole.x1),c,e,f);put(a,min(c,s.hole.x1),max(e,z1),f);put(a,min(c,s.hole.x1),e,min(f,z0))}else put(a,c,e,f)}
  onSides(h,b,(t,X)=>{const [l,e]=range(b,t,X);J.timbered(h,l,e,E-F,[],far,{foot:.85,step:2,brace:false,clear:t==='w'||t==='e'?[[X(2.1),1.1],[X(-2.1),1.1]]:[[X(0),1.6],[X(2.7),1.5],[X(-2.7),1.5]]});if(t==='n'||t==='s')for(const x of [-2.7,0,2.7])J.casement(h,X(x),.62,1.35,1.05,3,{c:0xb4cfe0,sill:.24});else if(t==='w')J.casement(h,X(2.1),.68,1,.95,2,{c:0xb4cfe0})
   // The gable over the end walls.
   if(t==='n'||t==='s')for(let i=0,n=far?2:6;i<n;i++)for(const g of [-1,1]){const A=i/n,B=(i+1)/n,Y=u=>E-F+(top-E)*(1-u);face(h,[v(g*W*A,E-F,0),v(g*W*B,E-F,0),v(g*W*B,Y(B),0),v(g*W*A,Y(A),0)],0xf2e2c2,S.plaster,Z)}})
  // Boards of the roof, rafters, tie beams and king posts.
  for(const g of [-1,1])for(let i=0,n=far?2:5;i<n;i++)for(let j=0;j<k;j++){const A=i/n,B=(i+1)/n,P=(t,z)=>v(g*W*(1-t),E-F+(top-E)*t,z),e=lerp(-D,D,j/k),f=lerp(-D,D,(j+1)/k);face(h,[P(A,e),P(A,f),P(B,f),P(B,e)],0x7a563a,S.plank,v(-g*(top-E),-W,0).normalize())}
  for(let j=0,n=far?4:9;j<=n;j++){const z=lerp(-D+.12,D-.12,j/n);for(const g of [-1,1])beam(h,v(g*(W-.04),E-F-.05,z),v(0,top-F-.1,z),.12,.14,tint(oak,.85+.12*(j%2)),S.beam,v(0,0,1))}beam(h,v(0,top-F-.08,-D),v(0,top-F-.08,D),.2,.2,oak,S.beam,UP)
  for(const z of [-1.5,1.5]){block(h,v(0,E-F+.02,z),2*W,.2,.2,oak,S.beam,{grain:'x'});beam(h,v(0,E-F,z),v(0,top-F-.1,z),.18,.16,oak,S.beam,Z);for(const g of [-1,1])beam(h,v(g*.1,E-F+.2,z),v(g*1.5,E-F+(top-E)*.62,z),.14,.13,oak,S.beam,Z)}
  h.local(at(v(b.x1+.03,0,-.25),-half,0,0,.56),()=>hearth(h,far,{top:(E-F)/.56,slab:1.2,hood:S.brick,arms:()=>{}}));h.local(at(v(b.x1-.3,(E+top)/2-F-.3,-.25)),()=>block(h,v(),.6,(top-E)*.6,.7,brick,S.brick))
  if(!far){rug(h,1.4,1.75,2.2,2.9,0x2f5f62,false,.012);rug(h,-1.4,-1.9,2,2.6,0x8c2a26,false,.012)
   // Rail round the stair.
   const X=s.hole.x1+.04;for(let i=0;i<=8;i++)turned(h,v(X,0,lerp(s.stair.z1+.1,s.stair.z0,i/8)),[[0,.03],[.1,.045],[.4,.028],[.7,.045],[.9,.03]],8,oak,S.beam,{caps:false});beam(h,v(X,.93,s.stair.z1+.05),v(X,.93,s.stair.z0+.05),.08,.09,board,S.beam,UP);beam(h,v(-W,.93,s.stair.z0+.04),v(X,.93,s.stair.z0+.04),.08,.09,board,S.beam,UP)}
 })
 lightUp(h,[[4.4,F+.8,-.25,3.6,fire],[1.3,F+2.5,0,4,warm],[-2.4,F+2.5,0,3.4,warm],[2.7,F+1.4,3.4,2.8,day],[0,F+1.4,3.4,2.8,day],[-2.7,F+1.4,-3.4,2.8,day],[2.7,F+1.4,-3.4,2.8,day]],[.7,.66,.6]);m.append(h)
 if(far)return
 fixed(()=>{for(const [x,z] of [[1.3,-1.5],[-2.4,1.5]]){m.rod(v(x,E-.05,z),v(x,F+2.0,z),.01,.01,iron,5,M.metal);lantern(m,v(x,F+1.62,z),1.2)}m.local(at(v(0,F,0)),()=>J.onWall(m,b,'e',X=>{J.wallCandles(m,X(1.5),1.45)}))})
 const d=(key,x,z,yaw=0,y=F,k=1)=>drop(m,key,v(x,y,z),yaw,k)
 // Great bed by the back wall, desk at the front windows, two plain beds for guests.
 d('bed:1.9,'+0x2f5f62+',2',2.6,-3.0);d('coffer',2.6,-1.45);d('stand',1.25,-3.95);d('branch:1',1.25,-3.95,0,F+.68);d('stand',3.98,-3.95);d('wardrobe',4.62,2.1,-half);d('armchair',3.5,.95,-1.9);d('bookcase:1.2,1.95,31',-.9,-4.08);d('desk:0.8,1.7,0',.2,3.75,half);d('seat',.2,2.95,0);const y=F+.8;d('tome',.1,3.7,PI,y);d('branch:1',.75,3.85,0,y);d('tomes:2',-.45,3.8,.4,y);d('flask:1',.5,3.6,0,y,.7);d('scroll:0.4,0.03,'+0xeadfb8,-.15,3.5,.3,y)
 d('bed:1.05,'+0x8a4a2a+',0',-2.5,-3.2);d('bed:1.05,'+0x4a6a5c+',0',-1.3,3.2,PI);d('stand',-3.45,-3.95);d('bed:1.05,'+0x5a5f8a+',0',-2.6,3.2,PI);d('oakchest',-3.7,3.75,PI);d('plant:1.2',4.5,3.7)
}
// ------------------------------------------------------------- the cellar
const DROP=2.6
export const vaultFlight=(x,z)=>x>-1.62&&x<-.38&&z>2.5-3.3&&z<2.62?clamp((z-(2.5-3.2))/3.2)*DROP:null
function vault(m,r,q,far){
 const h=new Mesh(),w=q.w-.02,d=q.d-.02,T=DROP-.3,b={x0:-w,x1:w,z0:-d,z1:d,top:T};J.floorOf(h,b,S.flag,0x9a9488,far)
 onSides(h,b,(s,X)=>{const [l,e]=range(b,s,X);skin(h,l,e,0,()=>s==='n'?DROP+2.35:s==='w'?DROP+2.35:T+.02,s==='n'?[{o:X(-1),w:.62,lo:DROP,hi:()=>DROP+2.15}]:[],field,S.field,far?1.6:.9)})
 // A ceiling of heavy joists, open over the stair; a wall beside its upper part.
 for(const [a,c,e,f] of [[-.36,w,-d,d],[-w,-.36,-d,-.75],[-w,-1.64,-.75,d]])face(h,[v(a,T,e),v(c,T,e),v(c,T,f),v(a,T,f)],0x6a4a32,S.plank,v(0,-1,0));for(let i=0;i<5;i++)block(h,v((w-.36)/2,T-.1,lerp(-d+.3,d-.4,i/4)),w+.3,.22,.2,oak,S.beam,{grain:'x'})
 for(const [x,s] of [[-.36,-1],[-1.64,1]])face(h,s<0?[v(x,T-.1,-.75),v(x,T-.1,d),v(x,DROP+2.35,d),v(x,DROP+2.35,-.75)]:[v(x,T-.1,d),v(x,T-.1,-.75),v(x,DROP+2.35,-.75),v(x,DROP+2.35,d)],field,S.field,v(s,0,0));face(h,[v(-1.64,T-.1,-.75),v(-.36,T-.1,-.75),v(-.36,DROP+2.35,-.75),v(-1.64,DROP+2.35,-.75)],field,S.field,Z);face(h,[v(-1.64,DROP+2.2,-.75),v(-.36,DROP+2.2,-.75),v(-.36,DROP+2.2,d),v(-1.64,DROP+2.2,d)],0x6a4a32,S.plank,v(0,-1,0))
 const n=far?6:13;for(let i=0;i<n;i++){const y=DROP*(i+1)/n,z=lerp(-.7,2.5,(i+.5)/n);block(h,v(-1,y/2,z),1.24,y,3.2/n,tint(pale,.86+.12*(i%2)),S.ashlar,{skip:'ub'})}
 beam(h,v(-.33,.95,-.7),v(-.33,DROP+.9,2.4),.07,.07,oak,S.beam,v(1,0,0));for(let i=0;i<5;i++){const t=i/4;block(h,v(-.33,DROP*t+.45,lerp(-.7,2.35,t)),.06,.95,.06,oak,S.beam,{grain:'y'})}
 // Bottles in a lattice on the far wall and three great tuns on the right.
 if(!far){h.local(at(v(.7,0,-d+.02)),()=>{for(const x of [-1,-.02,.96])block(h,v(x,.95,.18),.07,1.9,.36,oak,S.beam,{grain:'y'});block(h,v(-.02,1.9,.18),2.05,.07,.4,oak,S.beam,{grain:'x'});block(h,v(-.02,.05,.18),2.0,.1,.36,oak,S.beam,{grain:'x'});for(const c of [-.51,.47])for(let i=0;i<4;i++)for(const s of [-1,1]){beam(h,v(c-s*.46,.12+i*.44,.18),v(c+s*.46,Math.min(1.86,.12+i*.44+.9),.18),.03,.34,board,S.beam,Z)}const r=rng(3);for(let j=0;j<7;j++)for(let i=0;i<13;i++){if(r()<.28)continue;const x=-.92+i*.145+.07*(j%2),y=.24+j*.23;m.b=0;h.rod(v(x,y,.12),v(x,y,.36),.036,.034,[0x2c4a34,0x3a2a24,0x4a1f28][floor(r()*3)],7,M.metal);h.rod(v(x,y,.36),v(x,y,.42),.016,.014,0x8a5f36,6,M.metal)}})
  for(const z of [.9,-.45])h.local(at(v(w-.62,.62,z),-half,half),()=>tun(h,.52));h.local(at(v(w-.62,1.45,.22),-half,half),()=>tun(h,.44));for(const z of [1.5,-1.05])block(h,v(w-.6,.08,z),1.2,.16,.14,oak,S.beam,{grain:'x'})}
 lightUp(h,[[.6,1.75,.2,4.4,warm],[-1,DROP+1.4,2.2,2.6,warm]],[.5,.46,.42]);m.append(h);if(far)return
 fixed(()=>{m.rod(v(.6,T,.2),v(.6,1.95,.2),.01,.01,iron,5,M.metal);lantern(m,v(.6,1.56,.2),1.2)})
 const D=(key,x,z,yaw=0,y=.012,k=1)=>drop(m,key,v(x,y,z),yaw,k);D('barrel',-1.95,-1.95);D('barrel',-1.25,-2.0,1);D('barrel',-1.95,-1.2,.4);D('crate:0.7',.55,1.95,.2);D('crate:0.55',.6,1.9,.5,.75);D('cask',1.9,1.95,.3);for(const [x,z] of [[-.35,-2.05],[1.35,1.95]])G.sack(m,v(x,.012,z),1);D('stool',.4,-.6);D('barstool',-1.95,.2)
}
const tun=(m,R)=>{turned(m,v(0,-.62,0),[[0,R*.84],[.2,R*.95],[.62,R],[1.04,R*.95],[1.24,R*.84]],18,0x9a6636,S.beam,{size:.9});for(const h of [-.5,-.3,.3,.5])turned(m,v(0,h-.03,0),[[0,R*(1.015-.11*abs(h))],[.06,R*(1.015-.11*abs(h))]],18,iron,met,{caps:false});m.rod(v(0,.6,R*.45),v(0,.76,R*.45),.024,.02,gold,7,M.metal)}
// ------------------------------------------------------------- cottage, smith's house, chapel
function cosy(m,r,q,far){
 const b=room(q,q.H-.05),h=new Mesh(),stone=q.stone;J.floorOf(h,b,S.plank,0x8a6a4e,far,{size:1.6});J.ceiling(h,b,far,{step:1.1,girder:false})
 onSides(h,b,(s,X)=>{const [l,e]=range(b,s,X),g=s==='n'?[entry]:[];if(stone)skin(h,l,e,0,()=>q.H-.07,g,field,S.field,far?1.6:.9);else J.timbered(h,l,e,q.H-.07,g,far,{foot:.85,step:1.7,clear:s==='n'?[[X(q.w*.62),.9],[X(-q.w*.62),.9]]:s==='s'?[[X(0),2]]:[[X(0),1]]});if(s==='e'||s==='w')J.casement(h,X(0),1.15,.95,.9,2,{c:0xb4cfe0});else if(s==='n')for(const x of q.w>2.7?[1,-1]:[1])J.casement(h,X(x*q.w*.64),1.1,.7,.9,1,{c:0xb4cfe0})})
 h.local(at(v(0,0,b.z0-.02),0,0,0,.6),()=>hearth(h,far,{top:(q.H-.1)/.6,slab:1.25,hood:q.thatch?S.field:S.brick,arms:()=>{}}));if(!far){h.local(at(v(0,0,b.z0-.02),0,0,0,.6),()=>J.cauldron(h,v(0,1.05,.55),1,.7));rug(h,.1,.75,1.7,2.1,q.cloth,false,.024)}
 lightUp(h,[[0,.8,b.z0+1,4,fire],[0,2.1,.4,3.6,warm],[b.x1-.6,1.6,0,2,day],[b.x0+.6,1.6,0,2,day]]);m.append(h);if(far)return
 const w=q.w,D=q.d,d=(key,x,z,yaw=0,y=.026,k=1)=>drop(m,key,v(x,y,z),yaw,k);fixed(()=>{m.rod(v(0,q.H-.1,.5),v(0,2.2,.5),.01,.01,iron,5,M.metal);lantern(m,v(0,1.84,.5),1.05);for(const [x,k] of [[-w+.7,0],[-w+1.05,1]])J.herbs(m,v(x,q.H-.42,-D+1.1),.8,k?0x7a8f3e:0x55793a,x*7|0,k?0xe0c060:0);J.string(m,v(w-1.2,q.H-.4,-D+.9),9,.034,0xe6dcc6)})
 d('bed:1.2,'+q.cloth+',0',w-.78,-D+1.3);d('stand',w-1.75,-D+.42);d('branch:1',w-1.75,-D+.42,0,.705);d('worktop:0.8,1.35,'+(w*10|0),-w+.62,.55);d('oakstool',-w+1.4,.3);d('stool',-w+1.4,.9);const y=.89;d('loaf',-w+.6,.5,.3,y);d('jug',-w+.7,.95,0,y);d('cup',-w+.75,.2,0,y);d('bowl',-w+.5,.1,0,y);d('larder:1.2,1.75,'+(w*20|0),-w+.32,-D+1.1,half);d('chest',w-.45,.75,-half,.026,.9);d('barrel',w-.5,D-.55,0,.026,.8);d('bookcase:0.95,1.9,'+(w*30|0),-w+.75,D-.32,PI)
}
function nave(m,r,q,far){
 const b=room(q,q.H),h=new Mesh(),top=q.H+q.R-.4,W=b.x1;J.floorOf(h,b,S.flag,0xa8a094,far);onSides(h,b,(s,X)=>{const [l,e]=range(b,s,X);skin(h,l,e,0,s==='n'||s==='s'?x=>q.H+(top-q.H)*(1-min(1,abs(x)/W)):()=>q.H,s==='n'?[entry]:[],0xaaa59c,S.field,far?1.6:.85);if(s==='e'||s==='w')for(const z of [-2.4,0,2.4])lancet(h,X(z),1.85,.03,0,.8,1.15,z+6+(s==='e'?9:0),far);if(s==='s')lancet(h,0,2.5,.03,0,1.2,1.7,3,far);if(s==='n')rose(h,0,q.H+.75,.04,0,.52,far)})
 for(const g of [-1,1])for(let i=0,n=far?2:4;i<n;i++)for(let j=0;j<6;j++){const P=(t,z)=>v(g*W*(1-t),lerp(q.H,top,t),z),e=lerp(b.z0,b.z1,j/6),f=lerp(b.z0,b.z1,(j+1)/6);face(h,[P(i/n,e),P(i/n,f),P((i+1)/n,f),P((i+1)/n,e)],0x7a563a,S.plank,v(-g*(top-q.H),-W,0).normalize())}
 for(const z of [-3,-1,1,3]){for(const g of [-1,1]){beam(h,v(g*W,q.H-.1,z),v(0,top-.1,z),.16,.18,oak,S.beam,Z);let l=null;for(let i=0;i<=5;i++){const a=i/5*half,p=v(g*W*(1-.72*sin(a)),q.H-1.1+1.5*(1-cos(a)),z);if(l)beam(h,l,p,.15,.16,oak,S.beam,Z);l=p}}block(h,v(0,q.H+.42,z),W*1.3,.18,.16,oak,S.beam,{grain:'x'})}
 // Altar on two steps, a red carpet down the aisle.
 for(let i=0;i<2;i++)block(h,v(0,.07+.14*i,b.z0+.95-.2*i),3.4-.4*i,.14,1.9-.4*i,pale,S.ashlar);block(h,v(0,.72,b.z0+.62),1.7,.88,.62,pale,S.ashlar);block(h,v(0,1.19,b.z0+.62),1.9,.08,.76,tint(pale,1.1),S.ashlar);face(h,[v(-.42,.5,b.z0+1.01),v(.42,.5,b.z0+1.01),v(.42,1.235,b.z0+1.01),v(-.42,1.235,b.z0+1.01)],red,S.jacquard,Z);face(h,[v(-.55,.026,b.z1-.3),v(.55,.026,b.z1-.3),v(.55,.026,b.z0+1.9),v(-.55,.026,b.z0+1.9)],red,S.jacquard,UP)
 lightUp(h,[[0,2,b.z0+1.2,3.4,warm],[0,3.2,1,3.6,day],[1.9,2.2,0,2.4,day],[-1.9,2.2,0,2.4,day],[1.9,2.2,-2.4,2.2,day],[-1.9,2.2,2.4,2.2,day]],[.72,.7,.68]);m.append(h);if(far)return
 const d=(key,x,z,yaw=0,y=.026,k=1)=>drop(m,key,v(x,y,z),yaw,k);for(const s of [-1,1])for(let i=0;i<4;i++)d('pew',s*1.62,2.6-i*1.15,PI);for(const s of [-1,1])d('branch:3',s*.62,b.z0+.6,0,1.235);d('tome',0,b.z0+.62,0,1.235);fixed(()=>ringLight(m,0,2.9,.4,.6,8,top-.4))
}
// ------------------------------------------------------------- loose things of the lane
const box=(x,y,z,w,h,d)=>[x,y,z,w/2,h/2,d/2],timber={mat:'wood',burn:1,float:1,tough:5.5}
export const kinds={
 counter:l=>({...timber,title:'Bar counter',size:[.78,1.09,+l],mass:120,hp:110,boxes:[box(0,-.04,0,.6,1,l-.1),box(0,.5,0,.78,.09,+l)],draw:m=>{block(m,v(0,.5,0),.6,1,l-.12,walnut,S.beam,{grain:'z'});block(m,v(0,.06,0),.68,.12,l-.06,oak,S.beam,{grain:'z'});block(m,v(0,1.045,0),.78,.09,+l,tint(board,1.05),S.beam,{grain:'z'});const n=Math.round(l/.7);for(let i=0;i<=n;i++)for(const s of [-1,1])block(m,v(s*.31,.55,lerp(-l/2+.1,l/2-.1,i/n)),.05,.9,.11,tint(oak,1.1),S.beam,{grain:'y'});for(let i=0;i<n;i++)for(const s of [-1,1])block(m,v(s*.305,.56,lerp(-l/2+.1,l/2-.1,(i+.5)/n)),.02,.6,l/n-.24,tint(board,.85),S.beam,{grain:'y'})}}),
 barstool:()=>({...timber,title:'Bar stool',size:[.38,.68,.38],mass:4,hp:14,boxes:[box(0,.31,0,.36,.06,.36),box(0,-.04,0,.28,.6,.28)],draw:m=>{turned(m,v(0,.63,0),[[0,.17],[.02,.19],[.05,.185]],14,tint(board,1.05),S.beam);for(let i=0;i<4;i++){const a=i*half+.78;beam(m,v(sin(a)*.18,0,cos(a)*.18),v(sin(a)*.11,.64,cos(a)*.11),.045,.045,oak)}for(let i=0;i<4;i++){const a=i*half+.78,b=a+half;beam(m,v(sin(a)*.158,.2,cos(a)*.158),v(sin(b)*.158,.2,cos(b)*.158),.028,.028,oak,S.beam,UP)}}}),
 wardrobe:()=>({...timber,title:'Wardrobe',size:[1.3,2,.6],mass:80,hp:80,draw:m=>{block(m,v(0,1,0),1.2,1.76,.5,walnut,S.beam,{grain:'y'});block(m,v(0,.08,0),1.3,.16,.58,oak,S.beam,{grain:'x'});block(m,v(0,1.9,0),1.32,.1,.6,oak,S.beam,{grain:'x'});for(const s of [-1,1]){block(m,v(s*.29,1.02,.258),.54,1.62,.03,board,S.beam,{grain:'y'});for(const y of [.62,1.42])block(m,v(s*.29,y,.276),.36,.62,.02,tint(walnut,1.15),S.beam,{grain:'y'});m.oval(v(s*.06,1.05,.29),.022,.03,.022,gold,8,5,M.metal);block(m,v(s*.6,1,.24),.07,1.76,.07,oak,S.beam,{grain:'y'})}const n=8;for(let i=0;i<n;i++){const a=i*PI/n,b=(i+1)*PI/n;beam(m,v(cos(a)*.56,1.94+sin(a)*.06,.25),v(cos(b)*.56,1.94+sin(b)*.06,.25),.05,.06,oak)}}}),
 pew:()=>({...timber,title:'Pew',size:[1.7,.94,.5],mass:26,hp:40,boxes:[box(0,-.03,.02,1.7,.06,.42),box(0,.16,-.2,1.7,.6,.06),...[-1,1].map(s=>box(s*.82,-.05,0,.07,.8,.48))],draw:m=>{block(m,v(0,.44,.03),1.62,.05,.4,board,S.beam,{grain:'x'});block(m,v(0,.7,-.2),1.62,.44,.045,board,S.beam,{grain:'x'});block(m,v(0,.93,-.2),1.66,.05,.09,oak,S.beam,{grain:'x'});for(const s of [-1,1]){block(m,v(s*.82,.44,0),.07,.88,.48,oak,S.beam,{grain:'y'});m.oval(v(s*.82,.9,-.02),.05,.06,.2,oak,8,5,M.wood)}}}),
 grindstone:()=>({...timber,burn:0,title:'Grindstone',size:[.62,.98,.8],mass:46,hp:50,draw:m=>{for(const x of [-1,1])for(const z of [-1,1])beam(m,v(x*.25,0,z*.34),v(x*.17,.62,z*.28),.07,.07,oak);for(const x of [-1,1])block(m,v(x*.17,.62,0),.07,.08,.72,oak,S.beam,{grain:'z'});m.local(at(v(0,.68,0),0,0,half),()=>{turned(m,v(0,-.055,0),[[0,.28],[.01,.3],[.1,.3],[.11,.28]],22,0xb8b2a4,S.ashlar)});m.rod(v(-.26,.68,0),v(.3,.68,0),.02,.02,iron,7,M.metal);m.line([v(.3,.68,0),v(.3,.52,.05),v(.38,.52,.05)],[.016,.016,.02],iron,M.metal,6)}}),
 trough:l=>({...timber,title:'Water trough',size:[.62,.5,+l],mass:60,hp:60,draw:m=>{for(const s of [-1,1]){block(m,v(s*.27,.27,0),.07,.44,+l,board,S.beam,{grain:'z'});block(m,v(0,.27,s*(l/2-.04)),.5,.44,.07,board,S.beam,{grain:'x'});for(const z of [-.7,.7])block(m,v(s*.3,.25,z*l/2),.05,.5,.09,iron,S.iron)}block(m,v(0,.08,0),.56,.06,l-.06,oak,S.beam,{grain:'z'});m.face(v(-.24,.41,l/2-.08),v(.24,.41,l/2-.08),v(.24,.41,-l/2+.08),v(-.24,.41,-l/2+.08),0x5f8f9c,M.metal,UP)}}),
 stump:()=>({...timber,title:'Anvil on its block',burn:0,mat:'metal',tough:99,size:[.74,.98,.62],mass:140,hp:400,boxes:[box(0,-.2,0,.6,.56,.6),box(0,.36,0,.7,.18,.24),box(0,.2,0,.3,.24,.2)],draw:m=>{turned(m,v(),[[0,.33],[.08,.31],[.52,.29],[.56,.27]],13,0x7a5638,S.beam);m.local(at(v(0,.565,0),half,-half),()=>{});turned(m,v(0,.555,0),[[0,.27],[.004,.01]],13,0xb98c58,{k:M.wood,size:1},{caps:false});block(m,v(0,.62,0),.34,.1,.26,0x5a5a62,S.iron);block(m,v(0,.73,0),.2,.14,.15,0x55555d,S.iron);block(m,v(.04,.88,0),.46,.17,.2,0x6a6a72,S.iron);m.local(at(v(-.18,.9,0),0,0,half),()=>m.loft([[0,.075,.095],[.1,.06,.075],[.2,.01,.012]],0x6a6a72,10,M.metal))}}),
 wheel:()=>({...timber,title:'Cart wheel',size:[.94,.94,.09],mass:12,hp:26,draw:m=>m.local(at(v(0,.47,0)),()=>wheel(m,.47))})
}
const wheel=(m,R)=>{const n=18;for(let i=0;i<n;i++){const a=i*TAU/n,b=a+TAU/n,P=(t,r)=>v(cos(t)*r,sin(t)*r,0);beam(m,P(a,R-.05),P(b,R-.05),.075,.08,board);m.beam(P(a,R-.006),P(b,R-.006),.014,.085,iron,M.metal)}for(let i=0;i<8;i++){const a=i*TAU/8;beam(m,v(cos(a)*.07,sin(a)*.07,0),v(cos(a)*(R-.07),sin(a)*(R-.07),0),.045,.045,oak)}m.local(at(v(),0,half),()=>turned(m,v(0,-.09,0),[[0,.06],[.04,.085],[.14,.085],[.18,.06]],11,oak,S.beam))}
// ------------------------------------------------------------- measures
const solid=(x0,x1,z0,z1,top,base=0)=>[(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,top,base]
export const shellOf=(w,d,H,extra=[])=>[[-w,0,.3,2*d,H+.6,-1],[w,0,.3,2*d,H+.6,-1],[-(w+.727)/2,d,w-.727,.26,H+.6,-1],[(w+.727)/2,d,w-.727,.26,H+.6,-1],[0,d,1.46,.26,H+.6,2.3],...extra]
export const back=(w,d,H)=>[0,-d,2*w,.3,H+.6,-1]
export const light=(lamp,k,f)=>({lamp,k,fire:f})
Object.assign(rooms,{
 lion:{w:5.2,d:4,H:3.2,R:3.5,U:2.15,custom:1,lane:1,smoke:1,colour:cream,roof:slate,cloth:red,door:0x5a3a24,stair:LION.stair,hole:LION.hole,link:'cellar',torches:[],fires:[[4.35,.36,-.25,1.15,1],[4.72,3.224+.24,-.25,.7,.6]],firePos:[4,1,-.25],lampY:2.6,chimneyAt:[4.65,9.9,-.3],light:p=>p>3?light([.6,5.5,0],7,[4,4.1,-.25]):light([.6,2.6,.4],8,[3.9,1,-.25]),
  walls:[...shellOf(5.2,4,3.2),[-1.46,-4,7.48,.3,3.8,-1],[4.46,-4,1.48,.3,3.8,-1],[3,-4,1.44,.3,3.8,2.25]],solids:[[4.62,-.25,1,3.2,3.1],[-3.45,-3.6,1.9,.65,2.1],[-1.05,-3.72,2.6,.5,2.5]],items:[['supper','Supper table',1.5,.9,.9,.92],['cellar','Innkeeper’s bar',-1.6,1.1,-2.15,.8],['embers','Great hearth',3.9,.9,-.25,.9]],fill(m,r,q,far){tavern(m,r,q,far);attic(m,r,q,far)}},
 vault:{w:2.5,d:2.5,H:DROP+2.2,R:0,custom:1,colour:field,roof:slate,cloth:red,link:'lion',torches:[],fires:[],firePos:[.6,1.6,.2],lampY:1.9,flight:vaultFlight,light:()=>light([.6,1.8,.2],4.5,[-1,3.4,2]),solids:[[-1.98,1,.7,2.9,DROP+2.2,0],[2.5,0,.1,5,5],[-2.5,0,.1,5,5],[0,-2.5,5,.1,5],[1.1,2.5,2.9,.1,5],[-2.05,2.5,.9,.1,5],[.7,-2.3,2.1,.42,1.95],[1.9,.22,1.2,2.7,1.9],...Array.from({length:7},(_,k)=>{const i=k+1;return solid(-1.62,-.38,lerp(-.7,2.5,i/8),lerp(-.7,2.5,(i+1)/8),DROP*i/8-.3)}),[-.33,.9,.06,3.1,DROP+.4]],items:[['cellar','Wine cellar',.7,1.1,-2.1,.9]],fill:vault},
 smithy:{w:2.6,d:2.6,H:2.65,R:2.5,custom:1,lane:1,smoke:1,stone:1,colour:field,roof:slate,cloth:0x6a3a2c,door:0x5a3a24,torches:[],fires:[[0,.26,-2.14,.75,.7]],firePos:[0,.9,-1.6],lampY:2,chimneyAt:[5.15,6,-1.9],light:()=>light([0,2,.4],5,[0,.9,-1.5]),walls:[...shellOf(2.6,2.6,2.65),back(2.6,2.6,2.65),[7.5,2.4,.46,.46,2.6,-1],[7.5,-2.3,.46,.46,2.6,-1],[5.05,-2.32,4.9,.24,2.6,-1],[5.15,-1.6,1.9,1.3,3,-1],[3.6,-1.5,.8,1.2,1.2,-1]],solids:[[0,-2.2,1.9,.8,2.6]],items:[['embers','The smith’s hearth',0,.9,-2,.8]],fill:cosy},
 chapel:{w:2.7,d:4.4,H:3.2,R:3.3,custom:1,lane:1,colour:field,roof:slate,cloth:red,door:0x5a3a24,torches:[],fires:[],firePos:[0,1.5,-3.2],lampY:3,light:()=>light([0,3.2,.4],10,[0,1.6,-3.1]),walls:[...shellOf(2.7,4.4,3.2),back(2.7,4.4,3.2),[-1.25,5.05,.36,1.35,3,-1],[1.25,5.05,.36,1.35,3,-1]],solids:[[0,-3.6,1.9,.8,1.25]],items:[],fill:nave},
 gable0:{w:2.7,d:2.7,H:2.6,U:0,R:2.7,custom:1,lane:1,smoke:1,thatch:1,side:-1,colour:cream,roof:straw,cloth:0x4a6a5c,door:0x4f3a26},
 gable1:{w:2.9,d:2.8,H:2.65,loft:2,R:2.6,custom:1,lane:1,smoke:1,side:1,colour:cream,roof:slate,cloth:0x7c2028,door:0x5a3a24},
 gable2:{w:2.6,d:2.9,H:2.65,loft:1.9,R:2.8,custom:1,lane:1,smoke:1,stone:1,thatch:1,side:-1,colour:cream,roof:straw,cloth:0x3a4a6a,door:0x3f5548}
})
for(const k of ['gable0','gable1','gable2']){const q=rooms[k];Object.assign(q,{torches:[],fires:[[0,.26,-q.d+.46,.75,.7]],firePos:[0,.9,-q.d+1],lampY:2,light:()=>light([0,2.1,.3],5.5,[0,.9,-q.d+1.1]),chimneyAt:[q.side*q.w*.55,q.H+(q.loft||0)+q.R+1.2,-q.d*.38],walls:[...shellOf(q.w,q.d,q.H+(q.loft||0)),back(q.w,q.d,q.H+(q.loft||0))],solids:[[0,-q.d+.42,1.9,.8,2.6]],items:[['embers','Hearth',0,.9,-q.d+.6,.8]],fill:cosy})}
// ------------------------------------------------------------- the street itself
// Everything here is measured in the world; y is the level of the lane.
export function laneYard(m,far=false){
 const y=LANE.y,r=rng(77);const road=(z)=>laneX(z),n=far?20:46,z0=LANE.z0,z1=LANE.z1,k=far?2:5
 for(let i=0;i<n;i++){const a=lerp(z0,z1,i/n),b=lerp(z0,z1,(i+1)/n);for(let j=0;j<k;j++){const u=-2.45+4.9*j/k,w=-2.45+4.9*(j+1)/k,h=t=>.045+.05*(1-(t/2.45)**2);face(m,[v(road(b)+u,y+h(u),b),v(road(b)+w,y+h(w),b),v(road(a)+w,y+h(w),a),v(road(a)+u,y+h(u),a)],tint(0xa59a88,.86+.24*r()),S.cobble,UP,{size:2.3})}
  if(!far)for(const s of [-1,1]){const p=v(road(a)+s*2.56,y+.03,a),q=v(road(b)+s*2.56,y+.03,b),c=v((p.x+q.x)/2,p.y,(p.z+q.z)/2);if(s>0&&abs(c.z-25.5)<1.6)continue;beam(m,p,v(q.x,q.y,q.z-.02),.2,.18,tint(pale,.85+.25*r()),S.ashlar,UP)}}
 // Flagged ways to the doors.
 const path=(x0,z,x1,w=1.5)=>{const a=min(x0,x1),b=max(x0,x1);face(m,[v(a,y+.035,z+w/2),v(b,y+.035,z+w/2),v(b,y+.035,z-w/2),v(a,y+.035,z-w/2)],0xa8a094,S.flag,UP)};for(const h of LANE.houses)if(h.type!=='chapel'){const s=h.x<LANE.x?1:-1;path(h.x+s*rooms[h.type].d,h.z,road(h.z)-s*2.45)}
 if(far)return
 laneThings(m)
 // Street lamps, fences with a few leaves on them, a cart, barrels by the doors.
 for(const [z,s] of [[9,1],[19,-1],[29.5,1],[41,-1]]){const x=road(z)+s*3.1;m.local(at(v(x,y,z),s>0?-half:half),()=>{block(m,v(0,.14,0),.34,.32,.34,field,S.ashlar);block(m,v(0,1.5,0),.16,2.8,.16,oak,S.beam,{grain:'y'});block(m,v(0,2.72,.4),.12,.12,1,oak,S.beam,{grain:'z'});beam(m,v(0,2.2,.05),v(0,2.68,.5),.08,.08,oak);m.rod(v(0,2.68,.78),v(0,2.55,.78),.01,.01,iron,4,M.metal);lantern(m,v(0,2.1,.78),1.3)})}
 const fence=(pts)=>{for(let i=0;i<pts.length;i++){const [x,z]=pts[i];block(m,v(x,y+.45,z),.15,1.15,.15,tint(oak,1.05),S.beam,{grain:'y'});if(i)for(const h of [.38,.78]){const [a,b]=pts[i-1];beam(m,v(a,y+h,b),v(x,y+h,z),.11,.07,tint(oak,1.15),S.beam,UP)}}}
 const along=(s,a,b,o=3.3)=>Array.from({length:Math.max(2,Math.round((b-a)/1.7)+1)},(_,i,q)=>{const z=lerp(a,b,i/(Math.round((b-a)/1.7)));return [road(z)+s*o,z]})
 for(const [s,a,b] of [[1,15.2,18.6],[1,33.8,40.5],[-1,17.8,20],[-1,25.4,27.8],[-1,40.2,42.2],[1,5.6,8]])fence(along(s,a,b))
 m.local(at(v(road(36)+4.1,y,37.6),.5),()=>{for(const s of [-1,1])m.local(at(v(s*.72,.47,0),half),()=>wheel(m,.47));m.rod(v(-.74,.47,0),v(.74,.47,0),.035,.035,oak,7,M.wood);boardsOf(m,1.2,1.9,.62);for(const s of [-1,1]){block(m,v(s*.6,.84,0),.05,.4,1.9,board,S.beam,{grain:'z'});beam(m,v(s*.45,.6,.9),v(s*.38,.06,2.3),.08,.08,oak);block(m,v(0,.84,s*.95),1.2,.4,.05,board,S.beam,{grain:'x'})}})
}
const boardsOf=(m,w,l,y)=>{for(let i=0;i<5;i++)block(m,v(-w/2+(i+.5)*w/5,y,0),w/5-.01,.05,l,tint(board,.85+.08*(i%3)),S.beam,{grain:'z',shift:i*.3})}
// Loose things outside: at the forge, by the doors, by the road.
export function innThings(m){innDoor(m,d=>{d('barrel',4.4,4.75);d('barrel',3.7,4.8,1,.9);G.sack(m,v(-4.6,0,4.8),1);d('crate:0.8',-3.9,4.85,.2)})}
const innDoor=(m,f)=>m.local(at(v(10,.02,2.5),-half),()=>f((key,x,z,yaw=0,k=1,h=0)=>drop(m,key,v(x,h,z),yaw,k)))
export function laneThings(m){
 const y=LANE.y+.03,d=(key,x,z,yaw=0,k=1,h=0)=>drop(m,key,v(x,y+h,z),yaw,k),of=(id,f)=>{const h=LANE.houses.find(h=>h.id===id),q=at(v(h.x,LANE.y+.03,h.z),h.angle);m.local(q,()=>f((key,x,z,yaw=0,k=1,h=0)=>drop(m,key,v(x,h,z),yaw,k)))}
 of('smithy',d=>{d('stump',5.1,.75,.2,1,.02);d('trough:1.1',6.55,.55,half);d('grindstone',7.9,3.3,.4);d('barrel',6.9,-1.5);d('barrel',8.2,-1.9,1);d('barrel',8.3,1.2,.4,.9);d('worktop:0.7,1.5,3',7.05,-.55,0,1,.02);d('wheel',2.95,1.5,half-.12);d('wheel',2.98,.55,half-.1);d('bucket',3.3,2.2);d('barrel',-1.75,3.2);d('barrel',-2.45,3.25,.7,.9);d('crate:0.6',6.9,1.65,.3,1,.02)
  m.local(at(v(8.6,0,-.4),half),()=>{G.rack(m,v());for(let i=0;i<3;i++)G.sword(m,v(-.35+i*.35,.12,.12))})})
 for(const [id,s] of [['gold1',1],['gold2',-1],['gold3',1],['gold4',-1],['gold5',1]])of(id,d=>{const q=rooms[LANE.houses.find(h=>h.id===id).type];d('barrel',s*(q.w+.55),q.d-.3,0,.95);d('crate:0.7',s*(q.w+.6),q.d-1.3,.2)})
}
