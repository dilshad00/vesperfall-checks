import {v,at,mul,add,sin,cos,min,max,abs,hypot,floor,round,clamp,rng,tint,PI,TAU,UP,align} from './core'
import {Mesh,MAT as M} from './mesh'
import {Quaternion} from 'three'
import {spawn,lose} from './things'
import {pack} from './shops'
import {shake} from './combat'
import {drop,fixed} from './sink'
// Stone. The boulders of the woods and the outcrops along the pass are solid, and
// the pickaxe breaks them: a few rocks too heavy to carry and a handful of stones.
// Stones go into the pack or onto the sledge, and become walls, pillars and hearths.
//   s.quarried={id:1}     s.stonework=[{i,k,x,y,z,yaw,hp}]     sledge.stones: how many lie on it
export const isRock=o=>!!o&&(o.rock||/^outcrop/.test(o.id||''))
const sizeOf=o=>o.size||o.rad
export const blows=o=>clamp(round(2+sizeOf(o)*3.2),3,8)
export const quarried=(s,id)=>!!s.quarried?.[id]
// ---- as loose things
const lumpInto=(m,w,h,d,seed)=>{const r=rng(seed*331+17),n=7,rows=[[0,.72],[.34,1],[.72,.86],[1,.42]].map(([y,k])=>Array.from({length:n},(_,i)=>{const a=(i+.35*r())*TAU/n,q=k*(.86+.24*r());return v(sin(a)*q*w/2,y*h*(.94+.1*r()),cos(a)*q*d/2)})),c=[0x8f8b83,0x827d76,0x9a968c,0x77736c][seed%4];for(let j=0;j<3;j++)for(let i=0;i<n;i++){const k=(i+1)%n,a=rows[j][i],b=rows[j][k],e=rows[j+1][k],f=rows[j+1][i],o=add(a,e).multiplyScalar(.5).sub(v(0,h*.45,0)).normalize();m.face(a,b,e,f,tint(c,.82+.32*r()),M.rock,o)}for(let i=1;i<n-1;i++)m.tri(rows[3][0],rows[3][i],rows[3][i+1],tint(c,1.12),M.rock,UP)}
const round8=(w,h,d)=>[[-1,.12,-1],[1,.12,-1],[1,.12,1],[-1,.12,1],[0,0,0],[0,1,0],[-1,.5,0],[1,.5,0],[0,.5,1],[0,.5,-1]].map(([x,y,z])=>[x*w*.36,y*h,z*d*.36])
const stone={mat:'stone',burn:0,tough:99,hp:999,bounce:.08}
export const stoneKinds={
 fieldstone:q=>{const [k,s]=q.split(',').map(Number);return {...stone,title:'Stone',size:[.26*k,.18*k,.22*k],mass:11*k**3,draw:m=>lumpInto(m,.26*k,.18*k,.22*k,s||1)}},
 rock:q=>{const [k,s]=q.split(',').map(Number);return {...stone,title:'Rock',size:[.62*k,.44*k,.54*k],mass:92*k**3,draw:m=>lumpInto(m,.62*k,.44*k,.54*k,s||1)}}
}
export const stonesIn=b=>b.spec.name==='rock'?4:b.spec.name==='fieldstone'?1:0
const R=Math.random
function scatter(w,c,n,big,push){
 for(let i=0;i<n;i++){const large=i<big,k=large?.85+.3*R():.8+.5*R(),a=R()*TAU,d=.12+.4*R(),o=spawn(w,(large?'rock:':'fieldstone:')+k.toFixed(2)+','+(R()*40|0),v(c.x+sin(a)*d,c.y+.12+.42*R(),c.z+cos(a)*d),new Quaternion(R()-.5,R()-.5,R()-.5,1).normalize());o.sleep=false;o.moved=true;o.owner='player';o.vx=sin(a)*(1+1.6*R())+(push?.x||0);o.vy=1+1.8*R();o.vz=cos(a)*(1+1.6*R())+(push?.z||0);o.wx=(R()-.5)*8;o.wz=(R()-.5)*8}
}
// One blow of the pickaxe on a boulder, a rock on the ground, or a stone wall.
export function pick(w,t){
 const o=t.obj,at0=t.pos,p=w.p;w.fx('clink',at0,0);w.fx('tap',at0,9);shake(w,.22);w.halt=.05;w.hook.vibrate?.(26)
 if(t.type==='stonework')return hurtStones(w,o,46,at0)
 if(t.type==='thing'){o.cuts=(o.cuts||0)+1;w.loose.wake(o);o.vy+=.5;if(o.spec.name==='rock'&&o.cuts>=2){const c=o.c.clone();lose(w,o);scatter(w,c,4,0,null);w.fx('rumble',c,0);w.event('quarried',4)}return}
 const h=w.s.rockHits??={};h[o.id]=(h[o.id]||0)+1;if(h[o.id]<blows(o)){w.say(['It rings.','A crack runs through it.','It is giving way.'][min(2,floor(h[o.id]/blows(o)*3))],1);return}
 delete h[o.id];breakRock(w,o)
}
export function breakRock(w,o,quiet=false){
 const s=sizeOf(o),n=clamp(round(3+s*s*3.4),3,11),big=s>.75?s>1.3?3:2:s>.55?1:0,c=v(o.x,w.land.ground(o.x,o.z)+.1,o.z);(w.s.quarried??={})[o.id]=1;w.wilds.unrock(o);scatter(w,c,n,big,null);w.fx('rumble',c,0);w.fx('dig',v(c.x,c.y+.3,c.z),16);shake(w,quiet?.05:.45);w.event('quarried',n);w.hook.changed?.()
}
// ---- into the pack: everything small that lies close together
export function gatherStones(w,b){const l=w.loose.bodies.filter(o=>o.spec.name==='fieldstone'&&!o.gone&&!o.hung&&(o===b||hypot(o.c.x-b.c.x,o.c.z-b.c.z)<1.3)).slice(0,8);for(const o of l)lose(w,o);const P=pack(w.s);P.stone=(P.stone||0)+l.length;w.fx('select',w.p.eye,0);w.say('+'+l.length+(l.length>1?' stones':' stone'),1.3);w.event('gather','stone');return l.length}
export const PER_STONE=.3
export function loadStone(w,S,b,room){const n=stonesIn(b);if(n*PER_STONE>room)return w.say('The sledge is full.',1.4);S.stones=(S.stones||0)+n;lose(w,b);w.fx('thump',v(S.x,(S.y??0)+.4,S.z),3);w.event('loaded',n)}
export function unloadStones(w,S){const n=S.stones||0;if(!n)return;S.stones=0;const P=pack(w.s);P.stone=(P.stone||0)+n;w.fx('select',w.p.eye,0);w.say('+'+n+' stones',1.4)}
// ------------------------------------------------------------- what one builds with it
export const STONEWORK={drywall:{name:'Dry stone wall',hp:420,n:22,solids:[[-.9,.34],[-.45,.34],[0,.34],[.45,.34],[.9,.34]],h:1.15},pillar:{name:'Stone pillar',hp:360,n:14,solids:[[0,.4]],h:2.1},stonehearth:{name:'Stone hearth',hp:260,n:14,solids:[[-.62,.26],[.62,.26]],h:.6}}
const made=new Map(),keep=(k,f)=>{let m=made.get(k);if(!m){m=new Mesh();f(m);made.set(k,m.pack())}return m}
const course=(m,x,y,z,w,h,d,r,yaw=0)=>m.local(at(v(x,y,z),yaw+(r()-.5)*.1,(r()-.5)*.05,(r()-.5)*.05),()=>lumpInto(m,w*1.12,h*1.1,d*1.12,1+(r()*60|0)))
export const stoneModel=k=>keep(k,m=>{const r=rng(k.length*77+9)
 if(k==='drywall'){let y=-.08;for(let j=0;j<6;j++){const h=.23-.012*j,d=.62-.045*j;for(const s of [-1,1]){let x=-1.12+.05*j-(j%2)*.13;while(x<1.05-.05*j){const w=.3+.22*r();course(m,x+w/2,y,s*d*.27,w,h,d*.56,r);x+=w*.98}}y+=h*.9}let x=-1.02;while(x<.95){const w=.3+.12*r();course(m,x+w/2,y,0,w,.16,.5,r);x+=w*.96}}
 else if(k==='pillar'){let y=-.1;for(let j=0;j<9;j++){const h=.25,q=.36-.012*j;for(let i=0;i<4;i++){const a=i*PI/2+(j%2)*PI/4;course(m,sin(a)*q*.55,y,cos(a)*q*.55,q*1.05,h,q*1.05,r,a)}y+=h*.93}m.local(at(v(0,y,0)),()=>lumpInto(m,.92,.2,.92,5))}
 else{for(let i=0;i<11;i++){const a=(i+.5)*TAU/12+PI;course(m,sin(a)*.62,-.05,cos(a)*.62,.34,.3,.3,r,a);if(i%5<4)course(m,sin(a+.1)*.6,.2,cos(a+.1)*.6,.3,.2,.27,r,a)}for(const x of [-.2,0,.2])m.rod(v(x,.08,-.3),v(-x*.6,.1,.32),.055,.05,0x4a3526,7,M.wood);m.box(v(0,.03,0),.95,.05,.95,0x2a2422,M.rock)}
})
export function raiseStones(w,k,o){const l=w.s.stonework??=[];l.push({i:(l.at(-1)?.i??0)+1,k,x:o.x,y:o.y,z:o.z,yaw:o.yaw});w.stoneAt=null;if(k==='stonehearth')(w.s.camps??=[]).push({zone:0,x:o.x,z:o.z,until:1e9,seed:7,bare:1,of:l.at(-1).i});w.event('stonework',k)}
export function hurtStones(w,o,power,p){const q=STONEWORK[o.k];o.hp=(o.hp??q.hp)-power;w.fx('tap',p,6);if(o.hp>0)return false;w.s.stonework=w.s.stonework.filter(e=>e!==o);if(w.s.camps)w.s.camps=w.s.camps.filter(c=>c.of!==o.i);w.stoneAt=null;scatter(w,v(o.x,o.y+.3,o.z),min(12,round(q.n*.75)),0,null);w.fx('rumble',v(o.x,o.y,o.z),0);w.hook.changed?.();return true}
export function stepStonework(w){
 const t=w.town,l=w.s.zone?[]:w.s.stonework||[];if(w.stoneAt===t)return;w.stoneAt=t;if(!l.length&&!t.boxes.some(b=>b.id==='stonework'))return;const out=[];for(const o of l)for(const [x,r] of STONEWORK[o.k].solids)out.push({id:'stonework',rad:r,x:o.x+cos(o.yaw)*x,z:o.z-sin(o.yaw)*x,y:o.y+.02,h:STONEWORK[o.k].h,size:1,stone:true,p:v(o.x,o.y,o.z)});t.boxes=t.boxes.filter(b=>b.id!=='stonework').concat(out);t.revision=(t.revision||0)+1
}
export const stoneSpots=w=>w.s.zone?[]:(w.s.stonework||[]).map(o=>[o,v(o.x,o.y+STONEWORK[o.k].h*.55,o.z),o.k==='drywall'?.8:.45])
export function drawStonework(w,r){if(w.s.zone)return;const e=r.cam.position;for(const o of w.s.stonework||[]){const c=v(o.x,o.y+.6,o.z);if(hypot(o.x-e.x,o.z-e.z)>130||!r.visible(c,1.6)&&(!r.map||!r.visible(c,1.6,r.shadowView.planes)))continue;r.draw(stoneModel(o.k),at(v(o.x,o.y,o.z),o.yaw),c,1.6)}}
export function drawLoadedStones(r,m,S,top){const n=min(26,S.stones||0);for(let i=0;i<n;i++){const row=floor(i/8),k=i%8,p=v(-.36+(k%4)*.24+(row%2)*.08,top+.02+row*.15,-.55+floor(k/4)*.5+(i%3)*.12).applyMatrix4(m);r.draw(small(i%5),at(p,i*1.7,.2*sin(i),.2*cos(i*2)),p,.3)}}
const small=i=>keep('small'+i,m=>lumpInto(m,.27,.19,.23,i*7+2))
void drop;void fixed;void mul;void align;void abs;void max
