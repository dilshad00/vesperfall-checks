import {v,at,add,sub,mix,mul,align,sin,cos,abs,min,max,hypot,clamp,round,smooth,turn,dist,tint,rng,UP,X,Z,PI,Matrix4} from './core'
import {Mesh,MAT as M} from './mesh'
import {logMesh,logTransform} from './props'
import {piece,pieceMatrix} from './woodcraft'
import {weigh} from './timber'
import {kindOfLog,inHand,standOn} from './works'
import {upTo} from './carry'
import {PER_STONE,drawLoadedStones} from './quarry'
// More than one log at a time: two more on the same shoulder, or a sledge full.
export const MOST={full:3,short:3,half:5,quarter:8}
const plain=b=>({len:round(b.len*100)/100,rad:round(b.rad*1e3)/1e3,...(b.part?{part:b.part,R:b.R}:{})})
export function spawnPlain(w,q,c,ax=X){const b=w.timber.spawnLoad(c,{len:q.len,rad:q.rad,axis:ax},'player');if(q.part){Object.assign(b,{part:q.part,R:q.R});weigh(b)}return b}
export const stackOf=w=>w.p.stack??=[]
export const canStack=(w,o)=>{const b=w.timber.held;return !!b&&!!o&&!o.tree&&o.len<=2.34&&!w.setting&&upTo(w,w.timber.lift||{born:-9})>.9&&kindOfLog(b)===kindOfLog(o)&&stackOf(w).length+1<MOST[kindOfLog(b)]}
export function takeMore(w,o){const l=stackOf(w);l.push(plain(o));w.timber.remove(o);w.fx('thump',o.c,2);w.hook.vibrate?.(14);w.p.shrug=w.s.time;w.say((l.length+1)+' on the shoulder',1.1);w.event('stack',l.length+1)}
export const stackDrag=w=>w.timber.held?max(.55,1-.16*stackOf(w).length*({half:.5,quarter:.3}[kindOfLog(w.timber.held)]||1)):1
// The next one comes from the shoulder.
export function fromStack(w){const q=stackOf(w).pop();if(!q)return false;inHand(w,spawnPlain(w,q,w.p.eye.clone()));return true}
// Put down means all of them; thrown is one after the other.
export function shed(w,b,toss){
 const l=stackOf(w);if(!l.length||w.p.away)return;if(toss){fromStack(w);return}
 const s=v().crossVectors(b.axis,UP).normalize();l.splice(0).forEach((q,i)=>{const o=spawnPlain(w,q,b.c.clone().addScaledVector(s,(i%2?-1:1)*(i+2>>1)*.36).add(v(0,.12*i,0)),b.axis);o.vel.copy(b.vel);o.grace=.43})
}
// They always lie outwards from the head, whichever way the log was picked up.
// Seen from inside they hang below the first one, so that nothing hides the view.
export const lie=(b,i,p)=>{const r=b.R||b.rad,part=b.part||1,x=v().crossVectors(b.axis,UP).normalize(),out=v(-cos(p.yaw),0,sin(p.yaw));if(x.dot(out)<0)x.negate();const y=v().crossVectors(x,b.axis).normalize();if(y.y<0)y.negate();if(!p.view)y.negate();const [a,c]=part===1?[[1.95,.05],[.98,1.72]][i]||[0,3]:part===.5?[0,1.02*(i+1)]:[[.55,.5],[0,1],[.55,1.5],[0,2],[.55,2.5],[0,3],[.55,3.5]][i]||[0,4];return b.c.clone().addScaledVector(x,a*r*.98).addScaledVector(y,c*r*.98)}
const drawPlain=(r,q,c,ax,spin=0)=>{if(q.part&&q.part<1)r.draw(piece(q.part),pieceMatrix({...q,c,axis:ax}),c,1.2);else r.draw(logMesh(),mul(logTransform(c.clone().addScaledVector(ax,-q.len/2),c.clone().addScaledVector(ax,q.len/2),q.rad),at(v(),spin)),c,1.2)}
// ------------------------------------------------------------- the sledge
const FULL=14,share=q=>q.part||1
export const loadOf=S=>S.logs.reduce((n,q)=>n+share(q),0)+(S.stones||0)*PER_STONE
export const roomOn=S=>FULL-loadOf(S),shown=S=>Math.ceil(loadOf(S)-.01)
export const sledgeOf=w=>!w.s.zone&&w.s.sledge||null
export function makeSledge(w){const p=w.p,x=p.x+sin(p.yaw)*2,z=p.z+cos(p.yaw)*2,old=w.s.sledge;w.s.sledge={x,z,yaw:p.yaw+PI/2,logs:old?.logs||[]};p.pull=false;w.fx('thump',v(x,w.land.floor(x,z)+.2,z),4)}
const along=S=>v(sin(S.yaw),0,cos(S.yaw)),level=(w,x,z)=>max(w.land.floor(x,z),standOn(w,{x,y:w.land.floor(x,z)+.5,z})??-99)
// What of it one looks at: the rope in front, or the load.
export function sledgeSpots(w){const S=sledgeOf(w);if(!S)return [];const F=along(S),y=level(w,S.x,S.z);return [[{sledge:S,end:'load'},v(S.x,y+.42,S.z).addScaledVector(F,-.25),.62],[{sledge:S,end:'rope'},v(S.x,y+.22,S.z).addScaledVector(F,1.05),.34]]}
export function sledgeLabel(w,o){const S=o.sledge,n=shown(S);if(w.p.pull)return ['Sledge · '+n+' / '+FULL,'Let go'];if(w.timber.held)return ['Sledge · '+n+' / '+FULL,n+share(w.timber.held)>FULL?'Full':'Load'];return o.end==='rope'||!S.logs.length?['Sledge · '+n+' / '+FULL,'Pull']:['Sledge · '+n+' / '+FULL,'Take a log']}
export function useSledge(w,o){
 const S=o.sledge,b=w.timber.held,p=w.p
 if(p.pull){letGo(w);return}
 if(b){if(loadOf(S)+share(b)>FULL)return w.say('The sledge is full.',1.4);S.logs.push(plain(b));w.timber.remove(b);w.fx('thump',v(S.x,w.land.floor(S.x,S.z)+.4,S.z),3);w.hook.vibrate?.(16);w.event('loaded',S.logs.length);fromStack(w);return}
 if(o.end==='load'&&S.logs.length){inHand(w,spawnPlain(w,S.logs.pop(),p.eye.clone()));w.fx('soft',p.eye,0);w.event('unloaded',S.logs.length);return}
 p.pull=true;p.stroll=false;if(p.view===2)p.view=1;w.fx('creak',p.eye,0);w.say('Pulling the sledge · Use lets go. The horse can pull it too.',2.2);w.event('pull',1)
}
// Straight from the ground onto the sledge.
export function putBackLoad(w,S,b){if(loadOf(S)+share(b)>FULL)return w.say('The sledge is full.',1.4);S.logs.push(plain(b));w.timber.remove(b);w.fx('thump',v(S.x,w.land.floor(S.x,S.z)+.4,S.z),3);w.event('loaded',S.logs.length)}
export const letGo=w=>{if(w.p.pull){w.p.pull=false;w.fx('soft',w.p.eye,0)}}
export const pullDrag=w=>{const S=sledgeOf(w);return !w.p.pull||!S?1:w.p.mount?max(.72,1-.014*loadOf(S)):max(.5,.94-.03*loadOf(S))}
const holdAt=w=>{const p=w.p,F=v(sin(p.yaw),0,cos(p.yaw));return p.mount?v(p.x,p.y+1.05,p.z).addScaledVector(v(sin(p.horseYaw??p.yaw),0,cos(p.horseYaw??p.yaw)),-1.05):v(p.x,p.y+1.18,p.z).addScaledVector(F,.02)}
export function stepSledge(w,dt){
 const S=sledgeOf(w),p=w.p;if(!S){p.pull=false;return}
 S.y??=level(w,S.x,S.z);if(p.pull){
  if(p.broom||p.swim||p.hp<=0||w.timber.held||w.hold){letGo(w);return}
  const F=along(S),H=holdAt(w),hx=S.x+F.x*1.05,hz=S.z+F.z*1.05,dx=H.x-hx,dz=H.z-hz,d=hypot(dx,dz),rope=p.mount?1.3:.95
  if(d>rope){const m=min(d-rope,.4),o={x:S.x,z:S.z,y:S.y};S.yaw=turn(S.yaw,Math.atan2(dx,dz),min(1,m*1.6));const moved=w.space.move(o,dx/d*m,dz/d*m,.4);if(!w.land.wet(o.x,o.z,0)||w.land.floor(o.x,o.z)>S.y-.4){S.x=o.x;S.z=o.z}S.slid=(S.slid||0)+moved;if(moved>.004&&S.slid>.9){S.slid=0;w.fx('scrape',v(S.x,S.y,S.z),0)}if(d>4.2){w.say('The rope slipped. The sledge is stuck.',1.8);letGo(w)}}
 }
 S.y+=(level(w,S.x,S.z)-S.y)*min(1,dt*12)
}
// ------------------------------------------------------------- how it looks
let bed=null,line=null
const kit=()=>{if(bed)return;const m=bed=new Mesh(),r=rng(55),wood=0x7a5434;for(const s of [-1,1]){const P=[v(s*.42,.04,-1),v(s*.42,.03,.55),v(s*.42,.1,.86),v(s*.42,.26,1.06),v(s*.42,.4,1.1)];for(let i=1;i<P.length;i++)m.rod(P[i-1],P[i],.05,.046,tint(wood,.85+.25*r()),8,M.wood);for(const z of [-.8,-.1,.55]){m.rod(v(s*.42,.03,z),v(s*.4,.3,z),.034,.034,tint(wood,.8),7,M.wood)}for(const z of [-.75,.5])m.rod(v(s*.47,.24,z),v(s*.52,.95,z),.034,.026,tint(wood,.9),7,M.wood)}for(const z of [-.8,-.45,-.1,.22,.55])m.rod(v(-.52,.31,z),v(.52,.31,z),.036,.036,tint(0x8a6440,.85+.3*r()),7,M.wood);for(const z of [-.8,.55])for(const s of [-1,1])for(let k=0;k<3;k++)m.rod(v(s*.42-.05,.27+k*.022,z-.04),v(s*.42+.05,.29+k*.022,z+.04),.011,.011,0xcdb37e,5,M.cloth);m.pack();line=new Mesh();line.rod(v(),v(0,1,0),.012,.012,0xb99a62,6,M.cloth);line.pack()}
export function drawHaul(w,r){
 const b=w.timber.held;if(b&&w.p.stack?.length)w.p.stack.forEach((q,i)=>drawPlain(r,q,lie(b,i,w.p),b.axis,i*1.7))
 const S=sledgeOf(w);if(!S)return;const e=r.cam.position;if(hypot(S.x-e.x,S.z-e.z)>120)return;kit()
 const F=along(S),y=S.y??level(w,S.x,S.z),h=k=>w.land.floor(S.x+F.x*k,S.z+F.z*k),pitch=clamp(Math.atan2(h(.8)-h(-.8),1.6),-.6,.6),m=at(v(S.x,y,S.z),S.yaw,-pitch),c=v(S.x,y+.5,S.z);r.draw(bed,m,c,1.7)
 const ax=v(0,0,1).transformDirection(m);let k=0,row=0,n=0;for(const q of S.logs){const wide=4-(row%2),p=v((k-(wide-1)/2)*.235,.48+row*.21,-.12).applyMatrix4(m);drawPlain(r,q,p,ax,n*2.1);n++;if(++k>=wide){k=0;row++}}
 if(S.stones)drawLoadedStones(r,m,S,.36+row*.21+(k?.21:0))
 const rope=(A,B,sag)=>{let l=A;for(let i=1;i<=8;i++){const u=i/8,x=mix(A,B,u);x.y-=sag*4*u*(1-u);const d=x.distanceTo(l);r.draw(line,align(l,x,X,0).multiply(at(v(),0,0,0,v(1,d*1.03,1))),l,.4,1,false);l=x}}
 const L=v(-.42,.4,1.1).applyMatrix4(m),R=v(.42,.4,1.1).applyMatrix4(m);if(w.p.pull){const H=holdAt(w);rope(L,H,.04);rope(R,H,.04)}else{const M0=v(0,.06,1.75).applyMatrix4(m);M0.y=w.land.floor(M0.x,M0.z)+.03;rope(L,M0,.05);rope(R,M0,.05)}
}
void add;void sub;void abs;void smooth;void dist;void Z;void Matrix4
