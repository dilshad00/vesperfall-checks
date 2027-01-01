import {v,hypot,dist,planar,turn,hash,min,PI} from './core'
import {gameHours} from './decay'
import {hour} from './days'
import {person,isChild} from './kin'
import {watchman} from './routine'
import {interrupt,remember} from './citizens'
import {natureOf} from './law'
// The chapel on Goldleaf Lane. Towards evening the bell calls, and people of
// Bellwick, Newhollow and the lane come to pray together; the priest speaks,
// everybody kneels. Whoever grieves or has something on their mind goes there
// alone during the day.
export const CHAPEL=v(-83.2,0,48),ALTAR=v(-83.2,0,50.75),SERVICE=[16.95,18.1]
const PLACES=[[-84.6,49.75],[-81.8,49.75],[-83.75,49.55],[-82.65,49.55],[-85.2,50.5],[-81.2,50.5],[-83.2,48.75],[-83.2,47.95],[-83.2,47.15],[-83.2,46.35],[-83.2,45.55],[-83.2,44.75]]
const SERMONS=[
 ['We light this candle for those who are on the road tonight.','A roof is only boards until somebody shares it.','Ask yourselves whose door you have not knocked at.','Go home gently. Leave a lamp in the window.'],
 ['Some of you are angry. Good. Anger means that you still care.','But do not feed it at your table every night.','Forgive one thing this week. A small one. For practice.','Go home gently.'],
 ['The pines were here before us. They have seen worse than you.','What we plant, somebody else will rest under.','So plant, even when your back says no.','May the night be kind to every one of you.'],
 ['There is an empty place on that bench. You know whose it was.','We do not get them back. We get to be a little like them.','That is all the rising I can promise you.','Go home gently, and hold on to each other.'],
 ['Somebody in the Vale did wrong this season, and somebody saw it.','It takes courage to speak. It takes more to listen.','Judge slowly. The king has to, and so should you.','May your hands be busy and your heads clear.']]
const says=(w,a,line)=>{if(!w.silent&&!w.p.away&&hypot(a.x-w.p.x,a.z-w.p.z)<13)w.say(a.name+': “'+line+'”',4.6)}
const priest=w=>w.folk.find(b=>b.role==='priest'&&b.hp>0&&!b.duty&&!b.law&&!b.abed)
const could=(w,b)=>b.hp>47&&!b.far&&!b.undead&&person(b)&&!b.duty&&!b.law&&!b.bound&&!b.plot&&!b.infant&&!watchman(b)&&!['king','lady','priest','merchant','captive','host','healer'].includes(b.role)
export function stepFaith(w){
 const s=w.s;if(s.zone||w.number%30!==11||w.staged)return
 const h=hour(s),day=s.day||0,F=s.faith??={day:-1,list:[]},father=priest(w)
 if(h>16.05&&h<17.4&&F.day!==day&&father&&!(w.air?.storm>.8&&w.air.rain>.6)){
  F.day=day;F.list=w.folk.filter(b=>could(w,b)&&!isChild(s,b)&&!/^kid/.test(b.role)&&dist(b.home,CHAPEL)<125).filter(b=>hash((b.seed||0)+3,day*7+1)<.55+(b.grief>gameHours(s)?.4:0)).sort((x,y)=>dist(x,CHAPEL)-dist(y,CHAPEL)).slice(0,PLACES.length).map(b=>b.id);F.line=-1;F.begun=0;F.rung=0
 }
 if(F.day===day&&!F.rung&&h>16.35){F.rung=1;w.fx('bell',v(CHAPEL.x,w.land.floor(CHAPEL.x,43)+8,43.4),0);if(!w.silent&&dist(w.p,CHAPEL)<70)w.say('The chapel bell calls to evening prayer.',3.4)}
 if(F.day===day&&father&&h>=SERVICE[0]&&h<SERVICE[1]+.4&&F.line<4&&dist(father,ALTAR)<1){
  const here=F.list.filter(id=>{const b=w.folk.find(b=>b.id===id);return b&&dist(b,CHAPEL)<5.4}).length;if(!F.begun&&(here>=F.list.length*.7||h>SERVICE[0]+.35))F.begun=s.time
  if(F.begun&&s.time-F.begun>7.5*(F.line+1)){F.line++;const l=SERMONS[day%SERMONS.length];if(F.line<4)says(w,father,l[F.line]);else{
   // They go home a little better than they came.
   for(const id of F.list){const b=w.folk.find(b=>b.id===id);if(b&&dist(b,CHAPEL)<5.4){b.nature=min(1,natureOf(b)+.03);if(b.grief)b.grief-=4;remember(b,'We prayed together at the chapel.')}}
   if(!w.silent&&dist(w.p,CHAPEL)<5){w.p.mana=100;w.p.hp=min(100,w.p.hp+25);w.say('You feel lighter than you did before.',3.4);for(const id of F.list){const b=w.folk.find(b=>b.id===id);if(b)b.trust=min(5,(b.trust||0)+.5)}}
   w.event('prayed',here)}}
 }
}
// True while somebody is on the way to the chapel or prays there.
export function faithMind(w,a,dt,walk){
 const s=w.s,h=hour(s),day=s.day||0,F=s.faith;if(s.zone||!F)return false
 const face=(p,k=4)=>{a.yaw=turn(a.yaw,planar(a,p),dt*k)},pose=(action,task)=>{a.action=action;a.task=task;a.start=s.time-(s.time%2.4);a.duration=2.4}
 if(a.role==='priest'){
  if(F.day!==day||h<16.6||h>SERVICE[1]||F.line>=4&&h>17.6)return false
  if(!walk(w,a,dt,ALTAR,'Going to the altar',.14,1.3))return true
  a.yaw=turn(a.yaw,PI,dt*3);const on=F.begun&&F.line<4;pose(on&&F.line%2===0?'read':'idle',on?'Leading the evening prayer':'Waiting for the faithful');a.talking=on?1:0;return true
 }
 const i=F.day===day&&F.line<4&&h<SERVICE[1]?F.list.indexOf(a.id):-1
 if(i>=0){
  const p=PLACES[i],far=dist(a,CHAPEL);if(!walk(w,a,dt,v(p[0],0,p[1]),'Going to evening prayer',.2,far>40?1.75:1.25))return true
  face(ALTAR);pose(F.begun?'pray':'mourn',F.begun?'Praying':'Waiting for the prayer to begin');return true
 }
 // Alone, for a while.
 if(a.vigil?.day!==day){const u=hash((a.seed||0)*1.7+9,day*3+2);a.vigil={day,at:u<(a.grief>gameHours(s)?.6:.1)?9.5+5*hash((a.seed||0)+1,day):99,for:0}}
 if(h<a.vigil.at||h>a.vigil.at+2.2||a.vigil.for>34||!could(w,a)||isChild(s,a)||dist(a.home,CHAPEL)>130)return false
 const k=(a.seed||0)%4,p=PLACES[k];if(!walk(w,a,dt,v(p[0],0,p[1]),'Going to the chapel',.2,1.4))return true
 a.vigil.for+=dt;face(ALTAR);pose('pray',a.grief>gameHours(s)?'Praying for somebody they lost':'Praying');return true
}
// Confession, once a day.
export function faithTalk(o,{s,w,act}){
 if(o.role!=='priest'||o.hp<=0)return
 const cold=s.actors.filter(a=>a.hp>0&&(a.trust||0)<0&&!a.far);if(cold.length&&s.confessed!==(s.day||0))act('Confess what you have done',o.name+' listens, and says nothing for a long time. Word gets round that you are sorry.',()=>{s.confessed=s.day||0;for(const a of cold)a.trust=min(0,a.trust+1)},'mend')
 act('Kneel for a moment','It is quiet here.',()=>{w.p.mana=100;w.p.hp=min(100,w.p.hp+15)},'mend')
}
