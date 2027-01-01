// How arms and wrists turn: while he pushes people and things, and with steel in the hand.
// bend: between forearm and hand. turn: the hand about the forearm. swivel: the elbow about the line from shoulder to hand.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {v,hypot,PI} from '../core'
import {figureOf,bodySubject} from '../wayfarer'
import {palmsOf} from '../shoving'
const bad=[],D=180/PI,only=process.argv[3]||'',part=process.argv[5]==null?null:+process.argv[5],mine=(q,i)=>part==null||i%3===part,col=(m,k)=>v(m.elements[k*4],m.elements[k*4+1],m.elements[k*4+2]).normalize(),pos=m=>v(m.elements[12],m.elements[13],m.elements[14]),ang=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a.dot(b))))*D
const flat=(a,n)=>a.clone().addScaledVector(n,-a.dot(n)).normalize(),signed=(a,b,n)=>Math.atan2(a.clone().cross(b).dot(n),a.dot(b))*D,wrap=a=>((a+540)%360+360)%360-180
export function look(f,j){const A=j?6:3,S=pos(f.bones[A]),E=pos(f.bones[A+1]),W=pos(f.bones[A+2]),fore=W.clone().sub(E).normalize(),y=col(f.bones[A+2],1),z=col(f.bones[A+2],2),T=f.bones[1],line=W.clone().sub(S).normalize()
 const fz=col(f.bones[A+1],2),uz=col(f.bones[A],2),up=E.clone().sub(S).normalize(),q=fz.clone();/* hand unbent onto the forearm, then how far its palm is round */
 const ax=y.clone().cross(fore),s=ax.length(),pz=z.clone();if(s>1e-4)pz.applyAxisAngle(ax.normalize(),Math.atan2(s,y.dot(fore)))
 void uz;void up;void q
 return {bend:ang(fore,y),turn:signed(flat(fz,fore),flat(pz,fore),fore),swivel:signed(flat(col(T,1).multiplyScalar(-1),line),flat(E.clone().sub(S),line),line),open:180-ang(up,fore),y,z,E:E.clone().applyMatrix4(T.clone().invert()),W:W.clone().applyMatrix4(T.clone().invert())}}
const fresh=()=>{const w=new World();w.s.safe=true;w.p.mount=false;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.beasts=[];w.warp(52,24,PI/2,0);w.folk=[];return w}
// How fast a running arm turns when it touches nothing: no push may be wilder than that.
let free0=null;function freely(){if(free0)return free0;const w=fresh();w.p.tool=0;w.p.armed=false;w.p.view=1;const m={ds:0,dh:0,dz:0};let l=null;for(let k=0;k<80;k++){w.halt=0;w.beasts=[];w.folk=[];w.step(1/60,{z:1,run:true});const q=[0,1].map(j=>look(figureOf(w),j));if(l&&k>12)for(const j of [0,1]){m.ds=Math.max(m.ds,Math.abs(wrap(q[j].swivel-l[j].swivel)));m.dh=Math.max(m.dh,ang(q[j].y,l[j].y));m.dz=Math.max(m.dz,ang(q[j].z,l[j].z))}l=q}console.log('running freely: fingers',m.dh.toFixed(0),'palm',m.dz.toFixed(0),'elbow',m.ds.toFixed(0));return free0=m}
if(!only||only==='push')for(const [what,off,fast] of [['man',.15,0],['man',-.15,0],['man',.4,0],['man',-.4,0],['man',-.1,1],['crate:1',.3,0],['crate:0.6',-.3,0],['stool',.1,0]].filter(mine)){
 const w=fresh(),j=w.s.actors.find(a=>a.id==='jonas'),man=what==='man';w.p.tool=0;w.p.armed=false;w.p.view=1;const run=(n,i,f)=>{for(let k=0;k<n;k++){w.halt=0;w.beasts=[];w.folk=man?[j]:[];w.step(1/60,i);f?.(k)}}
 const y=w.land.floor(53.7,24-off);if(man){Object.assign(j,{x:54.2,z:24-off,y,seat:-1,actionLocked:null,yaw:-PI/2})}else w.spawnThing(what,v(54.2,y+w.specFor(what).size[1]/2+.01,24-off))
 const rows=[[],[]];let last=null;run(fast?60:110,{z:1,run:!!fast},()=>{const P=palmsOf(w),f=figureOf(w),L=[look(f,0),look(f,1)];if(last)for(const h of [0,1])if(P?.k[h]>.01)rows[h].push({k:P.k[h],...L[h],dh:ang(L[h].y,last[h].y),dz:ang(L[h].z,last[h].z),ds:Math.abs(wrap(L[h].swivel-last[h].swivel)),dt:Math.abs(wrap(L[h].turn-last[h].turn)),to:wrap((Math.atan2(P.to[h].x,P.to[h].z)-(w.p.walkYaw??w.p.yaw))*D)});last=L})
 for(const h of [0,1])if(rows[h].length>4){const r=rows[h],m=(k,f=Math.max)=>f(...r.map(q=>q[k])).toFixed(0),held=r.filter(q=>q.k>.9);console.log((what+' '+off+(fast?' run':'')).padEnd(15),h?'left ':'right',r.length,'pictures | most in one picture: fingers',m('dh'),'palm',m('dz'),'elbow',m('ds'),'| bend up to',m('bend'),'| hand on forearm',m('turn',Math.min),'to',m('turn'),'| palm faces',m('to',Math.min),'to',m('to'),'| swivel while held',held.length>1?Math.min(...held.map(q=>q.swivel)).toFixed(0)+' to '+Math.max(...held.map(q=>q.swivel)).toFixed(0):'-')
  const most=k=>Math.max(...r.map(q=>q[k])),own=fast?freely():{ds:0,dh:0,dz:0};if(!(most('ds')<Math.max(16,own.ds*1.15)&&most('dh')<Math.max(22,own.dh*1.15)&&most('dz')<Math.max(24,own.dz*1.15)&&most('bend')<75))bad.push('pushing '+what+' '+off+(fast?' run':''))
  if(process.argv[4]==='all')for(const q of r)console.log('   ',q.k.toFixed(2),'bend',q.bend.toFixed(0),'turn',q.turn.toFixed(0),'swivel',q.swivel.toFixed(0),'open',q.open.toFixed(0),'to',q.to.toFixed(0),'E',q.E.toArray().map(x=>x.toFixed(2)).join(' '),'W',q.W.toArray().map(x=>x.toFixed(2)).join(' '))}
}
if(!only||only==='steel')for(const tool of [0,1])for(const [name,i,far] of [['stands',{}],['ready',{},2.5],['walks',{z:.45}],['jogs',{z:1}],['runs',{z:1,run:true}],['left',{x:-.6}],['back',{z:-.6}],['guard',{guard:true}]].filter(mine)){
 const w=fresh();w.p.tool=tool;w.p.armed=true;w.p.view=1;const j=w.s.actors.find(a=>a.role==='bandit')||w.s.actors[4];const r=[];for(let k=0;k<150;k++){w.halt=0;w.beasts=[];w.folk=far?[j]:[];if(far){Object.assign(j,{x:w.p.x+far,z:w.p.z,y:w.p.y});w.p.ready=1}w.step(1/60,i);if(k>80){const L=look(figureOf(w),0);r.push(L)}}
 const m=(k,f=Math.max)=>f(...r.map(q=>q[k])).toFixed(0);if(Math.max(...r.map(q=>q.bend))>32)bad.push('steel '+name);console.log((tool?'axe  ':'sword ')+name.padEnd(8),'bend',m('bend',Math.min),'to',m('bend'),'| hand on forearm',m('turn',Math.min),'to',m('turn'),'| elbow open',m('open',Math.min),'to',m('open'))
}
assert.deepEqual(bad,[],'not as an arm can do it');console.log('PASS wrists and elbows stay within what an arm can do')
