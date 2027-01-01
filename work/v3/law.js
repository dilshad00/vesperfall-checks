import {v,sin,cos,min,max,floor,hypot,dist,planar,turn,hash,clamp,PI,TAU} from './core'
import {gameHours} from './decay'
import {hour} from './days'
import {beginFall} from './impact'
import {coinsOf,pay,purse} from './money'
import {near,person,isChild as small,townOf} from './kin'
import {watchman} from './routine'
import {sees,learn} from './mortal'
import {interrupt,remember} from './citizens'
import {JUDGE,NOOSE,onScaffold,drawScaffold} from './gallows'
// The law. People have a nature, from wicked to kind; the wicked and the
// desperate steal, beat, and now and then kill. Nothing happens to them unless
// somebody saw it: a witness runs to the watch, a guard brings the culprit to
// the cell in the High Court, and the king hears the case in his hall, with
// witnesses and people of the villages looking on. Theft and blows cost days in
// the cell. Murder costs the neck, on the meadow between the villages.
//   s.cases = [{id,kind,by,victim,at,x,z,seen:[ids],saw,phase,t,officer,bounty,trialAt,until,dieAt,plea}]
//   phases: report wanted held cell summon hearing back jail condemned march gather last drop done cold
export const KIND={robbery:['Robbery','robbed','robbing'],theft:['Theft','stole from','stealing from'],assault:['Assault','beat','beating'],murder:['Murder','killed','the murder of']}
export const BOUNTY={robbery:40,theft:25,assault:45,murder:120}
// The tale needs these. They have their faults, but never of this kind.
const isChild=(s,a)=>small(s,a)||/^kid/.test(a.role)
const PILLARS=new Set(['una','orr','vale','iva','rin','ansel','edric','mael','bell','shade','emmet','sera','bram','corvin','isolde','wren','hask','dunstan','linnet','maren','aldous','hugh','pale','magistra','ysolde','osgood','brannoc','hollis','berta','lisbet','grete','odessa','joan','corbin','thane','marrow','tamsin','garrick','merlec'])
export const pillar=a=>PILLARS.has(a.id)||['king','lady','priest','healer','sage','magistra','mage','guard','soldier','wolf','wraith','bandit','captive'].includes(a.role)
// One in ten is wicked, one in six weak. The others are as good as they can manage.
const born=h=>h<.1?-1+5*h:-.3+1.25*(h-.1)/.9
export const natureOf=a=>a.nature??=pillar(a)?.7:born(hash((a.seed||0)*3.17+a.id.length*7,a.id.charCodeAt(0)+a.id.charCodeAt(a.id.length-1)*3))
const get=(s,id)=>s.actors.find(a=>a.id===id)
export const HALL=v(0,0,-95.7),DOCK=v(-.2,0,-97.2),STAND=v(1.2,0,-98.5),HERALD=v(-1.5,0,-99.2),THRONE=v(.05,0,-101),CELLDOOR=v(-10.6,0,-103.6)
const CELL=[[-12.85,-104.1,1],[-12,-104.15,.2],[-12.1,-102.45,2.6],[-11.95,-103.3,1.6]]
const open=['report','wanted','held','cell','summon','hearing','back','jail','condemned','march','gather','last','drop']
export const casesOf=s=>s.cases??=[]
export const caseOf=(s,a)=>a.law&&casesOf(s).find(c=>c.id===a.law.id)
export const activeCases=s=>casesOf(s).filter(c=>open.includes(c.phase))
export const guiltyOf=(s,a)=>casesOf(s).find(c=>c.by===a.id&&open.includes(c.phase))
const busy=c=>['summon','hearing','back','march','gather','last','drop'].includes(c.phase)
const says=(w,a,line,far=15,sec=4)=>{if(!w.silent&&a&&hypot(a.x-w.p.x,a.z-w.p.z)<far)w.say(a.name+': “'+line+'”',sec)}
const tell=(w,text)=>{w.record(text);if(!w.silent&&!w.p.away&&!w.p.stroll)w.say(text,5)}
const next=(w,c,phase)=>{c.phase=phase;c.t=w.s.time;c.step=0;w.event('case',phase+':'+c.kind)}
const free=a=>{if(a){a.law=null}}
const able=(w,b)=>b.hp>47&&!b.far&&!b.undead&&person(b)&&!b.duty&&!b.law&&!b.bound&&!(b.scared>w.s.time)
export const roomy=(w,b)=>able(w,b)&&!isChild(w.s,b)&&!b.infant&&!b.abed&&!(b.perch>0)&&!b.mend&&!b.chore
const calm=(w,b)=>{if(b.actionLocked||b.seat>=0||b.carry||b.dish)interrupt(w,b)}
// ------------------------------------------------------------- crimes
export function commit(w,a,kind,victim,x=a.x,z=a.z){
 const s=w.s,L=casesOf(s),c={id:(s.caseNo=(s.caseNo||0)+1),kind,by:a.id,victim:victim?.id||null,at:gameHours(s),x,z,seen:[],saw:false,phase:'cold',t:s.time,step:0}
 for(const b of w.folk){if(b===a||b.hp<=0||!person(b)||b.infant||b.undead)continue;if(b!==victim&&!sees(w,b,{...a,fall:null}))continue;if(b===victim&&kind==='theft'&&!sees(w,b,{...a,fall:null}))continue;c.seen.push(b.id);remember(b,'I saw '+a.name+' '+KIND[kind][2]+' '+(victim?.name||'somebody')+'.');b.trustOf={...(b.trustOf||{}),[a.id]:-2}}
 if(!w.silent&&!w.p.away&&hypot(w.p.x-x,w.p.z-z)<17&&w.space.line(w.p.eye,v(a.x,a.y+1.2,a.z),.04,null,true)){c.saw=true;w.say('You saw '+a.name+' '+KIND[kind][2]+' '+(victim?.name||'somebody')+'. The watch would want to know.',5.5)}
 c.seen=c.seen.filter(id=>{const b=get(s,id);return b&&b.hp>0}).slice(0,6);a.record_=[...(a.record_||[]),kind];L.push(c);if(L.length>40)L.splice(0,L.findIndex(q=>!open.includes(q.phase))+1||1)
 if(victim&&victim.hp>0&&kind==='theft')remember(victim,'Somebody has stolen my savings.')
 // The brave one runs. A child or a frightened soul only talks.
 const r=c.seen.map(id=>get(s,id)).filter(b=>b&&b!==a&&!isChild(s,b)&&!watchman(b)).sort((x,y)=>natureOf(y)-natureOf(x))[0],g=c.seen.map(id=>get(s,id)).find(b=>b&&watchman(b))
 if(g)accuse(w,c,g);else if(r){c.reporter=r.id;next(w,c,'report')}
 w.event('crime',kind+':'+a.id);return c
}
export function accuse(w,c,by){
 const s=w.s,a=get(s,c.by);c.bounty=BOUNTY[c.kind]+20*max(0,(a?.record_?.length||1)-1);const r=get(s,c.reporter);if(r?.law?.id===c.id)free(r);next(w,c,'wanted')
 if(a)tell(w,a.name+' is wanted for '+KIND[c.kind][2]+' '+(get(s,c.victim)?.name||'somebody')+'. Reward: '+c.bounty+' coins.')
}
// Who might do something tonight, and to whom.
export function plot(w,sure){
 const s=w.s,list=w.folk.filter(a=>roomy(w,a)&&!pillar(a)&&!guiltyOf(s,a)&&!a.plot).map(a=>{const poor=coinsOf(a)<14?.38:0;return {a,p:natureOf(a)-poor-(a.grudge?.2:0)}}).filter(q=>sure||q.p<-.12).sort((x,y)=>x.p-y.p);if(!list.length)return
 const {a,p}=list[floor(Math.random()*min(4,list.length))],n=natureOf(a),u=Math.random(),kind=n<-.55&&u<.22?'murder':n<-.2&&u<.55?'assault':'theft'
 const prey=w.folk.filter(b=>b!==a&&b.hp>47&&person(b)&&!b.far&&!isChild(s,b)&&!b.undead&&!watchman(b)&&near(s,a,b)<2&&(kind==='theft'?coinsOf(b)>15:!pillar(b))&&dist(a,b)<70).sort((x,y)=>(kind==='theft'?coinsOf(y)-coinsOf(x):0)||dist(a,x)-dist(a,y));const b=prey[floor(Math.random()*min(3,prey.length))];if(!b)return
 a.plot={kind,victim:b.id,till:s.time+(kind==='theft'?95:75),blows:0};return a
}
function scheme(w,a,dt,walk,begin){
 const s=w.s,q=a.plot,b=w.folk.find(b=>b.id===q.victim&&b.hp>0);if(!b||s.time>q.till||a.law||a.duty){a.plot=null;return false}
 if(q.kind==='theft'){
  // Into the purse of somebody who is looking the other way, or at the door of their house.
  if(!walk(w,a,dt,b,'Following '+b.name,.95,dist(a,b)>9?1.9:1.25))return true
  q.lift??=s.time;a.yaw=turn(a.yaw,planar(a,b),dt*5);a.action='gather';a.task='Standing very close to '+b.name;if(s.time-q.lift<1.7)return true
  const n=min(coinsOf(b),12+floor(Math.random()*26));b.coins=coinsOf(b)-n;a.coins=coinsOf(a)+n;q.done=true;const c=commit(w,a,'theft',b);c.loot=n;a.plot=null;return false
 }
 if(!walk(w,a,dt,b,'Looking for '+b.name,1.15,dist(a,b)>9?2:1.5))return true
 a.yaw=turn(a.yaw,planar(a,b),dt*7);if(a.actionLocked)return true
 if(!q.hot){q.hot=s.time+1.6;a.look=v(b.x,b.y+1.5,b.z);a.task='Shouting at '+b.name;says(w,a,['You had this coming.','Did you think I would forget?','Say that again. Go on.'][(a.seed||0)%3]);a.action='idle';a.talking=1;return true}
 if(s.time<q.hot)return true
 const deadly=q.kind==='murder';w.damage(b,deadly?46:15,deadly?'blade':'blow',false,v(b.x,b.y+1.2,b.z),v(b.x-a.x,0,b.z-a.z),a);a.action='idle';q.blows++;q.hot=s.time+(deadly?1.1:1.5);b.scared=s.time+7;b.fearOf=a.id
 if(b.hp<=0){b.killer=a.id;commit(w,a,'murder',b);a.plot=null;return false}
 if(!deadly&&q.blows>=3||q.blows>5){commit(w,a,'assault',b);a.plot=null;return false}
 return true
}
// ------------------------------------------------------------- the course of a case, once every quarter second
export function stepLaw(w){
 const s=w.s;if(s.zone||w.number%15)return
 const now=gameHours(s),jump=now-(s.lawAt??now),t=s.time;s.lawAt=now;const L=casesOf(s)
 if(jump>2.2)for(const c of L)skip(w,c,now)
 if(!w.staged&&!s.cheats?.quiet){s.crimeAt??=now+9;if(now>s.crimeAt&&L.filter(c=>open.includes(c.phase)).length<4){s.crimeAt=now+9+17*Math.random();plot(w)}}
 const stage=L.find(busy)
 for(const c of L){
  if(!open.includes(c.phase))continue
  const a=get(s,c.by),since=t-c.t
  if(!a||a.hp<=0&&!['drop'].includes(c.phase)){close(w,c,'dead');continue}
  if(a.undead){close(w,c,'dead');continue}
  if(c.phase==='report'){
   const r=get(s,c.reporter),ok=r&&r.hp>0&&w.folk.includes(r)&&!r.duty;if(!ok||since>220){const o=c.seen.map(id=>get(s,id)).find(b=>b&&b!==r&&b.hp>0&&!isChild(s,b)&&w.folk.includes(b)&&able(w,b));if(o&&since<900){c.reporter=o.id;c.t=t}else if(!r||r.hp<=0||since>900){free(r);next(w,c,'cold')}else c.t=t;continue}
   if(!r.law&&!(r.scared>t))r.law={id:c.id,as:'reporter'}
  }else if(['wanted','held','march'].includes(c.phase)||['summon','back'].includes(c.phase)){
   // One of the watch takes it on. At night, while the culprit is behind a locked door, they wait.
   const o=c.officer&&w.folk.find(b=>b.id===c.officer&&b.hp>47&&b.law?.id===c.id);if(!o&&w.folk.includes(a)){const m=a.bound?a:a,g=w.folk.filter(b=>watchman(b)&&able(w,b)&&!b.undead).sort((x,y)=>dist(x,m)-dist(y,m))[0];if(g){calm(w,g);g.law={id:c.id,as:'officer'};c.officer=g.id}else if(since>400&&a.bound){skip(w,c,now);continue}}
   if(c.phase==='held'&&since>260){place(w,a,cellSpot(s,c));locked(w,c)}
  }
  if(c.phase==='cell'&&now>=c.trialAt&&!stage&&hour(s)>=9.5&&hour(s)<16.5&&kingAt(w))summon(w,c)
  else if(c.phase==='summon')gatherHall(w,c,a)
  else if(c.phase==='jail'){if(now>=c.until)release(w,c,a);else if(!a.bound)a.bound=1}
  else if(c.phase==='condemned'&&now>=c.dieAt-2.4&&!stage&&hour(s)>9&&hour(s)<19.5)march(w,c,a)
  else if(c.phase==='march'&&since>330){place(w,a,onScaffold(w.land,...NOOSE));const o=get(s,c.officer);if(o)place(w,o,onScaffold(w.land,-.5,.6));ready(w,c)}
  else if(c.phase==='gather'){const all=crowdOf(w,c),met=all.filter(b=>b.law.there).length;if(met>=all.length*.86&&since>7||since>110)last(w,c,a)}
  else if(c.phase==='drop'&&since>17)cutDown(w,c,a)
 }
 for(const b of w.folk)if(b.law&&!caseOf(s,b))free(b)
 // Whoever is held, stays held.
 for(const b of w.folk)if(b.bound&&!b.tied&&!L.some(c=>c.by===b.id&&open.includes(c.phase)))b.bound=0
}
const kingAt=w=>w.folk.find(b=>b.role==='king'&&b.hp>0&&!b.abed)
const place=(w,a,p)=>{a.x=p.x;a.z=p.z;a.y=w.land.floor(p.x,p.z);a.route=[];a.abed=null;a.indoors=null}
const cellSpot=(s,c)=>{const used=casesOf(s).filter(q=>q!==c&&['cell','jail','condemned'].includes(q.phase)).map(q=>q.spot);c.spot=[0,1,2,3].find(i=>!used.includes(i))??c.id%4;const [x,z]=CELL[c.spot];return v(x,0,z)}
function locked(w,c){const s=w.s,now=gameHours(s),a=get(s,c.by),o=get(s,c.officer);free(o);c.officer=null;a.law={id:c.id,as:'prisoner'};a.bound=1;if(c.back){next(w,c,c.back);c.back=null}else{next(w,c,'cell');const h=hour(s);c.trialAt=now+(h<12?1.2:24-h+10);tell(w,a.name+' is in the cell of the High Court. The king hears the case '+(h<12?'today':'tomorrow at ten')+'.')}}
// When nobody watched, or everybody slept, things have taken their course.
function skip(w,c,now){
 const s=w.s,a=get(s,c.by);if(!a||a.hp<=0||!open.includes(c.phase))return
 if(c.phase==='report'){accuse(w,c);return}
 if(c.phase==='wanted'){if(now-c.at<6)return;c.phase='held'}
 if(c.phase==='held'){a.bound=1;a.asleep=false;place(w,a,cellSpot(s,c));if(!w.folk.includes(a))w.folkChanged=true;locked(w,c)}
 if(c.phase==='cell'&&now>=c.trialAt+4||['summon','hearing'].includes(c.phase)){dismiss(w,c);verdict(w,c,a,judge(w,c));if(c.back){place(w,a,cellSpot(s,c));locked(w,c)}}
 if(c.phase==='back'||c.phase==='held'){place(w,a,cellSpot(s,c));locked(w,c)}
 if(c.phase==='jail'&&now>=c.until)release(w,c,a)
 if(c.phase==='condemned'&&now>c.dieAt+1||['march','gather','last'].includes(c.phase)){dismiss(w,c);place(w,a,v(JUDGE.x+4.5,0,JUDGE.z+1.4));a.hp=0;a.diedAt=now;a.killer='law';beginFall(w,a,v(1,0,0),8,'blow');finish(w,c,a)}
}
function close(w,c,why){dismiss(w,c);next(w,c,'done');c.end=why}
function dismiss(w,c){for(const b of w.s.actors)if(b.law?.id===c.id&&b.id!==c.by)free(b);c.officer=null}
export function release(w,c,a){if(a.role==='bandit'){a.zone=9;a.gone=true;w.folkChanged=true;dismiss(w,c);next(w,c,'done');c.end='served';tell(w,a.name+' has served the sentence and left the Vale.');return}free(a);a.bound=0;next(w,c,'done');c.end='served';a.nature=clamp(natureOf(a)+(Math.random()<.7?.3:-.08),-1,1);remember(a,'I served my time in the king’s cell.');tell(w,a.name+' has served the sentence and is free.')}
const crowdOf=(w,c)=>w.folk.filter(b=>b.law?.id===c.id&&['crowd','witness','kin','priest'].includes(b.law.as))
// ------------------------------------------------------------- the hearing
function seatsInHall(w){
 if(w.hallSeats)return w.hallSeats;const l=[];for(const z of [-95.5,-94.6,-93.7,-92.8,-91.9,-91,-90.1,-89.2])for(const x of [-.5,.35,-1.35,1.2,-3.6,2.6,3.6,-4.4,-2.5])if(w.space.free(x,z,.3)&&w.space.free(x,z+.3,.2))l.push([x+.1*sin(z*7+x),z]);return w.hallSeats=l
}
function summon(w,c){
 const s=w.s;next(w,c,'summon');const kin=w.folk.filter(b=>roomy(w,b)&&(near(s,b,get(s,c.by))>1||c.victim&&near(s,b,get(s,c.victim)||{})>1)),wit=c.seen.map(id=>get(s,id)).filter(b=>b&&w.folk.includes(b)&&roomy(w,b)&&!watchman(b)),vic=get(s,c.victim);if(vic&&vic.hp>0&&w.folk.includes(vic)&&roomy(w,vic)&&!wit.includes(vic))wit.unshift(vic)
 const set=(b,as,i)=>{calm(w,b);b.law={id:c.id,as,i}};wit.slice(0,3).forEach((b,i)=>set(b,'witness',i));let n=wit.length;for(const b of kin.slice(0,4))if(!b.law)set(b,'kin',n++)
 const others=w.folk.filter(b=>roomy(w,b)&&!b.law&&!watchman(b)&&!['king','lady','healer','host','merchant','captive'].includes(b.role)&&dist(b,HALL)<175).sort((x,y)=>dist(x,HALL)-dist(y,HALL));for(const b of others)if(n<18)set(b,'crowd',n++)
 const g=w.folk.find(b=>watchman(b)&&b.id==='hugh'&&able(w,b))||w.folk.find(b=>watchman(b)&&able(w,b));if(g){calm(w,g);g.law={id:c.id,as:'herald'}}
 w.fx('bell',v(0,w.land.floor(0,-80)+9,-84),0);tell(w,'The bell of the High Court rings: '+get(s,c.by).name+' stands before the king.')
}
function gatherHall(w,c,a){
 const all=crowdOf(w,c),met=all.filter(b=>b.law.there).length,since=w.s.time-c.t,here=dist(a,DOCK)<.7
 if(!here&&since>150)place(w,a,DOCK);if(here&&(met>=all.length*.8&&since>12||since>150)){next(w,c,'hearing');c.script=script(w,c,a);c.line=-1}
}
const guiltWeight=(w,c)=>c.seen.map(id=>get(w.s,id)).filter(b=>b&&b.hp>0).length+(c.plea==='against'?1.6:c.plea==='for'?-1.2:0)+((get(w.s,c.by)?.record_?.length||1)-1)*.5
export function judge(w,c){
 const a=get(w.s,c.by),g=guiltWeight(w,c)+(c.kind==='robbery'?1:0),again=(a.record_?.length||1)>1;if(g<.8)return {free:true}
 if(c.kind==='murder')return c.plea==='for'&&natureOf(a)>-.75?{hours:240}:{death:true}
 const base=c.kind==='theft'||c.kind==='robbery'?(coinsOf(a)<14?18:30):60;return {hours:floor(base*(again?1.8:1)*(c.plea==='for'?.5:c.plea==='against'?1.2:1))}
}
const poor=a=>coinsOf(a)<40
function script(w,c,a){
 const s=w.s,king=w.folk.find(b=>b.role==='king')?.id,her=w.folk.find(b=>b.law?.id===c.id&&b.law.as==='herald')?.id||c.officer,V=get(s,c.victim),vn=V?.name||'one of us',l=[],n=natureOf(a)
 l.push([her,'Silence before the king! '+a.name+' stands accused of '+KIND[c.kind][2]+' '+vn+'.',4.6],[king,'Let me hear those who saw it.',3.2])
 for(const b of w.folk.filter(b=>b.law?.id===c.id&&b.law.as==='witness').sort((x,y)=>x.law.i-y.law.i))l.push([b.id,b.id===c.victim?{theft:'My savings, my lord. I had worked a whole season for them.',assault:'I had done nothing. I still cannot lift this arm.'}[c.kind]||'It was that one.':{theft:'I saw the hand go into the purse. I would know that face anywhere.',assault:'Three blows, my lord, and nobody had raised a hand first.',murder:'I saw the blade, my lord. I hear it every night.',robbery:'They took my cart, my lord, and my boots.'}[c.kind],5,'stand'])
 if(l.length<3)l.push([king,'Nobody? Then we have a name, and no eyes.',3.6])
 l.push([king,a.name+'. What do you say?',3],[a.id,n<-.6?['I would do it again.','Look at you all. Sheep.'][(a.seed||0)%2]:c.kind==='theft'&&poor(a)?'My children were hungry, my lord. I am ashamed.':c.kind==='murder'?'I only wanted it to stop. I did not mean ... I did not mean it.':'I lost my temper. I am sorry for it.',4.8],['plea','',7],[king,'I have heard enough.',3],['verdict','',5.2]);return l
}
function hearing(w,c,a){
 const s=w.s,since=s.time-c.t;if(since<(c.wait||0))return;c.line++;const q=c.script[c.line];c.t=s.time
 if(!q){dismiss(w,c);return}
 const [id,text,sec]=q;c.wait=sec;c.speaker=id
 if(id==='plea'){const here=!w.silent&&!w.p.away&&hypot(w.p.x-HALL.x,w.p.z-HALL.z)<11&&w.p.y>30;if(!here||c.plea){c.wait=.1;return}c.ask=s.time+7;w.say('The king looks round the hall. Speak to him now if you want to be heard about '+a.name+'.',6.5);return}
 if(id==='verdict'){c.ask=0;const r=judge(w,c),king=w.folk.find(b=>b.role==='king');c.speaker=king?.id
  says(w,king,r.free?'There is no proof. You may go, '+a.name+'. Do not make me regret it.':r.death?'A life for a life. '+a.name+', you will hang on the meadow tomorrow, before everybody you have wronged.':r.hours>200?'Somebody has spoken for you. You keep your life, and spend ten days in my cell.':a.name+', you will sit in my cell for '+span(r.hours)+(c.loot?', and what you took goes back.':'.'),24,6);c.verdict=r;return}
 says(w,get(s,id),text,24,sec)
}
export const span=h=>h<20?'the day':h<36?'a day and a night':floor(h/24+.4)+' days'
function verdict(w,c,a,r){
 const s=w.s,V=get(s,c.victim),now=gameHours(s);dismiss(w,c)
 if(c.loot&&!r.free&&V){const n=min(c.loot,coinsOf(a));a.coins=coinsOf(a)-n;V.coins=coinsOf(V)+n}
 for(const b of w.folk)if(V&&near(s,b,V)>1)remember(b,r.free?'The king let '+a.name+' go. I will not forget it.':'The king gave us justice for '+V.name+'.')
 if(r.free){free(a);a.bound=0;next(w,c,'done');c.end='acquitted';tell(w,a.name+' leaves the court a free '+(a.female?'woman':'soul')+'.');return}
 if(r.death){c.dieAt=now-hour(s)+24+16;if(hour(s)<9)c.dieAt-=24;c.back='condemned';tell(w,a.name+' is condemned to death. The execution is on the meadow west of Bellwick, tomorrow at four.')}
 else{c.until=now+r.hours;c.back='jail';tell(w,a.name+' is sentenced to '+span(r.hours)+' in the cell.')}
 a.record_??=[c.kind];next(w,c,'back')
}
// ------------------------------------------------------------- the meadow
function march(w,c,a){next(w,c,'march');c.called=false;tell(w,'The bell tolls for '+a.name+'. The people walk to the meadow.')}
function callAll(w,c,a){
 const s=w.s;c.called=true;w.fx('bell',v(JUDGE.x,w.land.floor(JUDGE.x,JUDGE.z)+4,JUDGE.z),0);let i=0
 const pr=w.folk.find(b=>b.role==='priest'&&able(w,b));if(pr){calm(w,pr);pr.law={id:c.id,as:'priest'}}
 const list=w.folk.filter(b=>roomy(w,b)&&!watchman(b)&&!['king','wolf','bandit','merchant','captive'].includes(b.role)&&dist(b,JUDGE)<190).sort((x,y)=>near(s,y,a)-near(s,x,a)||dist(x,JUDGE)-dist(y,JUDGE)).slice(0,27);for(const b of list){calm(w,b);b.law={id:c.id,as:near(s,b,a)>1?'kin':'crowd',i:i++}}
 const g=w.folk.find(b=>watchman(b)&&able(w,b));if(g){calm(w,g);g.law={id:c.id,as:'herald'}}
}
function ready(w,c){if(!c.called)callAll(w,c,get(w.s,c.by));next(w,c,'gather')}
function last(w,c,a){
 const s=w.s,her=w.folk.find(b=>b.law?.id===c.id&&b.law.as==='herald')?.id||c.officer,pr=w.folk.find(b=>b.law?.id===c.id&&b.law.as==='priest'),V=get(s,c.victim),kin=w.folk.find(b=>b.law?.id===c.id&&b.law.as==='kin')
 next(w,c,'last');c.line=-1;c.wait=0;c.script=[[her,'By order of King Mael: '+a.name+', for '+KIND[c.kind][2]+' '+(V?.name||'one of us')+'.',5],...(kin?[[kin.id,'Please. Look at me. Look at me.',3.4]]:[]),[a.id,natureOf(a)<-.6?'Remember my face.':'Tell them I was sorry. Somebody tell them.',4.4],...(pr?[[pr.id,'Go gently. Whatever you were, you were one of us once.',4.8]]:[]),['hood','',2.6]]
}
function lastWords(w,c,a){
 const s=w.s;if(s.time-c.t<(c.wait||0))return;c.line++;const q=c.script[c.line];c.t=s.time
 if(q){c.wait=q[2];c.speaker=q[0];if(q[1])says(w,get(s,q[0]),q[1],26,q[2]);return}
 // The bolt is drawn.
 next(w,c,'drop');w.land.trap=1;c.trap=s.time;a.look=null;a.diedAt=gameHours(s);a.hp=0;a.killer='law';a.hanged=c.id;beginFall(w,a,v(0,0,.12),4,'grave');if(a.fall){a.fall.pooled=true;a.fall.kind='grave'}w.fx('thump',onScaffold(w.land,.35,0),0);w.record(a.name+' was hanged on the meadow.')
}
function hang(w,c,a){
 const f=a.fall;if(!f)return;const u=min(1,(w.s.time-c.t)/.3),p=onScaffold(w.land,...NOOSE);p.y+=1.62-1.02*u*u;const e=w.s.time*1.7;p.x+=.05*sin(e)*Math.exp(-(w.s.time-c.t)*.06);p.z+=.07*cos(e*.8)*Math.exp(-(w.s.time-c.t)*.06);f.rest=false;f.life=0;f.pins=[[2,p,.5]]
}
function cutDown(w,c,a){
 if(a.fall){a.fall.pins=null;a.fall.rest=false;a.fall.life=0}a.hanged=null;w.land.trap=0;for(const b of crowdOf(w,c)){learn(w,b,a,'saw');b.knows??=[]}finish(w,c,a)
}
function finish(w,c,a){const s=w.s;free(a);a.bound=0;dismiss(w,c);next(w,c,'done');c.end='hanged';for(const b of w.folk)if(!isChild(s,b)&&natureOf(b)<0&&!pillar(b))b.nature=min(1,b.nature+.06);w.event('executed',a.id)}
// Runs in every step for whoever hangs, so that the rope holds.
export function stepRope(w){const c=w.s.cases?.find(c=>c.phase==='drop'),a=c&&get(w.s,c.by);if(!w.s.zone)w.land.trap=c?1:0;if(a?.fall)hang(w,c,a)}
// ------------------------------------------------------------- what each one does
export function lawMind(w,a,dt,walk,begin){
 const s=w.s,t=s.time;if(s.zone)return false
 if(a.plot&&!a.law)return scheme(w,a,dt,walk,begin)
 const q=a.law;if(!q)return false
 const c=caseOf(s,a);if(!c||!open.includes(c.phase)){free(a);return false}
 const face=(p,k=4)=>{a.yaw=turn(a.yaw,planar(a,p),dt*k)},stay=(action,task)=>{a.action=action;a.task=task;a.start=t-(t%2.4);a.duration=2.4},P=get(s,c.by)
 if(q.as==='reporter'){
  const g=w.folk.filter(b=>watchman(b)&&b.hp>0&&!b.undead).sort((x,y)=>dist(x,a)-dist(y,a))[0];if(!g){stay('idle','Looking for the watch');return true}
  if(walk(w,a,dt,g,'Running to the watch',1.5,2.9)){says(w,a,'Quick! '+P.name+' '+KIND[c.kind][1]+' '+(get(s,c.victim)?.name||'somebody')+'! I saw it!');g.look=v(a.x,a.y+1.5,a.z);free(a);accuse(w,c,g)}return true
 }
 if(q.as==='suspect'){
  // Running makes it worse, but who thinks of that.
  const o=get(s,c.officer);if(!o||t>q.till){free(a);return false}
  const away=planar(o,a)+.5*sin(t*.7+a.seed),to=v(a.x+sin(away)*5,0,a.z+cos(away)*5);walk(w,a,dt,w.space.free(to.x,to.z,.4)?to:v(a.x+sin(away+1.3)*5,0,a.z+cos(away+1.3)*5),'Running from the watch',.4,3.05);a.scaredFace=t;return true
 }
 if(q.as==='officer')return officer(w,a,dt,walk,c,P,face,stay)
 if(q.as==='prisoner'){
  const o=get(s,c.officer)
  if(['cell','jail','condemned'].includes(c.phase)){const [x,z,yaw]=CELL[c.spot??0];if(hypot(a.x-x,a.z-z)>6&&t-c.t>40)place(w,a,v(x,0,z));if(!walk(w,a,dt,v(x,0,z),'In the cell',.14,1)){a.bound=1;return true}a.bound=0;a.yaw=turn(a.yaw,yaw+.3*sin(t*.11),dt*2);const night=hour(s)>21||hour(s)<6;stay(c.phase==='condemned'||night?'mourn':(floor(t/19)+(a.seed||0))%3?'idle':'mourn',c.phase==='cell'?'Waiting for the hearing':c.phase==='jail'?'Serving '+span(max(1,c.until-gameHours(s))):'Waiting for the last morning');return true}
  a.bound=1
  if(c.phase==='hearing'){if(!walk(w,a,dt,DOCK,'Before the king',.12,1))return true;a.look=v(THRONE.x,a.y+1.5,THRONE.z);face(THRONE);stay(c.speaker===a.id?'idle':'mourn','Standing before the king');a.talking=c.speaker===a.id?1:0;return true}
  if(['gather','last'].includes(c.phase)){const p=onScaffold(w.land,...NOOSE);if(!walk(w,a,dt,p,'On the scaffold',.08,.9))return true;a.yaw=turn(a.yaw,PI/2,dt*3);stay('idle','Under the beam');a.talking=c.speaker===a.id?1:0;return true}
  if(!o){stay('mourn','Bound');return true}
  // Behind the guard, on a short rope.
  const back=v(o.x-sin(o.yaw)*1.15,0,o.z-cos(o.yaw)*1.15),far=dist(a,o);if(far>1.5)walk(w,a,dt,back,'Led away by '+o.name,.2,far>3?2.3:1.32);else{face(o);stay('idle','Led away by '+o.name)}return true
 }
 if(q.as==='herald'){
  const hall=['summon','hearing'].includes(c.phase),to=hall?HERALD:onScaffold(w.land,-.7,-1.2);if(!walk(w,a,dt,to,hall?'Calling the court to order':'Reading the sentence',.2,dist(a,to)>20?2:1.4))return true;hall?face(HALL):a.yaw=turn(a.yaw,PI/2,dt*3);const mine=c.speaker===a.id;stay(mine?'read':'idle',hall?'Calling the court to order':'Reading the sentence');a.talking=mine?1:0;return true
 }
 if(q.as==='priest'){
  const to=onScaffold(w.land,-.35,1.25);if(!walk(w,a,dt,to,'Going to the condemned',.2,dist(a,to)>20?2.1:1.3))return true;q.there=true;face(P);stay(c.phase==='last'&&c.speaker===a.id?'idle':'mourn','Praying for '+P.name);a.talking=c.speaker===a.id?1:0;return true
 }
 if(['summon','hearing'].includes(c.phase)){
  // Witnesses step forward when they are called.
  if(q.as==='witness'&&c.phase==='hearing'&&c.speaker===a.id){if(walk(w,a,dt,STAND,'Speaking before the king',.2,1.6)){a.look=v(THRONE.x,a.y+1.5,THRONE.z);face(THRONE,6);stay('idle','Speaking before the king');a.talking=1}return true}
  const L=seatsInHall(w),p=L[q.i%L.length];if(!walk(w,a,dt,v(p[0],0,p[1]),'Going to the king’s hall',.22,dist(a,HALL)>16?2.15:1.4))return true
  q.there=true;const sp=c.speaker&&w.folk.find(b=>b.id===c.speaker&&b!==a);a.look=sp?v(sp.x,sp.y+1.5,sp.z):v(DOCK.x,a.y+1.4,DOCK.z);a.yaw=turn(a.yaw,PI,dt*4);stay('idle',q.as==='kin'?'Praying for mercy':'Listening to the hearing');return true
 }
 if(['march','gather','last','drop'].includes(c.phase)){
  const per=9,ring=floor(q.i/per),u=((q.i%per+.5)/per-.5)*2.5,R=3.9+ring*1.15,x=JUDGE.x+1.2+cos(u)*R,z=JUDGE.z+sin(u)*R*1.15+.15*sin(q.i*3);if(!walk(w,a,dt,v(x,0,z),'Going to the meadow',.35,dist(a,JUDGE)>14?2.05:1.4))return true
  q.there=true;const after=t-c.t;a.look=c.phase==='drop'?null:v(P.x,P.y+1.6,P.z);face(JUDGE);const kin=q.as==='kin';if(c.phase==='drop'){if((kin||q.i%4===1)&&after>.4&&!kin)a.yaw=turn(a.yaw,planar(JUDGE,a),dt*7);stay(kin?'kneel':'mourn',kin?'Weeping for '+P.name:'Watching in silence')}else stay(kin?'mourn':'idle',kin?'Weeping for '+P.name:'Waiting on the meadow');return true
 }
 free(a);return false
}
function officer(w,a,dt,walk,c,P,face,stay){
 const s=w.s,t=s.time,d=dist(a,P)
 if(c.phase==='wanted'){
  if(!w.folk.includes(P)){stay('idle','Waiting for '+P.name+' to come out');if(t-c.t>30){free(a);c.officer=null}return true}
  if(P.duty)P.duty=null
  if(!c.ran&&d<9&&!P.law&&natureOf(P)<-.4){c.ran=true;calm(w,P);P.law={id:c.id,as:'suspect',till:t+13};says(w,a,'Stop! In the king’s name!',20)}
  if(!walk(w,a,dt,P,'Looking for '+P.name,1.05,P.law?.as==='suspect'?3.5:d>12?2.6:1.8))return true
  face(P);calm(w,P);P.plot=null;P.law={id:c.id,as:'prisoner'};P.bound=1;P.abed=null;w.fx('soft',v(P.x,P.y+1,P.z),0);says(w,a,P.name+', you are coming with me. The king will hear of this.',16);tell(w,P.name+' was arrested by '+a.name+'.');next(w,c,'held');return true
 }
 const lead=(to,task,reach=.5)=>{
  // One waits for the other.
  if(d>4.6){face(P);stay('idle','Waiting for '+P.name);if(d>14){c.lost=(c.lost||0)+dt;if(c.lost>9){place(w,P,v(a.x-sin(a.yaw)*1.3,0,a.z-cos(a.yaw)*1.3));c.lost=0}}return false}
  return walk(w,a,dt,to,task,reach,1.3)
 }
 if(c.phase==='held'||c.phase==='back'){
  if(d>5&&!(c.met===c.phase)){if(walk(w,a,dt,P,'Going to '+P.name,1.1,2))c.met=c.phase;return true}c.met=c.phase
  if(!lead(CELLDOOR,c.phase==='held'?'Taking '+P.name+' to the High Court':'Taking '+P.name+' back to the cell'))return true
  cellSpot(s,c);locked(w,c);return true
 }
 if(c.phase==='summon'){
  if(c.met!=='summon'){if(walk(w,a,dt,CELLDOOR,'Fetching '+P.name,.5,1.8)&&(d<4.5||t-c.t>50))c.met='summon';return true}
  if(!lead(v(DOCK.x-1.05,0,DOCK.z+.1),'Bringing '+P.name+' before the king',.25))return true
  face(THRONE);stay('idle','Guarding '+P.name);if(dist(P,DOCK)>.6)walk(w,P,dt,DOCK,'Before the king',.3,1.1);return true
 }
 if(c.phase==='hearing'){if(walk(w,a,dt,v(DOCK.x-1.05,0,DOCK.z+.1),'Guarding '+P.name,.25,1.2)){face(THRONE);stay('idle','Guarding '+P.name)}return true}
 if(c.phase==='march'){
  if(c.met!=='march'){if(walk(w,a,dt,CELLDOOR,'Fetching '+P.name,.5,1.8)&&(d<4.5||t-c.t>50))c.met='march';return true}
  if(!c.called&&a.z>-62)callAll(w,c,P)
  if(!lead(onScaffold(w.land,-.45,.55),'Leading '+P.name+' to the meadow',.3))return true
  ready(w,c);return true
 }
 if(['gather','last','drop'].includes(c.phase)){const to=onScaffold(w.land,-.55,.6);if(walk(w,a,dt,to,'Beside the scaffold',.2,1.2)){face(P);stay('idle','Holding the bolt')}return true}
 free(a);return false
}
// Hearing and last words run on their own clock.
export function stepScenes(w){if(w.s.zone||w.number%6)return;for(const c of casesOf(w.s)){const a=get(w.s,c.by);if(!a)continue;if(c.phase==='hearing'){if(c.verdict&&w.s.time-c.t>5.5){const r=c.verdict;c.verdict=null;verdict(w,c,a,r)}else if(!c.verdict)hearing(w,c,a)}else if(c.phase==='last')lastWords(w,c,a)}}
// ------------------------------------------------------------- the traveller's part
export function lawTalk(o,{s,w,p,act,talk,bond,ui}){
 const L=casesOf(s),c=guiltyOf(s,o)
 if((watchman(o)||o.role==='king')&&s.law>0)surrender(o,{s,w,act,talk,ui})
 if(watchman(o)&&o.hp>0)for(const q of L.filter(q=>q.saw&&['cold','report'].includes(q.phase)&&!q.told)){const b=get(s,q.by);if(b?.hp>0)act('Report '+b.name+' for '+KIND[q.kind][0].toLowerCase(),'You told '+o.name+' what you saw.',()=>{q.told=true;q.seen.length||q.seen.push('player');q.plea??='against';accuse(w,q,o);bond(o,'You came to me with the truth.')},'guard')}
 if(o.role==='king'){const q=L.find(q=>q.phase==='hearing'&&q.ask>s.time);if(q){const b=get(s,q.by);act('Speak against '+b.name,'The hall murmurs.',()=>{q.plea='against';q.wait=0;w.say('You: “'+(q.saw?'I saw it with my own eyes, my lord.':'I believe those who saw it, my lord.')+'”',4)},'guard');act('Ask for mercy for '+b.name,'The king listens.',()=>{q.plea='for';q.wait=0;w.say('You: “Mercy, my lord. Everybody can change.”',4);b.trust=min(5,(b.trust||0)+3)},'mend');act('Say nothing',null,()=>{q.wait=0;q.plea='none'})}}
 if(c&&o.bound||c&&['cell','jail','condemned'].includes(c?.phase)){
  talk(c.phase==='condemned'?(natureOf(o)<-.6?'“Come to gloat? Stand in the front row, then.”':'“Will you look after what is left of my things? There is not much.”'):natureOf(o)<-.5?'“I know your face now.”':'“I would give it all back, if I could give back the day as well.”')
  ui.small({cell:'Waiting for the hearing.',jail:'Serves '+span(max(1,(c.until||0)-gameHours(s)))+' for '+KIND[c.kind][0].toLowerCase()+'.',condemned:'Condemned to death for murder.'}[c.phase]||'Under arrest for '+KIND[c.kind][0].toLowerCase()+'.')
 }else if(c&&c.phase==='wanted')ui.small('Wanted for '+KIND[c.kind][0].toLowerCase()+'. Reward: '+c.bounty+' coins.')
}
// The traveller before the king. Whoever gives in is not beaten down: a fine, or some days in the cell.
export const guiltOfPlayer=s=>{const dead=s.actors.filter(a=>a.hp<=0&&a.killer==='player'&&!a.atoned&&person(a)&&a.role!=='bandit');return {n:s.law||0,dead,fine:20*(s.law||0)+90*dead.length,hours:min(96,8*(s.law||0)+36*dead.length)}}
export function atone(w,hours){
 const s=w.s,q=guiltOfPlayer(s);for(const a of q.dead)a.atoned=true;s.law=0;s.alarm=null;for(const b of w.folk)if(watchman(b)){b.actionLocked=false;b.action='idle';b.nextStrike=s.time+6}
 if(hours){let h=hour(s)+hours;while(h>=24){h-=24;s.day=(s.day||0)+1}s.clock=h;w.warp(-9.6,-103.5,PI/2,.05)}else w.warp(0,-94.5,PI,.05)
 for(const a of s.actors)if((a.trust||0)<0&&a.hp>0)a.trust=min(0,a.trust+(hours?1.5:.5));w.p.hp=100;w.event('atoned',hours)
}
function surrender(o,{s,w,act,talk,ui}){
 const q=guiltOfPlayer(s);if(!q.n)return;talk(o.role==='king'?'“So it is you. You walked in here yourself. That counts for something.”':'“Weapon down. Good. The king will want to look at you.”')
 ui.small('You are wanted'+(q.dead.length?' for the death of '+q.dead.map(a=>a.name).slice(0,3).join(', '):' for what people saw you do')+'.')
 if(purse(s)>=q.fine)act('Give yourself up and pay '+q.fine+' coins','The king takes your coins and closes the page.',()=>{pay(w,q.fine);atone(w,0)},'guard')
 act('Give yourself up and serve '+span(q.hours),'The cell is dry, at least. When the door opens, nobody is looking for you any more.',()=>atone(w,q.hours),'home')
}
// What the king's board says: for the book.
export function docket(s){
 const now=gameHours(s),l=[];for(const c of activeCases(s)){const a=get(s,c.by);if(!a)continue;const what=KIND[c.kind][0]+(c.victim?' · '+(get(s,c.victim)?.name||''):'')
  if(c.phase==='report')continue
  const at=c.phase==='wanted'?{x:a.x,z:a.z}:['condemned','march','gather','last','drop'].includes(c.phase)?{x:JUDGE.x+5,z:JUDGE.z}:{x:0,z:-86}
  l.push({id:c.id,name:a.name,what,phase:c.phase,at,text:{wanted:'Wanted. Reward: '+c.bounty+' coins.',held:'Arrested, on the way to the High Court.',cell:'In the cell. Hearing in '+max(1,floor(c.trialAt-now+.9))+' hours.',summon:'The hearing begins now.',hearing:'Stands before the king now.',back:'Sentenced.',jail:'Serves '+span(max(1,c.until-now))+' more.',condemned:'To be hanged in '+max(1,floor(c.dieAt-now+.9))+' hours.',march:'Is being led to the meadow.',gather:'Stands on the scaffold.',last:'Stands on the scaffold.',drop:'Hanged.'}[c.phase]})}
 return l
}
export function drawLaw(w,r){
 if(w.s.zone||r.enclosed)return;const c=w.s.cases?.find(c=>c.phase==='drop'),a=c&&get(w.s,c.by),f=a?.fall;drawScaffold(w,r,c?min(1,(w.s.time-c.t)/.28):0,f?v(f.points[2][0],f.points[2][1]-.02,f.points[2][2]):null)
}
