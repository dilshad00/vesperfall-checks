import {v,at,abs,lerp,sin,cos,PI,TAU,rng,tint,smooth,clamp,mul} from './core'
import {Mesh,MAT as M,ring} from './mesh'
// The place of judgement: a scaffold on the meadow between Bellwick and Newhollow.
// The people stand to the east of it, the steps are at its back.
export const JUDGE={x:-38,z:34,h:1.42,W:1.7,D:2.3,steps:2.3},TRAP=.46
const {x:X,z:Z,h:H,W,D,steps:L}=JUDGE
let top=null
const height=land=>top??=land.base(X,Z)+H
// Where people walk on it: the boards, the steps at the back, and no boards where the trap has opened.
export function scaffoldAt(land,x,z){
 const a=x-X,b=z-Z;if(a>W||a<-W-L||abs(b)>D)return null
 if(a>=-W)return land.trap&&abs(a-.35)<TRAP&&abs(b)<TRAP?null:height(land)
 return abs(b)<.75?lerp(land.base(x,z),height(land),clamp((a+W+L)/L)):null
}
export const onScaffold=(land,x,z)=>v(X+x,height(land),Z+z),NOOSE=[.35,0]
// Rails, so that nobody walks through the timber.
export function scaffoldBoxes(land){
 const y=height(land),b=(x0,x1,z0,z1,h=.95)=>({id:'gallows',x:X+(x0+x1)/2,z:Z+(z0+z1)/2,minX:X+x0,maxX:X+x1,minZ:Z+z0,maxZ:Z+z1,y0:y-H-1,y1:y+h})
 return [b(W-.05,W+.07,-D,D),b(-W,W,D-.05,D+.07),b(-W,W,-D-.07,-D+.05),b(-W-.07,-W+.03,-D,-.78),b(-W-.07,-W+.03,.78,D),b(-W-L,-W,.76,.86,.4),b(-W-L,-W,-.86,-.76,.4)]
}
const oak=0x5d432e,board=0x8a6a48,iron=0x3a3a40,hemp=0xb89a66
export function scaffoldModel(m,land){
 const r=rng(77),g=(x,z)=>land.base(X+x,Z+z)-height(land)+H
 // Boards with gaps and a frame round the trap.
 for(let i=0;i<17;i++){const z=-D+.135+i*.27,c=tint(board,.8+.35*r()),cut=abs(z)<TRAP+.1;if(cut){m.box(v((-W+.35-TRAP)/2,H-.035,z),W+.35-TRAP,.07,.25,c,M.wood);m.box(v((W+.35+TRAP)/2,H-.035,z),W-.35-TRAP,.07,.25,c,M.wood)}else m.box(v(0,H-.035,z),2*W,.07,.25,c,M.wood)}
 for(const e of [-1,1])m.box(v(e*(W-.08),H-.16,0),.14,.18,2*D,oak,M.wood)
 for(const e of [-1,0,1])m.box(v(0,H-.17,e*(D-.1)+(e?0:TRAP+.12)),2*W,.17,.13,oak,M.wood)
 for(const x of [-1,1])for(const z of [-1,0,1]){const a=x*(W-.1),b=z*(D-.12),y=g(a,b)-.25;m.box(v(a,(y+H-.2)/2,b),.17,H-.2-y,.17,tint(oak,.85+.25*r()),M.wood)}
 for(const z of [-1,1])for(const e of [-1,1])m.beam(v(-W+.1,H*(e>0?.12:.84),z*(D-.06)),v(W-.1,H*(e>0?.84:.12),z*(D-.06)),.09,.06,oak,M.wood)
 // A rail round it, open towards the steps.
 for(const [x,z] of [[W,-D],[W,0],[W,D],[0,D],[0,-D],[-W,D],[-W,-D],[-W,.8],[-W,-.8]])m.box(v(x*.985,H+.46,z*.985),.1,.95,.1,oak,M.wood)
 for(const y of [.5,.9]){m.box(v(W-.03,H+y,0),.06,.07,2*D,tint(board,.8),M.wood);for(const e of [-1,1]){m.box(v(0,H+y,e*(D-.03)),2*W,.07,.06,tint(board,.8),M.wood);m.box(v(-W+.03,H+y,e*(D+.8)/2),.06,.07,D-.8,tint(board,.8),M.wood)}}
 // Steps.
 for(let i=0;i<7;i++){const u=(i+.5)/7,x=-W-L+u*L;m.box(v(x,lerp(g(-W-L,0),H,(i+1)/7)-.04,0),L/7+.05,.07,1.5,tint(board,.75+.35*r()),M.wood)}
 for(const e of [-1,1])m.beam(v(-W-L,g(-W-L,0)+.02,e*.72),v(-W,H-.12,e*.72),.08,.2,oak,M.wood)
 // Two posts, the beam with its struts, and iron at the joints.
 for(const e of [-1,1]){m.box(v(.35,H+1.55,e*1.25),.2,3.15,.2,oak,M.wood);m.beam(v(.35,H+2.2,e*1.2),v(.35,H+2.95,e*.55),.12,.12,oak,M.wood);m.beam(v(-.75,H+.02,e*1.25),v(.32,H+1.25,e*1.25),.11,.11,oak,M.wood);m.box(v(.35,H+2.98,e*1.25),.25,.16,.25,iron,M.metal)}
 m.box(v(.35,H+3.1,0),.2,.22,3.05,tint(oak,1.12),M.wood);m.rod(v(.35,H+2.99,-.02),v(.35,H+2.99,.1),.05,.05,iron,8,M.metal)
 // Trodden earth round it, a ring of stones, and a post with the king's board.
 for(let i=0;i<26;i++){const a=i*TAU/26,R=5.2+.3*r(),x=sin(a)*R*.95+.4,z=cos(a)*R;if(x<-W-.6&&abs(z)<1.2)continue;m.local(at(v(x,g(x,z)-.04,z),r()*3,.2*r(),.2*r()),()=>m.loft([[0,.2,.17],[.14+.1*r(),.17,.13],[.24,.06,.05]],tint(0x8d8a86,.75+.35*r()),7,M.rock))}
 const p=[1.9,-5.1],y=g(...p);m.box(v(p[0],y+1.05,p[1]),.13,2.2,.13,oak,M.wood);m.local(at(v(p[0]+.09,y+1.65,p[1]),PI/2),()=>{m.box(v(),1.15,.85,.05,tint(board,.9),M.wood);m.box(v(0,.52,.04),1.35,.07,.24,oak,M.wood);for(const [x,h] of [[-.29,.0],[.26,.06]]){m.box(v(x,h,.032),.42,.56,.008,0xe6d7b2,M.cloth);for(let i=0;i<5;i++)m.box(v(x-.02*(i%2),h+.18-i*.085,.038),.3-.05*(i%3),.014,.004,0x4a3a2c,M.cloth)}})
}
let parts
const make=f=>{const m=new Mesh();f(m);return m.pack()}
const kit=()=>parts??={
 flap:make(m=>{for(let i=0;i<4;i++)m.box(v(-TRAP+.115+i*.23,-.035,-TRAP/2),.22,.065,TRAP-.01,tint(board,.72+.1*(i%2)),M.wood);m.box(v(0,-.09,-TRAP/2),2*TRAP-.1,.05,.07,iron,M.metal)}),
 noose:make(m=>{m.rod(v(0,0,0),v(0,-.95,0),.017,.017,hemp,6,M.cloth);for(let i=0;i<6;i++)ring(m,v(),.03,.03,-1.12+i*.028,-1.1+i*.028,tint(hemp,.8+.1*(i%2)),8,M.cloth);const P=i=>v(sin(i*TAU/12)*.12,-1.27+cos(i*TAU/12)*.15,0);for(let i=0;i<12;i++)m.rod(P(i),P(i+1),.017,.017,hemp,5,M.cloth)}),
 rope:make(m=>{m.rod(v(0,0,0),v(0,-1,0),.017,.017,hemp,6,M.cloth)})
}
// open: 0 shut, 1 hanging down. neck: where the rope ends, or null for an empty noose.
export function drawScaffold(w,r,open=0,neck=null){
 const e=r.cam.position;if(Math.hypot(e.x-X,e.z-Z)>90)return
 const K=kit(),y=height(w.land),c=v(X+.35,y,Z);for(const s of [0,1])r.draw(K.flap,mul(at(v(X+.35,y,Z+(s?1:-1)*TRAP),s?PI:0),at(v(0,0,0),0,-open*1.5,0).multiply(at(v(0,0,0)))).multiply(at(v(0,0,TRAP))),c,1,1)
 const from=v(X+.35,y+2.98,Z);if(!neck){r.draw(K.noose,at(from,.4,.03*sin(w.s.time*.8),.04*sin(w.s.time*.63)),from,1.4,1);return}
 const d=neck.clone().sub(from),l=d.length(),a=at(from,0,0,0),u=d.clone().multiplyScalar(-1/l),x=v(1,0,0).addScaledVector(u,-u.x).normalize(),z=v().crossVectors(x,u);a.makeBasis(x,u.multiplyScalar(l),z).setPosition(from);r.draw(K.rope,a,from,l,1)
}
