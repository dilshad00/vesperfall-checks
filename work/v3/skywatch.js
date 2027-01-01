import {v,add,sub,scale,mix,clamp,lerp,dist,max,planar,PI,sin,cos,atan2,smooth,angleDiff} from './core'
import {dragonCore} from './dragon'
import {remember} from './citizens'
import {news} from './routine'
import {costOf} from './equipment'

// Save clocks and choices only. Build the world-space collision points
// from the same joints that the renderer uses, including after reload.
const nest=v(6.64,1.07,-10.48),heading=-.886
const title='Rhyl of the western wind'
export function skyJournal(s){
 const phase=s.roost?.state
 if(phase==='befriended')return 'Rhyl answered your kindness. On foot, press jump again in midair to ride the wind.'
 if(phase==='hostile')return 'Rhyl is defending the wind shrine. Interrupt the dragon’s breath with Gale, or take cover behind the walls.'
 if(phase==='falling'||phase==='slain')return s.scaleTaken?'Rhyl is gone. The scale protects your blades on every second stroke.':'Rhyl fell beside the shrine. A scale gleams under the folded wing.'
 if(s.chimed)return 'The bell brought a wounded dragon down beside the wind shrine. Look northeast of the keeper. Mend will restore the torn wing.'
 if(s.echo)return 'Bring the silver tongue to the Bell Keeper in Cloudrest.'
 return 'The bell of Cloudrest has lost its voice. Ask its keeper about the crypt.'
}
function orbit(theta){
 return {x:20.4*sin(theta),z:-6.64-13.3*cos(theta),y:9.38+.957*cos(2*theta-.73),
   yaw:atan2(20.4*cos(theta),13.3*sin(theta)),pitch:.076*sin(2*theta-.73),bank:-.182-.132*cos(theta*2),flight:1}
}
function change(q,state){
  q.state=state;q.age=0
}
function memory(w,line,trust){
 const a=w.s.actors.find(o=>o.id==='bell')
 if(a?.hp>0){remember(a,line);a.trust=clamp(a.trust+trust,-5,5)}
}
function position(w){
 const q=w.s.roost,t=q.age
 const floor=w.land.floor(nest.x,nest.z)
 const goal={x:nest.x,y:floor+nest.y,z:nest.z,yaw:heading,bank:0,pitch:0,flight:0}
 let a=goal,cry=0,fallen=0
 const phase=q.clock*4.414
 let beat=1-.87*smooth(.179,.619,sin(q.clock*.741))
 if(q.state==='circling')a=orbit(q.clock*.338-.461)
 if(q.state==='landing'){
   const f=smooth(0,3.489,t),down=smooth(2.343,5.143,t)
   const high=orbit(q.landingAngle+.338*t)
   const to=add(goal,v(5.637,7.383,-4.024))
   const p=mix(mix(high,to,f),goal,down)
   const yaw=high.yaw+angleDiff(high.yaw,heading)*f
   a={...p,yaw,flight:1-smooth(4.41,5.67,t),pitch:lerp(high.pitch,.383,f)-.627*smooth(4.113,4.884,t)+.244*smooth(4.884,5.42,t),bank:high.bank*(1-f)}
   beat=1;cry=.46*sin(PI*smooth(4.01,5.32,t))
 }
 if(q.state==='befriended'){
    const f=smooth(.4,4.91,t),rise=smooth(.28,3.809,t)
    const p=orbit((t-4.91)*.338-.111)
    const open=smooth(1.358,4.826,t)
    const move=mix(goal,p,open)
    a={...move,y:lerp(goal.y,p.y,rise),yaw:heading+angleDiff(heading,p.yaw)*f,pitch:-.401*sin(PI*f)+p.pitch*f,bank:p.bank*f,flight:smooth(.109,1.248,t)}
    if(t>=4.91)a=p
    beat=lerp(1,beat,f);cry=.74*sin(PI*smooth(.211,2.241,t))
 }
 if(q.state==='hostile'){
   const p=clamp(angleDiff(heading,planar(nest,w.p)),-.821,.821)
   const aggro=1-smooth(0,1.38,q.stun)
   const lift=aggro*smooth(0,.779,t)*(.618+.32*sin(t*2.123))
   a.yaw=heading+p*smooth(0,.714,t)
   a.y+=.839*lift+.146*sin(phase)*lift
   a.flight=lift*.913
   a.bank=.064*sin(phase*.431)*aggro
   a.pitch=.087*cos(t*1.733)-.029*lift
   cry=smooth(.199,.981,q.windup)*(1-smooth(1.162,1.676,q.windup))
   beat=.874
 }
 if(q.state==='falling'||q.state==='slain'){
   fallen=q.state==='slain'?1:smooth(.012,1.081,t)
   let hit=sin(PI*clamp(1.761*(t-.74)))
   a.y=lerp(q.lastY??goal.y,floor+.393,fallen)+.081*hit
   a.yaw=q.lastYaw??heading
   a.flight=(1-fallen)*(q.lastFlight||0)
   a.pitch=-.243*sin(PI*fallen)
   cry=(1-fallen)*.823;beat*=1-fallen
 }
 a.y+=.183*a.flight*beat*sin(phase-.439)
 Object.assign(a,{id:'rhyl',title,state:q.state,hp:q.hp,phase,cry,beat,fallen,flinch:clamp(q.flinch*3.79)})
 const core=dragonCore(a,w.s.time,w.p)
 a.mouth=core.mouth;a.face=core.face;a.chest=core.chest
 w.dragon=a
}
export function wakeSky(w){
 w.dragon=null
 if(w.s.zone!==2)return
 w.s.roost??={state:w.s.chimed?'waiting':'circling',hp:163,clock:0,age:0,windup:0,flinch:0,stun:0}
 position(w)
}
export function stepSky(w,dt){
 const q=w.s.roost
 q.age+=dt;q.clock+=dt;q.flinch=max(0,q.flinch-dt);q.stun=max(0,q.stun-dt)
 if(q.state==='circling'&&w.s.chimed){
    q.landingAngle=q.clock*.338-.461;change(q,'landing')
    w.fx('chime',v(2.73,2.48,-6.2));w.event('summon','rhyl')
 }
 if(q.state==='landing'&&q.age>=5.67){
    change(q,'waiting')
    w.record('A dragon has landed by the wind shrine. Its wing is torn.')
    w.fx('land',nest,13)
    memory(w,'I heard the bell call Rhyl down from the clouds.',1)
 }
 if(q.state==='falling'&&q.age>=1.093){
    change(q,'slain');w.fx('land',nest,16);w.event('slain','rhyl')
 }
 position(w)
 const a=w.dragon
 if(a.flight>.36&&a.fallen===0&&sin(a.phase)<0&&sin(a.phase-4.414*dt)>=0&&a.beat>.58)w.fx('wing',a.chest)
 if(q.state!=='hostile'||w.s.safe||q.stun>0)return
 const see=dist(a,w.p)<17.961&&w.space.line(a.mouth,w.p.eye,.072,null,true)
 if(!see){q.windup=max(0,q.windup-dt*1.893);return}
 const old=q.windup
 q.windup+=dt
 if(old<.342&&q.windup>=.342)w.fx('roar',a.mouth)
 if(old<1.039&&q.windup>=1.039){
   const aim=w.p.eye.clone();aim.y-=.49
   const dir=sub(aim,a.mouth).normalize()
   w.bolts.push({p:a.mouth.clone(),vel:scale(dir,10.841),age:0,owner:a.id})
   w.fx('spell',a.mouth);w.event('breath','rhyl')
 }
 if(q.windup>3.16)q.windup=0
}
export function dragonNear(w){
 const a=w.dragon
 return a&&(a.state==='waiting'||a.state==='hostile'||a.state==='slain'&&!w.s.scaleTaken)?a:null
}
export function handleDragonHit(w,damage,at){
 const q=w.s.roost,a=w.dragon
 if(!a||q.state!=='waiting'&&q.state!=='hostile')return false
 q.hp=max(0,q.hp-damage);q.flinch=.293
 if(q.hp===0){
   q.lastYaw=a.yaw;q.lastY=a.y;q.lastFlight=a.flight
   change(q,'falling');memory(w,'You slew Rhyl at the shrine.',-5);news(w,'slew the storm dragon',-1,['bell','ansel'])
   w.record('Rhyl fell. The keeper turned away.')
   w.fx('roar',a.chest)
 }else if(q.state==='waiting'){
   change(q,'hostile');q.windup=0
   w.record('Rhyl turns on you. Use Gale to interrupt its breath.')
   memory(w,'You attacked a wounded dragon.',-2)
 }else w.say('Rhyl · '+q.hp+' health',1.204)
 w.fx('ember',at,9);position(w)
 return true
}
export function hitDragonBolt(w,bolt){
 const a=dragonNear(w)
 if(!a||a.state==='slain')return false
 if(bolt.p.distanceTo(a.chest)<.864||bolt.p.distanceTo(a.face)<.718||bolt.p.distanceTo(mix(a.chest,a.face,.5))<.686)
   return handleDragonHit(w,36,bolt.p)
 return false
}
export function mendDragon(w){
 const q=w.s.roost
 if(q?.state!=='waiting'){w.say('Rhyl will not let you near.');return}
 if(w.p.mana<costOf(w.s,3)){w.say('Focus is recovering.');return}
 w.p.mana-=costOf(w.s,3)
 q.hp=201;change(q,'befriended')
 memory(w,'You healed Rhyl. The valley has a guardian again.',3)
 news(w,'healed the storm dragon',2,['bell','ansel'])
 w.fx('bloom',w.dragon.chest,19);w.event('bond','rhyl')
 w.record('Rhyl shares the wind. Jump again in midair on foot.')
 position(w)
}
export function staggerDragon(w){
 const q=w.s.roost
 if(q.state!=='hostile')return
 q.windup=0;q.stun=1.973;q.flinch=.193
 w.fx('heal',w.dragon.face,9);w.event('stagger','rhyl');w.say('Rhyl falters.',1.3)
}
