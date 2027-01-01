import {v,at,min,max,abs,sin,cos,hypot,dist,planar,turn,floor,clamp,smooth,hash,PI,TAU} from './core'
import {hasTrade,interrupt,remember,tradeName} from './citizens'
import {isChild,person,childrenOf,yearsOf} from './kin'
import {looks,faceKey} from './body'
import {roomy,natureOf,pillar} from './law'
import {KEEPERS} from './shops'
import {toHall} from './homeward'
import {woman} from './lives'
import {flash,embers} from './strikefx'
import {Mesh,MAT as M,ring} from './mesh'
// No work stays undone because the one who did it is dead. Whoever had a place leaves it empty for a while;
// then somebody takes it, and is seen doing so:
//   king      the people in power meet before the throne, speak in turn, choose one, and crown him
//   soldiers  the king calls ordinary people to the court; they kneel, rise as soldiers, and drill
//   mage      somebody goes to the school, reads through its books, tries the first fire, and is one
//   healer    somebody reads the notes that were left, rolls bandages, and begins
//   all else  somebody stands a moment at the empty place, kneels, and takes up the tools
//   s.vacant[dead id]={id,kind,at,phase,t,who,name}     a.office={v,as,i}     a.was: what one did before
const HALLWAY={x:.05,z:-101},BEFORE=v(.05,0,-98.9),GUARDROOM=[-9.4,-103.2,-2],LIBRARY=[[47.4,63.9,PI/2],[47.5,59.6,PI/2],[31.8,60.6,-PI/2]],CLIMB=[[.8,44],[7.6,47.6],[11.5,49.6],[16.5,52.5],[24,53.6],[31,55.2],[36,59],[41,62]]
const magic=new Set(['sage','magistra','pyrist','warder','mage','spellmistress']),arms=new Set(['guard','soldier']),never=new Set(['captive','lad','bandit','wolf','wraith','una','woodman'])
const kindOf=a=>a.role==='king'?'king':['healer','physician','surgeon','nurse'].includes(a.role)?'healer':magic.has(a.role)?'mage':arms.has(a.role)?'soldier':'craft'
const WAIT={king:45,soldier:28,healer:9,mage:40,craft:50}
const get=(s,id)=>s.actors.find(a=>a.id===id)
const says=(w,a,l,far=22,sec=3.6)=>{if(!w.silent&&!w.p.away&&a&&hypot(a.x-w.p.x,a.z-w.p.z)<far)w.say(a.name+': “'+l+'”',sec)}
const tell=(w,t)=>{w.record(t);if(!w.silent&&!w.p.away&&!w.p.stroll)w.say(t,4.6)}
const step=(w,V,phase)=>{V.phase=phase;V.t=w.s.time;V.n=0;w.event('office',phase+':'+V.kind)}
const post=a=>a.trade||a.id
// ------------------------------------------------------------- who is missing, and who could do it
function missing(s,a){if(a.hp>0||a.rite||a.zone||a.far||a.undead||a.filled||/-\d+$/.test(a.id)||!person(a)||/^kid/.test(a.role)||never.has(a.role)||a.born!=null&&!a.trade)return false;const k=kindOf(a);if(k==='craft'&&!hasTrade(a))return false;return !s.actors.some(b=>b.hp>0&&b!==a&&!b.undead&&(b.trade===post(a)||b.id===post(a)))}
const placed=new Set(['king','lady','priest','healer','physician','surgeon','nurse','headmaster','armsmaster','bowmaster','spellmistress','sage','magistra','pyrist','warder','mage','guard','soldier','host','cook','merchant','captive','bandit','wolf','wraith','una'])
export function chooseFor(w,V,besides=[]){
 const s=w.s,a=get(s,V.id),kids=V.kind==='king'?childrenOf(s,a).map(b=>b.id):[];let best=null,most=-99
 for(const b of w.folk){if(!roomy(w,b)||b.office||besides.includes(b)||placed.has(b.role)||b.was||woman(b)!==woman(a)||b.hp<60||b.marvel&&b.marvel.as!=='look')continue
  const y=yearsOf(s,b)||30;let k=natureOf(b)*(V.kind==='king'?2:1)+.25*(b.trust||0)/5-dist(b,V.kind==='king'||V.kind==='soldier'?HALLWAY:a.home)/260+.3*hash((b.seed||0)*2.1,V.id.length);if(hasTrade(b))k-=.7;if(pillar(b))k-=2;if(KEEPERS[b.id])k-=1.5;if(kids.includes(b.id))k+=5;if(V.kind==='mage'&&b.schooling?.magic)k+=1;if(V.kind==='soldier'&&b.schooling?.sword)k+=.6;if(a&&b.skills?.[post(a)])k+=min(1.2,b.skills[post(a)]*.1);if(y>56)k-=V.kind==='soldier'?3:.5;if(k>most){most=k;best=b}}
 return best
}
const take=(w,b,V,as,i=0)=>{if(b.actionLocked||b.seat>=0||b.carry||b.dish)interrupt(w,b);b.indoors=null;b.chore=null;b.office={v:V.id,as,i}}
const let1=b=>{if(b){b.office=null;b.look=null;b.talking=0;b.touch=null}}
function dismiss(w,V){for(const b of w.s.actors)if(b.office?.v===V.id)let1(b)}
// He puts on the clothes of the place and has its home, its hours and its pay. His face stays his own.
export function appoint(w,b,a,V){
 const s=w.s;b.was={role:b.role,trade:b.trade||null,home:{...b.home},house:b.house||null,bedOf:b.bedOf||null,calling:b.calling||null,self:b.self||null};b.self=b.self||faceKey(b)
 Object.assign(b,{role:a.was?a.role:a.role,trade:post(a),home:{...a.home},house:null,bedOf:post(a),calling:null,village:undefined,leg:0,postAt:0,work:0,tree:null,stock:undefined});a.filled=b.id
 remember(b,'I took up the work of '+a.name+'.');w.fx('soft',v(b.x,b.y+1,b.z),0);w.folkChanged=true;w.event('appointed',b.id+':'+V.kind)
 tell(w,{king:'Long live King '+b.name+'!',soldier:b.name+' is now a '+(a.role==='guard'?'guard':'soldier')+' of the king.',healer:b.name+' is the new '+(a.role==='healer'?'healer':a.role+' of the hospital')+'.',mage:b.name+' has learned the arts of magic.',craft:b.name+' takes over the work of '+a.name+' as '+tradeName(b).toLowerCase()+'.'}[V.kind]);delete s.vacant[V.id];dismiss(w,V)
}
// Those who come back from the dead find their place again, and the other one steps back.
function giveBack(w,b,a){const q=b.was;Object.assign(b,{role:q.role,trade:q.trade||undefined,home:q.home,house:q.house||undefined,bedOf:q.bedOf||undefined,calling:q.calling||undefined,self:q.self||undefined,was:null,office:null,leg:0,postAt:0});a.filled=null;remember(b,a.name+' came back. I gave the place back, and was glad.');w.folkChanged=true;tell(w,b.name+' gives the place back to '+a.name+'.');w.event('stepped back',b.id)}
const COUNCIL=['isolde','aldous','lucan','ysolde','ansel','hugh','edric','tomas'],RINGS=[[-1.5,-98.4],[1.5,-98.4],[-1.1,-96.9],[1.1,-96.9],[0,-96.2]]
function council(w){const l=[];for(const id of COUNCIL){const a=w.folk.find(b=>(b.id===id||b.trade===id)&&roomy(w,b)&&!b.office);if(a&&l.length<5)l.push(a)}for(const b of w.folk)if(l.length<3&&roomy(w,b)&&!b.office&&!l.includes(b)&&dist(b,HALLWAY)<160)l.push(b);return l}
export function stepOffices(w){
 if(w.number%24||w.s.zone||w.staged||w.s.deluge)return;const s=w.s,t=s.time,all=s.vacant??={}
 for(const a of s.actors)if(!all[a.id]&&missing(s,a))all[a.id]={id:a.id,name:a.name,kind:kindOf(a),at:t,phase:'empty',t}
 for(const b of s.actors)if(b.was&&b.hp>0){const a=get(s,b.trade);if(a&&a!==b&&a.hp>0&&!a.undead)giveBack(w,b,a)}
 let busy=Object.values(all).filter(V=>V.phase!=='empty').length
 for(const V of Object.values(all).sort((x,y)=>'king healer mage soldier craft'.indexOf(x.kind)-'king healer mage soldier craft'.indexOf(y.kind))){
  const a=get(s,V.id);if(!a||a.hp>0){delete all[V.id];dismiss(w,V);continue}
  const b=V.who&&get(s,V.who),lost=V.who&&(!b||b.hp<=0||b.office?.v!==V.id||b.tied||b.undead);if(lost||V.phase!=='empty'&&t-V.t>(V.kind==='mage'?420:260)){dismiss(w,V);V.who=null;V.phase='empty';V.at=t-WAIT[V.kind]+14;continue}
  if(V.phase!=='empty'){lead(w,V,a,b);continue}
  // Nobody is called while the mages still try to bring the dead one back (rite.js).
  if(t-V.at<WAIT[V.kind]*(s.cheats?.haste?.3:1)||busy>=4||s.rite?.who===V.id)continue
  const h=s.clock??12;if(V.kind!=='healer'&&(h<6.5||h>20))continue
  if(V.kind==='king'){const c=council(w);if(c.length<2)continue;c.forEach((q,i)=>take(w,q,V,'council',i));V.lords=c.map(q=>q.id);w.fx('bell',v(0,w.land.floor(0,-80)+9,-84),0);tell(w,'The king is dead. The bell calls the council to the throne.');step(w,V,'council');busy++;continue}
  const king=V.kind==='soldier'&&w.folk.find(q=>q.role==='king'&&q.hp>0);if(V.kind==='soldier'&&!king)continue
  const c=chooseFor(w,V);if(!c)continue;take(w,c,V,'new');V.who=c.id;busy++
  if(king)says(w,king,'Call '+c.name+' to me. The watch is short of hands.',30);step(w,V,'go')
 }
}
// What happens next at every place.
function lead(w,V,a,b){
 const t=w.s.time,since=t-V.t
 if(V.kind==='king'){
  const c=(V.lords||[]).map(id=>get(w.s,id)).filter(q=>q?.hp>0&&q.office?.v===V.id);if(c.length<2){dismiss(w,V);V.phase='empty';V.at=t;return}
  if(V.phase==='council'){if(c.filter(q=>q.office.there).length>=c.length||since>75){for(const q of c)if(!q.office.there){const r=RINGS[q.office.i%5];if(!w.silent&&dist(q,w.p)<30)continue;q.x=r[0];q.z=r[1];q.y=w.land.floor(q.x,q.z);q.route=[];q.office.there=true}const n=chooseFor(w,V,c);if(!n){V.t=t;return}V.who=n.id;take(w,n,V,'heir');step(w,V,'speak')}return}
  if(V.phase==='speak'){const n=floor(since/4.2);if(n!==V.n||!V.spoke){V.n=n;V.spoke=true;const q=c[n%c.length],L=['The throne is empty, and winter does not wait.','He must be somebody people trust when nobody is looking.','I name '+b.name+'.',(childrenOf(w.s,a).includes(b)?'His father’s son. I am for '+b.name+'.':b.name+' never turned anybody from the door. I am for '+b.name+'.'),'Then we are of one mind. Bring '+b.name+' before the throne.'];V.speaker=q.id;if(n<L.length)says(w,q,L[n],30,4)}if(since>21&&b.office.there||since>210){V.spoke=false;step(w,V,'crown')}return}
  if(V.phase==='crown'){if(since>6.4&&!V.done){V.done=true;flash(w,v(b.x,b.y+1.75,b.z),v(0,1,0),.7);w.fx('bell',v(0,w.land.floor(0,-80)+9,-84),0);const keep=V.lords;appoint(w,b,a,V);b.cheer=t+7;for(const id of keep){const q=get(w.s,id);if(q)q.cheer=t+7}}}
  return
 }
 if(V.phase==='go'&&b.office.there)step(w,V,'learn')
 else if(V.phase==='learn'&&b.office.done)appoint(w,b,a,V)
}
// ------------------------------------------------------------- what they do
export function officeMind(w,a,dt,walk){
 const s=w.s,t=s.time;if(a.cheer>t&&!a.office){a.action='kneel';a.task='Kneeling before the new king';a.speed=0;a.walked=false;const k=w.folk.find(b=>b.role==='king'&&b.hp>0);if(k===a){a.action='idle';a.task='Crowned a moment ago'}else if(k)a.yaw=turn(a.yaw,planar(a,k),dt*5);return true}
 const q=a.office;if(!q)return false;const V=s.vacant?.[q.v];if(!V||a.scared>t||a.law||a.duty){let1(a);return false}
 const from=get(s,V.id),face=(x,z,k=5)=>{a.yaw=turn(a.yaw,Math.atan2(x-a.x,z-a.z),dt*k)},stay=(action,task)=>{a.action=action;a.task=task;a.speed=0;a.walked=false;a.start=t-(t%2.6);a.duration=2.6},go=(x,z,task,r=.25,pace=1.5)=>walk(w,a,dt,v(x,0,z),task,r,pace),hall=(x,z,task,r,pace)=>toHall(w,a,dt,walk,x,z,task,r,pace)
 if(V.kind==='king'){
  if(q.as==='council'){const r=RINGS[q.i%5];if(!q.there){if(hall(r[0],r[1],'Called to the council',.25,1.8))q.there=true;return true}
   const b=V.who&&get(s,V.who);if(V.phase==='crown'&&b){if(q.i===0)return crowning(w,a,b,t-V.t,dt);face(b.x,b.z);stay(t-V.t>5?'kneel':'idle','At the crowning of '+b.name);return true}
   const sp=V.speaker===a.id;const o=sp?HALLWAY:get(s,V.speaker)||HALLWAY;face(o.x,o.z);stay('idle',sp?'Speaking in the council':'Sitting in council');a.talking=sp?1:0;return true}
  // The one they chose comes up the hall and kneels before the empty throne.
  if(!q.there){if(hall(BEFORE.x,BEFORE.z,'Called before the throne',.2,1.7))q.there=true;return true}
  face(HALLWAY.x,HALLWAY.z);stay(V.phase==='crown'?'kneel':'idle',V.phase==='crown'?'Being crowned':'Standing before the throne');return true
 }
 if(V.kind==='soldier'){
  const king=w.folk.find(b=>b.role==='king'&&b.hp>0);if(!q.there){if(!hall(BEFORE.x+((q.i%3)-1)*.9,BEFORE.z+.5,'Called to the king',.25,1.9))return true;q.there=true;q.t=t;if(king)says(w,king,'Kneel, '+a.name+'. And get up as a soldier.',26)}
  const u=t-q.t;if(u<5){face(HALLWAY.x,HALLWAY.z);stay('kneel','Kneeling before the king');return true}
  if(!q.hall){if(!go(GUARDROOM[0],GUARDROOM[1],'Going to the guardroom',.3,1.7)&&u<60)return true;q.hall=true;q.t2=t}
  a.yaw=turn(a.yaw,GUARDROOM[2],dt*4);stay('drill','Learning to fight');if(t-q.t2>14)q.done=true;return true
 }
 if(V.kind==='mage'){
  const n=q.n||0;if(n<3){const r=LIBRARY[n];if(!q.at){
   // The way up the crag is the only one there is, and too winding to be found from the valley.
   if(!q.up){q.step??=a.y>15?CLIMB.length:a.x>9&&a.x<40&&a.z>46&&a.z<60?CLIMB.findIndex(c=>c[0]>a.x):0;const c=CLIMB[q.step];if(!c)q.up=true;else{if(go(c[0],c[1],'Going up to the Glass School',.8,1.9))q.step++;return true}}
   if(go(r[0],r[1],n<2?'Going to read about the magic arts':'Going to try it',.35,1.6)){q.at=t;q.there=true}return true}a.yaw=turn(a.yaw,r[2],dt*4);const u=t-q.at
   if(n<2){stay('read',n?'Reading the last chapter again':'Reading everything about magic');if(u>(n?10:14)){q.n=n+1;q.at=null}return true}
   stay('practise','Trying the first spell');if(floor(u/2.4)!==q.k){q.k=floor(u/2.4);const h=v(a.x+sin(a.yaw)*.55,a.y+1.35,a.z+cos(a.yaw)*.55);if(dist(a,w.p)<50){if(u>6)flash(w,h,v(sin(a.yaw),.3,cos(a.yaw)),.3+.1*q.k,1);else embers(w,h,4);w.fx(u>6?'spell':'tap',h,u>6?6:2)}if(u>12)says(w,a,'It answered. It answered me!')}if(u>14.5){q.n=3;q.done=true}}return true
 }
 const H=from?.home||a.home;if(!q.there){if(!go(H.x,H.z,V.kind==='healer'?'Going to '+(from?.role==='healer'?'the infirmary':'the hospital'):'Going to the empty place of '+V.name,.45,V.kind==='healer'?2.3:1.5))return true;q.there=true;q.t=t}
 const u=t-(q.t??=t);if(V.kind==='healer'){if(u<7)stay('read','Reading the notes '+V.name+' left');else if(u<13)stay('sew','Rolling clean bandages');else q.done=true;return true}
 if(u<5)stay('kneel','A moment for '+V.name);else if(u<12)stay('read','Learning the work of '+V.name);else q.done=true;return true
}
// The eldest of them lifts the crown from its cushion and sets it on his head.
function crowning(w,a,b,u,dt){
 if(u<1.6){a.action='walk'}const x=b.x+.05,z=b.z-.72,d=hypot(a.x-x,a.z-z);if(d>.12){const k=min(1,dt*1.5/d);a.x+=(x-a.x)*k;a.z+=(z-a.z)*k;a.y=w.land.floor(a.x,a.z);a.speed=1;a.walked=true;a.stride=(a.stride||0)+dt}else{a.speed=0;a.walked=false;a.action='idle'}
 a.task='Crowning '+b.name;a.yaw=turn(a.yaw,planar(a,b),dt*6);const s=sin(a.yaw),c=cos(a.yaw),up=smooth(1,2.8,u),down=smooth(4.2,6.1,u),y=a.y+1.1+.75*up-.52*down,f=.34+.26*down,p=v(a.x+s*f,y,a.z+c*f),k=smooth(.3,1,u)*(1-smooth(6.3,7,u)),T={k:[k,k],at:[v(p.x-c*.15,y,p.z+s*.15),v(p.x+c*.15,y,p.z-s*.15)],to:[v(s,0,c),v(s,0,c)],lean:.12*down,twist:0,load:0,grip:v(0,1,0)}
 Object.defineProperty(a,'touch',{value:T,writable:true,configurable:true,enumerable:false});w.crownAt=u<6.5?{p,t:w.s.time}:null;return true
}
let crown
export function drawOffices(w,r){const q=w.crownAt;if(!q||w.s.time-q.t>.3)return;if(!crown){crown=new Mesh();ring(crown,v(),.098,.108,0,.045,0xe0b04a,20,M.metal);for(let i=0;i<8;i++){const a=i*TAU/8;crown.rod(v(sin(a)*.103,.04,cos(a)*.103),v(sin(a)*.112,i%2?.085:.115,cos(a)*.112),.013,.003,0xf0cc78,5,M.metal);if(i%2===0)crown.oval(v(sin(a)*.109,.024,cos(a)*.109),.012,.012,.012,0xb0203a,7,5,M.glow)}crown.pack()}r.draw(crown,at(q.p),q.p,.4,1,true,1.2)}
void abs;void max;void clamp;void TAU;void isChild;void looks
