import {v,at,add,scale,mix,UP,Z,PI,TAU,rng,min,max,sin,cos,tint,lerp,abs,floor,smooth} from './core'
import {Mesh,MAT as M,chamfer} from './mesh'
import {rooms,table,bed,shelf,chest,bottle,cup,candle,jug,cask,bouquet} from './rooms'
import {roof,stack} from './gables'
import {casement} from './houses'
import {half} from './layout'
import {drop} from './sink'
import {footing,doorframe,lampAt,meal} from './homes'
import {HIGH,HIGHFIRE} from './places'
import * as G from './goods'
// Frosthold, the village above the castle: tarred plank halls with steep roofs
// under deep snow, carved gables, a forge and a fire that is never let out.
const tar=[0x4d3a30,0x5a4336,0x443229,0x64493a],oak=0x3f2a1f,worn=0x6a4a34,iron=0x33323a,gold=0xc9974a,snow=0xeaf1fa,ice=0xb9d8ee,stone=0x7b7a82
const turned=(m,x,z,a,f)=>m.local(at(v(x,0,z),a),f),stool=(m,x,z)=>drop(m,'stool',v(x,0,z)),barrel=(m,x,z,s=.9)=>drop(m,'barrel',v(x,0,z),0,s)
const alp=e=>({H:3,R:3.3,win:1.62,colour:0x6a4c38,roof:0x5a4a42,cloth:0x3a5a78,hearth:1,small:1,wall:'log',floor:'plank',door:0x2f4a66,smoke:1,...e})
const fire=d=>[[0,-d+.57,1.88,.96,1.72],[0,-d+.3,1.3,.5,3]]
const hams=(m,q,n,z)=>{for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.46;m.rod(v(x,q.H-.3,z),v(x,q.H-.52,z),.006,.006,0xb08a55,3,M.wood);m.local(at(v(x,q.H-.74,z),i),()=>i%3===1?G.models.fish(m):i%3===2?m.local(at(v(),0,PI),()=>bouquet(m,v(),.7,rng(i+3),false)):m.loft([[-.2,.03],[-.1,.09],[.08,.08],[.2,.02]],0x8c4636,7,M.cloth))}}
Object.assign(rooms,{
 alp0:alp({w:3.7,d:3.7,H:3.2,R:3.7,cloth:0x7a2f34,door:0x7a2f2c,solids:fire(3.7),items:[['embers','The long fire',0,.86,-2.8,.8],['mead','Mead casks',3.1,1,-2.4,.8]],
  fill(m,r,q){
   for(const s of [-1,1]){drop(m,'table:'+[.95,3,.8,0x6a4430],v(s*2.0,0,.55));for(const e of [-1,1])drop(m,'table:'+[.34,2.8,.46,0x5a3a28],v(s*2.0+e*.78,0,.55))
    for(let i=0;i<4;i++){const z=-.55+i*.75;drop(m,'cup',v(s*2.0+.25,.805,z),0,.95);drop(m,'bowl',v(s*2.0-.24,.805,z+.12));if(i%2)candle(m,v(s*2.0,.805,z),.3);else drop(m,'loaf',v(s*2.0,.805,z+.1),i)}}
   for(let i=0;i<3;i++)cask(m,v(3.1,0,-3.0+i*.72));G.antlers(m,v(0,2.7,3.52),PI,1.5);G.antlers(m,v(-q.w+.14,2.25,.6),half,1.3);G.antlers(m,v(q.w-.14,2.25,.6),-half,1.3)
   G.hide(m,v(0,.075,.7),0,2.1,0x5a4a40,true);G.hide(m,v(-q.w+.13,1.6,-1.6),half,1.1,0x8a6a4a);G.shield(m,v(-3.2,0,2.9),half);G.shield(m,v(3.3,0,2.9),-half);turned(m,-3.0,-2.6,half,()=>shelf(m,1.5,2.1,4,true,r));hams(m,q,8,1.9);hams(m,q,6,-1.2);G.firewood(m,v(-1.35,0,-3.2),0);G.firewood(m,v(-1.35,.12,-3.2),0);G.firewood(m,v(-1.35,0,-3.05),0)}}),
 alp1:alp({w:2.7,d:2.7,solids:fire(2.7),cloth:0x4a6a8a,items:[['embers','Hearth',0,.82,-1.82,.7],['cot','Box bed',-1.9,.74,-.2,.8]],
  fill(m,r,q){
   turned(m,-1.9,-.3,0,()=>bed(m,0,0,1.15,q.cloth,true));turned(m,1.85,-.45,-half,()=>G.loom(m,v()));G.basket(m,v(1.2,0,.35));G.basket(m,v(1.55,0,.75));table(m,1.75,1.55,.9,.9,.74);candle(m,v(1.9,.745,1.75),.3);cup(m,v(1.6,.745,1.35));jug(m,v(1.55,.745,1.75),1);turned(m,1.05,1.5,-half,()=>G.chair(m,v()));chest(m,v(-1.95,0,1.55),.9);G.hide(m,v(-.1,.075,.3),.4,1.6,0xd8d0c4,true)
   for(let i=0;i<5;i++){const x=-1+i*.5;m.rod(v(x,q.H-.3,1.3),v(x,q.H-.42,1.3),.006,.006,0xb08a55,3,M.wood);m.face(v(x-.18,q.H-1.1,1.3),v(x+.18,q.H-1.1,1.3),v(x+.18,q.H-.42,1.3),v(x-.18,q.H-.42,1.3),[0x4a6a9a,0xb24a4a,0xd8c48a,0x5f8a6a,0x7a5a9a][i],M.clothWind,Z);m.face(v(x+.18,q.H-1.1,1.295),v(x-.18,q.H-1.1,1.295),v(x-.18,q.H-.42,1.295),v(x+.18,q.H-.42,1.295),[0x4a6a9a,0xb24a4a,0xd8c48a,0x5f8a6a,0x7a5a9a][i],M.clothWind,v(0,0,-1))}}}),
 alp2:alp({w:2.7,d:2.7,solids:fire(2.7),cloth:0x5a4a3a,door:0x4a5a3a,items:[['embers','Hearth',0,.82,-1.82,.7],['cot','Fur bed',1.9,.74,-.2,.8]],
  fill(m,r,q){
   turned(m,1.9,-.3,0,()=>bed(m,0,0,1.15,0x6a4e36,false));G.hide(m,v(1.9,.66,.15),.1,1.15,0xb8b0a8,true);meal(m,-1.7,.2,.9,1.4,r);for(const z of [-.2,.6])turned(m,-.95,z,-half,()=>G.chair(m,v()));G.churn(m,v(-2.2,0,-1.3));G.cheese(m,v(-1.7,.785,-.25));G.sack(m,v(2.2,0,1.6),1);G.sack(m,v(1.7,0,1.95),2);chest(m,v(-2.0,0,1.85),.8);G.hide(m,v(0,.075,.4),0,1.8,0x6d6258,true);G.antlers(m,v(-q.w+.14,2,-.6),half,1);hams(m,q,5,1.3);G.bucket(m,v(1.0,0,2.1))}}),
 alp3:alp({w:3.1,d:2.9,wall:'stone',floor:'flag',colour:0x8a8690,cloth:0x5a3a34,door:0x3a2c26,solids:fire(2.9),items:[['embers','The forge',0,.86,-2,.8]],
  fill(m,r,q){
   G.anvil(m,v(.95,0,-.7),.5);barrel(m,-1.05,-1.4,.85);for(const z of [-.9,.6])turned(m,2.75,z,-half,()=>{G.rack(m,v());for(let i=0;i<3;i++)G.sword(m,v(-.35+i*.35,.12,.12))});turned(m,-2.75,.2,half,()=>{for(let i=0;i<3;i++)G.shield(m,v(-.75+i*.75,0,0))});table(m,-2.3,-1.7,.8,1.2,.82);G.helm(m,v(-2.3,.825,-1.95),.4);G.helm(m,v(-2.3,.825,-1.4),1.1);G.dummy(m,v(2.4,0,2.05),-2.4)
   for(let i=0;i<5;i++)m.box(v(1.7+(i%3)*.16,.06+floor(i/3)*.09,-2.3),.13,.08,.5,tint(iron,.9+.3*r()),M.metal);G.bucket(m,v(1.6,0,-.2));m.rod(v(-1.6,2.35,-2.72),v(-.95,2.35,-2.72),.018,.018,iron,5,M.metal);for(let i=0;i<4;i++){const x=-1.55+i*.18;m.rod(v(x,2.35,-2.68),v(x,1.8,-2.66),.012,.01,iron,4,M.metal);if(i%2)m.box(v(x,1.78,-2.66),.12,.08,.07,iron,M.metal)}G.sack(m,v(-2.5,0,2.2),1);stool(m,-1.2,1.2)}})
})
// A curling beast's head at the end of each gable board.
const beast=(m,p,s)=>{let l=p;for(let i=1;i<=7;i++){const a=i*.42,q=add(p,v(s*(.16*i-.02*i*i*.7),.17*i-.012*i*i,0));m.beam(l,q,.13-.008*i,.1,i%2?gold:0x7a3028,M.wood);l=q}m.loft([[l.y-.05,.06,.05,l.x,l.z],[l.y+.04,.12,.06,l.x+s*.05,l.z],[l.y+.1,.02,.03,l.x+s*.18,l.z]],gold,6,M.wood);m.oval(add(l,v(s*.04,.04,.06)),.025,.025,.015,0xffe2a0,5,4,M.glow);m.tri(add(l,v(-s*.02,.08,0)),add(l,v(-s*.16,.2,0)),add(l,v(s*.04,.1,.02)),0x7a3028,M.wood,Z)}
export function chalet(m,type,q,detail){
 const {w,d,H,R}=q,r=rng(+type[3]*31+5),forge=type==='alp3';footing(m,q,detail,r,.62)
 for(const s of [1,-1,2,-2]){const front=abs(s)===1,door=s===1,mat=at(v(),front?(s>0?0:PI):Math.sign(s)*half),l=front?w:d,z=front?d:w;m.local(mat,()=>{
  const n=detail?Math.round(l*2/.25):8,k=l*2/n,peak=x=>front?H+.1+R*(1-abs(x)/w)*1.02:H
  if(front)m.tri(v(-w-.1,H-.1,z+.06),v(w+.1,H-.1,z+.06),v(0,H+R+.12,z+.06),0x2c211b,M.wood,Z)
  for(let i=0;i<n;i++){const x=-l+(i+.5)*k,low=door&&abs(x)<.86?2.32:.55,c=tint(forge&&!front?0x6e6a72:tar[floor(r()*4)],.85+.4*r()),K=forge&&!front?M.rock:M.wood,zz=z+.12+.012*r(),a=x-k/2+.006,b=x+k/2-.006;m.face(v(a,low,zz),v(b,low,zz),v(b,peak(b),zz),v(a,peak(a),zz),c,K,Z);if(detail)m.face(v(a,low,z+.05),v(a,low,zz),v(a,peak(a),zz),v(a,peak(a),z+.05),tint(c,.6),K,v(-1,0,0))}
  if(!front)m.face(v(-l,.5,z+.05),v(l,.5,z+.05),v(l,H+.05,z+.05),v(-l,H+.05,z+.05),0x2c211b,M.wood,Z)
  // Carved posts and a painted band under the eaves.
  for(const x of front?[-l,l]:[-l,0,l]){m.box(v(x,(H+.5)/2,z+.14),.2,H-.4,.16,oak,M.wood);if(detail)for(let j=0;j<5;j++)m.oval(v(x,.95+j*.48,z+.23),.06,.09,.02,j%2?gold:0x7a3028,6,4,M.wood)}
  m.box(v(0,H-.04,z+.16),l*2+.2,.18,.14,oak,M.wood);if(detail)for(let i=0;i<l*4;i++)m.box(v(-l+.25+i*.5,H-.04,z+.235),.24,.07,.02,i%2?0x7a3028:0x3a5a78,M.wood)
  for(const x of front?[-1,1]:d>3?[-1,1]:[0])casement(m,front?x*(w*.62+.12):x*1.45,1.5,z+.13,.68,.76,r,detail,{lights:2,shutters:detail&&front&&door?q.door:0})
  if(front)casement(m,0,H+R*.34,z+.13,.5,.62,r,detail,{lights:2})
  if(door){doorframe(m,d+.1,oak,2.34);if(detail){for(const e of [-1,1])m.line([v(e*1.0,.1,d+.36),v(e*1.12,.9,d+.38),v(e*.98,1.6,d+.38),v(e*1.1,2.2,d+.38),v(e*.6,2.75,d+.38),v(0,2.95,d+.38)],[.05,.045,.04,.045,.04,.03],gold,M.wood,5);lampAt(m,-1.32,1.6,d+.62);lampAt(m,1.32,1.6,d+.62)}
   for(const e of [-1,1]){m.rod(v(e*1.35,-.1,d+1.35),v(e*1.35,2.65,d+1.35),.1,.085,worn,8,M.wood);m.beam(v(e*1.35,2.6,d+.1),v(e*1.35,2.6,d+1.6),.12,.14,oak,M.wood)}m.box(v(0,2.68,d+1.35),3,.14,.14,oak,M.wood);const P=(t,x,y=0)=>v(x,3.5-.82*t+y,d+.1+1.75*t);m.face(P(0,-1.7),P(0,1.7),P(1,1.7),P(1,-1.7),worn,M.wood,v(0,1,.4));m.face(P(1,-1.7,-.06),P(1,1.7,-.06),P(0,1.7,-.06),P(0,-1.7,-.06),oak,M.wood,v(0,-1,-.4))
   const S=6;for(let i=0;i<S;i++){const x0=-1.74+3.48*i/S,x1=x0+3.48/S,o=i=>.04*sin(i*2.3);m.face(P(.02,x0,.16),P(.02,x1,.16),P(.98+o(i+1),x1,.15),P(.98+o(i),x0,.15),snow,M.snow,v(0,1,.4));m.face(P(.98+o(i),x0,.15),P(.98+o(i+1),x1,.15),P(1,x1,-.02),P(1,x0,-.02),tint(snow,.86),M.snow,Z)}}
 })}
 roof(m,w+.7,d+.72,H+.1,R,q.roof,detail,41+ +type[3])
 // Snow lies thick on both slopes, with a ragged lower edge and icicles.
 const W=w+.7,D=d+.78,ridge=H+R+.3,P=(s,t,z,y=0)=>v(s*W*t,ridge-t*(R+.34)-min(R*.05,.12)*sin(PI*t)-.1*cos(z/D*half)+y,z),n=detail?12:4,K=detail?5:2,edge=i=>.93+.045*sin(i*1.9+w)+.02*sin(i*4.7)
 for(const s of [-1,1])for(let i=0;i<n;i++){const z0=-D+2*D*i/n,z1=-D+2*D*(i+1)/n,E0=edge(i),E1=edge(i+1),h=(t,i)=>.2+.05*sin(i*1.3+t*5)
  for(let j=0;j<K;j++){const a=j/K,b=(j+1)/K;m.face(P(s,E0*a,z0,h(a,i)),P(s,E0*b,z0,h(b,i)),P(s,E1*b,z1,h(b,i+1)),P(s,E1*a,z1,h(a,i+1)),tint(snow,.94+.06*r()),M.snow,v(s*R,W,0).normalize())}
  m.face(P(s,E0,z0,h(1,i)),P(s,E0+.015,z0,.0),P(s,E1+.015,z1,.0),P(s,E1,z1,h(1,i+1)),tint(snow,.84),M.snow,v(s,0,0))
  if(detail)for(let k=0;k<2;k++){const z=lerp(z0,z1,r()),p=P(s,.995,z,-.02),L=.12+.34*r()*r();m.loft([[p.y,.026,.026,p.x,p.z],[p.y-L*.6,.014,.014,p.x,p.z],[p.y-L,.002,.002,p.x,p.z]],ice,5,M.metal)}}
 for(const f of [-1,1]){for(const s of [-1,1]){const c=P(s,0,f*(D-.02),.06),e=P(s,1,f*(D-.02),-.02);for(let j=0;j<4;j++)m.beam(mix(c,e,j/4),mix(c,e,(j+1.04)/4),.12,.28,j%2?0x6a3a2c:oak,M.wood);if(detail||f===1)beast(m,add(P(0,0,f*(D-.02),.05),v(s*-.05,0,0)),s)
  m.face(P(s,0,f*D,.2),P(s,1,f*D,.2),P(s,1,f*D,.05),P(s,0,f*D,.05),tint(snow,.88),M.snow,v(0,0,f))}}
 stack(m,d,H,R+.35,detail)
 if(!detail)return
 // Firewood under the eaves, skis or a sled by the door.
 for(let j=0;j<6;j++)for(let i=0;i<10-j%2;i++)m.rod(v(w+.32,.12+j*.15,-1.6+i*.17+(j%2)*.08),v(w+.86,.12+j*.15,-1.6+i*.17+(j%2)*.08),.078,.074,tint(0x8a6440,.8+.4*r()),6,M.wood)
 for(const x of [-.12,.12])m.line([v(-w+.5+x,-.02,d+.55),v(-w+.5+x,1.6,d+.3),v(-w+.5+x,1.85,d+.36)],[.03,.03,.015],0xa8743e,M.wood,4)
}
// Built round (-66, -102), then moved to where the village stands.
export const highYard=m=>m.local(at(v(HIGH.x+66,0,HIGH.z+102)),yardAt)
function yardAt(m){
 const y=HIGH.y,F={x:-66,z:-102},r=rng(77)
 // The great fire, ringed with stones and split-log seats.
 for(let i=0;i<13;i++){const a=i*TAU/13;m.oval(v(F.x+cos(a)*1.15,y+.12,F.z+sin(a)*1.15),.24+.06*r(),.2,.22,tint(stone,.8+.3*r()),7,5,M.rock)}
 for(let i=0;i<7;i++){const a=i*TAU/7;m.rod(v(F.x+cos(a)*.8,y+.06,F.z+sin(a)*.8),v(F.x+cos(a+2.8)*.12,y+.85,F.z+sin(a+2.8)*.12),.085,.06,0x3a2a22,6,M.wood)}
 for(const a of [.6,2.2,3.8,5.3]){const c=v(F.x+cos(a)*2.9,y+.26,F.z+sin(a)*2.9),t=v(-sin(a)*.9,0,cos(a)*.9);m.rod(add(c,t),add(c,scale(t,-1)),.24,.22,worn,9,M.wood);for(const e of [-.6,.6])m.rod(add(add(c,scale(t,e)),v(0,-.02,0)),add(add(c,scale(t,e)),v(0,-.4,0)),.1,.1,oak,6,M.wood)}
 // A rune stone and four tall fire-poles.
 m.local(at(v(-60.4,y,-96.2),.6),()=>{m.loft([[-.4,.62,.24],[.4,.66,.24],[1.5,.56,.2],[2.2,.36,.16],[2.45,.1,.08]],stone,8,M.rock);m.line([v(-.3,.4,.27),v(-.36,1.1,.25),v(-.1,1.65,.23),v(.24,1.4,.24),v(.26,.7,.27),v(0,.45,.28),v(-.08,.9,.27),v(.1,1.15,.26)],[.03,.03,.03,.03,.03,.03,.03,.02],0xb04038,M.cloth,4);for(let i=0;i<6;i++){m.box(v(-.2+i*.09,1.95+.02*(i%2),.19),.018,.2,.02,0x2c2a30,M.rock)}})
 // Goat pen with a trough and a hay stand.
 const post=(x,z)=>m.box(v(x,y+.5,z),.13,1.4,.13,oak,M.wood),rail=(a,b,c,d)=>{for(const h of [.42,.92])m.beam(v(a,y+h,b),v(c,y+h,d),.09,.12,worn,M.wood,UP)}
 const x0=-81,x1=-73,z0=-96,z1=-90;for(let x=x0;x<=x1;x+=2){post(x,z0);post(x,z1);if(x<x1){rail(x,z1,x+2,z1);if(x!==-77)rail(x,z0,x+2,z0)}}for(let z=z0;z<z1;z+=2){post(x0,z);post(x1,z);rail(x0,z,x0,z+2);rail(x1,z,x1,z+2)}
 m.local(at(v(-79,y,-92),.3),()=>{m.box(v(0,.3,0),1.8,.08,.6,worn,M.wood);for(const e of [-1,1]){m.box(v(0,.44,e*.3),1.8,.3,.06,worn,M.wood);m.box(v(e*.9,.28,0),.08,.56,.64,oak,M.wood)}m.box(v(0,.5,0),1.7,.12,.5,0xc9a552,M.cloth)})
 // A loaded sled.
 m.local(at(v(-61.5,y,-106.5),2.2),()=>{for(const e of [-1,1])m.line([v(e*.42,.05,-1.1),v(e*.42,.05,.9),v(e*.42,.18,1.25),v(e*.42,.5,1.42)],[.045,.045,.04,.03],oak,M.wood,5);for(let i=0;i<7;i++)m.box(v(0,.3,-1+i*.3),.98,.05,.24,worn,M.wood);for(const e of [-1,1])for(const z of [-.8,.6])m.box(v(e*.42,.17,z),.07,.26,.07,oak,M.wood);for(let j=0;j<3;j++)for(let i=0;i<4-j;i++)m.rod(v((i-(3-j)/2)*.24,.44+j*.2,-.9),v((i-(3-j)/2)*.24,.44+j*.2,.7),.115,.11,tint(0x8a6440,.8+.4*r()),7,M.wood)})
}
export const poles=[[-123.5,-124.5],[-132.8,-124.6],[-123.2,-134.8],[-133,-133.4]]
export function highPoles(m){for(const [x,z] of poles){const y=HIGH.y;m.rod(v(x,y-.4,z),v(x,y+2.5,z),.09,.07,oak,7,M.wood);m.loft([[y+2.4,.1,.1,x,z],[y+2.56,.24,.24,x,z],[y+2.75,.28,.28,x,z]],iron,8,M.metal)}}
// Slow flakes in a block of air that travels with the eye.
let flakes
export function drawSnow(r,amount){
 if(amount<.03)return
 if(!flakes){const m=new Mesh(),q=rng(991);for(let i=0;i<800;i++){const n=v(q(),q(),q()),w=.012+.016*q(),j=m.count;for(const [x,y] of [[-w,-w],[w,-w],[w,w],[-w,w]])m.vertex(v(x,y,0),n,[1.05,1.1,1.2],M.rain,1,q());m.i.push(j,j+1,j+2,j,j+2,j+3)}for(let k=0;k<m.v.length;k+=12)m.v[k+10]=-1;m.vapor=true;flakes=m.pack()}
 r.draw(flakes,undefined,null,30,1,false,amount)
}
