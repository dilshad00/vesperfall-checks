import {v,add,sub,scale,sin,cos,abs,min,max,hypot,clamp,lerp,smooth,dist,PI,TAU,floor} from './core'
import {costOf,strength,learned,BLAST,STORM,CURSE,BOW,MATTER,LASSO,SUN} from './equipment'
import {holdMatter,dropMatter} from './matter'
import {explode,cloud,burstAt} from './blast'
import {ignite,kindle,kindleTree} from './flames'
import {hurtBeast} from './fauna'
import {hostile} from './citizens'
import {isChild} from './kin'
import {torch,foreseeWalls} from './destroy'
import {schoolBolt} from './lessons'
import {handleDragonHit} from './skywatch'
import {shake,tremble} from './combat'
import {aimFor} from './above'
import {altarLight} from './altar'
import {strikeWorks} from './breaking'
import {heartOf,aimedAt} from './impact'
import {throwSun,trailSun,sunfall,sunLight,FULL as SUNFULL} from './sunfall'
// Spells that live as long as the button is held. Ember pours out as a stream
// of fire and Storm as a rope of lightning; a short tap still gives the single
// bolt. Blast gathers a ball of fire: let go at once for a quick throw, hold it
// and it grows. The green curse is one flash, and what it touches dies.
const EMBER=2,held=new Set([EMBER,STORM,BLAST,BOW,MATTER,LASSO,SUN])
export const heldSpell=w=>held.has(w.p.tool)&&learned(w.s,w.p.tool)&&!w.timber.held&&!w.hold
export const rand=Math.random
const TAP=.2,FULL=1.65,R=Math.random,span=(a,b)=>a+(b-a)*R()
const leftOf=p=>v(cos(p.yaw),0,-sin(p.yaw))
// The palm that casts. Seen from outside it is where the body holds it.
export function palmOf(w,out=.5){
 const p=w.p;if((p.view||p.broom&&p.broom.eyes<.5)&&w.castHand)return w.castHand.clone()
 if(!p.view&&w.eyePalm&&w.s.time-w.eyePalm.at<.12&&out<1)return w.eyePalm.p.clone()
 return p.eye.clone().addScaledVector(w.forward,out).addScaledVector(leftOf(p),.27).add(v(0,-.235,0))
}
export const ballPlace=w=>{const p=w.p,q=palmOf(w,1.15),c=w.cast?.charge||0;return (p.view||p.broom)?q.add(v(0,.16+.14*c,0)).addScaledVector(w.forward,.12):q.add(v(0,.13+.1*c,0))}
export function stepCast(w,dt,input={}){
 const p=w.p,t=w.s.time,pressed=w.pressed,c=w.cast;w.pressed=false
 if(p.tool===BOW||p.tool===LASSO){w.cast=null;return}
 const able=heldSpell(w)&&!p.climb&&!p.dodge&&!p.slide&&!p.swim&&p.hp>0
 if(!c){
  if(!pressed||!able||p.swing)return
  if(p.mana<costOf(w.s,p.tool)*.6){w.say('Focus is recovering.');return}
  aimFor(w)
  w.cast={tool:p.tool,born:t,charge:0,on:false,next:0,wait:{}};p.stroll=false;if(p.view===2)p.view=1;if(p.tool===BLAST||p.tool===SUN)w.fx('charge',p.eye,0);return
 }
 if(!able||c.tool!==p.tool){if(c.tool===MATTER&&c.on)dropMatter(w,c);w.cast=null;return}
 const age=t-c.born,going=!!input.cast
 // Whoever aims lets the houses over there be prepared, see destroy.js.
 if((c.tool===SUN||c.tool===BLAST)&&w.number%8===0)foreseeWalls(w,p.eye,w.forward.clone().multiplyScalar(22),0,c.tool===SUN?3:1.1)
 if(c.tool===SUN){
  if(going){const more=clamp((age-.15)/SUNFULL);if(more>c.charge)c.charge=more;if(c.charge>=1&&!c.full){c.full=t;w.fx('ready',p.eye,0);w.hook.vibrate?.(50);w.event('charged',SUN)}tremble(w,.004+.016*c.charge);if(t>c.next){c.next=t+.42;w.fx('flame',p.eye,0)}return}
  throwSun(w,c.charge);w.cast=null;return
 }
 if(c.tool===BLAST){
  if(going){
   const more=clamp((age-.18)/FULL);if(more>c.charge&&p.mana>costOf(w.s,BLAST)*.75){p.mana=max(0,p.mana-(more-c.charge)*26-7.3*dt);c.charge=more}
   if(c.charge>=1&&!c.full){c.full=t;w.fx('ready',p.eye,0);w.hook.vibrate?.(35);w.event('charged',BLAST)}
   if(c.charge>.35)tremble(w,.014*c.charge)
   if(t>c.next){c.next=t+.42;w.fx('flame',p.eye,0)}
   return
  }
  aimFor(w);throwBall(w,c.charge);w.cast=null;return
 }
 if(!going){if(!c.on)w.hit();else if(c.tool===MATTER)dropMatter(w,c);w.cast=null;return}
 if(age<TAP)return
 if(!c.on){c.on=true;w.event('stream',c.tool)}
 if(c.tool===MATTER){holdMatter(w,c,dt*1);if(p.mana<=0&&(c.form?.id==='air'||c.form?.id==='nature')){p.mana=0;dropMatter(w,c);w.cast=null;w.say('Your focus is spent.',1.2)}return}
 p.mana-=dt*(c.tool===EMBER?24:29)*(w.s.school?.end==='freed'?.75:1)
 if(p.mana<=0){p.mana=0;w.cast=null;w.say('Your focus is spent.',1.2);return}
 pour(w,c,dt)
}
// ------------------------------------------------------------- streams
function reachOf(w,from,dir,far){
 for(let d=.4;d<far;d+=.22){const q=from.clone().addScaledVector(dir,d);if(q.y<w.land.floor(q.x,q.z)+.04)return {d,at:q,ground:true};for(const o of w.space.around(q.x,q.z,.08))if(!o.body&&w.space.contact(q.x,q.z,q.y-.06,.12,.08,o))return {d,at:q,box:o}}
 return {d:far,at:from.clone().addScaledVector(dir,far)}
}
function pour(w,c,dt){
 const p=w.p,t=w.s.time,fire=c.tool===EMBER,dir=w.forward.clone(),eye=p.eye,far=fire?9.2:17,aim=fire?null:w.target(STORM)
 let end=reachOf(w,eye,dir,far);if(aim&&aim.type!=='site'&&aim.len<far)end={d:aim.pos.distanceTo(eye),at:aim.pos.clone(),aim}
 const hand=palmOf(w);c.end=end.at;c.hand=hand;c.reach=end.d
 const way=sub(end.at,hand),L=way.length();way.normalize()
 if(fire&&!w.silent){
  // Flames ride on the breath of the spell and die where it meets something.
  for(let i=0;i<4;i++){
   const speed=span(19,26),drag=1.7,v0=way.clone().multiplyScalar(speed).add(v(p.vx*.6+span(-1.5,1.5),span(-1.1,1.5),p.vz*.6+span(-1.5,1.5))),stop=1-min(.98,L*drag/speed),life=min(span(.42,.72),-Math.log(stop)/drag+.09)
   cloud(w,{p:hand.clone().addScaledVector(way,.12*i),v:v0,born:t-dt*i/4,life,r0:.05,r1:span(.42,.85),heat:span(1.05,1.5),cool:span(1.1,1.9),rise:.7,drag,kind:5,hold:.35,alpha:.85})
  }
  if(w.number%4===0)cloud(w,{p:hand.clone().addScaledVector(way,min(L,6)),v:way.clone().multiplyScalar(3).add(v(0,1,0)),born:t+.1,life:span(.7,1.2),r0:.3,r1:span(.7,1.1),heat:.7,cool:1.5,rise:1.5,drag:1.6,alpha:.42,hold:.1})
  if(end.d<far)for(let i=0;i<2;i++)cloud(w,{p:end.at.clone(),v:v(span(-4,4),span(.6,4),span(-4,4)),born:t,life:span(.35,.6),r0:.25,r1:span(.5,.9),heat:span(1.3,1.7),cool:2.4,rise:1.2,drag:3,kind:5,hold:.3,alpha:.8})
 }
 if(t<c.next)return
 c.next=t+.12;w.fx(fire?'flame':'crackle',hand,0);tremble(w,fire?.012:.016);if(w.number%3===0)w.hook.vibrate?.(9)
 const k=strength(w.s,fire?'fire':'storm')*(fire?1:w.s.pearl?1.33:1)
 const near=(x,y,z,r)=>{const q=v(x,y,z).sub(eye),a=clamp(q.dot(dir),0,end.d+.5);return a>.3&&q.addScaledVector(dir,-a).length()<r+(fire?.28+.075*a:.18)?a:0}
 // Those who are not enemies are hurt more seldom, or the watch would hear of every tenth of a second.
 const may=(id,gap)=>{if((c.wait[id]||0)>t)return false;c.wait[id]=t+gap;return true}
 const hits=[]
 for(const a of w.folk){
  if(a.hp<=0){if(fire&&a.fall&&near(a.x,a.y+.3,a.z,.4))a.fall.fire??={born:t,life:12};continue}
  const c0=heartOf(a);if(!near(c0.x,c0.y,c0.z,.4)||!w.space.line(eye,c0,.03,null,true)||isChild(w.s,a)&&(a.scared=t+6,true))continue
  const foe=hostile(w,a);if(!may(a.id,foe?.11:.6))continue
  w.damage(a,Math.round((foe?6.5:14)*k),fire?'fire':'storm',true,c0,dir);hits.push(c0)
  if(a.hp>0){if(fire){a.lit='player';a.burning=t+2.4}else{a.openUntil=max(a.openUntil||0,t+.5);a.nextStrike=max(a.nextStrike||0,t+.6);a.guardUntil=0}}
 }
 for(const b of [...w.beasts||[]]){const c0=v(b.x,b.y+.6,b.z);if(near(c0.x,c0.y,c0.z,.55)&&w.space.line(eye,c0,.03,null,true)&&may('b'+b.id,.11)){hurtBeast(w,b,Math.round(6.5*k),fire?'fire':'storm',dir,'player',c0);hits.push(c0)}}
 if(w.dragon&&w.target(p.tool)?.type==='dragon'&&may('dragon',.35))handleDragonHit(w,9,w.target(p.tool).pos)
 c.chain=[]
 if(fire){
  for(let d=1;d<end.d;d+=.6)if(schoolBolt(w,{owner:'player',p:eye.clone().addScaledVector(dir,d)}))break
  for(const b of w.loose?.near(end.at.x,end.at.z,1.1)||[])if(abs(b.c.y-end.at.y)<1.2)kindle(w,b,'player')
  for(let d=2;d<end.d;d+=1.6){const q=eye.clone().addScaledVector(dir,d);if(q.y-w.land.floor(q.x,q.z)<.8&&R()<.4)ignite(w,q.x,q.z,'player')}
  if(end.ground)ignite(w,end.at.x,end.at.z,'player')
  const o=end.box;if(o?.rad&&!o.stone&&!o.felled){o.heat=(o.heat||0)+.3;if(o.heat>1.3){o.heat=0;kindleTree(w,o,'player')}}
  if(o?.id==='works'&&may('works',.4))strikeWorks(w,end.at,12,{fire:.35})
  if(o&&!o.rad&&may('wall',.5)){const h=w.town.objects.find(q=>q.id===o.id);if(h)torch(w,h,end.at.clone(),'player')}
 }else{
  // It leaps on from whoever it holds to the next two that stand near.
  const from=hits[0];if(from){let n=0;for(const a of w.folk){if(n>1)break;const q=v(a.x,a.y+1.1,a.z);if(a.hp>0&&hostile(w,a)&&!hits.some(h=>h.distanceTo(q)<.1)&&q.distanceTo(from)<4.6){n++;c.chain.push([from,q]);w.damage(a,Math.round(4*k),'storm',true,q,sub(q,from).normalize())}}}
  if(end.box?.rad&&!end.box.stone&&!end.box.felled){end.box.heat=(end.box.heat||0)+.2;if(end.box.heat>1.6){end.box.heat=0;kindleTree(w,end.box,'player')}}
  if(end.ground&&R()<.2)ignite(w,end.at.x,end.at.z,'player')
 }
}
// ------------------------------------------------------------- the ball of fire
function throwBall(w,charge){
 const p=w.p,t=w.target(BLAST),from=ballPlace(w),goal=t&&t.type!=='site'?t.pos.clone():p.eye.clone().addScaledVector(w.forward,16),d=sub(goal,from),far=min(20,d.length()),speed=lerp(18,24,charge)
 p.mana=max(0,p.mana-costOf(w.s,BLAST));d.normalize()
 w.bolts.push({p:from,vel:d.multiplyScalar(speed).add(v(0,.5*8.5*(t?far:9)/speed,0)),age:0,owner:'player',heavy:true,charge,seed:R()*9})
 p.swing={born:w.s.time-.3,length:.62,tool:BLAST,hit:true};w.fx('lob',p.eye,0);if(charge>.5)w.fx('gale',p.eye,0);shake(w,.14+.3*charge);w.event('ball',charge)
}
export const ballSize=b=>lerp(.13,.36,b.charge||0)
export const blastSize=b=>lerp(.62,1.3,b.charge||0)
export function trailBall(w,b,dt){
 if(b.sun)return trailSun(w,b,dt)
 if(w.silent)return
 const t=w.s.time,S=ballSize(b),back=b.vel.clone().multiplyScalar(.13)
 for(let i=0;i<2;i++)cloud(w,{p:b.p.clone().addScaledVector(b.vel,-dt*i*.5).add(v(span(-.4,.4)*S,span(-.4,.4)*S,span(-.4,.4)*S)),v:back.clone().add(v(span(-.6,.6),span(-.3,.8),span(-.6,.6))),born:t-dt*i*.5,life:span(.28,.55)*(1+b.charge*.5),r0:S*.85,r1:S*span(1.1,1.7),heat:span(1.2,1.6),cool:span(2,3),rise:.6,drag:2.5,kind:5,hold:.15,alpha:.8})
 if(w.number%2===0)cloud(w,{p:b.p.clone(),v:back.clone(),born:t+.09,life:span(.6,1.1)*(1+b.charge*.6),r0:S*.7,r1:S*span(1.7,2.6),heat:.55,cool:1.6,rise:.5,drag:2,alpha:.5,hold:.1})
}
export function burstBall(w,b){if(b.sun)return sunfall(w,b.p.clone(),b.charge||0);explode(w,b.p.clone(),blastSize(b),'player',b.vel.clone().normalize())}
// ------------------------------------------------------------- the green curse
export function castCurse(w){
 const p=w.p,t=w.target(CURSE),eye=p.eye;p.mana-=costOf(w.s,CURSE)
 const free=reachOf(w,eye,w.forward,34),end=t&&t.type!=='site'?t.pos.clone():free.at,q={a:palmOf(w),b:end,born:w.s.time,seed:floor(R()*900)};(w.curses??=[]).push(q)
 w.fx('curse',eye,0);shake(w,.45);w.hook.vibrate?.(60);w.event('curse',p.id)
 burstAt(w,end,.55,3)
 const live=aimedAt(w,t),o=live||t?.obj
 if(live){
  if(isChild(w.s,o)){o.scared=w.s.time+9;return}
  const boss=o.id==='pale'||(o.maxHP||100)>200;w.damage(o,boss?130:o.hp+1,'curse',true,end,w.forward.clone());o.cursed=w.s.time
 }else if(t?.type==='beast')hurtBeast(w,o,o.hp>200?130:o.hp+1,'curse',w.forward.clone(),'player',end),o.cursed=w.s.time
 else if(t?.type==='dragon')handleDragonHit(w,60,end)
}
// ------------------------------------------------------------- the picture
const h=(n)=>{const x=sin(n*127.1)*43758.5453;return x-floor(x)}
// A rope of light from a to b. It keeps its great bends for a while and shivers
// in between, so that it lives instead of flickering at random.
function rope(a,b,t,seed,wild,n=16){
 const d=sub(b,a),L=d.length(),side=v(-d.z,0,d.x).normalize(),up=side.clone().cross(d).normalize(),beat=floor(t*26),out=[]
 for(let i=0;i<=n;i++){
  const s=i/n,fade=sin(PI*min(1,s*1.02))**.6,q=(k,f)=>sin(s*f+t*k+seed*7.3+k)*.5
  const x=(q(9,7)+q(-13,15)*.6+(h(i*3.1+beat*17+seed*31)-.5)*1.5)*wild*fade,y=(q(-8,8)+q(15,17)*.6+(h(i*5.7+beat*29+seed*43)-.5)*1.5)*wild*fade
  out.push(a.clone().addScaledVector(d,s).addScaledVector(side,x).addScaledVector(up,y))
 }
 return out
}
const band=(r,line,w0,w1,a,kind)=>r.ribbon(line.map((p,i)=>({x:p.x,y:p.y,z:p.z,w:lerp(w0,w1,i/(line.length-1)),a:typeof a==='function'?a(i/(line.length-1)):a})),kind)
export function drawBall(r,p,S,t,seed,power,vel=null){
 // Light, a boiling core, a crust with fire in its cracks, and rings of flame.
 const beat=1+.05*sin(t*23)+.04*sin(t*37+1)
 r.puff(p.x,p.y,p.z,S*4.2*beat,0,3,0,0,.2+.16*power,9)
 for(let i=0;i<5;i++){const a=i*2.4+t*(2.2+.3*i),e=S*.36;r.puff(p.x+sin(a)*e,p.y+cos(a*1.3)*e,p.z+cos(a)*e,S*(1.02-.05*i),a*.7+seed,(i*3+floor(seed))%8,.62+.2*sin(t*9+i*2)+.16*power,0,1,i===3?5:0)}
 r.puff(p.x,p.y,p.z,S*.72,-t*3,floor(seed+2)%8,1.25,0,.5,5);r.puff(p.x,p.y,p.z,S*1.25*beat,0,0,0,0,.14+.12*power,9)
 for(let k=0;k<3;k++){
  const line=[],tilt=k*1.05+seed,n=14;for(let i=0;i<=n;i++){const s=i/n,a=t*(6.5+k)+k*2.1+s*3.6,q=S*(1.22+.16*sin(s*9+t*7)),x=cos(a)*q,y=sin(a)*q;line.push(v(p.x+x*cos(tilt)-y*.35*sin(tilt),p.y+y*.92,p.z+x*sin(tilt)+y*.35*cos(tilt)))}
  band(r,line,.006,S*.17,s=>.9*s*smooth(1,.86,s),11)
 }
 if(vel){const back=vel.clone().normalize();for(let k=0;k<4;k++){const a=k*TAU/4+t*9,line=[];for(let i=0;i<=9;i++){const s=i/9,q=S*(1-.55*s);line.push(p.clone().addScaledVector(back,-s*S*8).add(v(cos(a-s*4)*q,sin(a-s*4)*q,-sin(a-s*4)*q*.4)))}band(r,line,S*.26,.01,s=>.75*(1-s),11)}}
}
export function drawMagic(w,r){
 const t=w.s.time,c=w.cast,p0=w.p
 if(c&&c.tool===BLAST){
  const q=ballPlace(w),g=smooth(0,.22,t-c.born),S=lerp(.12,.34,c.charge)*(.25+.75*g)*(p0.view||p0.broom?1:.72)*(c.full?1+.05*sin((t-c.full)*24):1);drawBall(r,q,S,t,3,c.charge)
  // Sparks are drawn in out of the air while it grows.
  const n=c.full?9:16+round(c.charge*10);for(let i=0;i<n;i++){const u=(t*(1.1+.5*h(i))+h(i*7.7))%1,a=h(i*3.3+floor(t*(1.1+.5*h(i))+h(i*7.7)))*TAU,e=h(i*9.1)*2-1,d=v(cos(a)*Math.sqrt(1-e*e),e,sin(a)*Math.sqrt(1-e*e)),f=(1-u)**1.6,q0=q.clone().addScaledVector(d,S+f*(.5+.7*c.charge)),q1=q.clone().addScaledVector(d,S+(1-min(1,u+.09))**1.6*(.5+.7*c.charge));r.ribbon([q0,q1].map((p,j)=>({x:p.x,y:p.y,z:p.z,w:.007,a:(j?1:.1)*sin(PI*u)})),4)}
 }
 if(c?.on&&c.end){
  const hand=palmOf(w),end=c.end
  if(c.tool===EMBER){
   r.puff(hand.x,hand.y,hand.z,.42,0,3,0,0,.3,9);r.puff(hand.x,hand.y,hand.z,.13,t*9,floor(t*14)%8,1.5,0,.8,5)
   const L=min(7,hand.distanceTo(end)),far=hand.clone().addScaledVector(sub(end,hand).normalize(),L);for(let k=0;k<4;k++){const line=rope(hand,far,t*1.4,k+2,.16+.03*k,12);band(r,line,.05,.26,s=>.62*(1-s)**.8*smooth(0,.06,s),11)}
   for(const s of [.3,.62])r.puff(lerp(hand.x,far.x,s),lerp(hand.y,far.y,s),lerp(hand.z,far.z,s),1.3+1.2*s,0,3,0,0,.13,9)
  }else{
   const main=(a,b,k)=>{
    for(let i=0;i<3;i++){const line=rope(a,b,t,i+1,(.13+.09*i)*min(1.4,.5+a.distanceTo(b)*.09)*k);band(r,line,.12*k,.36*k,.44,8);band(r,line,(i?.012:.02)*k,(i?.03:.052)*k,1,7);if(!i)for(let j=0;j<5;j++){const from=line[2+floor(h(j*3+floor(t*19))*(line.length-3))],to=from.clone().add(v(h(j+floor(t*19)*1.3)-.5,h(j*2+floor(t*19)*1.7)-.62,h(j*5+floor(t*19)*2.3)-.5).multiplyScalar(1.9*k)),q=rope(from,to,t,j+9,.1,6);band(r,q,.012*k,.003,s=>1-.6*s,7);band(r,q,.09*k,.03,s=>.35*(1-s),8)}}
   }
   main(hand,end,1);for(const [a,b] of c.chain||[])main(a,b,.7)
   const f=.8+.2*sin(t*61);r.puff(hand.x,hand.y,hand.z,.36*f,0,2,0,0,.36,9);r.puff(end.x,end.y,end.z,1.25*f,0,1,0,0,.26,9);r.puff(end.x,end.y,end.z,.5*f,0,2,0,0,.5,9)
   for(let i=0;i<12;i++){const a=h(i+floor(t*17)*3.1)*TAU,e=h(i*2.2+floor(t*17))*1.2-.2,q=v(cos(a),e,sin(a)),u=(t*17)%1;r.ribbon([.12+u*.5,.3+u*.75].map((s,j)=>({x:end.x+q.x*s,y:end.y+q.y*s,z:end.z+q.z*s,w:.008,a:1-u})),6)}
  }
 }
 if(w.curses?.length){
  w.curses=w.curses.filter(q=>t-q.born<.95)
  for(const q of w.curses){
   const u=(t-q.born)/.95,grow=min(1,(t-q.born)/.075),b=q.a.clone().lerp(q.b,grow),f=(1-u)**1.5,wild=min(1.3,.35+q.a.distanceTo(q.b)*.05)
   for(let i=0;i<4;i++){const line=rope(q.a,b,t*.8,q.seed+i,(.07+.1*i)*wild*(1+u),22);band(r,line,.1*f+.03,.46*f+.05,.42*f,10);band(r,line,(i?.009:.018)*(.3+.7*f),(i?.022:.062)*(.3+.7*f),min(1,f*1.7),9);if(i<2)for(let j=0;j<5;j++){const from=line[9+floor(h(j*3+q.seed+floor(t*15))*(line.length-10))],to=from.clone().add(v(h(j+floor(t*15)*1.3)-.5,h(j*2+floor(t*15)*1.7)-.5,h(j*5+floor(t*15)*2.3)-.5).multiplyScalar(2.4)),s=rope(from,to,t,j+19,.14,6);band(r,s,.018*f,.003,1,9);band(r,s,.13*f,.03,.4*f,10)}}
   for(const [p,S,A] of [[q.a,.6,.35],[b,2.6,.62]])r.puff(p.x,p.y,p.z,S*(.6+.4*f),0,4,0,0,A*f,9)
   for(const s of [.25,.5,.75]){const p=q.a.clone().lerp(b,s);r.puff(p.x,p.y,p.z,1.5,0,4,0,0,.16*f,9)}
  }
 }
 for(const a of [...w.folk,...w.beasts||[]])if(a.cursed&&t-a.cursed<1.7){const u=(t-a.cursed)/1.7,q=a.fall?.points?.[0],p=q?v(q[0],q[1],q[2]):v(a.x,a.y+.8,a.z);r.puff(p.x,p.y,p.z,1.9*(1-.4*u),0,4,0,0,.75*(1-u)**1.4,9)}
}
const round=Math.round
export function magicLight(w,put){
 altarLight(w,put);sunLight(w,put)
 const c=w.cast;if(c){if(c.tool===BLAST)put(ballPlace(w),.25+1.1*c.charge);else if(c.on&&c.end){put(palmOf(w),c.tool===EMBER?.55:.35);if(c.tool===EMBER)put(c.end,1.3)}}
}
