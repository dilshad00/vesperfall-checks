import {v,at,add,sub,scale,mix,clamp,lerp,smooth,min,max,abs,sin,cos,hypot,PI,TAU,floor,rng,tint} from './core'
import {Mesh,MAT as M} from './mesh'
import {costOf,MATTER} from './equipment'
import {palmOf} from './magic'
import {settleOn,clod,mudLump,C,crater} from './dirt'
import {waterNow} from './flood'
import {tumble} from './impact'
import {cloud} from './blast'
import {hostile} from './citizens'
import {hurtBeast} from './fauna'
import {tremble,shake} from './combat'
import {aimFor} from './above'
import {isChild} from './kin'
import {prop} from './props'
import {remember} from './citizens'
import {quench} from './breaking'
import {shock} from './shock'
// Matter. One spell with four sides. Hold to take hold of the thing itself, let
// go to let it go: earth out of the ground, water out of a pool, the air as a
// whirl, and what grows. A tap is the quiet use of the same: earth settles
// level, water drains away, air carries you up, flowers open.
export const forms=[
 {id:'earth',name:'Earth',hue:'#c98b52',what:'Hold to lift the ground, let go to throw it. Tap to level a hole.'},
 {id:'water',name:'Water',hue:'#5fb7ef',what:'Hold to lift the water you look at, let go to throw it. Tap to push it aside.'},
 {id:'air',name:'Air',hue:'#d6f0ee',what:'Hold for a whirlwind that goes where you look. Tap to leap.'},
 {id:'nature',name:'Nature',hue:'#7ed957',what:'Hold, and trees grow back, grass and flowers spread. Tap for a handful of green.'}
]
export const formOf=s=>forms[s.matter||0]
const R=Math.random,span=(a,b)=>a+(b-a)*R()
// How large it is: the ball of earth, the ball of water. Neither has an upper limit.
export const lumpSize=load=>load<1?.12+.29*Math.cbrt(load):.41*Math.cbrt(load)**1.28
export const waterSize=load=>.95*Math.cbrt((load||.01)*.26)
// Held drops beyond this number are not made any more: those there are grow heavier.
const HELD=900
// Where the eye meets the ground or a wall.
export function markOf(w,far=11){const o=w.p.eye,d=w.forward;for(let t=.5;t<far;t+=.18){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t,q=waterNow(x,z);if(q&&y<q.y)return {x,y:q.y,z,t,water:true};if(y<w.land.floor(x,z)+.03)return {x,y:w.land.floor(x,z),z,t};for(const b of w.space.around(x,z,.06))if(!b.body&&!b.felled&&w.space.contact(x,z,y-.05,.1,.06,b))return {x,y,z,t,wall:true}}const x=o.x+d.x*far,z=o.z+d.z*far;return {x,y:o.y+d.y*far,z,t:far,none:true}}
// The larger it is, the farther off and the higher it hangs, so that one still sees where one goes.
export const orbAt=w=>{const p=w.p,load=w.cast?.load||0,wet=w.s.matter===1,S=wet?waterSize(load):lumpSize(load),more=max(0,S-(wet?.6:.4)),q=p.eye.clone().addScaledVector(w.forward,(p.view?2.1:1.75+(wet?.6+min(.5,.34*load):0))+more*1.02).add(v(0,(p.view?.75:wet?.24:.12)+more*.95,0));q.y=max(q.y,w.land.floor(q.x,q.z)+S*.9);return q}
// ---- a tap
export function tapMatter(w){
 const p=w.p,f=formOf(w.s),m=markOf(w,8);if(w.s.zone&&f.id!=='air')return w.say('Only in the open country.')
 if(f.id==='nature'){if(m.none||m.wall)return w.say('Look at the ground.');if(!growAt(w,m.x,m.z,.75))return w.say(w.land.dirt.closed(m.x,m.z)?'Nothing grows on stone.':'It is green here already.');p.mana-=9;w.fx('bloom',v(m.x,m.y,m.z),0);w.event('bloom',1);return}
 p.mana-=costOf(w.s,MATTER)*.6
 if(f.id==='air'){if(p.mount)w.ride();p.vy=max(p.vy||0,0)+8.4;p.air=true;p.airBorn=w.s.time;p.y+=.05;(w.puffs2??=[]);for(let i=0;i<9;i++){const a=i*TAU/9;cloud(w,{p:v(p.x+sin(a)*.3,p.y+.1,p.z+cos(a)*.3),v:v(sin(a)*4,.6,cos(a)*4),born:w.s.time,life:.6,r0:.15,r1:.7,heat:0,cool:0,kind:1,alpha:.3,drag:3})}w.fx('gale',p.eye,0);w.event('leap',1);return}
 if(m.none)return w.say('Look at the ground.')
 if(f.id==='earth'){(w.levels??=[]).push({x:m.x,z:m.z,R:2.7,born:w.s.time,done:0});w.fx('rumble',v(m.x,m.y,m.z),0);w.event('level',[m.x,m.z]);return}
 // Pushed aside it is still the same water.
 const F=w.flood,d=w.drops;if(!F||!d)return;F.wish=3;F.ensure(p.x,p.z);let got=0;for(let i=0;i<420;i++){const q=F.take(m.x,m.z,1.5,.001);if(!q)continue;const x=q.x-m.x,z=q.z-m.z,l=hypot(x,z)||.1,u=span(2.6,4.4);if(d.add(q.x,q.y+.04,q.z,x/l*u,span(1,2.6),z/l*u,q.V)<0)break;got+=q.V}
 if(got<.01)return w.say('There is no water here.',1.2);w.ripples?.drop(m.x,m.z,.12,.9);w.fx('splash',v(m.x,m.y,m.z),0);w.event('parted',got)
}
// ---- while it is held
// Where the water comes from: what one looks at, or else what is still left near the place it came from last.
function wellOf(w,c,m,beat){
 const F=w.flood,kind=(x,z)=>w.land.wet(x,z,.01)?waterNow(x,z)?.still||'sea':F.depth(x,z)>.012?'loose':null;if(!m.none&&(m.water||F.depth(m.x,m.z)>.012))return c.well={x:m.x,z:m.z,of:kind(m.x,m.z)}
 const s=c.well;if(!s)return null;if(kind(s.x,s.z)===s.of)return s;if(!beat||s.of==='sea')return null
 for(let l=.6;l<(s.of==='loose'?3.5:34);l+=.7+l*.03)for(let i=0,n=8+l*2|0;i<n;i++){const a=(i+R())/n*TAU,x=s.x+sin(a)*l,z=s.z+cos(a)*l;if(kind(x,z)===s.of)return c.well={x,z,of:s.of}}return null
}
export function holdMatter(w,c,dt){
 const p=w.p,t=w.s.time,f=c.form??=formOf(w.s),m=c.mark=markOf(w,f.id==='air'?22:f.id==='water'?26:11),ball=c.ball=orbAt(w);c.load??=0;aimFor(w)
 if(w.s.zone&&f.id!=='air'){if(!c.told){c.told=1;w.say('Only in the open country.')}return true}
 const beat=t>=(c.next||0);if(beat){c.next=t+.1;tremble(w,.008)}
 if(f.id==='earth'){
  // It keeps on coming as long as the spell is held. Where the hole is as deep as it can be, the rim is taken, wider and wider.
  // Whoever looks away, or into the depth of the hole, goes on drawing from where it began.
  const from=!m.none&&!m.wall&&!m.water&&!(c.from&&hypot(m.x-c.from.x,m.z-c.from.z)<(c.reach||0)+2)?m:c.from;if(beat&&from){const wide=.62+.1*min(5,Math.cbrt(c.load)),reach=c.reach||0;let V=0,x=from.x,z=from.z;for(let n=0;n<5&&!(V>.004);n++){const a=R()*TAU,l=reach*Math.sqrt(R());x=from.x+sin(a)*l;z=from.z+cos(a)*l;if(n&&hypot(x-p.x,z-p.z)<wide+1.1)continue;V+=max(0,w.land.dirt.scoop(x,z,wide,.055))}c.reach=V>.004+.01*min(1,c.load)?max(0,reach-.02):min(14,reach+.3);if(V>0){c.from??={x:from.x,z:from.z};if(from===m)c.from={x:m.x,z:m.z};c.load+=V;c.flow=t;settleOn(w,x,z,2.5);c.dug={x,z,y:w.land.floor(x,z)};if(w.number%3===0)w.fx('dig',v(x,c.dug.y,z),3);w.wilds.refresh(x,z,(o,force)=>w.timber.fall(o,p,force,o.p))}else if(!c.told){c.told=1;w.say('Stone does not listen.',1.2)}}
  if(t>(c.hum||0)){c.hum=t+1.1;w.fx('rumble',ball,0)}p.mana=max(0,p.mana-dt*(c.load<.85?15:4))
 }else if(f.id==='water'){
  // Only water that is there can be lifted, drop by drop, from where it lies.
  const F=w.flood,d=w.drops;if(F&&d){F.wish=3;if(beat&&(m.water||F.depth(m.x,m.z)>0))F.ensure(p.x,p.z);w.orb={x:ball.x,y:ball.y,z:ball.z,seen:t,r:waterSize(c.load)};c.load=d.volume(1)
   const s=wellOf(w,c,m,beat);if(s)for(let n=0;n<6;n++){const full=(c.held||0)>=HELD,q=F.take(s.x,s.z,.8+.35*Math.cbrt(c.load),c.load<.3?.001:.0018*(1+min(5,c.load)+.12*c.load));if(!q)continue;if(full||d.add(q.x,q.y+.05,q.z,span(-.4,.4),span(2.4,3.8),span(-.4,.4),q.V,1)<0){if(!d.swell(q.V))break}else c.held=(c.held||0)+1;c.load+=q.V;c.flow=t;if(n<2)w.ripples?.drop(q.x,q.z,.03,.2)}}
  if(!c.told&&c.load<.004&&t-c.born>.6){c.told=1;w.say('Look at water to lift it.',1.4)}
  if(t>(c.hum||0)&&t-(c.flow||-9)<.3){c.hum=t+.7;w.fx('splash',v(m.x,m.y,m.z),0)}p.mana=max(0,p.mana-dt*(t-(c.flow||-9)<.2?8:3))
 }else if(f.id==='air'){
  const q=c.whirl??={x:p.x+sin(p.yaw)*2.5,z:p.z+cos(p.yaw)*2.5,k:0},dx=m.x-q.x,dz=m.z-q.z,l=hypot(dx,dz)||1,s=min(l,7.5*dt);q.x+=dx/l*s;q.z+=dz/l*s;q.k=min(1,q.k+dt*1.1);q.y=w.land.floor(q.x,q.z);w.whirl=q;q.seen=t;whirl(w,q,dt);if(t>(c.hum||0)){c.hum=t+.8;w.fx('gale',v(q.x,q.y+1,q.z),0)}p.mana-=dt*19
 }else{
  if(t>(c.grow||0)){c.grow=t+.24;if(!m.none){growAt(w,m.x,m.z);for(const a of w.folk)if(a.hp>0&&a.hp<100&&hypot(a.x-m.x,a.z-m.z)<1.8&&!hostile(w,a))a.hp=min(100,a.hp+2)}}
  if(t>(c.hum||0)){c.hum=t+.9;w.fx('bloom',v(m.x,m.y,m.z),0)}p.mana-=dt*14
 }
 return true
}
// ---- when it is let go
export function dropMatter(w,c){
 const p=w.p,f=c.form||formOf(w.s),t=w.s.time;if(f.id==='air'&&c.whirl){const q=c.whirl;w.whirl=null;w.fx('gale',v(q.x,q.y+1,q.z),0);for(const b of w.loose?.near(q.x,q.z,3)||[]){const d=sub(b.c,v(q.x,b.c.y,q.z)).normalize();w.loose.wake(b);b.vx+=d.x*5*q.k;b.vy+=2.5*q.k;b.vz+=d.z*5*q.k}return}
 if(!(c.load>.02))return
 // Down to earth again: thrown as far as one looks.
 if(f.id==='water')return cast(w,c)
 const from=c.ball||orbAt(w),m=markOf(w,17),to=v(m.x,m.y,m.z),d=to.distanceTo(from),T=clamp(d/15,.16,1.1),vel=to.clone().sub(from).multiplyScalar(1/T);vel.y+=4.9*T;(w.masses??=[]).push({kind:f.id,p:from.clone(),v:vel,load:c.load,born:t,seed:R()*99});p.swing={born:t-.25,length:.6,tool:MATTER,hit:true};w.fx('lob',p.eye,0);shake(w,min(.8,.1+.2*c.load))
}
// The drops that were held all get the same push, and keep a little of their own.
function cast(w,c){
 const d=w.drops,m=markOf(w,17),from=c.ball||orbAt(w),to=v(m.x,m.y+.3,m.z),T=clamp(to.distanceTo(from)/13,.2,1.05),a=to.sub(from).multiplyScalar(1/T);a.y+=4.9*T;w.orb=null
 for(let i=0;i<d.n;i++)if(d.kind[i]===1){d.kind[i]=2;d.age[i]=0;d.u[i]=a.x+d.u[i]*.22;d.w[i]=a.y+d.w[i]*.22;d.q[i]=a.z+d.q[i]*.22}
 w.p.swing={born:w.s.time-.25,length:.6,tool:MATTER,hit:true};w.fx('lob',w.p.eye,0);w.fx('splash',from,0);shake(w,min(.8,.08+.3*c.load))
}
// Whoever stands in the way gets the weight of it.
function soaked(w,a,q){
 const s=hypot(q.x,q.z)/(q.V||1);if(a.burning>w.s.time)a.burning=0;if(q.V<.02)return;const foe=hostile(w,a);if(!foe&&!a.wetAt){remember(a,'You soaked me to the skin.');a.wetAt=w.s.time}
 if(q.V*s>.35&&!isChild(w.s,a))tumble(w,a,v(q.x,0,q.z).normalize(),16+60*Math.min(.6,q.V*s*.25),.35)
}
const nearFolk=(w,x,y,z,r)=>w.folk.filter(a=>a.hp>0&&hypot(a.x-x,a.z-z)<r&&abs(a.y+1-y)<2.2)
function land(w,q){
 const {x,y,z}=q.p,big=Math.cbrt(q.load),r=q.load<1?.6+q.load*1.1:1.7*big,d=q.v.clone().setY(0).normalize()
 {
  w.land.dirt.pour(x,z,q.load*.62,q.load<1?.45+.35*q.load:.8*big**1.2);for(let i=0;i<16;i++)w.land.dirt.fling(x+span(-.2,.2),y+.25,z+span(-.2,.2),d.x*2+span(-2.4,2.4),span(1.4,3.6),d.z*2+span(-2.4,2.4),q.load*.38/16);if(q.load>1.6){shock(w,v(x,y+.3,z),min(1.5,.32*big),'player');w.fx('rumble',v(x,y,z),0);w.fx('land',v(x,y,z),12);shake(w,min(1,.25*big))}settleOn(w,x,z,r+2);w.fx('thump',v(x,y,z),0);w.fx('dig',v(x,y,z),14)
 }
 for(const a of nearFolk(w,x,y,z,r+.5)){if(isChild(w.s,a)){a.scared=w.s.time+6;continue}if(q.kind==='earth'&&q.load>.12)w.damage(a,Math.round(min(190,9+34*q.load)),'timber',true,v(a.x,a.y+1.1,a.z),d);else if(!hostile(w,a)){remember(a,'You soaked me to the skin.')}if(a.hp>0&&q.load>.25)tumble(w,a,d,min(90,26+24*q.load),.5);if(a.burning>w.s.time)a.burning=0}
 for(const b of [...w.beasts||[]])if(b.hp>0&&hypot(b.x-x,b.z-z)<r+.6)hurtBeast(w,b,q.kind==='earth'?Math.round(min(200,8+26*q.load)):2,'blow',d,'player',v(b.x,b.y+.5,b.z))
 for(const b of w.loose?.near(x,z,r+.4)||[]){w.loose.wake(b);const k=min(5,7*q.load/max(.6,b.spec.mass**.4));b.vx+=d.x*k;b.vy+=1.2*k*.5;b.vz+=d.z*k}
}
export function douse(w,x,y,z,r){quench(w,x,y,z,r);
 for(const [k,f] of w.fires||[])if(hypot(f.x-x,f.z-z)<r)w.fires.delete(k);for(const b of w.loose?.near(x,z,r)||[])if(b.fire)b.fire=null
 for(const o of w.town.objects)if(o.blaze&&hypot(o.mid.x-x,o.mid.z-z)<r+5){o.blaze.wet=(o.blaze.wet||0)+4;if(o.blaze.wet>9){o.blaze=null;o.warm=0}}
 for(const c of w.s.camps||[])if(hypot(c.x-x,c.z-z)<r)c.until=0
}
// The whirl: round, inwards and up.
function whirl(w,q,dt){
 const t=w.s.time,r=3.1*q.k
 for(const b of w.loose?.near(q.x,q.z,r+.6)||[]){if(b===w.hold?.b||b.spec.mass>140)continue;const dx=b.c.x-q.x,dz=b.c.z-q.z,l=hypot(dx,dz)||.1;if(l>r)continue;w.loose.wake(b);const k=clamp(14/b.spec.mass**.55,.6,11)*dt*q.k*3.2;b.vx+=(dz/l*1.5-dx/l*.8)*k;b.vz+=(-dx/l*1.5-dz/l*.8)*k;b.vy+=(b.c.y<q.y+3.4?1.35:-.1)*k+9.81*dt*min(1,9/b.spec.mass);b.wy+=k*.7;b.moved=true;b.owner='player'}
 for(const b of w.timber.bodies)if(!b.tree&&b!==w.timber.held&&hypot(b.c.x-q.x,b.c.z-q.z)<r*.8&&b.len<2.4){b.sleep=false;b.still=0;b.vel.y+=11*dt*q.k;b.omega.y+=2*dt}
 for(const a of w.folk){if(a.hp<=0){if(a.fall&&hypot(a.x-q.x,a.z-q.z)<r*.8&&w.number%12===0){a.fall.rest=false;a.fall.shove={x:-(a.z-q.z)*1.3,y:2.6,z:(a.x-q.x)*1.3}}continue}if(hypot(a.x-q.x,a.z-q.z)<r*.62&&q.k>.4&&!isChild(w.s,a)&&!a.tumble){const d=v(a.z-q.z,0,-(a.x-q.x));if(d.lengthSq()<.01)d.set(1,0,0);if(tumble(w,a,d.normalize(),46,2.1)&&!hostile(w,a)){remember(a,'Your whirlwind threw me off my feet.');a.trust=max(-5,a.trust-1)}}}
 for(const b of w.beasts||[])if(b.hp>0&&!b.bird&&hypot(b.x-q.x,b.z-q.z)<r*.6&&w.number%30===0)hurtBeast(w,b,5,'wind',v(b.x-q.x,0,b.z-q.z).normalize(),'player')
 if(w.number%5===0){w.leaves?.(v(q.x+span(-1,1),q.y+.2,q.z+span(-1,1)),floor(R()*3),1);const d=w.land.dirt;if(d.looseAt(q.x,q.z)>.03){const V=d.scoop(q.x,q.z,.6,.03);d.fling(q.x,q.y+1,q.z,span(-4,4),3+2*R(),span(-4,4),V)}}
 if(w.flood?.awake&&w.drops?.n<900)for(let i=0;i<4;i++){const g=w.flood.take(q.x,q.z,1.3*q.k,.001);if(g)w.drops.add(g.x,g.y+.06,g.z,span(-1,1),span(1,2.4),span(-1,1),g.V)}
 if(!w.silent)for(let i=0;i<2;i++){const a=R()*TAU,h=R()*3.6,l=(.35+.32*h)*q.k;cloud(w,{p:v(q.x+sin(a)*l,q.y+.1+h,q.z+cos(a)*l),v:v(cos(a)*5.5,1.6,-sin(a)*5.5),born:t,life:.5,r0:.16,r1:.5,heat:0,cool:0,kind:1,alpha:.16*q.k,drag:.6})}
}
// ---- what grows
export function growAt(w,x,z,size=1){
 let any=false
 for(const o of w.wilds.trees.values())if(o.felled&&hypot(o.x-x,o.z-z)<1.9&&w.s.stumps[o.id]!=='out'&&!w.space.around(o.x,o.z,.5).some(b=>b!==o&&w.space.contact(o.x,o.z,o.y+.2,1,.5,b))){o.felled=false;o.cut=null;delete w.s.stumps[o.id];delete w.s.cuts[o.id];o.sprout=w.s.time;w.wilds.revision++;(w.sprouts??=new Set()).add(o);w.event('regrown',o.id);any=true}
 const d=w.land.dirt;if(d.dug(x,z)||d.dug(x+.8,z)||d.dug(x-.8,z)||d.dug(x,z+.8)||d.dug(x,z-.8)){d.mend(x,z,1.6);settleOn(w,x,z,2);any=true}
 // Green spreads from where one looks, in clumps, never in a circle.
 const g=w.s.gardens??=[],free=(X,Z)=>!w.land.dirt.closed(X,Z)&&!waterNow(X,Z)&&w.land.floor(X,Z)>-.4&&!w.space.around(X,Z,.3).some(b=>!b.felled&&w.space.contact(X,Z,w.land.floor(X,Z),.5,.3,b));for(let n=0;n<3;n++){const a=R()*TAU,l=n?.5+.9*R():0,X=x+sin(a)*l,Z=z+cos(a)*l;if(g.some(q=>q.zone===w.s.zone&&hypot(q.x-X,q.z-Z)<.8)||!free(X,Z))continue;g.push({x:Math.round(X*20)/20,z:Math.round(Z*20)/20,zone:w.s.zone,born:w.s.time+.12*n,s:Math.round((.75+.5*R())*size*100)/100});if(g.length>90)g.shift();any=true;break}
 return any
}
// The ground returns to what it was: earth that lies about goes back into the hole it came from.
function level(w,q,dt){
 const d=w.land.dirt,{x,z,R:r}=q;let L=0,H=0;const cells=[];d.each(x,z,r+1.6,(i,j,u,dx,dz)=>{const c=d.make(i,j),o=d.o;if(d.shutAt(c,o,i,j))return;const l=c.loose[o],h=c.cut[o];const inside=hypot(dx,dz)<=r;if(inside)H+=h;L+=l;cells.push([c,o,i,j,inside])})
 if(!cells.length||L+H<.02)return true;const k=min(1,dt*2.6),C0=min(H,L),left=H-C0,rest=L-C0;let moving=0
 // What is left over is spread thin and trodden in; a little of it the grass takes back.
 let thin=rest/cells.length;if(thin<.035)thin=0
 for(const [c,o,i,j,inside] of cells){const l=c.loose[o],h=c.cut[o],l2=thin,h2=inside&&H>1e-6?h*(1-C0/H):h,a=l+(l2-l)*k,b=h+(h2-h)*k;if(abs(a-l)+abs(b-h)>5e-4||l||h){moving+=abs(a-l)+abs(b-h);c.loose[o]=a<.006?0:a;c.cut[o]=b<.006?0:b;d.touch(c,i,j)}}
 d.moved+=.001;settleOn(w,x,z,r+1);return moving<.004||w.s.time-q.born>4.5
}
export function stepMatter(w,dt){
 if(w.levels?.length)w.levels=w.levels.filter(q=>{const done=level(w,q,dt);if(w.number%14===0)w.fx('dig',v(q.x+span(-1,1),w.land.floor(q.x,q.z)+.05,q.z+span(-1,1)),2);return !done})
 if(w.masses?.length)w.masses=w.masses.filter(q=>{q.v.y-=9.81*dt;q.p.addScaledVector(q.v,dt);const {x,y,z}=q.p,wall=w.space.around(x,z,.2).some(b=>!b.body&&w.space.contact(x,z,y-.2,.4,.2,b)),pool=waterNow(x,z);if(y<w.land.floor(x,z)+.15||pool&&y<pool.y||wall||nearFolk(w,x,y,z,.7).length||w.s.time-q.born>4){land(w,q);return false}return true})
 if(w.sprouts?.size)for(const o of w.sprouts){const u=clamp((w.s.time-o.sprout)/5.5),k=o.size*(.06+.94*smooth(0,1,u));o.transform=at(o.p,o.rotation+(1-u)*.8,.03*sin(w.s.time*5)*(1-u),0,k);if(u>=1){o.transform=at(o.p,o.rotation,0,0,o.size);w.sprouts.delete(o)}}
 if(w.drops){w.drops.put??=(x,y,z)=>{if((w.dousedAt||0)<w.s.time){w.dousedAt=w.s.time+.06;douse(w,x,y,z,1.1)}};w.soaked??=(a,q)=>soaked(w,a,q)}if(w.orb&&w.s.time-w.orb.seen>.12)w.orb=null;if(w.whirl&&w.s.time-w.whirl.seen>.3)w.whirl=null
}
// ---- how it looks
// Earth hangs together: three heavy lumps that knead one another, a skin of crumbs that
// come loose and are drawn back in, and a few that drop.
function mass(r,kind,p,load,t,seed){
 if(kind==='earth'){const n=min(26,8+load*22|0),S=lumpSize(load);
  for(let k=0;k<3;k++){const a=t*(.55+.12*k)+k*TAU/3+seed,o=S*(.26+.07*sin(t*1.7+k*2)),q=v(p.x+sin(a)*o,p.y+S*.2*sin(t*1.1+k*2.1),p.z+cos(a)*o),g=1+.05*sin(t*3.1+k*1.9),z=S*[.98,.86,.78][k];r.draw(mudLump(k),at(q,t*(.5-.24*k)+k,.35*sin(t*.6+k),.3*cos(t*.5+k),v(z*g,z*(2-g)*.94,z*g)),q,S*1.5,1,true)}
  for(let i=0;i<n;i++){const a=i*2.4+t*(1.1+.3*(i%3)),b=Math.acos(1-2*(i+.5)/n),l=S*(1.02+.34*abs(sin(t*.9+i*1.7))),q=v(p.x+sin(a)*sin(b)*l,p.y+cos(b)*l,p.z+cos(a)*sin(b)*l);r.draw(clod(),at(q,a,b+t,0,S*(.05+.07*((i*5%7)/7))),q,.2,1,false)}
  for(let i=0;i<5;i++){const u=(t*.8+i*.37)%1,a=i*2.4+Math.floor(t*.8+i*.37),q=v(p.x+sin(a)*S*.6,p.y-S*.7-1.1*u*u,p.z+cos(a)*S*.6);r.draw(clod(),at(q,a,t*3,0,S*.07*(1-u*.5)),q,.1,1,false)}}
}
export function drawMatter(w,r){
 const t=w.s.time,c=w.cast;for(const q of w.masses||[])mass(r,q.kind,q.p,q.load,t,q.seed)
 if(c?.tool===MATTER&&c.on&&c.form){
  const f=c.form.id,b=c.ball,m=c.mark;if(f==='earth'&&c.load>0&&b)mass(r,f,b,c.load,t,1)
  // The stream from the ground to the hand.
  if(f==='earth'&&t-(c.flow||-9)<.25&&m&&b)for(let i=0;i<16;i++){const u=(t*1.5+i/16)%1,d=c.dug||m,q=mix(v(d.x,d.y,d.z),b,u);q.y+=.9*sin(PI*u);const a=i*2.4+t*4,l=.32*(1-u)+.05;q.x+=sin(a)*l;q.z+=cos(a)*l;r.draw(clod(),at(q,a,a*.7,0,.05+.05*((i*5%7)/7)),q,.1,1,false)}
  // Pollen drifts up from the ground that is waking.
  if(f==='nature'&&m&&!m.none)for(let i=0;i<16;i++){const u=(t*(.33+.02*(i%5))+i*.618)%1,h=n=>{const x=sin(i*127.1+n*311.7+floor(t*(.33+.02*(i%5))+i*.618)*17.3)*43758.5;return x-floor(x)},q=v(m.x+(h(1)-.5)*2.6+.2*sin(t*1.3+i),m.y+.05+(.5+.8*h(3))*u,m.z+(h(2)-.5)*2.6+.2*cos(t*1.1+i));r.draw(prop('seed'),at(q,i,t*2,0,.013*sin(PI*u)+.003),q,.1,1,false)}
  if(f==='earth'&&m&&!m.none&&!m.wall&&!m.water)r.ribbon(Array.from({length:29},(_,j)=>{const a=j/28*TAU,x=m.x+sin(a)*.75,z=m.z+cos(a)*.75;return {x,y:w.land.floor(x,z)+.05,z,w:.16,a:.6+.2*sin(t*5)}}),3)
 }
 const q=w.whirl;if(q)for(let k=0;k<9;k++){const line=[],f=k%3===0,off=k*2.4;for(let j=0;j<=22;j++){const u=j/22,a=off+t*(7.5-.35*k)+u*(f?8:4.4),b=f?u:.08*k+.3*u,l=(.22+1.5*b**1.25+.06*sin(t*3+k))*q.k;line.push({x:q.x+sin(a)*l+.18*b*sin(t*2.1),y:q.y+.05+4.3*b*q.k,z:q.z+cos(a)*l+.18*b*cos(t*1.7),w:f?.04+.05*u:.34+.5*b,a:(f?.7:1.7)*sin(PI*min(1,u*1.02+.02))*(1-b*.35)})}r.ribbon(line,f?1:2)}
}
