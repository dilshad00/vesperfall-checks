import {v,at,sin,cos,min,max,abs,hypot,dist,planar,turn,floor,clamp,smooth,hash,atan2,PI,TAU} from './core'
import {Mesh,MAT as M} from './mesh'
import {interrupt,remember,hostile} from './citizens'
import {isChild,isBaby,person} from './kin'
import {hour} from './days'
import {ACADEMY as C} from './places'
import {YARD,RANGE,butts,TABLES,BENCH,DESKS,ORB,CIRCLE} from './academy'
import {flash,embers} from './strikefx'
import {kinds} from './things'
// A day at Alderwick (academy.js). Every child of the vale that lives near enough walks up in the morning;
// some live there. Each one has a gift and chooses the lessons by it: the sword, the bow, or magic. Letters
// are for all. What they learn stays with them (a.schooling) and decides what they become.
//   a.class={what,i,n,there,t}     a.gift='sword'|'bow'|'magic'
const half=PI/2,GIFTS=['sword','bow','magic'],FAR=150
export const TEACHERS={armsmaster:'sword',bowmaster:'bow',spellmistress:'magic',headmaster:'letters'}
const standing=w=>['ahall','arcane','letters'].every(id=>w.town.rooms.some(o=>o.id===id&&!o.fallen))
const BORN={bryn:'magic',mabli:'sword',otto:'sword',sable:'magic',corin:'bow',wenna:'bow',tib:'sword'}
export const giftOf=a=>a.gift??=BORN[a.id]||GIFTS[floor(hash((a.seed||0)*3.7+a.id.length,a.id.charCodeAt(a.id.length-1))*2.999)]
// What is taught at this hour. On some days a child would rather try something else.
export function lessonOf(s,a){
 const h=hour(s);if(h<7.5||h>=15.4)return null;if(h<8.7)return 'assembly';const g=giftOf(a),d=s.day||0;if(h<10.6)return g;if(h<12)return 'letters';if(h<13)return 'lunch'
 return (d+(a.seed||0))%3===0?GIFTS[(GIFTS.indexOf(g)+1+(d+(a.seed||0))%2)%3]:g
}
const goes=(w,a)=>a.hp>60&&person(a)&&!a.infant&&!isBaby(w.s,a)&&isChild(w.s,a)&&!a.far&&!a.village&&!['nia','osric','fen'].includes(a.id)&&!a.duty&&!a.patient&&!a.law&&!a.tied&&!a.wedding&&!(a.scared>w.s.time)&&(a.town==='school'||hypot(a.home.x-C.x,a.home.z-C.z)<FAR)
export const pupilsOf=w=>w.folk.filter(a=>goes(w,a))
// Places in the halls are given in the hall's own measures.
const inHall=(x,z)=>v(C.x-x,0,C.z+11-z),inMagic=(x,z)=>v(C.x-17.5+z,0,C.z-6-x),inLetters=(x,z)=>v(C.x+17.5-z,0,C.z-6+x)
function spotOf(what,i,n){
 if(what==='assembly'||what==='lunch'){const T=TABLES[[1,2,0,3][i%4]],e=(i>>2)%2?1:-1,k=floor(i/8),p=inHall(T+e*BENCH*1.24,3.9-k*3.1+((i*7)%3-1)*.8);return {p,yaw:atan2(-(-e),0),sit:true}}
 if(what==='letters'){const [x,z]=DESKS[floor(i/2)%6],p=inLetters(x+(i%2?.4:-.4),z+.72);return {p,yaw:half,sit:true}}
 if(what==='sword'){const k=floor(i/2),e=i%2?1:-1,a=k*TAU/max(1,Math.ceil(n/2))+.6,R=n<3?0:2.7,cx=YARD.x+sin(a)*R,cz=YARD.z+cos(a)*R,ux=cos(a),uz=-sin(a);if(n%2&&i===n-1)return {p:v(YARD.x+5.75,0,YARD.z),yaw:half,post:true};return {p:v(cx+ux*.62*e,0,cz+uz*.62*e),yaw:atan2(-ux*e,-uz*e),pair:k,side:i%2}}
 if(what==='bow'){const j=i%RANGE.n;return {p:v(RANGE.x1+.5+floor(i/RANGE.n)*1.6,0,RANGE.z+(j-2)*RANGE.step),yaw:-half,butt:j,wait:i>=RANGE.n}}
 const a=(i+.5)*TAU/max(5,n),p=inMagic(sin(a)*CIRCLE.r,CIRCLE.z+cos(a)*CIRCLE.r),c=inMagic(0,CIRCLE.z);return {p,yaw:atan2(c.x-p.x,c.z-p.z)}
}
const secret=(a,k,x)=>{const d=Object.getOwnPropertyDescriptor(a,k);if(!d||d.enumerable)Object.defineProperty(a,k,{value:x,writable:true,configurable:true,enumerable:false});else a[k]=x}
const putDown=a=>{if(a.woodSword){a.woodSword=false;a.wield=null;a.blade=null;a.drawn=0}if(a.schoolBow){a.schoolBow=false;a.wield=null;a.draw=a.raised=0}}
function leaveClass(w,a){if(!a.class)return;const q=a.class;if(q.seated){const p=q.stand;a.x=p.x;a.z=p.z}putDown(a);secret(a,'class',null);a.look=null;a.action='idle'}
export function stepClasses(w){
 if(w.number%30||w.s.zone)return;const s=w.s,on=!s.deluge&&standing(w)&&!(w.air?.storm>.86)
 const groups={};for(const a of w.folk){const what=on&&goes(w,a)?lessonOf(s,a):null;if(!what){if(a.class)leaveClass(w,a);continue}(groups[what]??=[]).push(a)}
 for(const what in groups){const l=groups[what].sort((a,b)=>(a.class?.what===what?a.class.i:99)-(b.class?.what===what?b.class.i:99)||(a.seed||0)-(b.seed||0));l.forEach((a,i)=>{const q=a.class;if(q?.what===what&&q.i===i&&(q.n===l.length||what!=='sword'&&what!=='magic'))return;if(q)leaveClass(w,a);else{interrupt(w,a);a.indoors=null;a.day=null}secret(a,'class',{what,i,n:l.length,t:s.time,...spotOf(what,i,l.length)})})}
 w.classes=groups
}
const learn=(a,what,dt)=>{const q=a.schooling??={};q[what]=(q[what]||0)+dt*.1}
const SAY={sword:['“Feet first. The sword comes after the feet.”','“Parry, then breathe, then cut!”'],bow:['“Draw to the ear. Look at the gold, not at the arrow.”','“Do not hit it. Let it be hit.”'],magic:['“Ask the light politely. It has heard shouting before.”','“Together now, and nobody sneeze.”'],letters:['“Who can read me the second line?”','“A mage who cannot spell is only a fire.”'],assembly:['“Good morning, Alderwick. Nobody is to climb the north tower again.”'],lunch:['“Eat. Nobody has ever learned anything hungry.”']}
export function classMind(w,a,dt,walk){
 const q=a.class;if(!q)return false;const t=w.s.time
 if(a.scared>t||a.hp<60||a.duty||a.patient||a.law){leaveClass(w,a);return false}
 if(!q.there){
  const far=hypot(a.x-C.x,a.z-C.z)>34;if(far&&!q.gate){if(walk(w,a,dt,v(C.x+((a.seed||0)%3-1)*.7,0,C.z-26.4),'Going to school',1.1,1.95)||a.z>C.z-26)q.gate=true;return true}
  // Through the gate, over the court and in by the right door.
  const door={assembly:[0,-1.2],lunch:[0,-1.2],letters:[9,-6],magic:[-9,-6]}[q.what];if(door&&!q.door&&dist(a,q.p)>6){if(walk(w,a,dt,v(C.x+door[0],0,C.z+door[1]),'Going to '+({assembly:'the Great Hall',lunch:'the Great Hall',letters:'the Hall of Letters',magic:'the Hall of Magic'}[q.what]),.8,1.9))q.door=true;return true}
  if(!walk(w,a,dt,q.p,'Going to '+(q.what==='sword'?'the yard of the sword':q.what==='bow'?'the range':'a place'),q.sit?.75:.25,1.7)&&!(dist(a,q.p)<(q.sit?2.7:1.7)&&t-(q.close??=t)>1.6)){if(t-q.t>230){a.x=q.p.x;a.z=q.p.z;q.there=true}return true}
  q.there=true;q.at=t
 }
 a.speed=0;a.walked=false;a.yaw=turn(a.yaw,q.yaw,dt*6)
 if(q.sit){if(!q.seated){q.seated=true;q.stand={x:a.x,z:a.z}}a.x=q.p.x;a.z=q.p.z;a.yaw=q.yaw}else if(dist(a,q.p)>.06){const k=min(1,dt*3);a.x+=(q.p.x-a.x)*k;a.z+=(q.p.z-a.z)*k}
 a.y=w.land.floor(a.x,a.z);const u=t+(a.seed||0)*1.7
 if(q.what==='assembly'){a.action='rest';a.task='Listening to the headmaster';return true}
 if(q.what==='lunch'){a.action='eat';a.start=t-(u%2.42);a.duration=2.42;a.task='Eating in the Great Hall';a.hunger=max(0,(a.hunger||0)-dt*2);return true}
 learn(a,q.what,dt)
 if(q.what==='letters'){a.action=u%17<10?'study':'rest';a.task=u%17<10?'Learning to read':'Listening in the Hall of Letters';return true}
 if(q.what==='sword'){
  // Two by two: one cuts, the other turns it aside, and then the other way round.
  if(!a.woodSword){a.woodSword=true;a.wield=0;secret(a,'blade',staff())}a.drawn=1;const k=(t*.42+(q.pair||0)*.37)%4,mine=q.post||(floor(k/2)===(q.side||0)),f=k%2
  a.action=mine?f<.3?'clip:guard':f<.95?'clip:cutA':f<1.5?'clip:cutB':'clip:guard':f<.28||f>1.5?'clip:guard':'clip:parry';a.task=q.post?'Striking the straw man':mine?'Practising the cut':'Practising the parry'
  const beat=floor(k*2);if(beat!==q.beat){q.beat=beat;if(mine&&(beat%4===1||beat%4===2)&&dist(a,w.p)<26)w.fx('tap',v(a.x+sin(a.yaw)*.6,a.y+1,a.z+cos(a.yaw)*.6),2)}return true
 }
 if(q.what==='bow'){
  if(q.wait){a.action=u%9<5?'idle':'clip:talk';a.task='Waiting for a turn at the range';a.look=v(butts[q.butt].x,butts[q.butt].y,butts[q.butt].z);return true}
  if(!a.schoolBow){a.schoolBow=true;a.wield=13}const T=5.2,f=(u%T)/T;a.action='idle';a.aim=.02;a.raised=smooth(.05,.2,f)*(1-smooth(.72,.86,f));a.draw=f<.62?smooth(.2,.5,f):0;a.task=f<.62?'Drawing the bow':'Seeing where the arrow went';const n=floor(u/T);if(f>.62&&q.shot!==n){q.shot=n;shoot(w,a,butts[q.butt])}return true
 }
 a.task='Calling the light';a.action='practise';const n=floor(u/2.7);if(n!==q.cast){q.cast=n;if(dist(a,w.p)<40&&!w.silent){const h=v(a.x+sin(a.yaw)*.5,a.y+1.1,a.z+cos(a.yaw)*.5);if(n%2)embers(w,h,5);else flash(w,h,v(sin(a.yaw),.5,cos(a.yaw)),.28,n%4?1:0);w.fx('tap',h,2)}}return true
}
export function teacherMind(w,a,dt,walk){
 const what=TEACHERS[a.role];if(!what||w.s.zone||w.s.deluge||a.hp<60||a.office||a.law||a.duty||a.patient||a.scared>w.s.time)return false
 const s=w.s,t=s.time,h=hour(s),g=w.classes||{};if(h<7.4||h>15.4)return false
 let now=h<8.7?'assembly':h<12&&h>=10.6?'letters':h>=12&&h<13?'lunch':what;if(what!=='letters'&&now==='letters')now=null;if(what==='letters'&&!['assembly','letters','lunch'].includes(now))now=null
 if(!now||!['assembly','lunch'].includes(now)&&!(g[now]?.length))return false
 const i=Object.keys(TEACHERS).indexOf(a.role),place=now==='assembly'||now==='lunch'?[inHall(i===3?0:(i-1)*1.3,i===3&&now==='assembly'?-6.9:-7.9),0]:now==='letters'?[inLetters(.2,-3.1),-half]:now==='magic'?[inMagic(0,-3.3),half]:now==='sword'?[v(YARD.x,0,YARD.z),PI]:[v(RANGE.x1+.6,0,RANGE.z+RANGE.step*3),-half]
 if(a.actionLocked||a.seat>=0||a.carry)interrupt(w,a);a.indoors=null
 if(dist(a,place[0])>.9&&!walk(w,a,dt,place[0],'Going to the lesson',.5,1.8)&&!(dist(a,place[0])<2.4&&t-(a.nearAt=dist(a,place[0])<2.4?a.nearAt||t:0)>2))return true
 const l=g[now]||[],b=l[floor(t/9)%max(1,l.length)],yaw=now==='assembly'||now==='lunch'?PI:b&&['sword','bow','magic'].includes(now)?planar(a,b):place[1]
 a.speed=0;a.walked=false;a.yaw=turn(a.yaw,yaw,dt*3);if(b)a.look=v(b.x,b.y+1,b.z);const u=t%16
 a.action=now==='lunch'?u<10?'toast':'idle':now==='magic'&&u<8?'scry':now==='sword'&&u<5?'drill':now==='letters'&&u>11?'read':u<12?'clip:talk':'idle';a.task={assembly:i===3?'Speaking to the whole school':'Standing at the high table',lunch:'Keeping an eye on lunch',letters:'Teaching letters',magic:'Teaching magic',sword:'Teaching the sword',bow:'Teaching the bow'}[now]
 if((now!=='assembly'&&now!=='lunch'||i===3)&&!w.silent&&!w.p.away&&dist(a,w.p)<14&&!(a.lesson>t)&&!(w.until>t)){a.lesson=t+17+9*Math.random();const L=SAY[now];w.say(a.name+': '+L[floor(Math.random()*L.length)],3.6)}
 return true
}
// What a child has learned here decides what it becomes (kin.js comeOfAge). The names are of those who do that work.
export function callingOf(s,a){const q=a.schooling;if(!q)return null;const [what,n]=Object.entries(q).filter(([k])=>k!=='letters').sort((x,y)=>y[1]-x[1])[0]||[];const all=(q.letters||0);if(!(n>12)&&!(all>30))return null
 const k=n>=all*.6?what:'letters',by={sword:['hugh','ingram','tomas'],bow:['garrick'],magic:['merlec','ansel'],letters:['lucan']}[k].map(id=>s.actors.find(b=>b.id===id)).find(Boolean);return by?{by,what:k}:null}
// ------------------------------------------------------------- arrows, and what hangs in the air
const WORDS=null
function shoot(w,a,b){const from=v(a.x-.5,a.y+1.05,a.z),r=()=>(Math.random()-.5)*(.9-.5*clamp((a.schooling?.bow||0)/40)),to=v(b.x+.02,b.y+r()*.8,b.z+r()),l=w.schoolArrows??=[];l.push({from,to,t:w.s.time,d:from.distanceTo(to)});while(l.length>26)l.shift();if(dist(a,w.p)<30)w.fx('swish',from,0)}
let arrowMesh,stick,orbs
const staff=()=>stick??=(()=>{const m=new Mesh();m.beam(v(0,.06,0),v(0,.74,0),.05,.022,0xc49a62,M.wood);m.beam(v(-.1,.06,0),v(.1,.06,0),.035,.03,0x8a5f38,M.wood);m.rod(v(0,-.14,0),v(0,.06,0),.019,.019,0x6a4428,6,M.wood);return m.pack()})()
export function drawClasses(w,r){
 if(w.s.zone)return;const e=r.cam.position,t=w.s.time;if(hypot(e.x-C.x,e.z-C.z)>75)return
 const l=w.schoolArrows||[];if(l.length){arrowMesh??=(()=>{const m=new Mesh();m.rod(v(0,0,-.36),v(0,0,.34),.007,.007,0xb98a52,5,M.wood);m.rod(v(0,0,.34),v(0,0,.41),.013,.001,0x9a9aa4,5,M.metal);for(let i=0;i<3;i++){const a=i*TAU/3;m.box(v(sin(a)*.02,cos(a)*.02,-.3),.004+.03*abs(sin(a)),.004+.03*abs(cos(a)),.1,0xe8dcc8,M.cloth)}return m.pack()})()
  for(const q of l){const u=clamp((t-q.t)*26/q.d),p=q.from.clone().lerp(q.to,u);p.y+=.5*sin(u*PI);const d=q.to.clone().sub(q.from);r.draw(arrowMesh,at(p,atan2(d.x,d.z),-(.1*cos(u*PI))),p,.5,1)}}
 // Above the brass circle hang the seven lights the class has called, as long as there is a class.
 const g=w.classes?.magic?.filter(a=>a.class?.there);if(g?.length){const c=inMagic(0,CIRCLE.z),y=C.y;orbs??=(()=>{const m=new Mesh();m.oval(v(),.11,.11,.11,0xffffff,14,9,M.glow);return m.pack()})();const n=min(7,g.length+2);for(let i=0;i<n;i++){const a=i*TAU/n+t*.35,R=1.1+.25*sin(t*.7+i),h=y+1.9+.35*sin(t*.9+i*1.7),p=v(c.x+sin(a)*R,h,c.z+cos(a)*R);r.puff(p.x,p.y,p.z,.3,0,i%3===0?6:5,0,0,.95,9);r.puff(p.x,p.y,p.z,.1,0,0,0,0,1,9);r.ribbon(Array.from({length:9},(_,k)=>{const b=a-k*.09;return {x:c.x+sin(b)*R,y:h-.01*k,z:c.z+cos(b)*R,w:.03*(1-k/9),a:.7*(1-k/9)}}),i%2?14:12)}
  for(const a of g){const q=(t*.4+(a.seed||0)*.3)%1;r.ribbon(Array.from({length:10},(_,k)=>{const f=k/9*q;return {x:a.x+(c.x-a.x)*f,y:a.y+1.1+.9*f+.2*sin(f*PI),z:a.z+(c.z-a.z)*f,w:.014+.014*f,a:.5*(1-q)}}),14)}}
}
void at;void kinds;void ORB;void WORDS;void remember;void hostile
