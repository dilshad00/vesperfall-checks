import {v,X,UP,Z,add,sub,mix,scale,clamp,max,min,abs,dist,PI,cos,sin,atan2,hypot,lerp,at,align,mul,Quaternion,point,nearestXZ,closest,posArray,rng} from './core'
import {logTransform,logMesh} from './props'
import {treeCrown,limbMesh} from './wilds'
import {carve,landing,notchMesh,giveLimbs,limbPlace,taper,piece,pieceMatrix} from './woodcraft'
import {spawn} from './things'
import {upTo,way,shoulderAt,chestAt,sides,GRIPPED,CHEST} from './carry'
import {waterNow} from './flood'
import {guide} from './works'
import {shed} from './haul'

const g=9.81,zero=v()
const cross=(a,b)=>v().crossVectors(a,b)
let nextBody=1
export function ends(b){
 let q=scale(b.axis,b.len*.5)
 return [sub(b.c,q),add(b.c,q)]
}
export function closestPart(b,p){
 let d=sub(p,b.c).dot(b.axis)
 return b.c.clone().addScaledVector(b.axis,clamp(d,-b.len*.5,b.len*.5))
}
export function nearXZ(b,p){
 let [a,z]=ends(b)
 return nearestXZ(a,z,p)
}
function make(c,axis,len,rad,owner='unclaimed',tree=null){
 const mass=PI*rad*rad*len*470
 return {id:nextBody++,c,axis:axis.clone().normalize(),len,rad,owner,tree,mass,inv:1/mass,
   // Solid-cylinder moment about its longitudinal and transverse axes.
   invI:12/(mass*(len*len+3*rad*rad)),spinI:2/(mass*rad*rad),
   vel:v(),omega:v(),age:0,still:0,sleep:false,hinge:null,spin:0,impacts:new Set(),grace:0,on:[],floor:false}
}
export function weigh(b){const R=b.R||b.rad;b.mass=PI*R*R*b.len*470*(b.part||1);b.inv=1/b.mass;b.invI=12/(b.mass*(b.len*b.len+3*b.rad*b.rad));b.spinI=2/(b.mass*b.rad*b.rad);return b}
function awake(b){b.sleep=false;b.still=0}
function rotInv(b,u){return scale(u,b.invI).addScaledVector(b.axis,u.dot(b.axis)*(b.spinI-b.invI))}
function speed(b,offset){return add(b.vel,cross(b.omega,offset))}
function impulse(b,offset,j){
 b.vel.addScaledVector(j,b.inv)
 b.omega.add(rotInv(b,cross(offset,j)))
}
function kAt(b,offset,n){let u=cross(offset,n);return b.inv+u.dot(rotInv(b,u))}
function contactRow(b,p,n,depth,rough){
 const arm=sub(p,b.c).addScaledVector(n,-b.rad),torque=cross(arm,n)
 const turn=rotInv(b,torque),vn=b.vel.dot(n)+torque.dot(b.omega)
 return {arm,n,depth,rough,torque,turn,vn,rebound:vn< -1.25?-vn*.139:0,
   mass:1/(b.inv+turn.dot(torque)),load:0}
}
// Compute all the impulses against one unchanged pose. Moving the centre after
// each probe makes even a level log kick off one end and slide down a table.
function solveContacts(b,rows){
 if(!rows.length)return 0
 let correction=v(),rotate=v(),force=0
 // Split penetration correction from physical velocity. Moving the centre
 // alone leaves the low end buried when an off-centre load lands on a log.
 for(let q of rows){q.shift=0;force=max(force,-q.vn)}
 for(let pass=0;pass<(rows.length>1?6:1);pass++){
   let change=0
   for(let j=0;j<rows.length;j++){
     const q=rows[pass%2?rows.length-1-j:j]
     const depth=max(0,q.depth-.0008)-correction.dot(q.n)-rotate.dot(q.torque)
     const delta=max(-q.shift,depth*q.mass)
     q.shift+=delta
     correction.addScaledVector(q.n,delta*b.inv)
     rotate.addScaledVector(q.turn,delta)
     change=max(change,abs(delta))
   }
   if(change*b.inv<.00001)break
 }
 for(let pass=0;pass<(rows.length>1?8:1);pass++){
   let change=0
   for(let j=0;j<rows.length;j++){
    const q=rows[pass%2?rows.length-1-j:j]
    const speed=b.vel.dot(q.n)+b.omega.dot(q.torque)
    const dj=max(-q.load,(q.rebound-speed)*q.mass)
    q.load+=dj
    change=max(change,abs(dj))
    b.vel.addScaledVector(q.n,dj*b.inv)
    b.omega.addScaledVector(q.turn,dj)
   }
   if(change*b.inv<.00008)break
 }
 for(let q of rows)if(q.load>.00001){
   const t=speed(b,q.arm)
   t.addScaledVector(q.n,-t.dot(q.n))
   const travel=t.length()
   if(travel>.0001){
     t.multiplyScalar(1/travel)
     impulse(b,q.arm,scale(t,-min(q.rough*q.load,travel/kAt(b,q.arm,t))))
   }
 }
 b.c.addScaledVector(correction.clampLength(0,.12),.84)
 b.axis.addScaledVector(cross(rotate.clampLength(0,.142),b.axis),.84).normalize()
 return force
}
// Use the same rounded ends for log-to-log and scenery contacts. In
// particular two freshly split pieces should not sit a diameter apart.
function pairPoints(a,b){
 const d=sub(a.c,b.c),c=a.axis.dot(b.axis),u=d.dot(a.axis),w=d.dot(b.axis)
 const A=max(.01,a.len*.5-a.rad*.74),B=max(.01,b.len*.5-b.rad*.74)
 const sample=(ta,tb)=>[a.c.clone().addScaledVector(a.axis,ta),b.c.clone().addScaledVector(b.axis,tb)]
 let ta=clamp((c*w-u)/max(1e-7,1-c*c),-A,A)
 let tb=clamp(w+c*ta,-B,B)
 ta=clamp(c*tb-u,-A,A)
 if(abs(c)>.997){
   // At near parallel contact there is no unique closest point. Resolve
   // both ends of the overlap so a stack does not swing about a single tip.
   const lo=max(-A,-u-abs(c)*B),hi=min(A,-u+abs(c)*B)
   if(hi-lo>.19){
    const pair=x=>sample(x,clamp(w+c*x,-B,B))
    const out=[pair(lo),pair(hi)]
    if(abs(c)<.99998&&ta>lo+.035&&ta<hi-.035)out.push(sample(ta,tb))
    return out
   }
 }
 return [sample(ta,tb)]
}
function contactPair(a,b){
 if(a.hinge||b.hinge||a.sleep&&b.sleep||a.c.distanceToSquared(b.c)>((a.len+b.len)*.5+a.rad+b.rad)**2)return
 const rows=[],correction=v(),tiltA=v(),tiltB=v()
 for(const [p,q] of pairPoints(a,b)){
   const n=sub(p,q),d=n.length(),depth=a.rad+b.rad-d
   if(depth<=0)continue
   if(d<.00001)n.copy(UP);else n.multiplyScalar(1/d)
   const ra=sub(p,a.c).addScaledVector(n,-a.rad),rb=sub(q,b.c).addScaledVector(n,b.rad)
   const normal=sub(speed(a,ra),speed(b,rb)).dot(n)
   if(normal<-(abs(n.y)>.73?.919:.43)||depth>.048){if(a.sleep)awake(a);if(b.sleep)awake(b)}
   rows.push({n,ra,rb,load:0,shift:0,pen:max(0,depth-.0012),target:normal<-.96?-normal*.078:0})
 }
 if(!rows.length)return
 a.touched=b.touched=true
 const wa=a.sleep?0:a.inv,wb=b.sleep?0:b.inv,den=wa+wb
 if(den===0)return
 const effective=(q,axis)=>(wa?kAt(a,q.ra,axis):0)+(wb?kAt(b,q.rb,axis):0)
 const push=(q,imp)=>{if(wa)impulse(a,q.ra,imp);if(wb)impulse(b,q.rb,imp.negate())}
 for(const q of rows){
   q.mass=1/effective(q,q.n)
   q.armA=cross(q.ra,q.n);q.armB=cross(q.rb,q.n)
   if(wa)q.turnA=rotInv(a,q.armA)
   if(wb)q.turnB=rotInv(b,q.armB)
   if(q.n.y>.5&&wa&&b.sleep&&!a.on.includes(b.id))a.on.push(b.id)
   if(q.n.y<-.5&&wb&&a.sleep&&!b.on.includes(a.id))b.on.push(a.id)
 }
 for(let pass=0;pass<(rows.length>1?7:1);pass++){
   let delta=0
   for(const q of rows){
     const da=q.pen-correction.dot(q.n)-q.armA.dot(tiltA)+q.armB.dot(tiltB)
     const shift=max(-q.shift,da*q.mass)
     q.shift+=shift
     correction.addScaledVector(q.n,shift*den)
     if(wa)tiltA.addScaledVector(q.turnA,shift)
     if(wb)tiltB.addScaledVector(q.turnB,-shift)
     delta=max(delta,abs(shift))
     const vn=sub(speed(a,q.ra),speed(b,q.rb)).dot(q.n)
     const change=max(-q.load,(q.target-vn)*q.mass)
     q.load+=change;delta=max(delta,abs(change))
     push(q,scale(q.n,change))
   }
   if(delta*den<.0001)break
 }
 for(const q of rows)if(q.load>.00001){
   const t=sub(speed(a,q.ra),speed(b,q.rb))
   t.addScaledVector(q.n,-t.dot(q.n))
   const len=t.length()
   if(len>.0001){t.multiplyScalar(1/len);push(q,scale(t,-min(q.load*.52,len/effective(q,t))))}
 }
 correction.clampLength(0,.134)
 if(wa)a.axis.addScaledVector(cross(tiltA.clampLength(0,.13),a.axis),.83).normalize()
 if(wb)b.axis.addScaledVector(cross(tiltB.clampLength(0,.13),b.axis),.83).normalize()
 a.c.addScaledVector(correction,.83*wa/den);b.c.addScaledVector(correction,-.83*wb/den)
}
// What a log keeps besides its place: shape, boughs, and how far it is cut.
const extras=['part','R','r0','r1','limbs','kind','mark','butt']
export class Timber{
 constructor(world,initial=[]){
  this.w=world;this.bodies=[];this.held=null;this.accum=0;this.tick=0
  for(let o of initial){
   let b=make(v(...o.c),v(...o.axis),o.len,o.rad,o.owner,o.tree)
   b.id=o.id;nextBody=max(nextBody,o.id+1)
   b.sleep=o.sleep;b.on=o.on||[];b.age=o.age;b.still=o.still||0;b.grace=o.grace||0
   b.impacts=new Set(o.impacts||[]);for(const k of extras)if(o[k]!=null)b[k]=o[k];if(b.part)weigh(b)
   if(o.held&&!world.p.away&&!world.p.mount){this.held=b;this.lift={born:-9,from:b.c.clone(),axis:b.axis.clone(),down:null};awake(b)}
   b.vel.set(...o.vel);b.omega.set(...o.omega);b.spin=o.spin||0
   if(o.hinge)b.hinge={...o.hinge,pivot:point(o.hinge.pivot),heading:point(o.hinge.heading)}
   this.bodies.push(b)
  }
 }
 export(){return this.bodies.map(b=>({id:b.id,c:posArray(b.c),axis:b.axis.toArray(),vel:posArray(b.vel),omega:posArray(b.omega),len:b.len,rad:b.rad,spin:b.spin,owner:b.owner,tree:b.tree,age:b.age,sleep:b.sleep,on:b.on,hinge:b.hinge,held:b===this.held,still:b.still,grace:b.grace,impacts:[...b.impacts],...Object.fromEntries(extras.filter(k=>b[k]!=null).map(k=>[k,b[k]]))}))}
 remove(b){this.bodies=this.bodies.filter(w=>w!==b);if(this.held===b)this.held=null}
 spawnLoad(c,load,owner){
   let b=make(point(c),load.axis?point(load.axis):X,load.len,load.rad,owner)
   this.bodies.push(b);return b
 }
 get(id){return this.bodies.find(b=>b.id===id)}
 support(a,r,floor){
   for(let b of this.bodies){
     if(b===this.held||b.hinge||b.tree||abs(b.axis.y)>.56||b.vel.y>1.34||dist(b.c,a)>b.len*.5+r+.23)continue
     const q=nearXZ(b,a)
     const gap=max(0,dist(q,a)-r*.72)
     if(gap>=b.rad)continue
     const top=q.y+Math.sqrt(b.rad*b.rad-gap*gap)
     if(top>floor&&a.y>=top-.114)floor=top
   }
   return floor
 }
 chop(o,who,power=1){
  if(!o||o.felled)return false
  let w=this.w,id=o.id,d=dist(o,who)||1
  let cut=o.cut??={hits:0,x:0,z:0,yaw:0},needed=Math.ceil(3*o.size+1)
  const angle=landing(o,who,who===w.p?w.p.eye:null,w.forward);carve(cut,angle,.6*power/needed)
  cut.hits+=power;cut.x+=(o.x-who.x)*power/d;cut.z+=(o.z-who.z)*power/d;cut.yaw=atan2(-cut.x,-cut.z)
  w.s.cuts[id]=cut
  let impact=add(o.p,v((who.x-o.x)*o.rad/d,.663*o.size,(who.z-o.z)*o.rad/d))
  w.fx('chop',impact,12)
  if(cut.hits<needed-.01){
    if(cut.hits>needed*.72&&power<1.5)w.fx('creak',impact,0)
    return false
  }
  let heading=v(cut.x,0,cut.z)
  if(heading.length()<.36)heading.set((o.x-who.x)/d,0,(o.z-who.z)/d)
  return this.fall(o,who,heading,impact)
 }
 fall(o,who,heading,impact){
  if(!o||o.felled)return false
  const w=this.w,id=o.id
  if(heading.length()<.01)heading.set(0,0,1)
  heading.normalize()
  let pivot=add(o.p,v(0,.65*o.size,0)),len=7.72*o.size,axis=add(UP,scale(heading,.04)).normalize()
  const notch=o.cut?.d?{d:o.cut.d,hits:o.cut.hits}:null
  let b=make(pivot.clone().addScaledVector(axis,len*.5),axis,len,.17*o.size,who===w.p?'player':who.role,{id,kind:o.kind,seed:o.seed,size:o.size,rotation:o.rotation});if(notch)b.butt=notch
  b.hinge={heading,pivot,angle:.04,rate:.16}
  this.bodies.push(b);o.felled=true;o.cut=null;w.s.stumps[id]=notch||true;delete w.s.cuts[id]
  w.fx('crack',impact,8);w.event('timber',o.id)
  if(who===w.p)w.say('Stand clear of the fall.',2)
  return true
 }
 split(b,by){
  if(!b||b.tree||b.len<2.34||!this.get(b.id))return []
  if(b.limbs)for(const l of b.limbs)this.w.leaves?.(limbPlace(b,l).mid,b.kind,5)
  let n=Math.ceil(b.len/2.01),L=b.len/n,pieces=[]
  const [a]=ends(b)
  for(let i=0;i<n;i++){
    let p=a.clone().addScaledVector(b.axis,(i+.5)*L)
    let piece=make(p,b.axis,L-.027,b.rad*(.75-.227*i/(n-1)),by===this.w.p?'player':by.role)
    piece.vel.copy(speed(b,sub(piece.c,b.c)))
    piece.vel.y+=.17
    piece.omega.copy(b.omega)
    piece.vel.addScaledVector(b.axis,(i-(n-1)*.5)*.186)
    pieces.push(piece)
  }
  this.bodies.push(...pieces);this.remove(b)
  this.w.event('split',b.id);this.w.fx('split',b.c,17)
  return pieces
 }
 // Across the grain: one log becomes two, each with its own boughs.
 sever(b,u,by){
  const L=b.len,q=clamp((u+L/2)/L,.05,.95),r=x=>b.r0?lerp(b.r0,b.r1,x):b.rad,out=[]
  for(const [x0,x1] of [[0,q],[q,1]]){
   const len=(x1-x0)*L-.014,p=make(b.c.clone().addScaledVector(b.axis,((x0+x1)/2-.5)*L),b.axis,len,b.rad,by===this.w.p?'player':by.role)
   if(b.part){p.part=b.part;p.R=b.R}else if(b.r0){p.r0=r(x0);p.r1=r(x1);p.rad=len>2.34?(p.r0+p.r1)*.44:(p.r0+p.r1)*.47}
   if(x0===0&&b.butt)p.butt=b.butt;p.kind=b.kind
   const l=(b.limbs||[]).filter(o=>o[0]>=x0&&o[0]<x1).map(o=>[(o[0]-x0)/(x1-x0),...o.slice(1)]);if(l.length)p.limbs=l
   weigh(p);p.vel.copy(b.vel).addScaledVector(b.axis,x0?.34:-.34);p.vel.y+=.3;p.spin=b.spin;out.push(p)
  }
  this.bodies.push(...out);this.remove(b);return out
 }
 // Along the grain: halves, quarters, and at last sticks.
 rive(b,by){
  const part=(b.part||1)/2,R=b.R||b.rad,side=cross(b.axis,UP).normalize(),out=[]
  if(part<.2){for(let i=0;i<4;i++){const o=spawn(this.w,'stick',b.c.clone().addScaledVector(side,(i-1.5)*.07).add(v(0,.05+.05*(i%2),0)),new Quaternion().setFromRotationMatrix(align(v(),b.axis,Z,0)));Object.assign(o,{sleep:false,moved:true,vx:side.x*(i-1.5)*.6,vy:.8,vz:side.z*(i-1.5)*.6,wy:(i-1.5)*.8})}this.remove(b);return out}
  for(const s of [-1,1]){const p=make(b.c.clone().addScaledVector(side,s*R*.52),b.axis,b.len,R*(part===.5?.62:.5),by===this.w.p?'player':by.role);Object.assign(p,{part,R});weigh(p);p.vel.copy(b.vel).addScaledVector(side,s*1.15);p.vel.y+=.75;p.omega.addScaledVector(UP,s*.5);out.push(p)}
  this.bodies.push(...out);this.remove(b);return out
 }
 shove(b,p,dir,force){
   if(b===this.held||b.tree||b.hinge)return
   awake(b)
   b.grace=.137;b.impacts.clear();b.owner='player'
   // Cap the launch speed of narrow sticks. A hit at the end can spin
   // a long trunk in place while a centred gust rolls it straight ahead.
   const power=min(b.mass*8.1,317)*force
   const arm=sub(p,b.c).multiplyScalar(.664)
   arm.y+=b.rad*.381
   const j=scale(dir,power)
   j.y=.43*power
   impulse(b,arm,j)
   b.omega.clampLength(0,11)
 }
 hold(b){
  if(!b||b.tree||b.len>=2.34)return
  if(this.w.p.view===2){this.w.p.view=1;this.w.p.stroll=false}
  this.held=b;this.lift={born:this.w.s.time,from:b.c.clone(),axis:b.axis.clone(),down:null};awake(b);b.owner='player';b.grace=.75;this.w.event('lift',b.id)
 }
 // Put it down with both hands, or drop it when asked twice.
 lay(){const l=this.lift;if(!this.held)return;if(!l||l.down!=null||upTo(this.w,l)<.9)return this.release(false);l.down=this.w.s.time;const {F,R,P}=sides(this.w.p);l.from=P.addScaledVector(F,.8);l.from.y=this.w.land.floor(l.from.x,l.from.z)+this.held.rad;l.axis=R.clone()}
 release(toss){
   let b=this.held;if(!b)return
   let a=this.w.p;this.held=null;b.grace=.43;b.impacts.clear();awake(b);b.vel.multiplyScalar(.28)
   if(toss){
    let speed=clamp(320/b.mass,2.56,7.2)
    b.vel.addScaledVector(v(sin(a.yaw),clamp(.29-a.pitch,-.52,.89),cos(a.yaw)),speed)
    b.omega.set(-cos(a.yaw)*1.75,.32,sin(a.yaw)*1.75)
    this.w.fx('throw',b.c,0)
   }
   shed(this.w,b,toss)
 }
 grip(b,dt){
  if(this.w.setting){guide(this.w,b);awake(b);return}
  const p=this.w.p,l=this.lift??={born:-9,from:b.c.clone(),axis:b.axis.clone(),down:null},u=upTo(this.w,l),{F,R}=sides(p)
  if(l.down!=null&&u<=.02){this.release(false);return}
  const target=way(u,l.from,chestAt(p,b.rad),shoulderAt(p,b.rad)),delta=sub(target,b.c);if(delta.length()>3.92){this.release(false);return}
  b.vel.addScaledVector(delta,230*dt);b.vel.multiplyScalar(Math.exp(-20*dt));b.vel.clampLength(0,8)
  // It lies as it lay, then across the arms, then along the shoulder with its nose up.
  const near=(a,q)=>a.dot(q)<0?a.clone().negate():a.clone(),first=near(l.axis,R),along=F.clone().addScaledVector(UP,.12).addScaledVector(R,.05).normalize(),arms=near(R,along)
  const goal=u<GRIPPED?first:u<CHEST?mix(first,near(arms,first),(u-GRIPPED)/(CHEST-GRIPPED)).normalize():mix(near(arms,first),near(along,near(arms,first)),clamp((u-CHEST)/(1-CHEST))).normalize()
  if(b.axis.dot(goal)<0)goal.negate()
  b.omega.addScaledVector(cross(b.axis,goal),130*dt);b.omega.multiplyScalar(Math.exp(-13*dt))
  awake(b)
 }

 hinge(b,dt){
  let h=b.hinge
  // Uniform trunk rotates about its base. The hinge tears as the crown passes mid-fall.
  h.rate+=(1.5*g/b.len)*sin(h.angle)*dt
  h.angle+=h.rate*dt
  b.axis.copy(UP).multiplyScalar(cos(h.angle)).addScaledVector(h.heading,sin(h.angle))
  b.omega.copy(cross(UP,h.heading)).multiplyScalar(h.rate)
  b.c.copy(h.pivot).addScaledVector(b.axis,b.len*.5)
  b.vel.copy(cross(b.omega,sub(b.c,h.pivot)))
  let end=b.c.clone().addScaledVector(b.axis,b.len*.5)
  if(h.angle>1.055||end.y<this.w.land.ground(end.x,end.z)+.72)b.hinge=null
  // A neighbouring trunk can deflect the crown before the hinge releases.
  if(h.angle>.19)for(let j=1;j<=5;j++){
    let p=h.pivot.clone().addScaledVector(b.axis,b.len*j/5)
    let near=this.w.space.around(p.x,p.z,.35)
    for(let o of near){
      if(o.id===b.tree.id)continue
      let hit=this.w.space.contactSphere(p,.31,o)
      if(!hit)continue
      let normal=hit.n
      let offset=sub(p,b.c)
      let u=speed(b,offset).dot(normal)
      if(u<-.12){
       b.hinge=null
       impulse(b,offset,scale(normal,-1.1*u/kAt(b,offset,normal)))
       this.w.fx('crack',p,10);return
      }
    }
  }
 }
 contacts(b){
   const w=this.w,L=b.len*.5-b.rad*.74,N=max(3,Math.ceil(b.len/.55)),axis=b.axis
   let floorHits=0,rows=[],p=v()
   for(let j=0;j<=N;j++){
    let k=this.tick%2?N-j:j
    p.copy(b.c).addScaledVector(axis,L*(2*k/N-1))
    let h=w.land.floor(p.x,p.z),diff=h+b.rad-p.y
    if(diff>-.025){
      let n=w.land.slope(p.x,p.z)
      if(!w.s.zone&&abs(p.x)<2.06&&abs(p.z+24.25)<5.2)n.copy(UP)
      let pen=b.rad-(p.y-h)*n.y
      if(pen>.00015){
       rows.push(contactRow(b,p,n,pen,.68));floorHits++
      }
    }
    const pool=w.s.zone?null:waterNow(p.x,p.z)
    if(pool&&p.y<pool.y+.02){
      b.vel.y+=clamp(pool.y+.05-p.y,0,1.2)*.42/N;b.vel.x+=(pool.fx-b.vel.x)*.02/N;b.vel.z+=(pool.fz-b.vel.z)*.02/N
      b.vel.y*=1-.06/N;b.omega.multiplyScalar(1-.03/N)
    }
    for(let a of w.space.around(p.x,p.z,b.rad)){
     let hit=w.space.contactSphere(p,b.rad,a)
     if(!hit)continue
     let n=hit.n
     if(n.y>.63)floorHits++
     rows.push(contactRow(b,p,n,hit.d,.51))
    }
   }
   return {floorHits,force:solveContacts(b,rows)}
 }
 actorImpact(b,actor){
   if(b.impacts.has(actor.id)||b===this.held||actor===this.w.p&&b.grace>0||b.age<.25||dist(b.c,actor)>b.len*.5+1)return
   let p=nearXZ(b,actor),y=p.y-actor.y
   if(y<.16||y>1.945||dist(p,actor)>b.rad+.32)return
   const offset=sub(p,b.c),impact=speed(b,offset)
   // Use only the approaching component. A log grazed along its axis transfers
   // less energy than a broadside hit. Rotation reduces the mass felt at a tip.
   const normal=v(actor.x-p.x,clamp(y,.36,1.56)-y,actor.z-p.z)
   if(normal.lengthSq()<.00001)normal.copy(impact)
   normal.normalize()
   const rate=impact.dot(normal)
   if(rate<=2.43)return
   const energy=.5*rate*rate/kAt(b,offset,normal)
   if(energy<28)return
   b.impacts.add(actor.id)
   this.w.damage(actor,clamp(Math.round(Math.sqrt(energy)*1.13),6,110),'timber',b.owner==='player',p,impact)
   b.vel.multiplyScalar(.82);b.omega.multiplyScalar(.84)
 }
 advance(b,dt){
    b.age+=dt;b.grace-=dt
    if(b.hinge)this.hinge(b,dt)
    else{
     if(this.held===b)this.grip(b,dt)
     b.vel.y-=g*dt;b.vel.clampLength(0,26);b.omega.clampLength(0,14)
     b.c.addScaledVector(b.vel,dt)
     b.axis.addScaledVector(cross(b.omega,b.axis),dt).normalize()
     if(b.limbs||b.part)b.omega.addScaledVector(b.axis,-b.omega.dot(b.axis));else b.spin+=dt*b.omega.dot(b.axis)
     b.omega.multiplyScalar(.995**(dt*60))
     let {floorHits,force}=this.contacts(b)
     if(b.tree&&((floorHits&&b.axis.y<.69)||b.age>8)){
       let [a,z]=ends(b);this.w.fx('land',z,31);giveLimbs(b,b.tree);const S=b.tree.size;b.r0=.215*S;b.r1=.075*S;b.rad=.15*S;weigh(b);for(const l of b.limbs)this.w.leaves?.(limbPlace(b,l).mid,b.kind,4)
       b.tree=null;b.omega.multiplyScalar(.67);b.vel.multiplyScalar(.76)
     }else if(force>1.65&&b.age-(b.lastNoise||0)>.32){b.lastNoise=b.age;this.w.fx('thump',b.c,3)}
     b.floor=!!floorHits
     if(floorHits){
       b.vel.multiplyScalar(.956**(dt*60));b.omega.multiplyScalar(.912**(dt*60))
     }
    }
    if(b.vel.lengthSq()+b.omega.lengthSq()*(b.len*b.len*.25)>5.7){
     if(!this.w.p.away)this.actorImpact(b,this.w.p)
     for(let a of this.w.folk)if(a.hp>0)this.actorImpact(b,a)
    }
 }
 step(dt){
   this.tick++
   let list=this.bodies
   if(!list.length)return
   // A body is allowed to sleep on other sleeping bodies. When a support is
   // lifted, chopped, pushed or removed, release its dependents under gravity.
   let bases
   for(let b of list){
    if(b.sleep&&b.on.length){
      bases??=new Map(list.map(o=>[o.id,o]))
      if(b.on.some(id=>!bases.get(id)?.sleep))awake(b)
    }
    if(b.sleep||dist(this.w.p,b.c)>78&&hypot(b.c.x,b.c.z)>36)continue
    b.on.length=0;b.floor=false;b.touched=false;b.activeTick=this.tick
    // Refine only fast travel. The tip of a falling tree can travel several
    // times as far as its centre and skip straight through a fence in 1/60 s.
    const speedBound=b.vel.length()+b.omega.length()*b.len*.5
    const slices=clamp(Math.ceil(speedBound*dt/max(.095,b.rad*.91)),1,6)
    for(let i=0;i<slices&&!b.sleep;i++)this.advance(b,dt/slices)
   }
   // Large piles of sleeping logs stay linear in cost until a moving body touches them.
   for(let i=0;i<list.length;i++){
     if(list[i].sleep)continue
     for(let j=0;j<list.length;j++)if(j>i||j<i&&list[j].sleep)contactPair(list[i],list[j])
   }
   for(let b of list)if(!b.sleep&&b.activeTick===this.tick){
     if(b.floor&&b.touched)this.contacts(b)
     if(!b.floor&&b.on.length){
       b.vel.multiplyScalar(.957**(dt*60));b.omega.multiplyScalar(.922**(dt*60))
     }
     if((b.floor||b.on.length)&&b.vel.lengthSq()<.055&&b.omega.lengthSq()<.069&&this.held!==b&&!b.tree)b.still+=dt
     else b.still=0
     if(b.still>.52){b.sleep=true;b.vel.set(0,0,0);b.omega.set(0,0,0)}
   }
 }
 draw(r){
  for(let b of this.bodies){
    if(!r.visible(b.c,b.len*.68+1)&&!r.visible(b.c,b.len*.68+1,r.shadowView.planes))continue
    let [a,z]=ends(b)
    if(b.tree){
     let tree=b.tree,m=align(a,z,Z,0),base=mul(m,at(v(0,-.65*tree.size,0),tree.rotation,0,0,tree.size))
     r.draw(treeCrown(tree.kind,tree.seed,dist(r.cam.position,b.c)<14?0:1),base,b.c,b.len)
     if(b.butt)r.draw(notchMesh(b.butt,'butt',tree.kind===4),mul(m,at(v(0,-.65*tree.size,0),0,0,0,tree.size)),a,1.4)
    }else if(b.part)r.draw(piece(b.part),pieceMatrix(b),b.c,b.len*.6)
    else if(b.r0){
     const k=Math.round(b.r1/b.r0*20)/20,m=logTransform(a,z,b.r0);r.draw(taper(k),mul(m,at(v(),b.spin)),b.c,b.len*.6)
     if(b.butt){const s=b.r0/.262;r.draw(notchMesh(b.butt,'butt',b.kind===4),mul(align(a,z,Z,0),at(v(0,-.66*s,0),b.spin,0,0,s)),a,.6)}
     if(b.limbs&&dist(r.cam.position,b.c)<46)for(const l of b.limbs){const q=limbPlace(b,l);r.draw(limbMesh(b.kind,l[3]%4),align(q.root,add(q.root,q.dir),Z,0).scale(v(q.len/1.5,q.len/1.5,q.len/1.5)),q.mid,q.len)}
    }else r.draw(logMesh(),mul(logTransform(a,z,b.rad),at(v(),b.spin)),b.c,b.len*.6)
  }
 }
}
