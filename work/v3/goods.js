import {v,at,add,mix,sin,cos,PI,TAU,rng,tint,min,max,abs,UP,Z} from './core'
import {Mesh,MAT as M,ring,chamfer} from './mesh'
import {drop} from './sink'
// Household goods. Each function either leaves a note for things.js, which
// makes a loose body of it, or draws itself.
const oak=0x55331f,board=0x96653c,pale=0xb88a57,iron=0x3a3a40,straw=0xc9a552,sackcloth=0xb39a70
const good=(key,fn)=>(m,p,yaw=0,s=1)=>{if(!drop(m,key,p,yaw,s))m.local(at(p,yaw,0,0,s),()=>fn(m))}
export const models={
 chair:m=>{m.box(v(0,.44,0),.44,.05,.42,board,M.wood);for(const x of [-.18,.18]){m.box(v(x,.22,.17),.05,.44,.05,oak,M.wood);m.box(v(x,.5,-.18),.05,1,.05,oak,M.wood)}for(const y of [.66,.8,.94])m.box(v(0,y,-.18),.34,.07,.03,pale,M.wood);m.box(v(0,.16,.17),.36,.04,.04,oak,M.wood)},
 sack:m=>{m.loft([[0,.17,.15],[.05,.23,.2],[.26,.25,.21],[.44,.19,.16],[.52,.08,.07],[.56,.055,.05],[.66,.12,.1]],sackcloth,10,M.cloth);m.rod(v(0,.535,0),v(0,.565,0),.072,.066,0x6a4a2a,8,M.wood)},
 hay:m=>{const r=rng(61);m.box(v(0,.24,0),.9,.48,.52,straw,M.wood);for(const x of [-.25,.25])m.box(v(x,.24,0),.03,.49,.53,0x7a5a2c,M.wood);for(let i=0;i<46;i++){const f=i%4,x=(r()-.5)*.9,y=r()*.48,z=(r()-.5)*.52,p=f===0?v(x,.48,z):f===1?v(x,y,.26):f===2?v(x,y,-.26):v(.45,y,z),n=f===0?UP:f===1?Z:f===2?v(0,0,-1):v(1,0,0),q=add(p,v((r()-.5)*.16+n.x*.06,(r()-.3)*.07+n.y*.05,(r()-.5)*.12+n.z*.06));m.tri(p,add(p,v(.02,.012,.012)),q,tint(straw,.8+.5*r()),M.wood,n)}},
 bucket:m=>{m.loft([[0,.12],[.26,.15]],board,10,M.wood,true);for(const y of [.05,.2])ring(m,v(),.132+y*.09,.132+y*.09,y,y+.025,iron,10);m.rod(v(0,.235,0),v(0,.262,0),.137,.139,0x2f5a66,10,M.wood);m.line([v(-.145,.25,0),v(-.09,.38,0),v(.09,.38,0),v(.145,.25,0)],.008,iron,M.metal,4)},
 basket:m=>{for(let j=0;j<6;j++)ring(m,v(),.15+j*.012,.15+j*.012,j*.035,j*.035+.032,tint(0xa87b42,j%2?.85:1.1),10,M.wood);m.rod(v(0,.0,0),v(0,.02,0),.15,.15,oak,10,M.wood);for(let i=0;i<9;i++)m.oval(v(.09*sin(i*2.4)*(i>5?.5:1),.17+.05*(i>5),.09*cos(i*2.4)*(i>5?.5:1)),.052,.05,.052,[0xb5402c,0xd08b35,0x7d9a3c][i%3],7,5,M.skin)},
 churn:m=>{m.loft([[0,.17],[.5,.12],[.56,.13]],pale,10,M.wood);for(const y of [.06,.28,.48])ring(m,v(),.175-y*.095,.175-y*.095,y,y+.03,iron,10);m.rod(v(0,.55,0),v(0,1.02,0),.018,.018,oak,6,M.wood);m.rod(v(0,.55,0),v(0,.6,0),.06,.05,oak,8,M.wood)},
 pumpkin:m=>{for(let i=0;i<8;i++){const a=TAU*i/8;m.oval(v(sin(a)*.085,.13,cos(a)*.085),.085,.125,.085,i%2?0xc96a22:0xd87b2c,7,5,M.skin)}m.rod(v(0,.22,0),v(.02,.31,.01),.022,.012,0x5d6b30,5,M.wood)},
 cabbage:m=>{m.oval(v(0,.09,0),.1,.09,.1,0x8fb05a,9,6,M.skin);for(let i=0;i<6;i++){const a=TAU*i/6;m.tri(v(sin(a-.5)*.07,.02,cos(a-.5)*.07),v(sin(a+.5)*.07,.02,cos(a+.5)*.07),v(sin(a)*.17,.13,cos(a)*.17),0x6f9448,M.leaves,UP)}},
 cheese:m=>{m.rod(v(0,0,0),v(0,.09,0),.14,.14,0xdcab4e,12,M.skin);m.rod(v(0,.088,0),v(0,.092,0),.13,.13,0xecc873,12,M.skin)},
 fish:m=>{m.loft([[-.2,.004,.012],[-.12,.022,.05],[0,.03,.062],[.12,.022,.045],[.19,.008,.016]],0x8fa5ad,8,M.metal);m.tri(v(0,-.18,0),v(0,-.28,.07),v(0,-.28,-.07),0x6e858f,M.metal);m.oval(v(.02,.14,.015),.008,.008,.008,0x15181c,5,4,M.metal)},
 anchor:m=>{m.rod(v(0,0,0),v(0,.8,0),.035,.028,iron,7,M.metal);m.rod(v(-.2,.66,0),v(.2,.66,0),.024,.024,oak,6,M.wood);ring(m,v(0,.83,0),.06,.06,-.01,.02,iron,8);let l=v(-.32,.22,0);for(let i=1;i<=8;i++){const a=PI*(1-i/8),p=v(.32*cos(a),.22-.2*sin(a),0);m.rod(l,p,.035,.035,iron,6,M.metal);l=p}for(const s of [-1,1])m.tri(v(s*.32,.33,0),v(s*.24,.2,.03),v(s*.4,.2,0),iron,M.metal)},
 net:m=>{const r=rng(9);m.oval(v(0,.07,0),.34,.09,.28,0x8d7a55,10,4,M.cloth);for(let i=0;i<22;i++){const a=r()*TAU,q=r()*.28,p=v(sin(a)*q,.13+.03*r(),cos(a)*q*.8);m.rod(p,add(p,v((r()-.5)*.25,.01,(r()-.5)*.25)),.007,.007,0xb8a273,3,M.wood)}for(let i=0;i<5;i++)m.oval(v(.24*sin(i*1.3),.12,.2*cos(i*1.3)),.05,.04,.05,i%2?0xc4523a:0xe3c25c,7,5,M.wood)},
 log:m=>{m.rod(v(-.24,.06,0),v(.24,.06,0),.062,.056,0x6d4a2e,7,M.wood);for(const s of [-1,1])m.rod(v(s*.24,.06,0),v(s*.246,.06,0),.056,.056,0xc99a5c,7,M.wood)},
 anvil:m=>{m.loft([[0,.2,.17],[.38,.18,.15]],0x5f4126,9,M.wood);m.box(v(0,.45,0),.16,.14,.12,iron,M.metal);m.box(v(0,.55,0),.42,.09,.15,0x4b4c54,M.metal);m.rod(v(.2,.56,0),v(.42,.575,0),.055,.01,0x4b4c54,7,M.metal)},
 loom:m=>{for(const x of [-.55,.55]){m.box(v(x,.75,0),.07,1.5,.07,oak,M.wood);m.box(v(x,.05,0),.08,.1,.7,oak,M.wood);m.beam(v(x,.1,.3),v(x,1.1,.02),.05,.05,oak,M.wood)}for(const y of [.35,1.42])m.rod(v(-.6,y,0),v(.6,y,0),.045,.045,board,7,M.wood);for(let i=0;i<22;i++)m.rod(v(-.46+i*.044,.38,.02),v(-.46+i*.044,1.4,.02),.004,.004,0xe8dcc0,3,M.cloth);m.box(v(0,.62,.03),.96,.48,.012,0x7a3340,M.cloth);for(const y of [.5,.62,.74])m.box(v(0,y,.038),.96,.03,.01,0xd8b46a,M.cloth)},
 cradle:m=>{m.box(v(0,.22,0),.42,.05,.78,board,M.wood);for(const x of [-.21,.21])m.box(v(x,.33,0),.035,.26,.8,board,M.wood);for(const z of [-.39,.39]){m.box(v(0,.34+(z<0?.08:0),z),.44,.3+(z<0?.16:0),.035,oak,M.wood);let l=null;for(let i=0;i<=6;i++){const a=(i/6-.5)*1.5,p=v(sin(a)*.42,.06+.2*(1-cos(a)),z*.86);if(l)m.rod(l,p,.024,.024,oak,5,M.wood);l=p}}m.box(v(0,.3,.05),.36,.1,.62,0xdcd0b0,0);m.oval(v(0,.37,-.24),.13,.05,.09,0xf0e6cc,8,4)},
 rack:m=>{for(const x of [-.6,.6]){m.box(v(x,.7,0),.08,1.4,.09,oak,M.wood);m.box(v(x,.04,.05),.1,.08,.46,oak,M.wood)}for(const y of [.4,1.18])m.box(v(0,y,.02),1.24,.09,.09,board,M.wood)},
 dummy:m=>{m.rod(v(0,0,0),v(0,.92,0),.05,.045,oak,7,M.wood);m.box(v(0,.03,0),.6,.06,.1,oak,M.wood);m.box(v(0,.03,0),.1,.06,.6,oak,M.wood);m.loft([[.8,.13,.1],[.98,.19,.14],[1.2,.21,.15],[1.36,.17,.12],[1.42,.07,.06]],0x5b7088,12,M.metal);m.loft([[1.5,.1,.11],[1.6,.11,.125],[1.7,.07,.08],[1.74,.01]],0x6a7f96,12,M.metal);for(const s of [-1,1])m.oval(v(s*.22,1.33,0),.08,.075,.09,0x4c6078,9,6,M.metal);m.rod(v(0,.98,0),v(0,1.02,0),.2,.2,0xb97936,12,M.metal)}
}
const n=k=>good(k,models[k])
export const chair=n('chair'),sack=n('sack'),hay=n('hay'),bucket=n('bucket'),basket=n('basket'),churn=n('churn'),pumpkin=n('pumpkin'),cabbage=n('cabbage'),cheese=n('cheese'),fish=n('fish'),anchor=n('anchor'),net=n('net'),firewood=n('log'),anvil=n('anvil'),loom=n('loom'),cradle=n('cradle'),rack=n('rack'),dummy=n('dummy')
export const sword=good('sword',()=>{}),shield=good('shield',()=>{}),helm=good('helm',()=>{})
// ---- fixed dressing: hides, antlers, nets on the wall
export function hide(m,p,yaw,s=1,c=0x8a6038,flat=false){
 const shape=[[0,.5],[.12,.42],[.2,.44],[.36,.52],[.3,.3],[.27,.05],[.33,-.2],[.44,-.42],[.26,-.4],[.12,-.48],[0,-.62],[-.12,-.48],[-.26,-.4],[-.44,-.42],[-.33,-.2],[-.27,.05],[-.3,.3],[-.36,.52],[-.2,.44],[-.12,.42]]
 m.local(at(p,yaw,flat?-PI/2:0,0,s),()=>{for(let i=0;i<shape.length;i++){const a=shape[i],b=shape[(i+1)%shape.length],w=q=>v(q[0],q[1],.012+.02*sin(q[0]*9+q[1]*5)),k=q=>v(q[0]*.72,q[1]*.72,.03+.012*sin(q[0]*7));m.tri(w(a),w(b),k(b),tint(c,.62),M.cloth,Z);m.tri(w(a),k(b),k(a),tint(c,.7),M.cloth,Z);m.tri(k(a),k(b),v(0,0,.034),tint(c,.95+.1*sin(i*2)),M.cloth,Z)}})
}
export function antlers(m,p,yaw,s=1){
 m.local(at(p,yaw,0,0,s),()=>{m.oval(v(0,0,.02),.12,.16,.03,oak,9,5,M.wood);m.loft([[-.14,.03,.035,0,.13],[-.02,.055,.06,0,.09],[.08,.05,.05,0,.06]],0xe6dcc4,7,M.cloth)
  for(const q of [-1,1]){const a=v(q*.03,.08,.07),b=v(q*.22,.26,.12),c=v(q*.3,.5,.06),d=v(q*.2,.7,.05);m.line([a,b,c,d],[.02,.017,.013,.005],0xcdb48a,M.wood,6);for(const [f,t] of [[b,v(q*.16,.42,.2)],[mix(b,c,.5),v(q*.44,.44,.12)],[c,v(q*.44,.64,.08)]])m.rod(f,t,.013,.004,0xdcc69e,5,M.wood)}})
}
export function wallNet(m,p,yaw,w,h){
 m.local(at(p,yaw),()=>{const N=9,K=5,q=(i,j)=>v((i/N-.5)*w,-j/K*h-.16*h*sin(i/N*PI)*(j/K),.03+.02*sin(i+j));for(let i=0;i<=N;i++)for(let j=0;j<=K;j++){if(i<N)m.rod(q(i,j),q(i+1,j),.005,.005,0xb8a273,3,M.wood);if(j<K)m.rod(q(i,j),q(i,j+1),.005,.005,0xb8a273,3,M.wood)}for(let i=0;i<=N;i+=3)m.oval(q(i,0),.045,.045,.03,i%2?0xc4523a:0xe3c25c,7,5,M.wood)})
}
export function wallMap(m,p,yaw,w,h){
 m.local(at(p,yaw),()=>{m.box(v(0,0,.012),w,h,.016,0xd8bf8c,0);for(const y of [-h/2,h/2])m.rod(v(-w/2-.05,y,.025),v(w/2+.05,y,.025),.02,.02,oak,6,M.wood);m.line([v(-w*.4,h*.1,.026),v(-w*.1,0,.026),v(w*.1,.06,.026),v(w*.4,-.08,.026)],.007,0x3f6f8a,0,3);const r=rng(5);for(let i=0;i<14;i++){const x=(r()-.5)*w*.8,y=(r()-.5)*h*.75;m.tri(v(x-.025,y,.024),v(x+.025,y,.024),v(x,y+.05,.024),i%3?0x5b6b3a:0x7a5232,0,Z)}m.oval(v(w*.32,h*.3,.024),.05,.05,.004,0xa2402c,8,3,0)})
}
