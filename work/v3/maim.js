import {v,at,add,sub,mul,align,sin,cos,min,max,hypot,clamp,smooth,Z,X,PI,TAU,Matrix4,Quaternion} from './core'
import {Mesh,MAT as M} from './mesh'
import {restPose,onLost,THIGH,CALF,FORE} from './sculpt'
import {buildBody,bareRole,looks} from './body'
import {gameHours} from './decay'
import {coinsOf} from './money'
import {isChild} from './kin'
import {remember} from './citizens'
import {prop} from './props'
// Living on with a lost limb. A sharp blow that does not kill can take fingers, a
// hand, a forearm or a leg below the knee. Whoever survives it falls, bleeds, is
// tended by Rin, and then finds other work: nets and ledgers for those who cannot
// walk far, hens, eggs and gates for those with one hand. Who has the money buys
// a hook or a wooden leg, and the rich have one made that is worth looking at.
//   a.maim={RA,LA:'fingers'|'hand'|'arm', RL,LL:'leg', at:{RA:hour}, fix:{RA:'plain'|'fine'}}
//   s.limbs=[{key,part,zone,x,y,z,q,born}]: what lies on the ground since
export const SITES=['RA','LA','RL','LL']
const siteOf={'right arm':'RA','left arm':'LA','right leg':'RL','left leg':'LL'}
export const partOfSite={RA:'right arm',LA:'left arm',RL:'right leg',LL:'left leg'}
export const gone=(a,k)=>a.maim?.[k]||null
export const fixed=(a,k)=>a.maim?.fix?.[k]||null
export const useless=(a,k)=>{const g=gone(a,k);return !!g&&g!=='fingers'&&!fixed(a,k)}
export const lame=a=>a.maim?(useless(a,'RL')||useless(a,'LL')?2:gone(a,'RL')||gone(a,'LL')?1:0):0
export const paceOf=a=>a.maim?[1,.82,.52][lame(a)]:1
export const wageOf=a=>a.maim?(SITES.some(k=>useless(a,k))?.35:.8):1
const names={fingers:'two fingers',hand:'a hand',arm:'the forearm',leg:'a leg below the knee'}
// Does this blow take something off? power is what the blow had, part where it struck.
export function takeLimb(w,a,part,power,where,dir,sure=false){
 if(a.hp<=0||a.id==='pale'||a.role==='wraith'||a.role==='wolf'||isChild(w.s,a)||a.asleep)return null
 let k=siteOf[part];const R=Math.random
 // An arm comes up to guard the chest.
 if(!k){if(part!=='chest'||!sure&&R()>.16)return null;k=R()<.5?'RA':'LA'}else if(!sure&&R()>clamp(.12+power/85,.15,.75))return null
 const leg=k.endsWith('L'),was=gone(a,k),what=leg?'leg':power<21?'fingers':where&&where.y-a.y<1.02||was==='fingers'?'hand':'arm',rank=['fingers','hand','arm'];if(leg?was:was&&rank.indexOf(was)>=rank.indexOf(what))return null
 return sever(w,a,k,what,dir)
}
export function sever(w,a,k,what,dir=v(0,0,1)){
 const m=a.maim??={at:{},fix:{}},leg=what==='leg';m[k]=what;m.at[k]=gameHours(w.s);delete m.fix[k]
 a.injury={...(a.injury||{}),part:partOfSite[k],at:w.s.time,kind:'blade',force:1.2,dx:dir.x,dz:dir.z,severed:what!=='fingers'};a.bandagedUntil=0
 if(what!=='fingers'){a.hp=min(a.hp,34);if(k==='RA'&&['guard','soldier','bandit'].includes(a.role))a.disarmed=true;if(k==='LA')a.shieldless=true;loose(w,a,k,what,dir)}
 a.scared=w.s.time+26;a.nextStrike=max(a.nextStrike||0,w.s.time+6);remember(a,'You cost me '+names[what]+'.');w.event('maimed',a.id);return what
}
// The part that is no longer there shrinks into the joint above it, in every
// layer at once: skin, clothes, muscles and bones.
const under={RA:{hand:[5],arm:[4,5,28]},LA:{hand:[8],arm:[7,8,29]},RL:{leg:[10,11,30]},LL:{leg:[13,14,31]}}
const root={RA:{hand:5,arm:4},LA:{hand:8,arm:7},RL:{leg:10},LL:{leg:13}}
const tiny=new Matrix4()
export function shrink(a,list,rest){
 for(const k of SITES){const l=under[k][a.maim[k]];if(!l)continue;const p=v().setFromMatrixPosition(rest.bones[root[k][a.maim[k]]]),c=p.clone().applyMatrix4(list[l[0]]);for(const i of l){if(!list[i])continue;const m=list[i];m.scale(tiny.s??=v(.004,.004,.004));const q=p.clone().applyMatrix4(m),e=m.elements;e[12]+=c.x-q.x;e[13]+=c.y-q.y;e[14]+=c.z-q.z}}
}
onLost(shrink)
// ---- what lies on the ground
const cuts=new WeakMap()
function pieceMesh(key,k,what){
 const src=buildBody(key,1);let l=cuts.get(src);if(!l)cuts.set(src,l={});const id=k+what;if(l[id])return l[id]
 const own=new Set(under[k][what]),m=new Mesh(),I=[],V=src.v,main=c=>{const a=c%32;return c<32?a:(c/1024|0)>7?(c/32|0)%32:a};for(let i=0;i<src.i.length;i+=3)if(own.has(main(V[src.i[i]*12+10]))&&own.has(main(V[src.i[i+1]*12+10]))&&own.has(main(V[src.i[i+2]*12+10])))I.push(src.i[i],src.i[i+1],src.i[i+2])
 m.v=V;m.i=src.i instanceof Uint32Array?new Uint32Array(I):new Uint16Array(I);return l[id]=m
}
const LONG={hand:.18,arm:.46,leg:.5}
function loose(w,a,k,what,dir){
 if(w.silent&&!w.keepLimbs)return;const l=w.s.limbs??=[],side=k[0]==='R'?-1:1,h=what==='leg'?.4:what==='hand'?.85:1.05,R=Math.random
 l.push({key:bareRole(a),build:(looks[a.role]||looks.mason).build,k,what,zone:w.s.zone,x:a.x+cos(a.yaw)*side*.35,y:a.y+h,z:a.z-sin(a.yaw)*side*.35,q:new Quaternion(R()-.5,R()-.5,R()-.5,1).normalize().toArray(),born:gameHours(w.s),vx:dir.x*1.6+cos(a.yaw)*side*1.2,vy:2.4,vz:dir.z*1.6-sin(a.yaw)*side*1.2,spin:[R()*8-4,R()*6-3,R()*8-4]});if(l.length>16)l.shift()
}
const qa=new Quaternion(),qb=new Quaternion()
export function stepMaim(w,dt){
 const s=w.s
 for(const o of s.limbs||[])if(o.spin&&o.zone===s.zone){
  o.vy-=9.81*dt;const nx=o.x+o.vx*dt,nz=o.z+o.vz*dt;if(w.space.around(nx,nz,.06).some(b=>!b.step&&w.space.contact(nx,nz,o.y-.05,.1,.06,b))){o.vx*=-.3;o.vz*=-.3}else{o.x=nx;o.z=nz}o.y+=o.vy*dt
  const e=v(...o.spin),n=e.length();if(n>.01){qa.setFromAxisAngle(e.multiplyScalar(1/n),n*dt);qb.fromArray(o.q);o.q=qa.multiply(qb).normalize().toArray()}
  const g=w.land.floor(o.x,o.z)+(o.what==='leg'?.062:.045);if(o.y<g){o.y=g;const hit=-o.vy;o.vy=hit>1?hit*.24:0;o.vx*=.55;o.vz*=.55;
   // It comes to lie flat.
   const d=v(0,1,0).applyQuaternion(qb.fromArray(o.q)),f=v(d.x,0,d.z);if(f.lengthSq()<.01)f.set(1,0,0);qa.setFromUnitVectors(d,f.normalize());o.q=qb.slerp(qa.multiply(qb.clone()),.45).normalize().toArray();o.spin=o.spin.map(x=>x*.45);if(hit>1)w.fx('soft',v(o.x,o.y,o.z),0);if(hypot(o.vx,o.vz,o.vy)<.06&&abs2(d.y)<.03){for(const j of ['vx','vy','vz','spin'])delete o[j];o.x=+o.x.toFixed(3);o.y=+o.y.toFixed(3);o.z=+o.z.toFixed(3)}}
 }
 if(w.number%30===0)for(const a of w.folk)if(a.maim)a.maim.now=gameHours(s)
 if(w.number%240)return;const now=gameHours(s);if(s.limbs?.length)s.limbs=s.limbs.filter(o=>now-o.born<60)
 for(const a of s.actors)if(a.maim&&a.hp>0)for(const k of SITES){
  const g=gone(a,k);if(!g||g==='fingers'||fixed(a,k)||now-(a.maim.at[k]??now)<10||a.hp<89)continue
  const c=coinsOf(a),fine=c>=70,what=g==='leg'?(fine?'a carved leg with brass bands':'a wooden leg'):fine?'a jointed hand of steel':'an iron hook';if(c<20)continue
  a.coins-=fine?45:15;a.maim.fix[k]=fine?'fine':'plain';if(k==='RA')a.disarmed=false;if(k==='LA')a.shieldless=false;w.record?.(a.name+' now wears '+what+'.');remember(a,'I paid for '+what+'.')
  w.event('fitted',a.id)}
}
const abs2=x=>x<0?-x:x
// ---- a new way to earn a living
export function newWork(a){
 const legs=lame(a)===2,r=useless(a,'RA'),l=useless(a,'LA');if(!legs&&!r&&!l)return null
 if(r&&l)return [[0,.6,'idle','Telling stories for a coin',30],[1.4,.3,'idle','Watching the road',18]]
 if(legs)return r||l?[[0,.6,'idle','Selling eggs from a basket',34],[.9,.2,'idle','Calling the hours for the neighbours',22]]:[[0,.6,'sew','Mending nets and harness',38],[.9,.5,'write','Keeping a neighbour’s ledger',26],[-.9,.5,'read','Reading letters aloud for a coin',20]]
 return r?[[0,.8,'idle','Selling eggs from a basket',26],[2.2,.6,'idle','Minding the gate for a coin',22],[-1.8,1.2,'idle','Watching the hens',18]]:[[0,.8,'scatter','Feeding the hens',22],[2.2,.6,'idle','Selling eggs from a basket',24],[-1.8,1.2,'toast','Taking a rest',9]]
}
export function maimMind(w,a,dt,walk){
 if(['bandit','king','captive'].includes(a.role)||a.healer||a.role==='healer'||!a.home)return false;const l=newWork(a);if(!l||w.s.zone)return false
 const h=a.home,yaw=h.yaw??0,q=l[(a.shift||0)%l.length],to=v(h.x+cos(yaw)*q[0]+sin(yaw)*q[1],0,h.z-sin(yaw)*q[0]+cos(yaw)*q[1])
 if(!w.space.free(to.x,to.z,.25))to.set(h.x,0,h.z)
 if(!walk(w,a,dt,to,'Going to '+(lame(a)===2?'a seat in the sun':'work'),.4,1.2)){a.shiftAt=0;return true}
 a.shiftAt||=w.s.time;a.action=q[2];a.task=q[3];if(w.s.time-a.shiftAt>q[4]){a.shiftAt=0;a.shift=((a.shift||0)+1)%l.length}return true
}
export const maimWords=a=>a.maim?SITES.filter(k=>gone(a,k)).map(k=>({fingers:'Lost two fingers of the '+(k[0]==='R'?'right':'left')+' hand',hand:'Lost the '+(k[0]==='R'?'right':'left')+' hand',arm:'Lost the '+(k[0]==='R'?'right':'left')+' forearm',leg:'Lost the '+(k[0]==='R'?'right':'left')+' leg below the knee'}[gone(a,k)])+(fixed(a,k)?gone(a,k)==='leg'?fixed(a,k)==='fine'?' · Carved leg':' · Wooden leg':fixed(a,k)==='fine'?' · Steel hand':' · Iron hook':'')):[]
// ------------------------------------------------------------- how it looks
const made=new Map(),keep=(k,f)=>{let m=made.get(k);if(!m){m=new Mesh();f(m);made.set(k,m.pack())}return m}
const wood=0x8a5f3a,dark=0x5b3a26,leather=0x5a3724,iron=0x4a4a52,steel=0xa9adb6,brass=0xc79a4a,linen=0xd8ccb0,skin=0xc98f70
// All stand in the frame of the lost part: y runs away from the body.
const cuff=(m,r,h=.09,c=leather)=>{m.loft([[-h,r*1.06],[-h*.4,r*1.12],[0,r*1.08],[.03,r*.8]],c,12,M.cloth);for(const y of [-h*.75,-h*.2])m.loft([[y-.007,r*1.13],[y+.007,r*1.14]],dark,12,M.cloth,false)}
const wrapped=(r,fresh)=>keep('wrap'+r+fresh,m=>{for(let i=0;i<5;i++)m.loft([[-.1+i*.026,r*(1.1-.02*i)],[-.07+i*.026,r*(1.13-.03*i)]],[linen,0xcabd9e][i%2],11,M.cloth,false);m.oval(v(0,.012,0),r*1.02,r*.55,r*1.02,linen,11,6,M.cloth);if(fresh)m.oval(v(.004,.022,.006),r*.72,r*.5,r*.72,0x8a1a18,10,5,M.cloth)})
const healed=r=>keep('healed'+r,m=>{m.oval(v(0,0,0),r,r*.62,r,skin,12,8,M.skin);m.oval(v(0,r*.5,0),r*.5,r*.16,r*.16,0xa8604e,9,5,M.skin)})
const hook=long=>keep('hook'+long,m=>{cuff(m,.046,.1);if(long){m.loft([[.02,.04],[.12,.036],[FORE-.02,.028]],leather,12,M.cloth);for(const y of [.08,.2])m.loft([[y-.008,.043-.03*y],[y+.008,.043-.03*y]],dark,12,M.cloth,false)}const b=long?FORE-.02:.02;m.loft([[b,.031],[b+.03,.031],[b+.04,.014]],iron,11,M.metal);let p=v(0,b+.03,0);for(let i=1;i<=9;i++){const a=i/9*PI*1.28,q=v(0,b+.075+.046*sin(a-.3)+.012,.046-.046*cos(a));m.rod(p,q,.0085-.0005*i,.008-.0006*i,iron,7,M.metal);p=q}})
const fineHand=long=>keep('steel'+long,m=>{cuff(m,.044,.1,0x3d2a24);const b=long?FORE:.0;if(long){m.loft([[.02,.045],[.1,.043],[FORE-.03,.031],[FORE,.03]],steel,14,M.metal);for(const y of [.05,.15,FORE-.02])m.loft([[y-.006,.05-.055*y],[y+.006,.05-.055*y]],brass,14,M.metal,false)}
 m.oval(v(0,b+.05,0),.018,.052,.043,steel,12,8,M.metal);m.oval(v(0,b+.004,0),.03,.018,.03,brass,12,6,M.metal);for(let i=0;i<4;i++){let p=v(0,b+.09,-.031+i*.021);for(let j=0;j<3;j++){const q=add(p,v(.004+.012*j,.026-.005*j,0));m.rod(p,q,.0085-.001*j,.0078-.001*j,steel,7,M.metal);m.oval(q,.009,.008,.009,brass,7,5,M.metal);p=q}}let p=v(.004,b+.03,.036);for(let j=0;j<2;j++){const q=add(p,v(.01,.026,.012-.012*j));m.rod(p,q,.01,.0085,steel,7,M.metal);p=q}})
const FOOT=CALF+.092
const peg=()=>keep('peg',m=>{cuff(m,.07,.13);m.loft([[-.02,.062],[.06,.058],[.12,.03],[.2,.026],[FOOT-.05,.021],[FOOT,.026]],wood,12,M.wood);for(const s of [-1,1])m.box(v(s*.062,-.03,0),.008,.2,.026,iron,M.metal);m.loft([[FOOT-.03,.027],[FOOT+.004,.028]],iron,11,M.metal)})
const fineLeg=()=>keep('leg',m=>{cuff(m,.07,.13,0x3d2a24);m.loft([[-.02,.062],[.05,.063],[.12,.06],[.22,.047],[.34,.034],[CALF-.01,.033]],0x7a4a2c,16,M.wood);for(const [y,r] of [[.02,.066],[.17,.057],[.32,.038],[CALF-.02,.036]])m.loft([[y-.008,r],[y+.008,r]],brass,16,M.metal,false);for(let i=0;i<8;i++){const a=i*TAU/8;m.rod(v(sin(a)*.0605,.06,cos(a)*.0605),v(sin(a+.4)*.055,.155,cos(a+.4)*.055),.004,.003,brass,4,M.metal)}m.oval(v(0,CALF+.012,0),.034,.034,.034,brass,12,7,M.metal);m.oval(v(0,CALF+.062,.05),.042,.032,.115,0x7a4a2c,13,7,M.wood);m.box(v(0,CALF+.088,.05),.07,.012,.2,dark,M.cloth)})
export const crutch=()=>keep('crutch',m=>{for(const s of [-1,1]){m.rod(v(0,.02,0),v(0,.6,s*.02),.014,.014,wood,7,M.wood);m.rod(v(0,.55,s*.018),v(0,1.2,s*.062),.014,.013,wood,7,M.wood)}m.rod(v(0,.82,-.04),v(0,.82,.04),.014,.014,dark,7,M.wood);m.local(at(v(0,1.22,-.1),0,PI/2),()=>m.loft([[0,.018],[.03,.028],[.17,.028],[.2,.018]],leather,9,M.cloth));m.loft([[0,.02],[.04,.018]],iron,8,M.metal)})
const RAD={hand:.034,arm:.047,leg:.066}
// Bandage, scar, hook or wooden leg on a body whose bones are known.
export function drawMaim(r,a,bones,center,hours=null){
 if(!a.maim)return;for(const k of SITES){const g=a.maim[k];if(!g||g==='fingers')continue;const i=root[k][g],b=bones[i];if(!b)continue;const f=a.maim.fix?.[k],R=RAD[g],old=hours!=null?hours-(a.maim.at[k]??0):99
  if(a.hp<=0&&a.fall&&!f&&old<14||old<.25){r.draw(prop('cut'),mul(b,at(v(0,.004,0),0,0,0,R)),center,2.1,1,false,1.2);continue}
  const m=f?g==='leg'?f==='fine'?fineLeg():peg():f==='fine'?fineHand(g==='arm'):hook(g==='arm'):old<70?wrapped(R,old<16?1:0):healed(R);r.draw(m,b,center,2.1)}
}
export function drawLimbs(w,r){
 for(const o of w.s.limbs||[]){if(o.zone!==w.s.zone)continue;const e=r.cam.position,c=v(o.x,o.y,o.z);if(hypot(c.x-e.x,c.z-e.z)>30||!r.visible(c,.6))continue
  const rest=restPose(o.build),i=root[o.k][o.what],mid=LONG[o.what]/2,base=new Matrix4().compose(c,qa.fromArray(o.q),v(1,1,1)).multiply(at(v(0,-mid,0))),m=base.clone().multiply(rest.inverse[i]),cut=mul(base,at(v(0,.006,0),0,PI,0,RAD[o.what]));let mesh;try{mesh=pieceMesh(o.key,o.k,o.what)}catch{continue}
  if(mesh.i.length)r.draw(mesh,Array.from({length:32},()=>m),c,.6,1,false,1-.4*smooth(10,60,gameHours(w.s)-o.born));r.draw(prop('cut'),cut,c,.6,1,false,1.2)}
}
export const maimDeeds=[
 ['The nearest person loses a hand',w=>near(w,'RA','hand')],['The nearest person loses a forearm',w=>near(w,'LA','arm')],['The nearest person loses a leg',w=>near(w,'RL','leg')],
 ['Everyone maimed gets a fine limb',w=>{let n=0;for(const a of w.s.actors)for(const k of SITES)if(useless(a,k)||fixed(a,k)==='plain'){a.maim.fix[k]='fine';n++}w.say(n?n+' made to measure.':'Nobody needs one.',1.8)}]
]
function near(w,k,what){const a=w.folk.filter(a=>a.hp>0&&!isChild(w.s,a)&&a.role!=='wolf'&&a.role!=='wraith'&&!gone(a,k)).sort((a,b)=>hypot(a.x-w.p.x,a.z-w.p.z)-hypot(b.x-w.p.x,b.z-w.p.z))[0];if(!a)return w.say('Nobody is near.',1.4);sever(w,a,k,what);w.bleedLimb?.(a,partOfSite[k])}
void align;void sub;void X;void Z;void THIGH
// Two fingers fewer: the ring finger and the little one are left out of the hand.
const handless=new WeakMap()
export function withoutFingers(a,mesh,build){
 const l=['RA','LA'].filter(k=>gone(a,k)==='fingers');if(!l.length||!mesh?.i?.length)return mesh;const id=l.join();let q=handless.get(mesh);if(!q)handless.set(mesh,q={});if(q[id])return q[id]
 const rest=restPose(build),V=mesh.v,n=V.length/12,cut=new Uint8Array(n),p=v()
 for(const k of l){const b=k==='RA'?5:8,inv=rest.inverse[b],P=[];for(let i=0;i<n;i++){const c=V[i*12+10],main=c<32?c:(c/1024|0)>7?(c/32|0)%32:c%32;if(main!==b)continue;p.set(V[i*12],V[i*12+1],V[i*12+2]).applyMatrix4(inv);if(p.y>.098)P.push([i,p.x,p.z])}
  if(!P.length)continue;const span=j=>[min(...P.map(q=>q[j])),max(...P.map(q=>q[j]))],X0=span(1),Z0=span(2),j=X0[1]-X0[0]>Z0[1]-Z0[0]?1:2,[lo,hi]=j===1?X0:Z0;
  // The thumb is on the forward side, so the little finger is on the other.
  for(const q of P)if(q[j]<lo+(hi-lo)*.47)cut[q[0]]=1}
 const m=new Mesh(),I=[];for(let i=0;i<mesh.i.length;i+=3)if(!cut[mesh.i[i]]&&!cut[mesh.i[i+1]]&&!cut[mesh.i[i+2]])I.push(mesh.i[i],mesh.i[i+1],mesh.i[i+2]);m.v=V;m.i=mesh.i instanceof Uint32Array?new Uint32Array(I):new Uint16Array(I);m.fine=mesh.fine;m.hands=mesh.hands;return q[id]=m
}
