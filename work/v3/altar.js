import {v,at,add,sub,mix,mul,align,sin,cos,abs,min,max,hypot,clamp,lerp,smooth,dist,tint,rng,UP,X,PI,TAU} from './core'
import {Mesh,MAT as M} from './mesh'
import {gameHours,hoursDead} from './decay'
import {isChild} from './kin'
import {hostile,remember} from './citizens'
import {thinner,starved} from './frail'
import {shake} from './combat'
import {prop} from './props'
import {release,grab} from './grasp'
import {gush} from './gore'
// The place of sacrifice, which the traveller builds. Somebody carried here is
// laid on the slab. The living can be lit as a beacon: their strength runs over
// to the traveller, wherever that is, and they waste away until they are skin
// and bones. They do not die of it. What happens then is up to the traveller:
// cut them loose, or the blade. Blood fills the bowl at the foot of the slab.
//   s.altars=[{i,x,z,yaw,born,who,laid,lit,bowl,bled}]     a.altar = i
//   s.burning: how many burn now   s.slain: lives given   s.bloodUntil: hours
export const TOP=.88,DRAIN=6,HALF=1.08
const CORNERS=[[-.88,1.38],[.88,1.38],[-.88,-1.38],[.88,-1.38]]
export const altarsOf=s=>s.altars??=[]
export const altarOf=(s,a)=>a.altar==null?null:(s.altars||[]).find(A=>A.i===a.altar)
const who=(w,A)=>A.who?w.s.actors.find(a=>a.id===A.who):null
const spot=(w,A,x,y,z)=>v(A.x+cos(A.yaw)*x+sin(A.yaw)*z,(A.y??=w.land.floor(A.x,A.z))+y,A.z-sin(A.yaw)*x+cos(A.yaw)*z)
export function placeFor(w){const p=w.p,x=p.x+sin(p.yaw)*2.6,z=p.z+cos(p.yaw)*2.6;if(w.s.zone)return null;const ys=CORNERS.map(([a,b])=>w.land.floor(x+a,z+b));if(max(...ys)-min(...ys)>.75||w.land.wet?.(x,z,0)||!w.space.free(x,z,1.1))return null;return {x,z}}
export function makeAltar(w){const q=placeFor(w);if(q)raiseAltar(w,q.x,q.z,w.p.yaw+PI/2)}
export function raiseAltar(w,x,z,yaw,more={}){const l=altarsOf(w.s);l.push({i:(l.at(-1)?.i??0)+1,x,z,yaw,born:w.s.time,y:w.land.floor(x,z),...more});w.stones=null;if(!more.c)for(let i=0;i<4;i++)w.fx('thump',v(x+CORNERS[i][0],w.land.floor(x,z)+.2,z+CORNERS[i][1]),6);shake(w,.4);w.event('altar',l.length)}
// ------------------------------------------------------------- the great seal
// A star in the ground with a basin in its heart. Every ring has slabs at the points
// of its own star; all of them are altars like the single one, and work together.
//   s.circles=[{i,x,z,y,yaw,rings,bowl,born}]     an altar of a seal carries c=i
export const MOST_RINGS=4,RING=[3.6,6.4,9.2,12],SEATS=[5,7,9,11]
export const circlesOf=s=>s.circles??=[]
export const circleNear=(w,far=9)=>w.s.zone?null:circlesOf(w.s).map(c=>({c,d:hypot(c.x-w.p.x,c.z-w.p.z)-RING[c.rings-1]})).filter(q=>q.d<far).sort((a,b)=>a.d-b.d)[0]?.c||null
const slabsOf=(s,c)=>(s.altars||[]).filter(A=>A.c===c.i)
const seat=(c,r,i)=>{const a=c.yaw+(i+(r%2?.5:0))*TAU/SEATS[r];return {x:c.x+sin(a)*RING[r],z:c.z+cos(a)*RING[r],a}}
const seats=(w,c,r)=>{for(let i=0;i<SEATS[r];i++){const q=seat(c,r,i);raiseAltar(w,q.x,q.z,q.a,{c:c.i})}}
export function raiseCircle(w,x,z,yaw){const l=circlesOf(w.s),c={i:(l.at(-1)?.i??0)+1,x,z,y:w.land.floor(x,z),yaw,rings:1,born:w.s.time,bowl:0};l.push(c);seats(w,c,0);w.fx('curse',v(x,c.y+.4,z),0);shake(w,.7);w.event('seal',c.i);return c}
export function addRing(w,o){const c=circlesOf(w.s).find(c=>hypot(c.x-o.x,c.z-o.z)<1.5);if(!c||c.rings>=MOST_RINGS)return;c.rings++;c.grown=w.s.time;seats(w,c,c.rings-1);w.fx('curse',v(c.x,c.y+.4,c.z),0);shake(w,.7);w.event('seal',c.rings)}
// Stones to walk round, in the same form as the walls of works.js.
function sync(w){
 const t=w.town,l=w.s.altars||[];if(w.stones===t)return;w.stones=t;const out=[],put=(p,h,r)=>out.push({id:'altar',rad:r,x:p.x,z:p.z,y:p.y+.05,h,size:1,stone:true,p:p.clone()})
 for(const A of l){for(let z=-.8;z<=.81;z+=.4)put(spot(w,A,0,0,z),TOP-.1,.4);for(const [x,z] of CORNERS)A.c?put(spot(w,A,x*SLIM[0],0,z*SLIM[1]),1,.05):put(spot(w,A,x,0,z),1.5,.17)}
 for(const c of w.s.circles||[]){put(v(c.x,c.y,c.z),.55,.72);for(let k=0;k<c.rings;k++)for(let i=0;i<SEATS[k];i++){const a=c.yaw+(i+(k%2?0:.5))*TAU/SEATS[k],R=RING[k]+.55,x=c.x+sin(a)*R,z=c.z+cos(a)*R;put(v(x,w.land.floor(x,z),z),1.6,.24)}}
 t.boxes=t.boxes.filter(b=>b.id!=='altar').concat(out);t.revision=(t.revision||0)+1
}
export const altarSpots=w=>w.s.zone?[]:[...(w.s.altars||[]).map(A=>[A,spot(w,A,0,TOP,0),.75]),...(w.s.circles||[]).map(c=>[c,v(c.x,c.y+.45,c.z),.8])]
export function altarLabel(w,A){
 if(A.rings){const l=slabsOf(w.s,A),n=l.filter(q=>q.who).length,b=l.filter(q=>q.lit).length;return ['The Crimson Seal · '+n+' / '+l.length+' bound'+(b?' · '+b+' burning':''),w.hold?.a?'Lay down':A.bowl?'Blood':'Look']}
 const a=who(w,A),h=w.hold?.a;if(h)return a?['The altar is taken',"Put down"]:['Place of sacrifice','Lay down']
 if(!a)return ['Place of sacrifice',A.bowl?'Blood':'Look'];return [a.name+' · '+(a.hp<=0?'Dead':starved(a)?'Skin and bones':A.lit?'Beacon · '+Math.round((1-(a.thin||0))*100)+' % left':'Bound'),'Look']
}
// Whoever is on the shoulder is laid on the slab and bound at the corners.
export function offer(w,A){
 // At the basin whoever is carried goes to the nearest free slab.
 if(A.rings){const l=slabsOf(w.s,A).filter(q=>!q.who).sort((a,b)=>hypot(a.x-w.p.x,a.z-w.p.z)-hypot(b.x-w.p.x,b.z-w.p.z));if(!l.length){w.say('Every slab is taken. A further ring would give more.',2.2);return !!w.hold?.a}return offer(w,l[0])}
 const a=w.hold?.a;if(!a||!a.fall||who(w,A))return false
 if(a.hp>0&&isChild(w.s,a)){w.say('Not a child.',1.8);return false}
 release(w);const f=a.fall;a.tied=0;a.knot=0;a.roped=0;a.altar=A.i;A.who=a.id;A.laid=w.s.time;A.lit=0;A.bled=0;A.dry=0;f.ties=null;f.pull=null;A.from=f.points.map(q=>[...q]);w.fx('thump',spot(w,A,0,TOP,0),2);w.hook.vibrate?.(24);w.event('laid',a.id)
 if(a.hp>0){a.trust=-5;remember(a,'You bound me to a stone.');w.say(a.name+' is bound to the altar.',2)}return true
}
const freeOf=(w,A)=>{const a=who(w,A);A.who=null;A.lit=0;if(a){delete a.altar;if(a.fall){a.fall.pins=null;a.fall.ties=null}}return a}
export function letUp(w,A){const a=freeOf(w,A);if(!a)return;if(a.hp>0&&a.fall){const f=a.fall;a.fall=null;a.tumble={s:f,at:w.s.time-3,up:null};a.scared=w.s.time+14;w.event('released',a.id)}}
export function light(w,A){const a=who(w,A);if(!a||a.hp<=0||starved(a))return;A.lit=A.lit?0:w.s.time;w.fx(A.lit?'curse':'soft',spot(w,A,0,TOP,0),0);if(A.lit)shake(w,.3);w.event(A.lit?'beacon':'dimmed',a.id)}
export function sacrifice(w,A){
 const a=who(w,A);if(!a||a.hp<=0)return;const f=a.fall,c=spot(w,A,0,TOP+.2,.3);a.tumble={s:f,at:w.s.time,up:null};a.fall=null;w.damage(a,9999,'blade',true,c,v(0,-1,.01));if(a.tumble){a.fall=a.tumble.s;a.tumble=null}
 A.lit=0;A.bled=w.s.time;{const c=A.c&&circlesOf(w.s).find(c=>c.i===A.c);if(c){c.bowl=(c.bowl||0)+1;c.fed=w.s.time}else A.bowl=min(3,(A.bowl||0)+1)}gush(w,a,'chest',v(sin(A.yaw)*.4,.1,cos(A.yaw)*.4),44,{severed:true,at:c});for(let i=0;i<4;i++)w.fx('blood',c,0);shake(w,.35);w.hook.vibrate?.(60);w.event('sacrifice',a.id)
}
// The dead may be lifted off again, to be buried or laid elsewhere.
export function takeOff(w,A){const a=who(w,A);if(!a||a.hp>0||!a.fall||w.hold)return false;freeOf(w,A);a.fall.rest=false;a.fall.life=min(a.fall.life,1);grab(w,{type:'corpse',obj:a,part:1,len:1},false);w.event('takenoff',a.id);return true}
// The dead still hold a little, for a few hours.
export function drainDead(w,A){const a=who(w,A);if(!a||a.hp>0||A.bled||A.dry||hoursDead(w,a.diedAt??0)>8)return;A.dry=1;A.bled=w.s.time;{const c=A.c&&circlesOf(w.s).find(c=>c.i===A.c);if(c){c.bowl=(c.bowl||0)+.5;c.fed=w.s.time}else A.bowl=min(3,(A.bowl||0)+.5)};w.fx('blood',spot(w,A,0,TOP+.2,.3),0);w.event('drained',a.id)}
export function takeBlood(w,A){
 if(!A.bowl)return;const s=w.s,n=A.bowl;A.bowl=0;s.slain=(s.slain||0)+n;s.bloodUntil=max(gameHours(s),s.bloodUntil||0)+16*n;w.p.hp=100;w.p.mana=100;w.fx('curse',w.p.eye,0);shake(w,.5);w.hook.vibrate?.(80);w.event('blood',n)
}
const LINES=['Please. I have a family.','What are you taking from me?','I am so cold …','I can hardly see you any more.','…']
export function stepAltars(w){
 const s=w.s;
 // Up to 9.2 the altar put out the Gull Light, because both used one name.
 if(s.harbourGift&&!s.beacon)s.beacon=true
 if(s.zone||!s.altars?.length){s.burning=0;return}sync(w);const now=gameHours(s),t=s.time;let burning=0
 for(const A of s.altars){
  const a=who(w,A),h=clamp(now-(A.at??now),0,48);A.at=now;if(!A.who)continue
  if(!a||!a.fall||w.hold?.a===a||a.buried||a.wrapped||a.zone!==0){freeOf(w,A);continue}
  const f=a.fall,S=1,u=smooth(0,1.3,t-A.laid),// Hips and shoulders lie as far apart as they are in a body, and nothing holds the head: pulled at from both ends the neck snaps to and fro.
  tall=a.size||1,goal=[[0,0,.12,-.16,.7],[3,S*.2,.13,-.16+.5*tall,.5],[6,-S*.2,.13,-.16+.5*tall,.5],[9,S*.1,.13,-.16,.6],[12,-S*.1,.13,-.16,.6],[5,S*.5,.06,.9,.45],[8,-S*.5,.06,.9,.45],[11,S*.2,.06,-.98,.5],[14,-S*.2,.06,-.98,.5]]
  f.pins=goal.map(([i,x,y,z,k])=>{const g=spot(w,A,x,TOP+y,z),o=A.from?.[i];return [i,o&&u<1?mix(v(...o),g,u).add(v(0,.55*sin(PI*u),0)):g,k]});f.ties=null;f.rest=false;f.life=min(f.life,2);if(u>=1)A.from=null
  if(a.hp<=0)continue
  f.died=now;a.action='idle';a.task=A.lit?'Burning as a beacon':'Bound to the altar';a.speed=0;a.route=[];a.scared=0;a.hungryDays=0
  if(!(a.squirm>t)){const weak=a.thin||0;a.squirm=t+1.4+3*weak+2*Math.random();f.wriggle=(A.lit?2:1.2)*(1-.8*weak);a.squirming=t+.95}
  // Between two struggles the body lies still.
  if(t-A.laid>2.4&&t>(a.squirming||0))f.rest=true
  if(!(a.cryAt>t)&&dist(a.fall.points[1]?v(...f.points[1]):a,w.p)<14){a.cryAt=t+11+8*Math.random();if(!w.silent)w.say(a.name+': “'+LINES[min(4,Math.floor((a.thin||0)*4.4))]+'”',2.6)}
  if(A.lit){burning++;thinner(a,h/DRAIN);if(starved(a)){A.lit=0;a.hp=min(a.hp,20);w.fx('soft',spot(w,A,0,TOP,0),0);if(!w.silent)w.say('There is nothing left to take. '+a.name+' still breathes.',4);w.event('spent',a.id)}}
 }
 if(s.sacrificeAt&&t>s.sacrificeAt.t){const A=s.altars.find(A=>A.i===s.sacrificeAt.i);s.sacrificeAt=null;if(A&&hypot(A.x-w.p.x,A.z-w.p.z)<4)sacrifice(w,A)}
 for(const c of s.circles||[])if(c.reap&&t>c.reap){const A=slabsOf(s,c).find(A=>who(w,A)?.hp>0);if(A){c.reap=t+.75;sacrifice(w,A)}else c.reap=0}
 s.burning=burning
}
// Focus that flows over while somebody burns.
// Many together give more, but each one less than the one before.
export const beaconFlow=s=>s.burning?13*s.burning**.6:0
// Everybody on the seal at once.
function sealPanel(c,{w,g,ui,act}){
 const s=w.s,l=slabsOf(s,c),on=l.map(A=>[A,who(w,A)]).filter(q=>q[1]),alive=on.filter(([,a])=>a.hp>0),fresh=alive.filter(([A,a])=>!A.lit&&!starved(a)),lit=alive.filter(([A])=>A.lit),left=(s.bloodUntil||0)-gameHours(s)
 ui.header('The Crimson Seal',c.rings+(c.rings>1?' rings':' ring')+' · '+l.length+' slabs');if(left>0)ui.small('Blood runs in your spells for '+Math.ceil(left)+' more hours.');if(s.slain)ui.small(Math.round(s.slain*2)/2+(s.slain===1?' life':' lives')+' given. Your magic is '+Math.round(min(30,s.slain)*3)+' % stronger for good.')
 ui.text(on.length?on.map(([A,a])=>a.name+(a.hp<=0?' (dead)':starved(a)?' (skin and bones)':A.lit?' (burning)':'')).join(', ')+'.':'The slabs are empty. The lines in the ground wait. Carry the bound or the dead here on your shoulder.')
 if(s.burning)ui.small(s.burning+' burning · focus flows '+Math.round(beaconFlow(s))+' a second · spells hit '+Math.round(25*s.burning**.6)+' % harder.')
 if(c.bowl)act('Drink from the basin',c.bowl+(c.bowl===1?' life':' lives')+' in it. Every spell in you wakes up.',()=>takeBlood(w,c),'curse')
 if(fresh.length)act('Light them all',fresh.length+' more will burn for you.',()=>{for(const [A] of fresh)light(w,A)},'ember')
 if(lit.length)act('Let them all go out','The red light fades.',()=>{for(const [A] of lit)light(w,A)},'arrow')
 if(alive.length)act('Speak the last word','The seal takes every life that lies on it, one after another.',()=>{c.reap=s.time+.6},'sword')
 if(c.rings<MOST_RINGS)ui.small('It can grow: the page “A further ring” in your book adds '+SEATS[c.rings]+' slabs.');ui.btn('Leave',()=>g.close(),'arrow')
}
export function altarPanel(A,{w,g,ui,act}){
 if(A.rings)return sealPanel(A,{w,g,ui,act})
 const s=w.s,a=who(w,A);ui.header('Place of sacrifice',a?a.name:'Empty')
 const left=(s.bloodUntil||0)-gameHours(s);if(left>0)ui.small('Blood runs in your spells for '+Math.ceil(left)+' more hours.');if(s.slain)ui.small(Math.round(s.slain*2)/2+(s.slain===1?' life':' lives')+' given. Your magic is '+Math.round(min(30,s.slain)*3)+' % stronger for good.')
 if(A.bowl)act('Take the blood','It is warm. Every spell in you wakes up.',()=>takeBlood(w,A),'curse')
 if(!a)ui.text(A.bowl?'The bowl at the foot of the stone is full.':'Four stones, one slab, a bowl. Carry somebody here on your shoulder, living and tied, or dead.')
 else if(a.hp>0){
  const k=a.thin||0;ui.text(starved(a)?a.name+' is skin and bones. The eyes follow you. There is nothing left to take but the blood.':k>.6?a.name+' has grown so thin that every rib shows.':k>.25?a.name+' has lost much weight.':a.name+' pulls at the ropes.')
  if(!starved(a))act(A.lit?'Let the beacon go out':'Light as a beacon',A.lit?'The red light fades.':a.name+' burns for you. Your focus flows back faster and your spells hit harder, wherever you are.',()=>light(w,A),'ember')
  ui.btn('Raise the blade',()=>{g.close();w.p.armed=true;if(w.p.tool>1)w.equip(0);s.sacrificeAt={i:A.i,t:s.time+.42};if(w.p.edge>0)w.hit()},'sword')
  act('Cut the ropes',a.name+(k>.6?' slides off the stone and staggers away.':' runs.'),()=>letUp(w,A),'mend')
 }else{
  ui.text(a.name+' lies still.');if(!A.bled&&!A.dry&&hoursDead(w,a.diedAt??0)<=8)act('Drain what is left','Half a bowl. The dead give little.',()=>drainDead(w,A),'curse')
  act('Lift off the stone','Over your shoulder, to a grave or wherever you like.',()=>{g.close();takeOff(w,A)},'use')
 }
 ui.btn('Leave',()=>g.close(),'arrow')
}
export function altarLight(w,put){if(!w.s.zone)for(const c of w.s.circles||[])if(slabsOf(w.s,c).some(A=>A.lit))put(v(c.x,c.y+.8,c.z),2.2);if(!w.s.zone)for(const A of w.s.altars||[])if(A.lit)put(spot(w,A,0,TOP+.5,0),1.5)}
// ------------------------------------------------------------- how it looks
const made=new Map(),keep=(k,f)=>{let m=made.get(k);if(!m){m=new Mesh();f(m);made.set(k,m.pack())}return m}
const STONE=0x86817a
// A block with worn edges: no two sides alike.
function block(m,c,w,h,d,r,col,twist=0){
 const j=()=>(r()-.5)*.07,P=[];for(const y of [0,1])for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const k=y?.93:1,a=v(x*w/2*k+j()*w,(y-.5)*h+j()*h*.4,z*d/2*k+j()*d),q=twist*(y-.5);P.push(v(c.x+a.x*cos(q)+a.z*sin(q),c.y+a.y,c.z-a.x*sin(q)+a.z*cos(q)))}
 const f=(a,b,e,g,n)=>m.face(P[a],P[b],P[e],P[g],tint(col,.82+.3*r()),M.rock,n);f(4,7,6,5,UP);f(0,1,2,3,v(0,-1,0));f(0,4,5,1,v(0,0,-1));f(1,5,6,2,X);f(2,6,7,3,v(0,0,1));f(3,7,4,0,v(-1,0,0))
}
// One tall stone, narrower and crooked towards the top, moss at its foot.
function menhir(m,x,z,r){
 const H=1.45+.3*r(),N=7,K=6,turn=r()*TAU,wide=Array.from({length:N},()=>.8+.4*r()),P=[];for(let k=0;k<=K;k++){const u=k/K,R=.215*(1-.42*u**1.5)*(k===K?.5:1),y=-.1+u*(H+.1);P.push(Array.from({length:N},(_,i)=>{const a=turn+i*TAU/N,q=R*wide[i]*(.93+.14*r());return v(x*(1+.07*u)+sin(a)*q*1.12,y+(k===K?.09*(r()-.5):.03*(r()-.5)),z*(1+.05*u)+cos(a)*q*.86)}))}
 for(let k=0;k<K;k++)for(let i=0;i<N;i++){const j=(i+1)%N,a=turn+(i+.5)*TAU/N,c=k<2?mixed(STONE,0x5d6b3c,(.55-.22*k)*r()):STONE;m.face(P[k][i],P[k][j],P[k+1][j],P[k+1][i],tint(c,.74+.3*r()),M.rock,v(sin(a),0,cos(a)))}
 const T=P[K],o=T.reduce((s,p)=>s.add(p),v()).multiplyScalar(1/N).add(v(0,.05,0));for(let i=0;i<N;i++)m.tri?.(o,T[i],T[(i+1)%N],tint(STONE,1+.15*r()),M.rock,UP)
}
const mixed=(a,b,k)=>[16,8,0].reduce((q,s)=>q|Math.round((a>>s&255)*(1-k)+(b>>s&255)*k)<<s,0)
const stones=()=>keep('stones',m=>{
 const r=rng(913)
 // Flags in the ground, round the foot.
 for(let k=0;k<2;k++)for(let i=0,n=k?17:11;i<n;i++){const a=i*TAU/n+k*.2,R=k?1.92:1.34;block(m,v(sin(a)*R,-.03+.012*r(),cos(a)*R),.62,.2,k?.5:.54,r,tint(STONE,.8+.2*r()),a)}
 for(let i=0;i<4;i++)block(m,v(0,.02,-.75+i*.5),1.1,.2,.5,r,tint(STONE,.85))
 // Two courses of rough blocks carry the slab.
 for(let k=0;k<2;k++)for(const s of [-1,1])for(let i=0;i<3;i++)block(m,v(s*.2,.27+k*.29,-.58+i*.58+(k?.05:-.03)),.4,.3,.56,r,tint(STONE,.75+.25*r()))
 // The slab, with a gutter all round that runs out at the foot.
 const t=TOP-.13;block(m,v(0,t,0),.98,.18,HALF*2,r,tint(STONE,1.08));for(const s of [-1,1])block(m,v(s*.46,t+.11,0),.07,.06,HALF*2-.02,r,tint(STONE,1.15));block(m,v(0,t+.11,HALF-.04),.95,.06,.07,r,tint(STONE,1.15));for(const s of [-1,1])block(m,v(s*.29,t+.11,-HALF+.04),.36,.06,.07,r,tint(STONE,1.15))
 // Standing stones lean outwards, each with an iron ring and a cut sign.
 for(const [x,z] of CORNERS){const o=v(x,0,z);menhir(m,x,z,r);const c=v(x*.86,.98,z*.93);for(let i=0;i<10;i++){const a=i*TAU/10,b=a+TAU/10,q=e=>v(c.x,c.y+cos(e)*.065,c.z+sin(e)*.065);m.rod(q(a),q(b),.011,.011,0x35313a,5,M.metal)}void o}
 // The bowl.
 for(let i=0;i<14;i++){const a=i*TAU/14,b=a+TAU/14,p=(e,R,y)=>v(sin(e)*R,y,-HALF-.32+cos(e)*R);m.face(p(a,.15,.1),p(b,.15,.1),p(b,.25,.36),p(a,.25,.36),tint(STONE,.62),M.rock,v(sin(a+.2),0,cos(a+.2)));m.face(p(b,.19,.14),p(a,.19,.14),p(a,.23,.36),p(b,.23,.36),tint(STONE,.5),M.rock,v(-sin(a+.2),0,-cos(a+.2)));m.face(p(a,.23,.36),p(b,.23,.36),p(b,.25,.36),p(a,.25,.36),tint(STONE,.8),M.rock,UP)}
})
export const altarMesh=()=>stones()
// One slab of the seal: lower, with an iron stake at every corner.
const SLIM=[.72,.8]
const slabInto=m=>{const r=rng(417),t=TOP-.13;for(const s of [-1,1])block(m,v(0,.36,s*.62),.74,.7,.42,r,tint(STONE,.72));block(m,v(0,.05,0),1.3,.16,HALF*2+.3,r,tint(STONE,.66));block(m,v(0,t,0),.94,.18,HALF*2,r,tint(STONE,.9));for(const s of [-1,1])block(m,v(s*.44,t+.11,0),.07,.06,HALF*2-.02,r,tint(STONE,1));block(m,v(0,t+.11,HALF-.04),.92,.06,.07,r,tint(STONE,1));for(const s of [-1,1])block(m,v(s*.28,t+.11,-HALF+.04),.34,.06,.07,r,tint(STONE,1))
 for(const [x,z] of CORNERS){const X=x*SLIM[0],Q=z*SLIM[1];m.rod(v(X,-.2,Q),v(X,1.02,Q),.032,.022,0x34303a,7,M.metal);m.loft([[1.02,.03,.03,X,Q],[1.08,.034,.034,X,Q],[1.2,.002,.002,X,Q]],0x34303a,7,M.metal);for(let i=0;i<8;i++){const a=i*TAU/8,b=a+TAU/8,q=e=>v(X*.94,.9+cos(e)*.05,Q+sin(e)*.05);m.rod(q(a),q(b),.009,.009,0x4a4650,5,M.metal)}}}
const slab=()=>keep('slab',slabInto)
// The strokes of the blood script. Each sign is a few of them on a grid of three by five.
const GLYPHS=[[[0,0,0,4],[0,4,2,2],[2,2,0,1]],[[1,0,1,4],[0,3,2,3],[0,1,1,0]],[[0,0,2,4],[2,0,0,4],[0,2,2,2]],[[0,4,2,4],[1,4,1,0],[1,2,2,1]],[[0,0,1,4],[1,4,2,0],[.5,2,2.4,2]],[[0,4,0,1],[0,1,2,1],[2,1,2,4],[1,1,1,0]],[[0,2,1,4],[1,4,2,2],[2,2,1,0],[1,0,0,2]],[[0,0,0,4],[2,0,2,4],[0,3,2,1]]]
// All lines of the seal as flat strokes, in its own measures: [x,z,x,z,width].
function strokes(rings){
 const L=[],arc=(cx,cz,R,wide,n=Math.ceil(R*TAU/.26))=>{for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n;L.push([cx+sin(a)*R,cz+cos(a)*R,cx+sin(b)*R,cz+cos(b)*R,wide])}}
 const long=(x0,z0,x1,z1,wide)=>{const n=max(1,Math.ceil(hypot(x1-x0,z1-z0)/.3));for(let i=0;i<n;i++)L.push([lerp(x0,x1,i/n),lerp(z0,z1,i/n),lerp(x0,x1,(i+1)/n),lerp(z0,z1,(i+1)/n),wide])}
 arc(0,0,1.15,.07);arc(0,0,1.42,.045)
 for(let r=0;r<rings;r++){const n=SEATS[r],R=RING[r],P=i=>{const a=(i+(r%2?.5:0))*TAU/n;return [sin(a)*R,cos(a)*R]}
  // The star: every point is joined to the one almost opposite.
  const k=(n-1)/2;for(let i=0;i<n;i++){const [a,b]=P(i),[c,d]=P(i+k);long(a,b,c,d,.075)}
  for(let i=0;i<n;i++){const [a,b]=P(i);arc(a,b,1.42,.055,34);const u=hypot(a,b);long(a/u*(R-1.42),b/u*(R-1.42),a/u*(r?RING[r-1]+1.62:1.42),b/u*(r?RING[r-1]+1.62:1.42),.1)}
  const O=R+1.55,I=R+1.12;arc(0,0,O,.09);arc(0,0,I,.05);const m=Math.round(TAU*O/.62);for(let i=0;i<m;i++){const a=i*TAU/m,g=GLYPHS[(i*5+r*3)%8],q=(x,y)=>{const e=a+(x-1)*.085/O*1.1,h=I+.09+y*.068;return [sin(e)*h,cos(e)*h]};for(const [x0,y0,x1,y1] of g){const A=q(x0,y0),B=q(x1,y1);L.push([...A,...B,.032])}}}
 return L
}
function ribbon(m,L,h,wide,up,c,k){for(const [x0,z0,x1,z1,t] of L){const l=hypot(x1-x0,z1-z0)||1,a=-(z1-z0)/l*t*wide*.5,b=(x1-x0)/l*t*wide*.5,e=t*.18/l,X=(x1-x0)*e,Q=(z1-z0)*e,p=(x,z)=>v(x,h(x,z)+up,z);m.face(p(x0-X+a,z0-Q+b),p(x1+X+a,z1+Q+b),p(x1+X-a,z1+Q-b),p(x0-X-a,z0-Q-b),c,k,UP)}}
// What stands on it: the basin, its flags, candles, and tall stones between the slabs.
function sealStones(m,rings,h){
 const r=rng(6021);for(let i=0;i<13;i++){const a=i*TAU/13,x=sin(a)*1.0,z=cos(a)*1.0;block(m,v(x,h(x,z)-.03,z),.5,.2,.42,r,tint(STONE,.62+.16*r()),a)}
 const g=h(0,0);for(let i=0;i<20;i++){const a=i*TAU/20,b=a+TAU/20,p=(e,R,y)=>v(sin(e)*R,g+y,cos(e)*R),n=v(sin(a+.15),0,cos(a+.15));m.face(p(a,.5,-.1),p(b,.5,-.1),p(b,.72,.46),p(a,.72,.46),tint(STONE,.5+.12*(i%2)),M.rock,n);m.face(p(a,.72,.46),p(b,.72,.46),p(b,.76,.56),p(a,.76,.56),tint(STONE,.75),M.rock,n);m.face(p(a,.76,.56),p(b,.76,.56),p(b,.62,.56),p(a,.62,.56),tint(STONE,.85),M.rock,UP);m.face(p(b,.62,.56),p(a,.62,.56),p(a,.5,.2),p(b,.5,.2),tint(0x6a3a34,.6),M.rock,n.clone().negate());m.tri(p(a,.5,.2),p(b,.5,.2),v(0,g+.18,0),0x3a1a18,M.rock,UP)}
 for(let k=0;k<rings;k++){const n=SEATS[k],R=RING[k]+.55;for(let i=0;i<n;i++){const a=(i+(k%2?0:.5))*TAU/n,x=sin(a)*R,z=cos(a)*R;m.local(at(v(x,h(x,z),z),a),()=>{menhir(m,0,0,r);for(const [y,s] of [[.9,1],[.72,-1]])m.beam(v(-.09,y,-.2),v(.09,y+.12*s,-.2),.022,.012,0x5a1512,M.rock)})
   for(let j=0;j<5;j++){const q=a+(j-2)*.075*3.6/R,X=sin(q)*(R-.62-.1*(j%2)),Q=cos(q)*(R-.62-.1*(j%2)),y=h(X,Q),H=.1+.16*r();m.loft([[y-.02,.045,.045,X,Q],[y+.02,.05,.05,X,Q],[y+.03,.03,.03,X,Q],[y+H,.027,.027,X,Q]],0xd8c8a8,8,M.cloth);m.loft([[y+H,.004,.004,X,Q],[y+H+.028,.012,.012,X,Q],[y+H+.075,.001,.001,X,Q]],0xffc868,6,M.candle)}}}
}
export const circleMesh=rings=>keep('seal'+rings,m=>{const flat=()=>0;ribbon(m,strokes(rings),flat,1.6,.012,0x7a1c18,M.rock);sealStones(m,rings,flat);for(let r=0;r<rings;r++)for(let i=0;i<SEATS[r];i++){const q=seat({x:0,z:0,yaw:0},r,i);m.append(slab(),at(v(q.x,0,q.z),q.a))}})
const laid=new WeakMap()
// The same on real ground: every line follows it.
function sealOf(w,c){let q=laid.get(c);if(q&&q.rings===c.rings)return q;const co=cos(c.yaw),si=sin(c.yaw),h=(x,z)=>w.land.floor(c.x+x*co+z*si,c.z-x*si+z*co)-c.y,L=strokes(c.rings),stone=new Mesh(),fire=new Mesh();ribbon(stone,L,h,2,.022,0x241012,M.rock);ribbon(stone,L,h,1.15,.032,0x6a1512,M.rock);sealStones(stone,c.rings,h);ribbon(fire,L,h,.62,.042,0xff3218,M.glow);q={rings:c.rings,stone:stone.pack(),fire:fire.pack()};laid.set(c,q);return q}
const signs=()=>keep('signs',m=>{for(const [x,z] of CORNERS)for(const [a,b] of [[[0,1.42],[.05,1.3]],[[.05,1.3],[-.05,1.22]],[[-.05,1.22],[0,1.1]],[[-.05,1.34],[.05,1.18]]]){const n=v(-Math.sign(x),0,-Math.sign(z)).normalize(),s=v(n.z,0,-n.x),P=([u,y])=>v(x*.91,y,z*.95).addScaledVector(s,u).addScaledVector(n,.06);m.rod(P(a),P(b),.009,.009,0xff3a22,4,M.glow)}for(let i=0;i<40;i++){const a=i*TAU/40,b=a+TAU/52;m.rod(v(sin(a)*1.62,.085,cos(a)*1.62),v(sin(b)*1.62,.085,cos(b)*1.62),.012,.012,0xe0301c,4,M.glow)}})
const red=()=>keep('red',m=>m.oval(v(),1,1,1,0x6d0a0e,14,6,M.skin)),hemp=()=>keep('hemp',m=>m.rod(v(0,0,0),v(0,1,0),.0125,.0125,0xb99a62,6,M.cloth)),mote=()=>keep('mote',m=>m.oval(v(),1,1,1,0xff4a2c,5,3,M.glow))
export function drawAltars(w,r){
 if(w.s.zone)return;const t=w.s.time,e=r.cam.position
 for(const c of w.s.circles||[]){const mid=v(c.x,c.y+.6,c.z),R=RING[c.rings-1]+2.4,d=mid.distanceTo(e);if(d>130||!r.visible(mid,R)&&(!r.map||!r.visible(mid,R,r.shadowView.planes)))continue
  const q=sealOf(w,c),m=at(v(c.x,c.y,c.z),c.yaw),l=slabsOf(w.s,c),lit=l.filter(A=>A.lit).length,fed=c.fed!=null?1-smooth(1.5,9,t-c.fed):0,glow=max(fed*1.3,lit?.45+.5*min(1,lit/3)+.12*sin(t*2.1):0,c.bowl?.22:0);r.draw(q.stone,m,mid,R)
  // The lines wake up when somebody burns on it, and flare when it is fed.
  if(glow>.03)r.draw(q.fire,m,mid,R,1,false,glow);if(c.bowl)r.draw(red(),mul(m,at(v(0,.3+.05*min(4,c.bowl),0),0,0,0,v(.56+.015*min(4,c.bowl),.012,.56+.015*min(4,c.bowl)))),mid,1,1,false)
  if(lit&&d<60)for(let i=0;i<20;i++){const u=(t*.16+i*.618)%1,a=i*2.399+t*.5,k=.5*(1-u)+.1,p=v(c.x+sin(a)*k,c.y+.5+3.2*u,c.z+cos(a)*k);r.draw(mote(),at(p,0,0,0,.02*sin(PI*u)),p,.05,1,false)}}
 for(const A of w.s.altars||[]){
  const c=spot(w,A,0,.7,0),d=c.distanceTo(e);if(d>160||!r.visible(c,2.6)&&(!r.map||!r.visible(c,2.6,r.shadowView.planes)))continue
  const up=smooth(0,2.6,t-(A.born??-9)),m=mul(at(v(A.x,A.y??w.land.floor(A.x,A.z),A.z),A.yaw),at(v(0,-1.6*(1-up),0)));r.draw(A.c?slab():stones(),m,c,2.6);if(A.lit&&!A.c)r.draw(signs(),m,c,2.4,1,false)
  const blob=(x,y,z,a,b,h)=>r.draw(red(),mul(m,at(v(x,y,z),0,0,0,v(a,h,b))),c,.6,1,false)
  if(A.bowl)blob(0,.24+.07*min(1,A.bowl),-HALF-.32,.215,.215,.012)
  if(A.bled&&d<40){const u=smooth(.2,6,t-A.bled),y=TOP-.036;blob(0,y,.3-.2*u,.12+.2*u,.1+.42*u,.007);blob(-.38,y,-.2,.03,.7*u,.008);blob(.38,y,-.2,.03,.7*u,.008);if(u>.4)blob(0,y,-.75,.05,.33*smooth(.4,.9,u),.008);if(u>.75)blob(0,.62,-HALF-.05,.022,.02,.24)}
  const a=who(w,A),f=a?.fall;if(f&&t-A.laid>.7&&d<40)for(const [i,k] of [[5,1],[8,0],[11,3],[14,2]]){const p=v(...f.points[i]),[x,z]=CORNERS[k],q=A.c?spot(w,A,x*SLIM[0]*.94,.9,z*SLIM[1]):spot(w,A,x*.86,.93,z*.93),l=p.distanceTo(q);if(l>1.6)continue;const n=5;let o=p;for(let j=1;j<=n;j++){const s=mix(p,q,j/n);s.y-=.05*sin(PI*j/n);const L=o.distanceTo(s);r.draw(hemp(),align(o,s,abs(s.y-o.y)>L*.8?X:UP,0).multiply(at(v(),0,0,0,v(1,L*1.05,1))),s,.4,1,d<12);o=s}}
  // What is taken rises from the body and drifts towards whoever takes it.
  if(A.lit&&f&&d<70){const P=v(...f.points[1]),to=sub(add(v(w.p.x,w.p.y,w.p.z),v(0,1.2,0)),P),near=1-smooth(6,16,to.length());for(let i=0;i<34;i++){const u=(t*.22+i*.618)%1,h=i*2.399,q=v(...f.points[[0,1,2,4,7,10,13][i%7]]);q.x+=sin(h+t*.8)*.12*(1+u*2);q.z+=cos(h*1.7+t*.7)*.12*(1+u*2);q.y+=.05+(near>.5?1.1*sin(PI*u*.9):3.4*u*u+.5*u);if(near>0)q.addScaledVector(to,near*smooth(.15,1,u));const s=.016*sin(PI*u)*(1+.5*sin(t*7+i));r.draw(mote(),at(q,0,0,0,max(.001,s)),q,.05,1,false)}}
 }
}
export const altarDeeds=[
 ['Raise a crimson seal in front of you',w=>{if(w.s.zone)return;const p=w.p;raiseCircle(w,p.x+sin(p.yaw)*7,p.z+cos(p.yaw)*7,p.yaw)}],['A further ring for the seal',w=>{const c=circleNear(w,20);c?addRing(w,c):w.say('There is no seal near you.',1.6)}],
 ['Raise an altar in front of you',w=>{if(!placeFor(w))return w.say('It needs flat, open ground.',1.8);makeAltar(w)}]
]
void prop;void lerp;void hostile
