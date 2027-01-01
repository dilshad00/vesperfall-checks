import {v,at,add,sub,mix,align,sin,cos,abs,min,max,hypot,clamp,lerp,dist,smooth,approach,turn,planar,tint,UP,X,PI,TAU} from './core'
import {Mesh,MAT as M} from './mesh'
import {LASSO} from './equipment'
import {tumble} from './impact'
import {grab,release} from './grasp'
import {gameHours} from './decay'
import {earn} from './money'
import {isChild} from './kin'
import {hostile,remember,interrupt} from './citizens'
import {casesOf,guiltyOf,natureOf,BOUNTY} from './law'
import {species} from './critters'
import {fowl} from './birds'
import {news,watchman} from './routine'
import {sees} from './mortal'
// The lasso. Hold: the loop circles overhead. Let go: it flies where one looks.
// Whoever is caught goes down and fights the rope; hold to haul them in, walk to
// drag them. Beside them they can be tied, and then carried on the shoulder or
// across the horse, set free, or handed to the watch. Animals are roped the same
// way: the tame ones come along, the wild ones have to tire first.
//   w.rope = {phase:'swing'|'fly'|'on'|'coil', at, a|b, len, strain}      a.roped, a.tied
export const REACH=14.5,SLIP=12,TIE=2.9,SNARE=.34
// How far the loop has turned: it gathers speed. The hand that swings it follows the same number.
const spun=s=>10.8*(s-.4*(1-Math.exp(-s/.4)))
export const whirlOf=w=>{const q=w.rope;return q?.phase==='swing'?spun(w.s.time-q.at):q?.turned||0}
// The arm after the throw: out towards the mark, then back to hold the rope. 0 at rest, 1 stretched out.
export const flingOf=w=>{const q=w.rope,s=q?.thrown!=null?w.s.time-q.thrown:9;return smooth(0,.13,s)*(1-smooth(.3,.75,s))}
const get=(s,id)=>s.actors.find(a=>a.id===id)
const says=(w,a,line)=>{if(!w.silent&&dist(a,w.p)<16)w.say(a.name+': “'+line+'”',3)}
export const chestOf=o=>o.fall?v(...o.fall.points[1]):o.tumble?v(...o.tumble.s.points[1]):o.kind?v(o.x,o.y+(species[o.kind]?.h||fowl[o.kind]?.s||.6)*.85,o.z):v(o.x,o.y+1.25,o.z)
// The hand that holds the rope.
export function ropeHand(w,up=w.p.raised||0){
 const p=w.p,F=v(sin(p.yaw),0,cos(p.yaw)),R=v(-cos(p.yaw),0,sin(p.yaw)),base=p.mount?.62:0
 if(!p.view)return p.eye.clone().addScaledVector(w.forward,.62).addScaledVector(R,.27).add(v(0,-.25+.3*up,0))
 return v(p.x,p.y+base,p.z).addScaledVector(R,.3).addScaledVector(F,.12+.05*up).add(v(0,1.02+.86*up,0))
}
// Whom a throw would catch now.
export function markOf(w){
 const p=w.p,e=p.eye,f=w.forward;let best=null,score=.985
 const look=(o,q)=>{const d=sub(q,e),l=d.length();if(l>REACH||l<1.2)return;const k=d.dot(f)/l;if(k<max(.9,score-.0025*l)||k<score&&best)return;if(!w.space.line(e,q,.012,o,true))return;score=k;best={o,q,l}}
 score=.93;for(const a of w.folk)if(a.hp>0&&!a.abed&&!a.tied&&a.role!=='wraith')look(a,chestOf(a))
 for(const b of w.beasts||[])if(b.hp>0&&b.kind!=='trout'&&b.kind!=='nerith'&&!(b.bird&&b.air))look(b,chestOf(b))
 return best
}
function stopRope(w,why){const q=w.rope;if(!q)return;if(q.o)q.o.snared=0;if(q.a){q.a.roped=0;if(!q.a.tied&&q.a.fall){const a=q.a,f=a.fall;f.pull=null;f.ties=null;a.fall=null;a.tumble={s:f,at:w.s.time-(why==='slip'?3:1.2),up:null};a.scared=w.s.time+(natureOf(a)<-.4?0:9);a.fearOf=null}}if(q.b){q.b.roped=0;q.b.led=0}w.rope=q.phase==='on'||q.phase==='fly'||q.phase==='snare'?{phase:'coil',at:w.s.time,from:q.a?chestOf(q.a):q.b?chestOf(q.b):q.pos}:null}
// Roping an honest soul is an attack like any other.
function outrageOver(w,a,what){
 const s=w.s;if(hostile(w,a)||guiltyOf(s,a)||a.role==='bandit'||a.undead||a.wronged>s.time)return;a.wronged=s.time+40;a.trust=max(-5,(a.trust||0)-2);remember(a,'You '+what+' me.')
 const saw=w.folk.filter(b=>b!==a&&b.hp>0&&!b.abed&&!b.tied&&!hostile(w,b)&&(dist(b,a)<8||sees(w,b,{...a,fall:null})));for(const b of saw){b.trust=max(-5,(b.trust||0)-1);remember(b,'I saw you rope '+a.name+'.');if(!watchman(b))b.scared=s.time+4}
 if(saw.length||watchman(a)){s.law++;s.alarm={x:a.x,z:a.z,end:s.time+38};news(w,'roped '+a.name,-1,saw)}
}
// The arms are held against the sides by the loop, and later behind the back.
const ARMS=[[4,[-.17,.3,.02],.05,.5],[7,[.17,.3,.02],.05,.5]]
function caught(w,q){
 const o=q.o,p=w.p,d=v(p.x-o.x,0,p.z-o.z).normalize();w.hook.vibrate?.(40);w.event('roped',o.id)
 if(o.kind){o.roped=1;o.fear=max(o.fear||0,w.s.time+6);o.from=p;w.rope={phase:'on',at:w.s.time,b:o,len:max(2.2,dist(o,p)),strain:0,calm:0};w.fx(species[o.kind]?.call||'soft',chestOf(o),0);w.say((species[o.kind]||fowl[o.kind])?.name+' roped · Hold to pull',1.8);return}
 if(isChild(w.s,o)||/^kid/.test(o.role)||o.infant){w.say('Not a child. You let the rope go slack.',2);o.scared=w.s.time+6;w.rope={phase:'coil',at:w.s.time,from:chestOf(o)};return}
 if(o.actionLocked||o.seat>=0||o.carry||o.dish)interrupt(w,o)
 o.act=null;if(o.fall||!tumble(w,o,d,9,.04)){w.rope={phase:'coil',at:w.s.time,from:chestOf(o)};return w.say('The rope slides off.',1.4)}
 o.fall=o.tumble.s;o.tumble=null;o.roped=1;o.snared=0;o.fall.ties=ARMS;o.law=o.law?.as==='suspect'||o.law?.as==='crowd'||o.law?.as==='reporter'?null:o.law;o.plot=null;w.rope={phase:'on',at:w.s.time,a:o,len:max(2,dist(o,p)),strain:0,thrown:q.thrown,turned:q.turned}
 outrageOver(w,o,'roped');says(w,o,['Hey! Get this off me!','Are you mad?','Let go! Let go of me!'][(o.seed||0)%3])
}
export function stepLasso(w,dt,input={}){
 const p=w.p,t=w.s.time,held=!!input.cast||!!w.pressed;let q=w.rope;w.ropeMark=null
 if(q&&(p.tool!==LASSO||p.broom||p.swim||p.climb||p.hp<=0||w.hold||w.timber.held||p.zone!==w.s.zone)){if(q.phase!=='coil')stopRope(w);q=w.rope;if(p.tool!==LASSO)w.rope=q=null}
 if(p.tool===LASSO){
  if(!q){if(held&&!w.hold&&!w.timber.held&&!p.broom&&!p.swim&&!p.dodge&&!w.s.zone){w.rope=q={phase:'swing',at:t};p.stroll=false;if(p.view===2)p.view=1;w.fx('swish',p.eye,0)}else if(held&&w.s.zone&&!(p.empty>t)){p.empty=t+2;w.say('There is nothing to rope here.',1.6)}}
  else if(q.phase==='swing'){
   w.ropeMark=markOf(w);const n=floorT(t-q.at);if(n!==q.turns){q.turns=n;if(n%2===0)w.fx('swish',p.eye,0)}
   if(!held&&t-q.at>.22){const m=w.ropeMark,from=loopAt(w,q),aim=m?m.q:far(w);w.rope={phase:'fly',at:t,thrown:t,turned:spun(t-q.at),from,to:aim,o:m?.o||null,T:clamp(from.distanceTo(aim)/17,.24,.85),pos:from.clone()};w.fx('swish',p.eye,0);w.event('thrown',m?.o?.id||'')}
  }else if(q.phase==='fly'){
   // It rises, opens, comes down over the head and slides to the chest.
   if(q.o&&q.o.hp>0)q.to=mix(q.to,chestOf(q.o),min(1,dt*9));const u=clamp((t-q.at)/q.T),over=q.o&&!q.o.kind?.62*(1-smooth(.78,1,u)):0;q.pos=mix(q.from,q.to,1-(1-u)**1.25);q.pos.y+=.6*sin(PI*u)*(1-.4*u)+over*smooth(.3,.7,u)
   if(u>=1){if(q.o&&q.o.hp>0&&q.pos.distanceTo(chestOf(q.o))<1.15&&!(q.o.kind&&q.o.air&&q.o.bird)){q.phase='snare';q.at=t;if(!q.o.kind&&!isChild(w.s,q.o)){if(q.o.actionLocked||q.o.seat>=0||q.o.carry||q.o.dish)interrupt(w,q.o);q.o.snared=t+SNARE+.1}w.fx('soft',q.pos,0)}else{w.fx('soft',q.pos,0);w.rope={phase:'coil',at:t,from:q.pos,thrown:q.thrown}}}
  }else if(q.phase==='snare'){
   // The noose runs shut. Only then the rope is pulled tight.
   if(!q.o||q.o.hp<=0||q.o.fall||q.o.tumble)w.rope={phase:'coil',at:t,from:q.pos};else{q.pos=chestOf(q.o);if(t-q.at>=SNARE)caught(w,q)}
  }else if(q.phase==='coil'){if(t-q.at>.55&&!held)w.rope=null}
  else if(q.phase==='on')pull(w,q,dt,held,input)
 }
 const up=q?.phase==='swing'?1:q?.phase==='fly'?.35:q?.phase==='on'||q?.phase==='snare'?.12:0;if(p.tool===LASSO)p.raised=approach(p.raised||0,up,9,dt)
 // Whoever is still marked as roped after a load, or because the traveller is gone, is free.
 if(w.number%30===0)for(const a of w.folk)if(a.roped&&w.rope?.a!==a){a.roped=0;if(a.fall&&!a.tied&&a.hp>0){a.tumble={s:a.fall,at:t-3,up:null};a.fall=null}}
 stepTying(w,dt,input);stepTied(w,dt)
}
const floorT=x=>Math.floor(x*1.9)
const far=w=>{const e=w.p.eye,f=w.forward;for(let l=1;l<REACH;l+=.3){const q=e.clone().addScaledVector(f,l);if(q.y<w.land.floor(q.x,q.z)+.05)return q}return e.clone().addScaledVector(f,REACH-2)}
export const ropeDrag=w=>{const q=w.rope;if(q?.phase!=='on')return 1;const o=q.a||q.b,d=dist(o,w.p);return d<q.len-.1?1:q.a?.5:clamp(1.05-(species[q.b.kind]?.h||.4)*.42,.4,1)}
function pull(w,q,dt,held,input){
 const p=w.p,t=w.s.time,o=q.a||q.b;if(!o||o.hp<=0||input.guard||q.a&&!q.a.fall||q.b&&!w.beasts.includes(q.b))return stopRope(w)
 const H=ropeHand(w,.1),E=chestOf(o),D=H.distanceTo(E);if(D>REACH*2)return stopRope(w,'slip')
 if(held){q.len=max(q.a?1.35:1.8,min(q.len,D)-(q.a?2.5:1.9)*dt);q.haul=1}else{q.len=min(q.len,REACH);q.haul=0}
 q.strain+=dt*(q.a?(natureOf(o)<-.4?1.25:1)*(D<2.6?.75:1)*(held?.6:1):species[o.kind]?.tame||fowl[o.kind]?.tame?0:q.calm>3?0:.8)
 if(q.a){
  const f=o.fall;f.rest=false;f.life=min(f.life,2);f.died=gameHours(w.s);if(D>q.len){// Dragged over the ground, not flung: no faster than a person can haul.
 const k=min(.6,D-q.len),to=E.clone().addScaledVector(sub(H,E).setY(0).normalize(),k+.06);to.y=min(to.y+.03,w.land.floor(to.x,to.z)+.38);f.pull={i:1,p:to,k:.4,slow:.0085}}
  if(q.kick==null||t>q.kick){q.kick=t+.7+Math.random();f.wriggle=1.6+1.6*Math.random();if(Math.random()<.4)f.shove={x:(Math.random()-.5)*1.3,y:.4*Math.random(),z:(Math.random()-.5)*1.3,i:[10,13][Math.random()*2|0]}}
  if(q.strain>SLIP*.62&&!q.warned){q.warned=true;w.say(o.name+' is working loose. Get close and tie the knots.',2.2)}
  if(q.strain>SLIP){w.say(o.name+' has slipped the rope.',1.8);return stopRope(w,'slip')}
 }else{
  const d=dist(o,p);if(d>q.len){const k=min(1,dt*(held?5:4))*(d-q.len),l=max(.01,d);w.space.move(o,(p.x-o.x)/l*k,(p.z-o.z)/l*k,.24);o.y=w.land.floor(o.x,o.z)}
  if(d<4.5){q.calm+=dt;o.fear=min(o.fear||0,t+.4)}if(q.calm>3||species[o.kind]?.tame||fowl[o.kind]?.tame){o.fear=0;o.from=null;o.rage=0;if(d<q.len+.3){o.state='alert';o.until=t+.6}if(!o.led){o.led=1;w.say('It calms down and follows you.',1.8)}}
  if(q.strain>16){w.say('It tears itself free.',1.8);o.fear=t+8;o.from=p;return stopRope(w,'slip')}
 }
}
// ------------------------------------------------------------- knots
export function tie(w,a){
 const t=w.s.time;if(a.tied||a.knot)return;a.knot=t+TIE;w.anyTied=true;w.p.kneel=t+TIE;w.p.tying={id:a.id,born:t,yaw:w.p.yaw};w.p.stroll=false;w.fx('soft',chestOf(a),0);w.say('Tying the knots …',1.6)
}
// Tying takes both hands: down on one knee, the arms behind the back, the rope
// round the wrists, then round the ankles, and a last hard pull.
const WRISTS=[.17,.52],ANKLES=[.62,.93],part=(u,[a,b])=>clamp((u-a)/(b-a))
export const knotsOf=(a,t)=>{if(a.tied)return [1,1];if(!a.knot)return [0,0];const u=1-(a.knot-t)/TIE;return [part(u,WRISTS),part(u,ANKLES)]}
const limbs=a=>{const P=a.fall.points.map(q=>v(...q));return [[P[5],P[8],P[4],P[7]],[P[11],P[14],P[10],P[13]]].map(([r,l,R,L])=>{const c=mix(r,l,.5),along=sub(c,mix(R,L,.5)).normalize(),wide=sub(l,r);wide.addScaledVector(along,-wide.dot(along));const w=wide.length();if(w<.02)wide.copy(v().crossVectors(along,Math.abs(along.y)>.8?X:UP));wide.normalize();return {c,along,wide,deep:v().crossVectors(along,wide).normalize(),half:clamp(w/2,.02,.12)}})}
// For the camera, the hands and the body of the traveller: how far down, and where the hands are.
export function tyingOf(w){
 const q=w.p.tying;if(!q)return null;const a=w.folk.find(a=>a.id===q.id);if(!a?.fall)return null
 const s=w.s.time-q.born,u=s/TIE,k=smooth(0,.4,s)*(1-smooth(TIE-.35,TIE,s)),[W,A]=limbs(a),go=smooth(.52,.62,u),c=mix(W.c,A.c,go),L=go>.5?A:W,turns=u*TAU*7,pull=smooth(.93,.965,u)*(1-smooth(.98,1,u))
 const r=c.clone().addScaledVector(L.wide,(.1+L.half)*cos(turns)*(1-pull)+pull*.2).addScaledVector(L.deep,.1*sin(turns)*(1-pull));r.y=max(r.y,c.y-.02)+.05;const l=c.clone().addScaledVector(L.wide,-L.half-.04-pull*.14);l.y+=.06
 return {k,u,at:c,hands:[r,l]}
}
function stepTying(w,dt,input){
 const p=w.p,q=p.tying;if(!q)return;const t=w.s.time,a=w.folk.find(a=>a.id===q.id),s=t-q.born
 if(!a?.fall||a.hp<=0||s>=TIE||p.hp<=0||input.guard||p.dodge||dist(chestOf(a),p)>3.4){if(a&&!a.tied&&s<TIE){a.knot=0;if(a.fall)a.fall.ties=ARMS;p.kneel=0}p.tying=null;return}
 // Close enough to reach, and turned towards the work.
 const T=tyingOf(w),d=hypot(T.at.x-p.x,T.at.z-p.z),k=clamp(s/.5);if(d>.72&&d>.001)w.space.move(p,(T.at.x-p.x)/d*min(d-.7,1.9*dt),(T.at.z-p.z)/d*min(d-.7,1.9*dt),.2)
 p.yaw=turn(p.yaw,planar(p,T.at),dt*6*k);p.walkYaw=p.yaw;if(!p.view)p.pitch=approach(p.pitch,.62,5,dt)
 const n=Math.floor(T.u*9);if(n!==q.n){q.n=n;if(n>1&&n<9){w.fx('soft',T.at,0);w.hook.vibrate?.(8)}}
}
export function cutFree(w,a,quiet){
 const f=a.fall;a.tied=0;a.knot=0;a.roped=0;if(w.hold?.a===a){f.pins=null;w.hold=null}if(w.p.cargo===a.id)w.p.cargo=null;if(f){f.pins=null;f.pull=null;f.ties=null;a.fall=null;a.tumble={s:f,at:w.s.time-3,up:null}}
 if(!quiet){a.trust=min(5,(a.trust||0)+(a.trust<0?.5:0));if(!hostile(w,a))a.scared=w.s.time+6;says(w,a,natureOf(a)<-.4?'You will be sorry for that.':'You could have just asked.')}w.event('freed',a.id)
}
export const liftTied=(w,a)=>grab(w,{type:'corpse',obj:a,part:0,len:1})
// Wrists together in the small of the back, ankles and knees side by side.
const tiesOf=(arm,leg)=>[[5,[-.035,.1,-.17],.03,.75*arm],[8,[.035,.1,-.17],.03,.75*arm],[5,8,.075,.7*arm],[11,14,.11,.7*leg],[10,13,.15,.35*leg]]
const cry=['Help! Somebody!','These knots hurt!','I can pay you! Listen!','You have the wrong one!','My brothers will find you.','Just let me go. Please.']
function stepTied(w,dt){
 const s=w.s,t=s.time,p=w.p
 // Nearly always nobody is tied, so the whole list is only read now and then.
 if(w.number%12===0||w.rope)w.anyTied=w.folk.some(a=>a.tied||a.knot);if(!w.anyTied)return
 for(const a of w.folk){
  if(a.knot&&!a.tied&&a.fall&&a.hp>0){
   // The arms are drawn behind the back, then the feet together.
   const [W,A]=knotsOf(a,t),u=1-(a.knot-t)/TIE,arm=smooth(.02,.17,u),leg=smooth(.52,.64,u);a.fall.ties=tiesOf(arm,leg);a.fall.rest=false;a.fall.life=min(a.fall.life,2);a.fall.died=gameHours(s);if(!w.rope||w.rope.a!==a)a.roped=0;void W;void A
  }
  if(a.knot&&t>a.knot&&!a.tied){a.knot=0;if(a.fall&&dist(chestOf(a),p)<3.4){a.tied=1;a.tiedAt=gameHours(s);a.roped=0;if(w.rope?.a===a)w.rope=null;a.fall.pull=null;w.fx('soft',chestOf(a),0);w.event('tied',a.id);w.say(a.name+' is tied up.',1.6);w.hook.vibrate?.(24)}}
  if(!a.tied||!a.fall||a.hp<=0){if(a.tied)a.tied=0;continue}
  const f=a.fall,held=w.hold?.a===a;f.ties=tiesOf(1,1);a.action='idle';a.task='Tied up';a.speed=0;a.walked=false;f.died=gameHours(s);f.rest=false;f.life=min(f.life,2)
  if(!held&&dist(a,p)>45&&w.number%4)continue
  // Earth on top of them holds them down. Dug out in time they live.
  if(!held&&!f.pins&&!s.zone){if((w.number+(a.seed||0))%10===0)a.earth=f.points.filter(q=>w.land.floor(q[0],q[2])>q[1]-.02).length
   if(a.earth>4){f.rest=true;if(!f.under)a.airless=null;else{a.airless??=t;if(t-a.airless>24){smother(w,a);continue}}if(!(a.cryAt>t)){a.cryAt=t+6+4*Math.random();if(dist(a,p)<9)w.say(f.under?'A dull knocking comes from under the earth.':a.name+': “No! Not the earth! Please!”',2.4)}continue}a.airless=null}
  // Across the horse behind the saddle.
  if(p.cargo===a.id){if(!p.mount){p.cargo=null;f.pins=null;f.drift=null;f.halt=true}else{const F=v(sin(p.yaw),0,cos(p.yaw)),R=v(-cos(p.yaw),0,sin(p.yaw)),c=v(p.x,p.y+1.42,p.z).addScaledVector(F,-.62),o=(r,y,k)=>c.clone().addScaledVector(R,r).add(v(0,y,0));f.pins=[[0,o(.02,.06),.8],[1,o(-.42,-.1),.7],[2,o(-.62,-.34),.6],[10,o(.4,-.12),.6],[13,o(.4,-.12),.6],[11,o(.52,-.52),.5],[14,o(.52,-.52),.5]];f.drift=[(p.vx||0)/60,(p.vz||0)/60];continue}}
  if(!held)f.pins=null
  if(!(a.squirm>t)){a.squirm=t+1.1+2.4*Math.random();f.wriggle=(held?1.1:2.4)*(.6+.6*Math.random())}
  if(!(a.cryAt>t)){a.cryAt=t+9+9*Math.random();says(w,a,a.role==='bandit'?'You will hang for this. No, wait. I will.':cry[(Math.random()*cry.length)|0]);if(!held||Math.random()<.5)outrageOver(w,a,'tied up')}
  const g=w.folk.find(b=>watchman(b)&&b.hp>0&&!b.law&&!b.undead&&dist(b,chestOf(a))<3.1);if(g&&!w.p.cargo&&(!s.law||guiltyOf(s,a)||a.role==='bandit')&&hypot(p.x-g.x,p.z-g.z)<5){handOver(w,a,g);continue}
  if(gameHours(s)-(a.tiedAt??0)>7){if(dist(a,p)<20)w.say(a.name+' has got the knots open.',2);cutFree(w,a,true)}
 }
}
function smother(w,a){
 const s=w.s,f=a.fall;a.hp=0;a.tied=0;a.earth=0;a.airless=null;f.died=a.diedAt=gameHours(s);f.life=9;f.rest=true;f.kind='grave';f.pooled=true;a.killer='player';a.returned=null;a.task='Fallen';w.record(a.name+' was buried alive.');w.event('fallen',a.id);if(dist(a,w.p)<14)w.say('It has grown quiet under the earth.',3)
}
// To the watch: a reward for the guilty, trouble for the traveller when there is no guilt.
export function handOver(w,a,g){
 const s=w.s;let c=guiltyOf(s,a);const f=a.fall;if(w.hold?.a===a)release(w);a.tied=0;a.roped=0;a.fall=null;a.tumble=null;w.p.cargo=null;const x=f.points[0][0],z=f.points[0][2];Object.assign(a,{x,z,y:w.land.floor(x,z),route:[],action:'idle',actionLocked:false,scared:0})
 if(!c&&a.role==='bandit'){c={id:(s.caseNo=(s.caseNo||0)+1),kind:'robbery',by:a.id,victim:null,at:gameHours(s),x,z,seen:['player'],saw:false,phase:'wanted',t:s.time,step:0,bounty:BOUNTY.robbery};casesOf(s).push(c)}
 if(!c||!['wanted','cold','report'].includes(c.phase)&&!c.lost0){if(c){a.bound=1;return}a.trust=max(-5,(a.trust||0)-2);s.law++;w.say(g.name+': “Untie that poor soul at once! What has '+a.name+' ever done to anybody?”',5);a.scared=s.time+5;w.event('wrong',a.id);return}
 const n=c.bounty||BOUNTY[c.kind]||20;earn(w,n);w.say(g.name+': “Well, look who it is. '+a.name+'. The king pays '+n+' coins for this, and I will throw in my thanks.”',6)
 for(const b of w.folk)if(b.hp>0&&dist(b,a)<18&&!hostile(w,b))b.trust=min(5,(b.trust||0)+.5);g.trust=min(5,(g.trust||0)+1);news(w,'brought '+a.name+' to justice',1,[g]);w.record('You brought '+a.name+' to the watch. '+n+' coins.')
 const old=c.officer&&get(s,c.officer);if(old?.law?.id===c.id)old.law=null;for(const id of [c.reporter])if(get(s,id)?.law?.id===c.id)get(s,id).law=null
 a.law={id:c.id,as:'prisoner'};a.bound=1;g.law={id:c.id,as:'officer'};c.officer=g.id;c.phase='held';c.t=s.time;c.met=null;w.event('handed',a.id)
}
// For the panel, when one bends over somebody who is tied.
export function tiedPanel(o,{w,s,p,g,ui,act}){
 const c=guiltyOf(s,o);ui.header(o.name,'Tied up');ui.text(c?o.name+' is wanted. The watch pays '+(c.bounty||BOUNTY[c.kind])+' coins, alive.':o.role==='bandit'?'A robber from Amber Pass. The watch pays '+BOUNTY.robbery+' coins, alive.':natureOf(o)<-.4?o.name+' glares at you.':o.name+' looks at you with wide eyes. Nobody is looking for '+o.name+'.')
 act('Lift onto the shoulder',null,()=>liftTied(w,o),'pack');if(p.mount===false&&w.s.zone===0)ui.small('With somebody on your shoulder, call the horse to lay them across it.')
 act('Cut the ropes',null,()=>cutFree(w,o),'mend');ui.btn('Leave',()=>g.close(),'arrow')
}
// ------------------------------------------------------------- the picture
let bit,knot
const hemp=0xb99a62
const kit=()=>{if(bit)return;bit=new Mesh();bit.rod(v(0,0,0),v(0,1,0),.0105,.0105,hemp,6,M.cloth);bit.pack();knot=new Mesh();knot.oval(v(),.024,.026,.032,tint(hemp,.74),8,6,M.cloth);knot.rod(v(-.018,.012,0),v(.018,-.012,0),.013,.013,tint(hemp,.9),6,M.cloth);knot.pack()}
export const coilMesh=()=>{const m=new Mesh();for(let k=0;k<5;k++){const n=16,R=.125+.006*(k%2);for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n,o=(k-2)*.02;m.rod(v(o,cos(a)*R*1.25,sin(a)*R),v(o,cos(b)*R*1.25,sin(b)*R),.0125,.0125,tint(hemp,.8+.07*k),5,M.cloth)}}for(let i=0;i<3;i++)m.rod(v(-.055,.15,-.03+.03*i),v(.055,.15,-.03+.03*i),.014,.014,tint(hemp,.72),5,M.cloth);return m.pack()}
// The loop is a rope too. Its points are worked out anew for every picture.
const COUNT=26
function loopAt(w,q){const p=w.p,s=w.s.time-q.at,a=spun(s),g=smooth(0,.55,s),H=ropeHand(w,1),R=(p.view?.44:.4)*g;return H.clone().add(v(sin(a)*R,(p.view?.3:.38)*g,cos(a)*R)).add(p.view?v():w.forward.clone().multiplyScalar(.25))}
const circle=(c,A,B,ra,rb,lift)=>Array.from({length:COUNT},(_,i)=>{const e=i*TAU/COUNT;return c.clone().addScaledVector(A,cos(e)*ra).addScaledVector(B,sin(e)*rb).add(v(0,lift?lift(e):0,0))})
// The body inside the noose: its middle, across, forward, and how wide it is there.
function girthOf(o){
 if(o.kind){const s=clamp((species[o.kind]?.rx||fowl[o.kind]?.s||.2)*3.2,.4,1.2)*.25,F=v(sin(o.yaw||0),0,cos(o.yaw||0));return {c:chestOf(o),A:v(F.z,0,-F.x),B:v(0,1,0).addScaledVector(F,.45).normalize(),a:s,b:s*1.15}}
 const f=o.fall||o.tumble?.s
 if(!f){const y=o.yaw||0;return {c:v(o.x,o.y+1.2*(o.size||1),o.z),A:v(cos(y),0,-sin(y)),B:v(sin(y),0,cos(y)),a:.27,b:.17}}
 const P=f.points.map(q=>v(...q)),up=sub(P[1],P[0]).normalize(),A=sub(P[6],P[3]);A.addScaledVector(up,-A.dot(up));const wide=A.length();A.normalize()
 return {c:mix(P[1],P[0],.3),A,B:v().crossVectors(A,up).normalize(),a:clamp(wide/2+.065,.2,.3),b:.165}
}
export function drawLasso(w,r){
 if(w.s.zone===undefined)return;const q=w.rope,p=w.p,t=w.s.time,eye=r.cam.position
 const line=(l,thick=1,shade=true)=>{for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],d=a.distanceTo(b);if(d<1e-4)continue;r.draw(bit,align(a,b,abs(b.y-a.y)>d*.8?X:UP,0).multiply(at(v(),0,0,0,v(thick,d*1.05,thick))),b,.6,1,shade)}}
 // Wrists and ankles: the rope is wound on turn by turn while it is being tied.
 for(const a of w.folk)if((a.tied||a.knot)&&a.fall&&a.hp>0){const c=v(...a.fall.points[0]);if(c.distanceTo(eye)>30||!r.visible(c,1.5))continue;kit();const done=knotsOf(a,t),near=c.distanceTo(eye)<9;limbs(a).forEach((L,k)=>{const n=done[k];if(n<=0)return;const turns=k?3.2:3.6,step=near?10:6,N=Math.max(2,Math.round(turns*step*n)),l=[];for(let i=0;i<=N;i++){const e=i/step*TAU,s=(i/(turns*step)-.5)*.075;l.push(L.c.clone().addScaledVector(L.along,s-.015).addScaledVector(L.wide,cos(e)*(L.half+(k?.05:.036))).addScaledVector(L.deep,sin(e)*(k?.056:.04)))}
  // The loose end runs to the hand that winds it.
  const T=!a.tied&&n<1&&tyingOf(w);if(T){const e=l[l.length-1],h=T.hands[0];l.push(mix(e,h,.5).add(v(0,-.015,0)),h)}line(l,.8,near);if(n>=1)r.draw(knot,at(l[l.length-1],0,0,0,.8),L.c,.3,1)})}
 if(!q)return;kit()
 // A hanging rope: it sags, and a throw runs through it as a wave.
 const rope=(A,B,sag,n=14,wave=0)=>{const l=[A],d=sub(B,A),S=v(-d.z,0,d.x).normalize();for(let i=1;i<=n;i++){const u=i/n,x=mix(A,B,u);x.y-=sag*4*u*(1-u);if(wave){const e=wave*sin(PI*u);x.addScaledVector(S,e*sin(u*11-t*17));x.y+=e*.8*cos(u*9-t*15)}l.push(x)}line(l)}
 // From the knot the rope goes to the hand; the knot sits on that side.
 const noose=(l,H)=>{let k=0,d=1e9;l.forEach((x,i)=>{const e=x.distanceTo(H);if(e<d){d=e;k=i}});line([...l,l[0]]);r.draw(knot,at(l[k],planar(l[k],H)),l[k],.3,1);return l[k]}
 if(q.phase==='swing'){
  const s=t-q.at,a=spun(s),g=smooth(0,.55,s),H=ropeHand(w,1),c=loopAt(w,q),A=v(sin(a),0,cos(a)),B=v(cos(a),0,-sin(a)),k=noose(circle(c,A,B,.5*g+.03,.4*g+.03,e=>g*(.075*cos(e-a*.31)+.028*sin(3*e+a*1.7)-.05*cos(e))),H);rope(H,k,-.02,4)
 }else if(q.phase==='fly'){
  const u=clamp((t-q.at)/q.T),a=q.turned+u*7,H=ropeHand(w,.35),d=sub(q.to,q.from).setY(0).normalize(),A=v(sin(a),0,cos(a)),B=v(cos(a),0,-sin(a)),R=lerp(.44,.5,smooth(0,.5,u)),lean=.34*sin(PI*min(1,u*1.1));const k=noose(circle(q.pos,A,B,R*(1+.09*sin(u*9)),R*(1-.09*sin(u*9)),e=>{const f=(sin(a)*cos(e)+cos(a)*sin(e))*d.x+(cos(a)*cos(e)-sin(a)*sin(e))*d.z;return R*lean*f+.035*sin(3*e+a*2)*(1-u)}),H);rope(H,k,.32*(1-u)+.05,14,.13*(1-u))
 }else if(q.phase==='snare'||q.phase==='on'){
  // From the open loop to a rope drawn tight round chest and arms.
  const o=q.o||q.a||q.b,G=girthOf(o),k=q.phase==='on'?1:smooth(0,1,(t-q.at)/SNARE),H=p.tying&&tyingOf(w)?.hands[1]||ropeHand(w,.1),ra=lerp(.5,G.a,k),rb=lerp(.5,G.b,k),shake=(1-k)*.05,K=noose(circle(G.c,G.A,G.B,ra,rb,e=>shake*sin(3*e+t*20)),H);if(o.kind==null&&k>.95)line([...circle(G.c.clone().addScaledVector(v().crossVectors(G.B,G.A),.022),G.A,G.B,ra*.99,rb*.99)],.9)
  if(q.phase==='snare')rope(H,K,.3*(1-k)+.04,14,.05*(1-k));else{const D=H.distanceTo(K),slack=max(0,q.len-D),low=min(H.y-.05,.04+slack*.24);rope(H,K,low,14,q.haul?.006:0)}
 }else if(q.phase==='coil'){const u=smooth(0,.55,t-q.at),H=ropeHand(w),c=mix(q.from,H,u);c.y=max(c.y,w.land.floor(c.x,c.z)+.03);if(u<.97){const a=t*4,k=noose(circle(c,v(sin(a),0,cos(a)),v(cos(a),0,-sin(a)),.36*(1-.8*u),.28*(1-.8*u)),H);rope(H,k,.5*(1-u),10,.05*(1-u))}}
}
