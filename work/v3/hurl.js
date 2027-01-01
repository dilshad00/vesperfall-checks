import {v,sin,cos,min,max,clamp,lerp,hypot,dist,smooth,approach,align,mul,at,xf,UP,PI,TAU,add,sub} from './core'
import {acts} from './fight'
import {begin,sweep,share} from './blade'
import {steelOf,handsOf} from './wayfarer'
import {flash,dust} from './strikefx'
import {shake} from './combat'
import {hurtBeast} from './fauna'
import {hurt} from './things'
import {waterNow} from './flood'
import {splash} from './water'
import {gush} from './gore'
import {swordMesh,armsTier,swordAway,enchanted,useArms} from './shops'
import {STORMBLADE} from './swords'
import {drawBrand,skyBolt} from './brand'
import {strikeWall,wallAt,ownerOf,breach,foreseeWalls} from './destroy'
import {isRock,breakRock,stoneSpots,hurtStones} from './quarry'
import {strikeWorks} from './breaking'
import {tumble} from './impact'
import {FIST} from './swords'
import {cloud} from './blast'
import {hostile} from './citizens'
// The sword knows its hand. Hold the blow and the body stands side on; let go and it is thrown,
// end over end, as a thing with weight: it falls, is slowed by the air, bites into wood, earth and
// flesh when the point comes first, and springs off stone. Called, it tears itself loose and is
// drawn back by a force with a limit, so it swings round in a curve, cuts whoever stands in its way,
// climbs over what blocks it, and its weight turns the one who catches it.
//   w.hurled={p,v,f,th,om,phase:'fly'|'stuck'|'lie'|'back',in,born,struck}
// p is the middle of its weight, f the way it flies, th the angle of the blade in that plane.
export const MIDDLE=.5
const TIP=.63,END=.5,G=9.81,g0=v()
export const bladeDir=q=>v(q.f.x*cos(q.th),sin(q.th),q.f.z*cos(q.th))
const ends=q=>{const d=bladeDir(q);return {a:q.p.clone().addScaledVector(d,-END),b:q.p.clone().addScaledVector(d,TIP)}}
export const holdsOn=w=>{const p=w.p;return !p.mount&&!p.broom&&!p.swim&&!w.timber.held&&!w.hold&&!w.setting&&(p.tool===0&&p.armed!==false||p.tool===19)}
// Whoever stands close to the middle of the view is the one that is meant.
function meant(w,far){
 let best=null,least=1;const p=w.p,f=w.forward,see=(o,h)=>{const c=v(o.x,o.y+h,o.z),to=sub(c,p.eye),d=to.dot(f);if(d<1||d>far)return;const off=to.addScaledVector(f,-d).length()/(.45+.075*d);if(off<least&&w.space.line(p.eye,c,.03,null,true)){least=off;best=c;c.who=o}}
 for(const a of w.folk)if(a.hp>0&&!a.fall&&(hostile(w,a)||a===w.focus?.obj))see(a,1.2)
 for(const b of w.beasts||[])if(b.hp>0&&b.kind!=='trout')see(b,.6)
 return best
}
// Where the eye points, up to far away.
export function aimPoint(w,far=95){const p=w.p,f=w.forward,m=meant(w,min(far,60));if(m)return m;for(let d=2;d<far;d+=d<20?.25:.6){const q=p.eye.clone().addScaledVector(f,d);if(q.y<w.land.floor(q.x,q.z)+.03)return q;if(w.space.around(q.x,q.z,.08).some(o=>!o.body&&w.space.contact(q.x,q.z,q.y-.06,.12,.06,o)))return q;for(const a of w.folk)if(a.hp>0&&!a.fall&&hypot(a.x-q.x,a.z-q.z)<.34&&q.y>a.y&&q.y<a.y+1.85)return q;for(const b of w.beasts||[])if(b.hp>0&&hypot(b.x-q.x,b.z-q.z)<.5&&q.y>b.y&&q.y<b.y+1.3)return q}return Object.assign(p.eye.clone().addScaledVector(f,far),{sky:true})}
export function stepHurl(w,dt,input={}){
 const p=w.p,t=w.s.time,s=p.swing,d=p.deed
 if(!w.hurled&&w.s.thrown){const q=w.s.thrown;w.hurled={...q,p:v(...q.p),f:v(...q.f),v:v(),om:0,phase:'stuck',born:t,struck:new Set(),trail:[],far:9,rest:t}}w.s.thrown=null
 // Wherever he goes, and whatever happens to him: it stays where it fell until it is called.
 const H=w.hurled;if(H&&H.zone!==w.s.zone){if(H.phase==='back')w.hurled=null;else if(H.phase==='fly'){H.phase='lie';H.drop=true;H.v.set(0,0,0)}if(H.phase==='held')H.phase='stuck'}
 else if(H?.drop){H.drop=false;H.th=-PI/2;H.p.y=w.land.floor(H.p.x,H.p.z)+.47;H.phase='stuck'}
 // A blow that is held on becomes the stance.
 if(p.tool===0&&!w.hurled&&input.cast&&s?.act&&s.act!=='hurl'&&s.act!=='finish'&&acts[s.act].hit&&!s.next&&share(w)>acts[s.act].hit[1]+.04&&holdsOn(w)&&!p.air){p.swing=null;p.deed={act:'aim',born:t,length:acts.aim.len,face:p.body??p.yaw,goal:p.yaw,k:0};if(p.view===2)p.view=1;w.fx('unsheathe',p.eye,0);w.event('aims',p.id);if(!w.s.threw){w.s.threw=true;w.say('Let go to throw. Attack calls it back.',3)}}
 if(d?.act==='aim'){
  if(p.tool!==0||p.guard||p.air||!holdsOn(w)){p.deed=null}
  else if(!input.cast){const charge=clamp((t-d.born)/.85);p.deed=null;p.swing={...begin(w,'hurl'),near:null,goal:p.yaw,face:d.face,k:hypot(p.vx,p.vz)>1?1:.6,charge,move:'over'};w.fx('swish',p.eye)}
 }
 if(d?.act==='call'&&!w.hurled)p.deed=null
 if(w.hurled&&w.hurled.zone===w.s.zone)fly(w,dt)
}
export function letFly(w,s){
 const p=w.p,m=steelOf(w);if(w.hurled||!m)return;const hand=xf(m,v(0,FIST,0)),dir=sub(xf(m,UP),xf(m,g0)).normalize(),from=hand.clone().addScaledVector(dir,MIDDLE-FIST),goal=aimPoint(w),S=lerp(20,35,s.charge??.6),o=goal.who,lead=o&&(o.speed||0)>.15?min(1.2,goal.distanceTo(from)/S):0
 // Whoever walks is met where he will be.
 if(lead){goal.x+=sin(o.yaw||0)*o.speed*lead;goal.z+=cos(o.yaw||0)*o.speed*lead}
 const to=sub(goal,from),far=max(1.5,to.length()),T=far/S
 const vel=to.multiplyScalar(1/T);// Into the empty sky it goes as it is thrown, and falls where it must.
 if(goal.sky)vel.setLength(S);else vel.y+=.5*G*T+.0022*S*far*.5;const h=hypot(vel.x,vel.z)||1,f=v(vel.x/h,0,vel.z/h)
 // Whoever throws well chooses the turn so that the point arrives first.
 const th=Math.atan2(dir.y,dir.x*f.x+dir.z*f.z),air=goal.sky?(vel.y+Math.sqrt(vel.y*vel.y+3*G))/G:T,last=Math.atan2(vel.y-G*air,h),n=max(1,Math.round(air*1.9)),om=(last-th-n*TAU)/air
 w.hurled={p:from,v:vel,f,th,om,phase:'fly',tier:armsTier(w.s,'sword'),born:w.s.time,zone:w.s.zone,struck:new Set(),trail:[],far};p.edge-=.5;w.fx('swish',p.eye,0);w.fx('gale',p.eye,0);shake(w,.22);w.kick=.7;w.hook.vibrate?.(22);w.event('hurled',S)
}
export function callBack(w){
 const q=w.hurled,p=w.p;if(!q||q.phase==='back'||!swordAway(w))return false
 // From another country, or from the far end of this one, it comes over the horizon.
 const away=q.zone!==w.s.zone,off=away?999:hypot(q.p.x-p.x,q.p.z-p.z);if(off>150){const a=away?p.yaw:Math.atan2(q.p.x-p.x,q.p.z-p.z);q.zone=w.s.zone;q.in=q.thing=null;q.p.set(p.x+sin(a)*(w.s.zone===1?6:130),p.y+(w.s.zone===1?2.2:26),p.z+cos(a)*(w.s.zone===1?6:130));q.v.set(0,0,0)}q.drop=q.up=false;q.by=null;q.tug=q.phase==='stuck'?.2:.05;q.phase='back';q.at=w.s.time;q.struck=new Set();q.slow=0;if(!p.mount&&!p.broom&&!p.swim)p.deed={act:'call',born:w.s.time,length:acts.call.len,face:p.body??p.yaw,goal:p.yaw};w.fx('spell',p.eye,0);w.event('called',p.id);return true
}
const wooden=(w,o)=>o.rad?!o.stone:!/stone|wall|rock|tower|castle/.test(o.id||'')&&!['stone'].includes(o.mat)
function strike(w,q,o,where,vel){
 const S=vel.length(),dir=vel.clone().normalize(),lead=bladeDir(q).dot(dir),k=lead>.35?1:.5,back=q.phase==='back';q.struck.add(o)
 const power=Math.round((back?26+S*1.6:20+S*1.75)*(back?1:k)*(w.s.fang?1.25:1)*(q.tier===STORMBLADE?3:1));if(q.tier===STORMBLADE)skyBolt(w,where,back?.5:1);flash(w,where,dir,back?.9:1.25);dust(w,where,dir,.9);w.fx('chop',where,0);w.halt=max(w.halt||0,back?.016:.07);w.hook.vibrate?.(26)
 if(o.kind)hurtBeast(w,o,power,'blade',dir,'player',where);else{w.damage(o,power,'blade',true,where,dir);if(o.hp>0&&!o.tumble&&S>24&&!back)tumble(w,o,dir,30+S,.25)}
 w.event('hurlhit',o.id);return lead
}
function stickIn(w,q,o,where){
 // From now on it goes where that body goes, seen from its breast.
 const c=anchor(o),d=bladeDir(q);q.phase='stuck';q.in=o;q.off=turned(sub(q.p,c),-o.yaw);q.dir=turned(d,-o.yaw);q.v.set(0,0,0);q.om=0;void where
}
const turned=(p,a)=>v(p.x*cos(a)+p.z*sin(a),p.y,-p.x*sin(a)+p.z*cos(a))
const anchor=o=>o.fall?.points?v(...o.fall.points[1]):o.tumble?.s?.points?v(...o.tumble.s.points[1]):v(o.x,o.y+(o.kind?.6:1.1),o.z)
export const setDir=(q,d)=>{const h=hypot(d.x,d.z);if(h>.05){const s=d.x*q.f.x+d.z*q.f.z<0?-1:1;q.f.set(d.x/h*s,0,d.z/h*s);q.th=Math.atan2(d.y,h*s)}else q.th=d.y>0?PI/2:-PI/2}
function fly(w,dt){
 const q=w.hurled,p=w.p,t=w.s.time
 if(q.phase==='held')return
 if(q.phase==='stuck'||q.phase==='lie'){
  if(q.in){const o=q.in,c=anchor(o),y=o.fall?q.yawAt??=o.yaw:o.yaw;q.p.copy(c).add(turned(q.off,y));setDir(q,turned(q.dir,y))}
  if(q.thing){const b=q.thing;if(b.gone){q.thing=null;q.phase='fly';q.om=-3}else{const m=w.loose.matrix(b);q.p.copy(xf(m,q.off));setDir(q,sub(xf(m,add(q.off,q.dir)),q.p))}}
  // What it stuck in may be carried off, buried or gone: then it falls out.
  const o=q.in;if(o&&(o.kind?!(w.beasts||[]).includes(o):o.buried||o.gone||o.wrapped)){q.in=null;q.phase='fly';q.v.set(0,.5,0);q.om=-3;return}
  // The enchanted one does not lie about. It rises and plants itself.
  if(q.tier===STORMBLADE&&q.phase==='lie'){q.phase='stuck';q.th=-PI/2;q.p.y=w.land.floor(q.p.x,q.p.z)+.47;q.struckEarth=false}
  if(q.tier===STORMBLADE&&!q.struckEarth){q.struckEarth=true;if(!o)skyBolt(w,q.p.clone().addScaledVector(bladeDir(q),.5),1.15)}return
 }
 q.trail.push(q.p.clone());if(q.trail.length>16)q.trail.shift()
 const back=q.phase==='back',N=4,h=dt/N
 if(back&&q.tug>0){
  // It shakes itself loose first.
  q.tug-=dt;q.th+=.12*sin(t*90);if(q.tug<=0){const o=q.in;if(o&&o.hp!==undefined&&!o.kind){const d=sub(p,q.p).setY(0).normalize();if(o.hp>0){w.damage(o,13,'blade',true,q.p.clone(),d)}else if(!w.silent)gush(w,o,'chest',d,30,{at:q.p.clone()})}if(!q.in)dust(w,q.p,v(0,1,0),.6);q.in=q.thing=null;q.v=sub(v(p.x,p.y+1.3,p.z),q.p).normalize().multiplyScalar(4);q.v.y+=3.2;w.fx('unsheathe',q.p,0)}return
 }
 for(let i=0;i<N&&w.hurled;i++){
  const was=ends(q)
  if(back){
   const near=dist(q.p,p)<5,hand=near&&handsOf(w)[0]?handsOf(w)[0].clone():v(p.x-.3*cos(p.yaw),p.y+1.35,p.z+.3*sin(p.yaw)),to=sub(hand,q.p),d=to.length();q.slow+=h
   // Something stands between: it climbs until the way is free.
   if(q.look==null||t>q.look){q.look=t+.09;q.blocked=t<(q.hard||0)&&d>2&&!w.space.line(q.p,hand,.05,null,true)}
   if(w.number%6===0&&i===0&&!w.silent)foreseeWalls(w,q.p.clone(),to.clone().normalize().multiplyScalar(24),0,min(.7,d/24))
   if(q.blocked&&q.slow<4){to.y+=min(9,3+d*.35);to.normalize().multiplyScalar(d)}
   const speed=min(38,7+d*4.2+10*q.slow),want=to.multiplyScalar(speed/max(.01,to.length())),a=want.sub(q.v).multiplyScalar(11),l=a.length(),most=150+120*q.slow;if(l>most)a.multiplyScalar(most/l);q.v.addScaledVector(a,h)
   const H=hypot(q.v.x,q.v.z);if(H>1){const f=v(q.v.x/H,0,q.v.z/H);if(f.dot(q.f)<0){q.th=PI-q.th;q.f.multiplyScalar(-1)}q.f.lerp(f,min(1,h*14)).setY(0).normalize()}
   // Hilt first at the end, whirling before.
   const eta=d/max(4,q.v.length());if(eta<.2){const goal=PI*.62;let e=(goal-q.th)%TAU;if(e>PI)e-=TAU;if(e<-PI)e+=TAU;q.th+=e*min(1,h/max(.02,eta))}else{q.om=approach(q.om,-17,5,h);q.th+=q.om*h}
   if(d<.42||d<1.1&&eta<.045){caught(w,q);return}
  }else{q.v.y-=G*h;q.v.multiplyScalar(1-.0022*q.v.length()*h);q.th+=q.om*h}
  const pool=w.s.zone?null:waterNow(q.p.x,q.p.z);if(pool&&q.p.y<pool.y&&w.land.floor(q.p.x,q.p.z)<pool.y-.05){if(!q.wet){q.wet=true;splash(w,q.p,1.1,pool.y)}if(!back){q.v.multiplyScalar(Math.exp(-5*h));q.om*=Math.exp(-3*h)}}else if(q.wet&&back){q.wet=false;if(pool)splash(w,q.p,.7,pool.y)}
  q.p.addScaledVector(q.v,h);const now=ends(q);let done=false
  sweep(w,{a:was.a,b:was.b},{a:now.a,b:now.b},h,{skip:q.struck},(o,where)=>{if(done||q.struck.has(o))return;const vel=q.v.clone(),lead=strike(w,q,o,where,vel);if(back)q.v.multiplyScalar(.78);else if(lead>.35){stickIn(w,q,o,where);done=true}else{q.v.multiplyScalar(-.22);q.v.y+=2;q.om*=-.5}})
  if(done)return;if(meet(w,q,was,now,back,h))return
 }
}
// Trees, walls, things and the ground.
function meet(w,q,was,now,back,h){
 const dir=bladeDir(q),S=q.v.length(),lead=S>.1?dir.dot(q.v)/S:0
 // Whirling home, the whole blade counts, not only its point.
 if(back&&w.loose)for(const b of [...w.loose.near(q.p.x,q.p.z,.9)]){if(b.gone||b===w.hold?.b||q.struck.has(b)||b.spec.scrap)continue;const u=clamp(sub(b.c,now.a).dot(dir)/(END+TIP)),at0=now.a.clone().addScaledVector(dir,u*(END+TIP));if(at0.distanceTo(b.c)>b.rad*.72+.06)continue;q.struck.add(b);const d=q.v.clone().normalize();w.loose.kick(b,at0,q.v.x*1.1,q.v.y*1.1+.6,q.v.z*1.1);hurt(w,b,1e5,d);flash(w,at0,d,.7);dust(w,at0,d,.9);w.fx('chop',at0,9);shake(w,.13*max(.3,1-dist(at0,w.p)/28));q.v.multiplyScalar(.95)}
 const way=sub(now.b,was.b),far=way.length();if(w.loose&&far>.01){const r=w.loose.ray(was.b,way.clone().normalize(),far+.03);if(r&&!q.struck.has(r.b)&&r.b!==w.hold?.b){const b=r.b;q.struck.add(b);w.loose.kick(b,r.p,q.v.x*1.25,q.v.y*1.25+.6,q.v.z*1.25);flash(w,r.p,q.v.clone().multiplyScalar(-.04),.6);w.fx('chop',r.p,3);const heavy=b.spec.mass>9&&b.spec.mat==='wood'&&!b.spec.scrap;hurt(w,b,back?1e5:16+S*.7,q.v.clone().normalize());;if(!back&&heavy&&lead>.35&&!b.gone){const inv=w.loose.matrix(b).clone().invert();q.phase='stuck';q.thing=b;q.off=xf(inv,q.p);q.dir=sub(xf(inv,add(q.p,dir)),q.off);return true}q.v.multiplyScalar(back?.94:b.spec.mass>30?.35:.75)}}
 for(const [pt,f] of [[now.b,1],[q.p,0],[now.a,-1]]){
  const o=w.space.around(pt.x,pt.z,.07).find(o=>!o.body&&w.space.contact(pt.x,pt.z,pt.y-.05,.1,.06,o));if(!o)continue
  const c=w.space.contactSphere(pt,.12,o),n=c?v(c.n.x,c.n.y,c.n.z):q.v.clone().normalize().multiplyScalar(-1);if(q.v.dot(n)>=0)continue
  // On the way home nothing stops it that can be broken.
  if(back){if(t0(w,q,'cut',.05)&&plough(w,q,o,pt)){q.cut=w.s.time;break}if(q.ploughed?.has(o)||w.s.time-(q.cut??-9)<.07)continue;q.hard=w.s.time+1.2}
  if(!back&&f===1&&lead>.4&&S>6&&wooden(w,o)){
   if(o.rad&&!o.felled)w.timber.chop(o,w.p,.9);else{const h0=wallAt(w,pt.clone().addScaledVector(q.v,-.02),q.v.clone().normalize(),.9);if(h0)strikeWall(w,h0.obj,h0.pos,16,'player',q.v.clone().normalize())}
   q.p.addScaledVector(dir,.1);q.phase='stuck';q.v.set(0,0,0);flash(w,pt,dir.clone().multiplyScalar(-1),.7);w.fx('chop',pt,9);shake(w,.15*max(0,1-dist(pt,w.p)/30));return true}
  // Stone throws it back.
  if(t0(w,q)){flash(w,pt,n,.85);w.fx(wooden(w,o)?'chop':'tap',pt,4);q.rang=w.s.time}
  const into=q.v.dot(n);q.v.addScaledVector(n,-into*(back?1.05:1.34));if(!back){q.v.multiplyScalar(.62);q.om=-q.om*.55+4*f}q.p.addScaledVector(n,max(.02,c?c.d*.6:.03));void h;break
 }
 for(const [pt,f] of [[now.b,1],[now.a,-1]]){const y=w.land.floor(pt.x,pt.z);if(pt.y>=y)continue
  if(back){q.v.y=max(q.v.y,2.5);q.p.y+=y-pt.y;break}
  const soft=w.land.deck(pt.x,pt.z)==null;if(f===1&&lead>.3&&S>5){q.p.addScaledVector(dir,soft?.16:.05);q.phase='stuck';q.v.set(0,0,0);if(soft)dust(w,pt,v(0,1,0),1);w.fx(soft?'land':'chop',pt,6);return true}
  q.p.y+=y-pt.y+.005;if(q.v.y<0)q.v.y*=-.28;q.v.x*=.6;q.v.z*=.6;q.om*=-.4;if(S>3)w.fx('tap',pt,2);if(S<2.2){q.phase='lie';const a=Math.round(q.th/PI)*PI;q.th=a;q.p.y=w.land.floor(q.p.x,q.p.z)+.035;return true}}
 return false
}
const t0=(w,q,k='rang',gap=.12)=>w.s.time-(q[k]??-1)>gap
// Called home it goes straight through what stands between: trees fall, boulders burst, walls are torn
// open where it passes, and what people have built breaks. False: this cannot be broken (hill, keep).
function plough(w,q,o,pt){
 const done=q.ploughed??=new Set(),dir=q.v.clone().normalize();if(done.has(o))return true;let ok=false,big=.3
 if(isRock(o)){breakRock(w,o,true);ok=true;big=.55}
 else if(o.rad&&!o.stone&&!o.felled){w.timber.chop(o,{x:o.x-dir.x*2,y:o.y,z:o.z-dir.z*2},99);ok=true;big=.45}
 else{const h=ownerOf(w,o);if(h){const calm=w.p.shake;breach(w,h,h.mat?xf(h.mat.clone().invert(),pt):pt,.55,'player',dir);w.p.shake=calm;ok=true;big=.5}
  else if(strikeWorks(w,pt,1e5,{r:.7,dir}))ok=true
  else{const s=stoneSpots(w).find(([,c,r])=>c.distanceTo(pt)<r+.7);if(s){hurtStones(w,s[0],1e5,pt);ok=true}}}
 if(!ok)return false
 done.add(o);flash(w,pt,dir,1.25);dust(w,pt,dir,1.8);w.fx(wooden(w,o)?'chop':'tap',pt,12);shake(w,big*.5*max(.25,1-dist(pt,w.p)/32));w.kick=max(w.kick||0,.15);w.hook.vibrate?.(18);q.v.multiplyScalar(.9);w.event('ploughed',o.id);return true
}
function caught(w,q){
 const p=w.p,vel=q.v.clone();w.hurled=null;p.deed=null;w.fx('parry',p.eye,0);w.hook.vibrate?.(32);shake(w,.17);w.kick=max(w.kick||0,.25);const c=handsOf(w)[0]||v(p.x,p.y+1.3,p.z);flash(w,c,vel.clone().multiplyScalar(.03),.6,1)
 // Its momentum goes into the arm, and the arm into the body.
 if(!p.mount&&!p.broom&&!p.swim){p.vx+=vel.x*.1;p.vz+=vel.z*.1;if(p.tool===0&&!p.swing&&!p.dodge&&!p.air){const l=hypot(vel.x,vel.z)||1,push={x:vel.x/l,z:vel.z/l};p.swing={...begin(w,'grab'),near:null,goal:p.view?Math.atan2(-push.x,-push.z):p.yaw,k:clamp(vel.length()/24,.55,1.25),push,move:'back',hit:true};for(const s of [-1,1])dust(w,v(p.x+s*.14,p.y+.06,p.z),v(push.x,.3,push.z),.75);w.fx('land',v(p.x,p.y,p.z),0)}}
 w.event('caught',p.id)
}
// ------------------------------------------------------------- the picture
export function drawHurled(w,r){
 const q=w.hurled,p=w.p,t=w.s.time;if(p.deed?.act==='aim'){const k=smooth(0,.85,t-p.deed.born);r.mark=k}
 if(!q||q.zone!==w.s.zone)return;const d=bladeDir(q);if(q.strain>t)d.add(v(.012*sin(t*71),0,.012*sin(t*83))).normalize();const side=v(q.f.z,0,-q.f.x),mesh=swordMesh(q.tier??armsTier(w.s,'sword')),base=q.p.clone().addScaledVector(d,-MIDDLE),M=align(base,q.p,side,0),storm=q.tier===STORMBLADE;r.draw(mesh,M,q.p,1.2,1,true,1.15);if(storm)drawBrand(w,r,M,q.strain>t||q.phase==='held'?1.5:1)
 const live=q.phase==='fly'||q.phase==='back',tone=storm?12:q.phase==='back'?5:1;if(live&&q.trail.length>2)for(const [W,A] of [[.035,.9],[.12,.28]])r.ribbon([...q.trail,q.p].map((c,i,l)=>({x:c.x,y:c.y,z:c.z,w:W*(.2+.8*i/l.length),a:A*(i/l.length)**1.5})),tone)
 // The runes glow when it is far from its hand.
 const g=q.phase==='back'?1:.45+.2*sin(t*3);if(!storm)for(const s of [-.12,.12,.36])r.puff(q.p.x+d.x*s,q.p.y+d.y*s,q.p.z+d.z*s,.16,0,1,0,0,.4*g,9)
 if(q.phase==='back'&&w.number%2===0&&!w.silent)cloud(w,{p:q.p.clone(),v:v(0,.2,0),born:t,life:.35,r0:.05,r1:.16,kind:9,tint:1,alpha:.35})
}
// Walked up to and taken by the hand.
export const withinHand=w=>{const q=w.hurled;return q&&q.zone===w.s.zone&&['stuck','lie','held'].includes(q.phase)?q:null}
export function takeUp(w){
 const q=withinHand(w),p=w.p;if(!q||p.mount||p.broom||w.hold||w.timber.held)return false;const o=q.in;w.hurled=null;if(q.tier!=null&&q.tier!==armsTier(w.s,'sword'))useArms(w,'sword',q.tier)
 if(o&&o.hp!==undefined&&!o.kind&&o.hp<=0&&!w.silent)gush(w,o,'chest',v(0,1,0),20,{at:q.p.clone()});p.tool=0;p.armed=true;p.calm=w.s.time;p.deed=null;w.fx('unsheathe',q.p,0);dust(w,q.p,v(0,1,0),.6);if(enchanted(w))skyBolt(w,v(p.x,p.y+1.9,p.z),.7,false);w.hook.vibrate?.(28);w.event('taken',p.id);return true
}
// For the saved game.
export const keepThrown=w=>{const q=w.hurled,g=a=>[a.x,a.y,a.z];if(!q||q.phase==='back')return null;const loose=q.in||q.thing||q.phase==='fly',y=loose&&q.zone===w.s.zone?w.land.floor(q.p.x,q.p.z)+.47:q.p.y;return {p:[q.p.x,y,q.p.z],f:g(q.f),th:loose?-PI/2:q.th,tier:q.tier??armsTier(w.s,'sword'),zone:q.zone,struckEarth:true}}
