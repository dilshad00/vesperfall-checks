import {v,sin,cos,min,max,clamp,lerp,hypot,dist,smooth,planar,angleDiff,abs,TAU,sub} from './core'
import {begin,share,bodyLine} from './blade'
import {acts} from './fight'
import {handsOf} from './wayfarer'
import {letFly,aimPoint,holdsOn} from './hurl'
import {flash,dust} from './strikefx'
import {wear,reeling,finishable} from './poise'
import {shake} from './combat'
import {hurtBeast} from './fauna'
import {hostile} from './citizens'
import {isChild} from './kin'
import {tumble} from './impact'
import {shock} from './shock'
import {cloud} from './blast'
import {costOf,strength} from './equipment'
// The pale hand. No staff, no waiting: the palms strike in turn like a pair of blades, and what
// leaves them is a cord of sea-green light that swings in from the side and pulls straight at the
// one it is meant for. Whoever stands close is struck by the palm itself. Held, light gathers
// between the hands at the hip; let go, it flies, and where it meets something it opens in a ring
// that throws people, beasts and things from their feet. It may follow a sword cut and lead into one.
//   w.wisps=[{p,v,S,foe,born,trail,orb}]    w.halos=[{p,born,S}]
export const WISP=19
const PALMS=['palmR','palmL','palms'],FULL=1.15,R=Math.random,span=(a,b)=>a+(b-a)*R()
const paid=(w,k)=>{const c=costOf(w.s,WISP)*k;if(w.p.mana<c){w.say('Focus is recovering.');return false}w.p.mana-=c;return true}
export function startPalm(w){
 const p=w.p,t=w.s.time;if(p.mount||p.broom||p.swim||p.air)return false
 const end=finishable(w);if(end&&dist(end,p)<2.2){p.swing={...begin(w,'finish'),tool:0,move:'finish'};return true}
 const n=p.palm&&p.palm.until>t?p.palm.n:0;if(!paid(w,n===2?1.6:1))return false
 p.palm={n:(n+1)%3,until:t+1.2};p.deed=null;const s=p.swing={...begin(w,PALMS[n],{tool:WISP,reach:1.15,far:24}),move:'bash'}
 // From afar one stands and casts; close by one steps in and strikes.
 if(s.near&&dist(s.near,p)>3.4)s.k=.35;w.fx('swish',p.eye);return true
}
export function stepWisp(w,dt,input={}){
 const p=w.p,t=w.s.time,s=p.swing,d=p.deed
 if(p.tool===WISP&&input.cast&&s?.act&&s.tool===WISP&&s.act!=='loose'&&!s.next&&share(w)>acts[s.act].let+.24&&!p.air&&holdsOn(w)){p.swing=null;p.deed={act:'gather',born:t,length:acts.gather.len,face:p.body??p.yaw,goal:p.yaw,k:0,charge:0};if(p.view===2)p.view=1;w.fx('charge',p.eye,0)}
 if(d?.act==='gather'){
  if(p.tool!==WISP||p.guard||p.air||!holdsOn(w))p.deed=null
  else if(input.cast){const more=clamp((t-d.born)/FULL);if(more>d.charge&&p.mana>1){p.mana=max(0,p.mana-(more-d.charge)*24);d.charge=more}if(d.charge>=1&&!d.full){d.full=true;w.fx('ready',p.eye,0);w.hook.vibrate?.(30)}}
  else{p.deed=null;p.swing={...begin(w,'loose',{tool:WISP}),near:null,goal:p.yaw,face:d.face,charge:d.charge,move:'bash'};w.fx('lob',p.eye,0)}
 }
 if(w.wisps?.length)fly(w,dt)
}
const orbSize=c=>lerp(.13,.4,c)
export function releaseWisp(w,s){
 if(s.act==='hurl')return letFly(w,s);const p=w.p,H=handsOf(w);if(!H||!H[0])return;const face=v(sin(s.face),0,cos(s.face)),pow=strength(w.s,'storm')
 if(s.act==='loose'){const o=H[0].clone().lerp(H[1],.5).addScaledVector(face,.25),goal=aimPoint(w,60),c=s.charge||0,to=sub(goal,o),S=lerp(13,20,c),T=max(.12,to.length()/S),vel=to.multiplyScalar(1/T);vel.y+=.5*2.4*T;(w.wisps??=[]).push({p:o,v:vel,S:orbSize(c),c,orb:true,born:w.s.time,trail:[]});w.kick=.6;shake(w,.2+.2*c);w.hook.vibrate?.(24);w.event('orb',c);return}
 const both=s.act==='palms',side=s.act==='palmR'?[0]:s.act==='palmL'?[1]:[0,1],foe=s.near&&(s.near.hp>0)?s.near:null,close=foe&&dist(foe,p)<1.95
 if(close||both)for(const a of [...w.folk]){
  if(a.hp<=0||a.fall||isChild(w.s,a)||a!==foe&&!hostile(w,a)||abs(a.y-p.y)>1.4||dist(a,p)>(both?3.1:1.95)||abs(angleDiff(s.face,planar(p,a)))>(both?.85:.55))continue
  const at=v(a.x-face.x*.2,a.y+1.22,a.z-face.z*.2);w.damage(a,Math.round((both?24:16)*pow),'storm',true,at,face);flash(w,at,face,both?1.25:.95,1);dust(w,at,face,.8);wear(w,a,both?44:24,face);w.halt=max(w.halt||0,both?.1:.06);shake(w,both?.4:.2);w.kick=max(w.kick||0,both?.7:.3);if(a.hp>0&&!a.tumble){if(both&&!reeling(w,a))tumble(w,a,face,44,.35);else a.gust={born:w.s.time,x:face.x,z:face.z,strength:.6}}
 }
 if(close&&foe.kind)hurtBeast(w,foe,Math.round((both?24:16)*pow),'storm',face,'player',v(foe.x,foe.y+.6,foe.z))
 if(!close||both)for(const j of side){
  const o=H[j]||H[0],goal=foe?v(foe.x,foe.y+(foe.kind?.6:1.15),foe.z):aimPoint(w,40),to=sub(goal,o).normalize(),out=v(to.z,0,-to.x).multiplyScalar(j?1:-1),vel=to.clone().multiplyScalar(24).addScaledVector(out,span(7,11)).add(v(0,span(1,3.4),0));(w.wisps??=[]).push({p:o.clone(),v:vel,S:.09,foe,goal,born:w.s.time,trail:[o.clone()],pow});flash(w,o,to,.55,1)
 }
 if(w.wisps?.length>16)w.wisps.shift();w.event('palm',s.act)
}
const heart=o=>o.fall?.points?v(...o.fall.points[1]):v(o.x,o.y+(o.kind?.6:1.15),o.z)
function fly(w,dt){
 const t=w.s.time,keep=[]
 for(const q of w.wisps){
  const was=q.p.clone();let end=null,who=null
  if(q.orb)q.v.y-=2.4*dt;else if(!q.past){const g=q.foe&&q.foe.hp>0?heart(q.foe):q.goal,to=sub(g,q.p),d=to.length(),want=to.multiplyScalar(29/max(.05,d)),a=want.sub(q.v).multiplyScalar(9),l=a.length();if(l>150)a.multiplyScalar(150/l);q.v.addScaledVector(a,dt);if(!q.foe&&d<1.6)q.past=true}
  q.p.addScaledVector(q.v,dt);q.trail.push(q.p.clone());if(q.trail.length>(q.orb?9:13))q.trail.shift()
  const rad=q.orb?q.S:.07,step=q.p.distanceTo(was),n=max(1,Math.ceil(step/.12))
  for(let i=1;i<=n&&!end;i++){const c=was.clone().lerp(q.p,i/n)
   for(const a of w.folk){if(a.hp<=0||a.fall||isChild(w.s,a)&&!q.orb)continue;const [lo,hi]=bodyLine(a),y=clamp(c.y,lo.y,hi.y);if(hypot(c.x-a.x,c.z-a.z)<.25+rad&&abs(c.y-y)<.1+rad){end=c;who=a;break}}
   if(!end)for(const b of w.beasts||[])if(b.hp>0&&b.kind!=='trout'&&hypot(c.x-b.x,c.z-b.z)<.42+rad&&c.y>b.y-.1&&c.y<b.y+1.5){end=c;who=b;break}
   if(!end&&(c.y<w.land.floor(c.x,c.z)+rad*.5||w.space.around(c.x,c.z,rad).some(o=>!o.body&&w.space.contact(c.x,c.z,c.y-rad*.5,rad,rad*.7,o))))end=c
   if(!end&&w.loose){const b=w.loose.near(c.x,c.z,.3).find(b=>b!==w.hold?.b&&b.c.distanceTo(c)<b.rad*.75+rad&&(!b.spec.scrap||q.orb));if(b){end=c;w.loose.kick(b,c,q.v.x*.35*min(6,b.spec.mass),1.2*min(6,b.spec.mass),q.v.z*.35*min(6,b.spec.mass))}}
  }
  if(!end&&t-q.born<(q.orb?4:2)){keep.push(q);continue}
  if(q.orb){open(w,end||q.p,q.c,who);continue}
  const d=q.v.clone().normalize(),at=end||q.p;flash(w,at,d,.8,1);mist(w,at,.5);w.fx('zap',at,0)
  if(who){const power=Math.round(13*(q.pow||1));if(who.kind)hurtBeast(w,who,power,'storm',d,'player',at);else{w.damage(who,power,'storm',true,at,d);wear(w,who,17,d);if(who.hp>0&&!who.tumble)who.gust={born:t,x:d.x,z:d.z,strength:.45}}w.halt=max(w.halt||0,.03);w.hook.vibrate?.(12)}
 }
 w.wisps=keep
}
function mist(w,p,S){if(w.silent)return;const t=w.s.time;for(let i=0,n=Math.round(3+6*S);i<n;i++){const d=v(span(-1,1),span(-.2,.8),span(-1,1));cloud(w,{p:p.clone().addScaledVector(d,.2*S),v:d.multiplyScalar(span(1,3.6)*S),born:t+span(0,.06),life:span(.6,1.5)*(.6+.5*S),r0:.12*S,r1:span(.45,.95)*S,heat:0,cool:1,kind:1,alpha:.26,drag:2.6,hold:.1})}}
// The ring opens: light first, then the wave, then mist that hangs.
export function open(w,p,c,first=null){
 const t=w.s.time,S=.7+1.3*c,far=1.7+2.5*c,pow=strength(w.s,'storm');(w.halos??=[]).push({p:p.clone(),born:t,S:far,spin:R()*TAU});if(w.halos.length>5)w.halos.shift()
 for(let i=0;i<2+Math.round(3*c);i++)flash(w,p,v(span(-1,1),span(.1,1),span(-1,1)),S*(i?.8:1.5),1);mist(w,p,1+1.6*c);w.fx('boom',p,0);w.fx('shatter',p,0);const near=clamp(1-dist(p,w.p)/22);shake(w,near*(.3+.5*c));w.kick=max(w.kick||0,near*(.5+.5*c));w.jolt=max(w.jolt||0,near*.35*c);w.halt=max(w.halt||0,.05+.07*c);w.hook.vibrate?.(Math.round(20+40*c*near))
 shock(w,p,.12+.34*c,'player')
 const seen=q=>w.space.line(v(p.x,p.y+.15,p.z),q,.03,null,true)
 for(const a of [...w.folk]){const h=heart(a),d=h.distanceTo(p);if(d>far+.4||a.wrapped||isChild(w.s,a)||!seen(h)&&a!==first)continue;const f=clamp(1.2-d/(far+.4)),out=v(a.x-p.x,0,a.z-p.z);if(out.lengthSq()<.02)out.set(sin(w.p.yaw),0,cos(w.p.yaw));out.normalize();if(a.fall){a.fall.rest=false;a.fall.life=0;a.fall.quiet=0;a.fall.shove={x:out.x*6*f,y:4.5*f,z:out.z*6*f};continue}if(a.hp<=0)continue
  w.damage(a,Math.round((22+58*c)*f*pow),'storm',true,h,out);wear(w,a,60*f,out);if(a.hp<=0&&a.fall)a.fall.shove={x:out.x*8*f,y:5.5*f,z:out.z*8*f};else if(f>.25)tumble(w,a,out,30+50*c*f,.6+1.6*c*f)}
 for(const b of [...w.beasts||[]]){const h=v(b.x,b.y+.6,b.z),d=h.distanceTo(p);if(d<far+.6&&seen(h))hurtBeast(w,b,Math.round((20+46*c)*clamp(1.2-d/(far+.6))*pow),'storm',sub(h,p).normalize(),'player',h)}
 w.event('ring',c)
}
// ------------------------------------------------------------- the picture
const ringOf=(r,p,rad,n,wide,a,spin,ex,ey,k=5)=>r.ribbon(Array.from({length:n+1},(_,i)=>{const b=i/n*TAU+spin,x=cos(b)*rad,y=sin(b)*rad;return {x:p.x+ex.x*x+ey.x*y,y:p.y+ex.y*x+ey.y*y,z:p.z+ex.z*x+ey.z*y,w:wide*(.55+.45*sin(b*3+spin*5)),a}}),k)
function orb(r,p,S,t,full){
 const e=r.cam.matrixWorld.elements,X=v(e[0],e[1],e[2]),Y=v(e[4],e[5],e[6]);r.puff(p.x,p.y,p.z,S*3.2,0,1,0,0,.55,9);r.puff(p.x,p.y,p.z,S*1.25,0,1,0,0,1.2,9);r.puff(p.x,p.y,p.z,S*.6,0,0,0,0,.9,9)
 ringOf(r,p,S*(1+.03*sin(t*13)),30,S*.09,.95,t*3,X,Y);for(let i=0;i<3;i++){const a=t*(2.1+i*.7)+i*2.1,q=v(cos(a),sin(a*.7)*.8,sin(a)).normalize(),u=v(-q.z,0,q.x).normalize();ringOf(r,p,S*(.82-.12*i),22,S*.05,.7,a,u,q)}
 if(full)ringOf(r,p,S*1.28,34,S*.05,.5+.4*sin(t*9),-t*2,X,Y)
}
export function drawWisps(w,r){
 const p=w.p,t=w.s.time,e=r.cam.matrixWorld.elements
 for(const q of w.wisps||[]){if(q.orb){orb(r,q.p,q.S,t,q.c>=1);if(q.trail.length>2)r.ribbon(q.trail.map((c,i,l)=>({x:c.x,y:c.y,z:c.z,w:q.S*.7*i/l.length,a:.4*i/l.length})),5);continue}
  if(q.trail.length>1)for(const [W,A,o] of [[.045,1,0],[.13,.32,0],[.02,.8,.09],[.02,.8,-.09]])r.ribbon(q.trail.map((c,i,l)=>{const u=i/(l.length-1),s=o*sin(u*9+t*20)*(1-u*.4);return {x:c.x+e[4]*s+e[0]*s*.5,y:c.y+e[5]*s,z:c.z+e[6]*s+e[2]*s*.5,w:W*(.15+.85*u),a:A*u}}),5)
  r.puff(q.p.x,q.p.y,q.p.z,.5,0,1,0,0,1,9);r.puff(q.p.x,q.p.y,q.p.z,.16,0,0,0,0,1.2,9)}
 const X=v(e[0],e[1],e[2]),Y=v(e[4],e[5],e[6]);w.halos=(w.halos||[]).filter(q=>t-q.born<.8)
 for(const q of w.halos){const a=t-q.born,u=a/.8,rad=q.S*(1-Math.exp(-a*5.2)),k=(1-u)**1.4;ringOf(r,q.p,rad,54,.13*q.S*(1-.6*u),1.3*k,q.spin,X,Y);ringOf(r,q.p,rad*1.05,54,.4*q.S*(1-.5*u),.3*k,q.spin+1,X,Y);ringOf(r,v(q.p.x,max(q.p.y-.6,w.land.floor(q.p.x,q.p.z)+.15),q.p.z),rad*1.2,54,.2*q.S,.55*k,-q.spin,v(1,0,0),v(0,0,1));r.puff(q.p.x,q.p.y,q.p.z,q.S*(1.2+1.4*u),0,1,0,0,1.5*(1-u)**3,9)}
 // Light in the hands of whoever carries it.
 if(!p.view&&p.deed?.act==='gather'){const S=orbSize(p.deed.charge)*.36*smooth(0,.16,t-p.deed.born),z=[e[8],e[9],e[10]],c=p.eye.clone().addScaledVector(v(...z),-.62).addScaledVector(Y,-.17);orb(r,c,max(.01,S),t,p.deed.full)}
 else if(p.tool===WISP&&(p.view||p.deed||p.swing)&&!p.mount&&!p.broom&&w.figure&&w.number-w.figureAt<3||p.deed?.act==='gather'){const H=handsOf(w),d=p.deed?.act==='gather'?p.deed:null;for(const h of H)if(h){r.puff(h.x,h.y,h.z,.26,0,1,0,0,.5,9);r.puff(h.x,h.y,h.z,.09,0,0,0,0,.6,9)}
  if(d&&H[0]&&H[1]){const S=orbSize(d.charge)*smooth(0,.16,t-d.born),c=H[0].clone().lerp(H[1],.5);orb(r,c,max(.02,S),t,d.full);for(let i=0;i<9;i++){const u=(t*(.9+.13*i)+i*.37)%1,a=i*2.4+Math.floor(t+i),k=S+(1-u)*1.2,b=v(cos(a)*k,sin(a*1.7)*k*.7,sin(a)*k);r.ribbon([0,.08].map((o,j)=>({x:c.x+b.x*(1-o),y:c.y+b.y*(1-o),z:c.z+b.z*(1-o),w:.009,a:(j?.9:.1)*smooth(0,.25,u)*(1-smooth(.85,1,u))})),5)}}}
}
