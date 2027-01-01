import {gameHours} from './decay'
import {hour,setHour} from './days'
import {plot,casesOf} from './law'
import {marry,stepLives} from './lives'
import {found,stepGrowth,villagesOf} from './growth'
import {stepKin} from './kin'
import {stepEstates} from './estates'
// For whoever does not want to wait: crimes, hearings, weddings, villages and years.
const say=(w,t)=>w.say(t,3.4),vale=w=>!w.s.zone||(say(w,'This works in the vale.'),false),name=(w,id)=>w.s.actors.find(a=>a.id===id)?.name||'Somebody'
const mark=(w,x,z)=>{w.s.flag={x,z}}
export const valeDeeds=[
 ['Somebody commits a crime',w=>{if(!vale(w))return;const h=hour(w.s);if(h<7||h>18)setHour(w.s,10);const a=plot(w,true);if(!a)return say(w,'Nobody is up to anything just now.');mark(w,a.x,a.z);say(w,a.name+' is up to something. The arrow shows where.')}],
 ['The next hearing begins',w=>{if(!vale(w))return;const c=casesOf(w.s).find(c=>c.phase==='cell');if(!c)return say(w,'Nobody is waiting in the cell.');if(hour(w.s)<9.6||hour(w.s)>15)setHour(w.s,10);w.s.lawAt=gameHours(w.s);c.trialAt=gameHours(w.s);mark(w,0,-86);say(w,'The hearing of '+name(w,c.by)+' begins in the High Court.')}],
 ['The next execution begins',w=>{if(!vale(w))return;const c=casesOf(w.s).find(c=>c.phase==='condemned');if(!c)return say(w,'Nobody is condemned.');if(hour(w.s)<9.2||hour(w.s)>16)setHour(w.s,13.6);w.s.lawAt=gameHours(w.s);c.dieAt=gameHours(w.s)+2.39;mark(w,-33,34);say(w,name(w,c.by)+' is being led to the meadow.')}],
 ['A wedding today',w=>{if(!vale(w))return;if(!w.s.wedding)marry(w,gameHours(w.s),hour(w.s),true);const W=w.s.wedding;if(!W)return say(w,'Nobody wants to marry just now.');if(hour(w.s)<8||hour(w.s)>15)setHour(w.s,12);W.at=gameHours(w.s)+1.2;mark(w,-83,38);say(w,name(w,W.a)+' and '+name(w,W.b)+' marry within the hour, in the chapel.')}],
 ['Found a new village',w=>{if(!vale(w))return;if(villagesOf(w.s).length>=6)return say(w,'The Vale is full of villages.');const q=found(w);if(!q)return say(w,'There is no good place left.');mark(w,q.x,q.z);say(w,q.name+' is being founded. The arrow shows the way.')}],
 ['A family arrives',w=>{if(!vale(w))return;if(hour(w.s)<8||hour(w.s)>16)setHour(w.s,9);w.s.growAt=gameHours(w.s);stepGrowth(w)}],
 ['Let ten years pass',w=>{if(!vale(w))return;const s=w.s,n=w.number;for(let i=0;i<20;i++){let h=(s.clock??9.5)+5;if(h>=24){h-=24;s.day=(s.day||0)+1}s.clock=h;s.lawAt=gameHours(s);stepKin(w);stepLives(w);stepGrowth(w);w.number=n-n%120+43;stepEstates(w,0);w.number=n}setHour(s,10);say(w,'Ten years have gone by. Look at the people in your book.')}]
]
