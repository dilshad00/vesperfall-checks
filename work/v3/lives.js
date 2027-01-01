import {v,min,max,floor,hash,hypot,dist,planar,turn,PI} from './core'
import {gameHours} from './decay'
import {hour} from './days'
import {looks} from './body'
import {near,person,isChild,spouseOf,childrenOf,yearsOf} from './kin'
import {interrupt,remember} from './citizens'
import {beginFall} from './impact'
import {guiltyOf} from './law'
import {CHAPEL,ALTAR} from './faith'
import {names} from './settlers'
import {watchman} from './routine'
// Whole lives. A year is ten hours of the game. People grow up, look for one
// another, marry in the chapel, raise children, turn grey, and one day do not
// get up again. Where somebody cannot be missed, somebody else steps in.
export const YEAR=10
const get=(s,id)=>s.actors.find(a=>a.id===id)
const says=(w,a,line,far=14,sec=4.4)=>{if(!w.silent&&!w.p.away&&a&&hypot(a.x-w.p.x,a.z-w.p.z)<far)w.say(a.name+': “'+line+'”',sec)}
export const woman=a=>!!looks[a.role]?.female
export const note=(w,kind,text)=>{const s=w.s,l=s.annals??=[];l.unshift({kind,text,day:(s.day||0)+1});if(l.length>60)l.length=60}
// Those the tale still needs grow old, but wait for the end of their part.
const story=new Set(['una','orr','vale','iva','ansel','edric','mael','wren','emmet','bell','hask','dunstan','linnet','maren','magistra'])
const told=s=>!!(s.pardon||s.collected)&&s.lodge>=10
export const limitOf=a=>66+24*hash((a.seed||0)*1.9+5,a.id.length*13+a.id.charCodeAt(0))
export const personAge=(s,a)=>floor(yearsOf(s,a))
// Work that must go on: a new face takes the old place.
const POSTS=new Set(['mael','aldous','rin','iva','sera','vale','orr','ansel','edric','hugh','tomas','hale','bram','corvin','osgood','brannoc','hollis','lisbet','grete','odessa','isolde','joan','ysolde','corbin','thane'])
function stranger0(w,girl,seed){const used=new Set(w.s.actors.map(a=>a.name)),l=girl?names.women:names.men;for(let i=0;i<l.length;i++){const n=l[(seed+i)%l.length];if(!used.has(n))return n}return l[seed%l.length]+' the younger'}
export const newName=stranger0
export function passAway(w,a,why='of old age'){
 const s=w.s,y=personAge(s,a),kids=childrenOf(s,a).filter(b=>b.hp>0),mate=get(s,spouseOf(s,a));let dead=a
 if(POSTS.has(a.id)){
  // The one who dies leaves the stage; the place itself, with its duties, goes on under a new name.
  const n=s.heirs=(s.heirs||0)+1,{abed,lie,indoors,homely,back,...rest}=a;dead=JSON.parse(JSON.stringify({...rest,fall:null,tumble:null,law:null}));dead.id=a.id+'-'+n;s.actors.push(dead);for(const p of s.pairs||[])for(let i=0;i<2;i++)if(p[i]===a.id)p[i]=dead.id
  const own=kids.find(b=>!isChild(s,b)&&woman(b)===woman(a)&&!b.trade),name=own?own.name:stranger0(w,woman(a),n*7+(a.seed||0));if(own){own.hp=0;own.buried=true;own.gone=true}
  Object.assign(a,{name,face:n,dob:gameHours(s)-(21+13*hash(n,3))*YEAR,elder:0,memory:['I took over from '+dead.name+'.'],trust:0,grief:gameHours(s)+30,parents:own?own.parents:undefined,nature:.6,knows:[],chat:null,abed:null,asleep:false,indoors:null,route:[],x:a.home.x,z:a.home.z,vigil:null,hp:100});a.y=w.land.floor(a.x,a.z)
  if(a.role==='king')w.say?.(w.silent?'':'The king is dead. Long live King '+name+'!',6);w.record(name+' follows '+dead.name+' as '+(a.role==='king'?'king':'the new '+(a.role==='priest'?'priest':'keeper of the place'))+'.');note(w,'heir',name+' followed '+dead.name+'.')
 }
 dead.hp=0;dead.diedAt=gameHours(s);dead.killer=null;dead.aged=true
 for(const b of [mate,...kids])if(b){b.grief=gameHours(s)+70;remember(b,dead.name+' died '+why+'.')}
 const heir=kids.find(b=>!isChild(s,b))||mate;if(heir){heir.coins=(heir.coins||0)+floor(dead.coins||0);dead.coins=0;for(const f of s.farms||[])if(f.owner===dead.id)f.owner=heir.id}
 if(!dead.away&&!s.zone){beginFall(w,dead,v(.1,0,.1),3,'grave');if(dead.fall)dead.fall.pooled=true;w.folkChanged=true}else dead.buried=true
 w.record(dead.name+' died '+why+', '+y+' years old.');note(w,'death',dead.name+' died '+why+', '+y+' years old.');w.event('aged',dead.id);return dead
}
export function stepLives(w){
 const s=w.s,now=gameHours(s),h=hour(s);if(s.zone||w.staged)return
 for(const a of s.actors){
  if(a.hp<=0||a.far||!person(a)||a.role==='wolf')continue
  if(a.born==null&&a.dob==null){const q=looks[a.role]||{},u=hash((a.seed||0)*2.3+1,a.id.length+a.id.charCodeAt(1));a.dob=now-YEAR*(/^kid/.test(a.role)?9+4*u:q.age?56+9*u:a.role==='king'?47:20+24*u)}
  const y=yearsOf(s,a);a.elder=y>=60?2:y>=49?1:0
  if(y>limitOf(a)&&h>6.5&&h<20&&!a.law&&!a.duty&&!a.tied&&a.altar==null&&!a.chore&&!(story.has(a.id)&&!told(s))&&!(a.wedding)&&!s.cheats?.immortal){if(s.lastAged&&now-s.lastAged<5)continue;s.lastAged=now;passAway(w,a)}
 }
 marry(w,now,h)
 // Old records of people long buried make room.
 if(s.actors.length>240){const old=s.actors.filter(a=>a.hp<=0&&a.buried&&(a.aged||a.gone)&&now-(a.diedAt??0)>300&&!(s.graves||[]).some(g=>g.id===a.id&&!g.old));if(old.length)s.actors=s.actors.filter(a=>a!==old[0])}
}
// ------------------------------------------------------------- weddings
const free=(s,a)=>a.hp>0&&!a.away&&!a.far&&person(a)&&!isChild(s,a)&&!/^kid/.test(a.role)&&yearsOf(s,a)>=18&&yearsOf(s,a)<47&&!get(s,spouseOf(s,a))?.hp&&!a.law&&!a.bound&&!guiltyOf(s,a)&&!['king','lady','priest','captive'].includes(a.role)&&!(story.has(a.id)&&!told(s))&&!(a.grief>gameHours(s))
export function marry(w,now,h,sure){
 const s=w.s,W=s.wedding
 if(W){
  const a=get(s,W.a),b=get(s,W.b);if(!a||!b||a.hp<=0||b.hp<=0||a.law||b.law||a.bound||b.bound||now>W.at+5){for(const q of s.actors)if(q.wedding)q.wedding=null;if(a?.hp>0&&b?.hp>0&&now>W.at+5)unite(w,a,b);s.wedding=null;return}
  if(W.phase==='set'&&now>=W.at-1.15&&!(s.cases||[]).some(c=>['summon','hearing','march','gather','last','drop'].includes(c.phase)))invite(w,W,a,b);return
 }
 if(!sure&&(s.time<240||h<9||h>17||s.wedDay===(s.day||0)))return;s.wedDay=s.day||0
 const l=s.actors.filter(a=>free(s,a)),men=l.filter(a=>!woman(a)),wom=l.filter(woman);if(!men.length||!wom.length)return
 if(!sure&&hash((s.day||0)*3+1,l.length)>.3+.1*min(men.length,wom.length))return
 let best=null,score=1e9;for(const a of men)for(const b of wom){if(near(s,a,b)>1||Math.abs(yearsOf(s,a)-yearsOf(s,b))>15)continue;const d=hypot(a.home.x-b.home.x,a.home.z-b.home.z);if(d>150)continue;const q=d*.012+Math.abs(yearsOf(s,a)-yearsOf(s,b))*.08+2.4*hash((a.seed||0)*7+(b.seed||0),11)+(a.chat?.with===b.id?-2:0);if(q<score){score=q;best=[a,b]}}
 if(!best)return;const [a,b]=best;s.wedding={a:a.id,b:b.id,at:now-h+24+13.6,phase:'set'};remember(a,b.name+' said yes.');remember(b,'I am going to marry '+a.name+'.')
 w.record(a.name+' and '+b.name+' will marry tomorrow at half past one, in the chapel on Goldleaf Lane.');if(!w.silent&&!w.p.away)w.say(a.name+' and '+b.name+' will marry tomorrow at half past one, in the chapel on Goldleaf Lane.',5.5)
}
const PLACES=[[-84.6,49.75],[-81.8,49.75],[-85.2,50.5],[-81.2,50.5],[-83.6,48.3],[-82.8,48.3],[-83.6,47.4],[-82.8,47.4],[-83.6,46.5],[-82.8,46.5],[-83.6,45.6],[-82.8,45.6]]
function invite(w,W,a,b){
 const s=w.s,able=q=>q.hp>47&&!q.far&&!q.away&&!q.undead&&person(q)&&!q.duty&&!q.law&&!q.bound&&!q.infant&&!q.abed&&q!==a&&q!==b&&!watchman(q)&&!['king','lady','merchant','captive','healer'].includes(q.role)
 const priest=w.folk.find(q=>q.role==='priest'&&able(q)),l=w.folk.filter(q=>able(q)&&q.role!=='priest'&&(near(s,q,a)>1||near(s,q,b)>1||dist(q.home,CHAPEL)<125)).sort((x,y)=>max(near(s,y,a),near(s,y,b))-max(near(s,x,a),near(s,x,b))||dist(x,CHAPEL)-dist(y,CHAPEL)).slice(0,PLACES.length)
 W.phase='go';W.t=s.time;W.line=-1;const set=(q,as,i)=>{if(q.actionLocked||q.seat>=0||q.carry||q.dish)interrupt(w,q);q.wedding={as,i}};set(a,'groom');set(b,'bride');if(priest)set(priest,'priest');l.forEach((q,i)=>set(q,'guest',i))
 w.fx('bell',v(CHAPEL.x,w.land.floor(CHAPEL.x,43)+8,43.4),0);if(!w.silent&&!w.p.away)w.say('Bells on Goldleaf Lane: '+a.name+' and '+b.name+' are getting married.',4.5)
}
function unite(w,a,b){
 const s=w.s;(s.pairs??=[]).push([a.id,b.id]);const room=q=>q.house&&s.actors.filter(x=>x.hp>0&&x.house===q.house).length<3
 // They live where there is room, and dream of a house of their own.
 if(room(a))b.house=a.house,b.home={...a.home};else if(room(b))a.house=b.house,a.home={...b.home};else (s.wish??=[]).push(a.id)
 remember(a,'I married '+b.name+'.');remember(b,'I married '+a.name+'.');w.record(a.name+' and '+b.name+' are married.');note(w,'wedding',a.name+' and '+b.name+' were married.');w.event('married',a.id+'+'+b.id)
}
export function weddingMind(w,a,dt,walk){
 const s=w.s,q=a.wedding,W=s.wedding;if(!q)return false;if(!W||W.phase==='set'){a.wedding=null;return false}
 const t=s.time,since=t-W.t,A=get(s,W.a),B=get(s,W.b),out=W.phase==='feast',pose=(action,task)=>{a.action=action;a.task=task;a.start=t-(t%2.4);a.duration=2.4}
 if(out){
  // Outside, in front of the porch.
  const i=q.as==='guest'?q.i:20,e=i<20?i*.55-2.6:0,R=q.as==='guest'?2.6+.5*(i%2):0,to=q.as==='groom'?v(CHAPEL.x-.45,0,38.4):q.as==='bride'?v(CHAPEL.x+.45,0,38.4):q.as==='priest'?v(CHAPEL.x+1.6,0,40.2):v(CHAPEL.x+Math.sin(e)*R,0,38.2-Math.abs(Math.cos(e))*R*.9);if(!walk(w,a,dt,to,'Celebrating the wedding',.3,1.5))return true
  a.yaw=turn(a.yaw,q.as==='guest'?planar(a,A):q.as==='groom'?planar(a,B):q.as==='bride'?planar(a,A):PI,dt*4);pose(q.as==='guest'?(q.i%3===1?'lute':'toast'):'idle',q.as==='guest'?'Drinking to '+A.name+' and '+B.name:'Celebrating the wedding');if(since>48)a.wedding=null;return true
 }
 const to=q.as==='priest'?ALTAR:q.as==='groom'?v(-83.62,0,49.75):q.as==='bride'?v(-82.78,0,49.75):v(PLACES[q.i][0],0,PLACES[q.i][1]);if(!walk(w,a,dt,to,q.as==='guest'?'Going to the wedding':'Going to the altar',.16,dist(a,CHAPEL)>40?1.9:1.25))return true
 q.there=true;a.yaw=turn(a.yaw,q.as==='priest'?PI:q.as==='groom'&&W.line>=1?planar(a,B):q.as==='bride'&&W.line>=1?planar(a,A):0,dt*4);if(q.as!=='priest'&&q.as!=='guest')a.look=v((A===a?B:A).x,a.y+1.55,(A===a?B:A).z)
 pose(q.as==='priest'&&W.line===0?'read':'idle',q.as==='guest'?'At the wedding of '+A.name:q.as==='priest'?'Marrying '+A.name+' and '+B.name:'Getting married');a.talking=W.speaker===a.id?1:0;return true
}
const vows=(A,B,P)=>[[P?.id,'We are here because two people have stopped looking.',5],[P?.id,A.name+', '+B.name+'. The winters will be long and the roof will leak. Will you?',5.4],[A.id,'I will. I already mended the roof.',4],[B.id,'I will. Somebody has to check the roof.',4.2],[P?.id,'Then go out there and be happy. That is an order.',4.4]]
export function stepWedding(w){
 const s=w.s,W=s.wedding;if(!W||W.phase==='set'||s.zone||w.number%6)return
 const A=get(s,W.a),B=get(s,W.b),t=s.time;if(!A||!B)return
 if(W.phase==='go'){const all=w.folk.filter(q=>q.wedding),met=all.filter(q=>q.wedding.there).length;if(A.wedding?.there&&B.wedding?.there&&(met>=all.length*.8||t-W.t>150)||t-W.t>230){W.phase='vows';W.t=t;W.wait=0}return}
 if(W.phase==='vows'){if(t-W.t<W.wait)return;const P=w.folk.find(q=>q.wedding?.as==='priest');W.line++;const q=vows(A,B,P)[W.line];W.t=t;if(q){W.wait=q[2];W.speaker=q[0];says(w,get(s,q[0]),q[1],13,q[2])}else{W.phase='feast';W.speaker=null;unite(w,A,B);w.leaves?.(v(A.x,A.y+2.4,A.z),2,16);w.leaves?.(v(B.x,B.y+2.4,B.z),1,12);w.fx('bell',v(CHAPEL.x,A.y+8,43.4),0);if(!w.silent&&!w.p.away&&dist(w.p,CHAPEL)<7)for(const q of w.folk)if(q.wedding)q.trust=min(5,(q.trust||0)+.5)}return}
 if(W.phase==='feast'&&t-W.t>52){for(const q of s.actors)if(q.wedding)q.wedding=null;s.wedding=null}
}
