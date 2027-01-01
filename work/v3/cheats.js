import {v,hypot,sin,cos,PI,TAU,dist,max} from './core'
import {hour,setHour,clockText,forecast} from './days'
import {person} from './kin'
import {ruinOf,mend,collapse} from './destroy'
import {raisePerson,ways} from './raise'
import {settle} from './mortal'
import {make} from './fauna'
import {plots} from './places'
import {current,advance} from './hollow'
import {lodgeSteps} from './layout'
import {floodDeeds} from './deluge'
import {giveAll} from './shops'
// Everything on the Cheats page. Switches live in s.cheats and are saved with the
// journey. The rest of the game asks for them in one place each.
export const cheat=(s,k)=>s.cheats?.[k]
export const set=(w,k,x)=>{(w.s.cheats??={})[k]=x;if(k==='law'&&x){w.s.law=0;w.s.alarm=null}if(k==='peace'){w.s.safe=!!x}if(k==='spells'&&x){w.p.mana=100}w.hook.changed?.()}
export function stepCheats(w){
 const c=w.s.cheats;if(!c)return
 const p=w.p
 if(c.focus)p.mana=100;if(c.breath)p.stamina=100;if(c.edge){p.edge=48;p.axe=64}
 if(c.safe&&p.hp<100)p.hp=100;if(c.law&&w.s.law){w.s.law=0;w.s.alarm=null}if(c.peace)w.s.safe=true
 if(c.sky)w.s.weather={...w.s.weather,kind:c.sky,until:w.s.time+99}
}
export const switches=[
 ['spells','Every spell'],['focus','Endless focus'],['safe','Cannot be hurt'],['breath','Endless stamina'],
 ['edge','Blades never dull'],['might','Blows ×5'],['swift','Fast runner'],['leap','High jump'],
 ['bang','Huge explosions'],['peace','Nobody attacks'],['law','Watch looks away'],['haste','Builders ×6'],['logs','Endless logs']
]
export const skies=[[null,'Natural'],['clear','Clear'],['cloud','Cloudy'],['rain','Rain'],['storm','Storm'],['fog','Fog']]
export const hours=[[6.2,'Dawn'],[12,'Noon'],[18.6,'Dusk'],[23.5,'Night']]
export const flows=[[0,'Stopped'],[1,'Normal'],[12,'×12'],[60,'×60']]
export const paces=[[.25,'¼'],[.5,'½'],[1,'Normal'],[2,'×2']]
export const skyText=s=>clockText(s)+' · '+(forecast[s.weather?.kind]||'')
export function skyNow(w,kind){set(w,'sky',kind);const s=w.s;if(!kind){s.weather.until=s.time+60;return}s.weather={...s.weather,kind,until:s.time+99};const q={clear:[0,0,0],cloud:[.42,0,.12],rain:[.68,.62,.3],storm:[1,1,.38],fog:[.3,0,1]}[kind];if(!s.zone)Object.assign(w.air,{storm:q[0],rain:q[1],fog:q[2]})}
export const hourNow=(w,h)=>setHour(w.s,h)
const say=(w,t)=>w.say(t,2.2)
const deadPeople=w=>w.s.actors.filter(a=>a.hp<=0&&a.role!=='wolf'&&a.role!=='wraith'&&a.role!=='bandit'&&a.id!=='pale'&&!(a.id==='emmet'&&!w.s.raised?.some(r=>r.id==='emmet')))
const nearest=w=>w.town.objects.filter(o=>o.key&&!o.fixture&&!ruinOf(w,o.id)?.fallen).sort((a,b)=>dist(a.mid,w.p)-dist(b.mid,w.p))[0]
const beside=(w,r=7)=>{for(let i=0;i<24;i++){const a=w.p.yaw+(i%2?1:-1)*i*.16,x=w.p.x+sin(a)*r,z=w.p.z+cos(a)*r;if(w.space.free(x,z,.5)&&w.land.floor(x,z)>-.2)return {x,z}}return null}
const vale=w=>!w.s.zone||(say(w,'This works in the vale.'),false)
import {valeDeeds} from './valecheats'
import {workDeeds} from './works'
import {altarDeeds} from './altar'
import {frailDeeds} from './frail'
import {siteDeeds} from './blueprint'
import {maimDeeds} from './maim'
export const deeds=[
 ['All items',w=>{giveAll(w);w.hook.changed?.();say(w,'Everything is in your bag. Choose the sword there.')}],
 ...floodDeeds,
 ['Refill health and focus',w=>{Object.assign(w.p,{hp:100,mana:100,stamina:100,edge:48,axe:64});say(w,'Like new.')}],
 ['Fill the pack',w=>{w.p.logs=max(w.p.logs,4);w.p.wrap=max(w.p.wrap||0,1);w.s.food+=10;w.s.arrows=max(w.s.arrows??24,60);w.s.stock=6;w.s.fuel=16;say(w,'Logs, food, firewood and bandages.')}],
 ['Fill the purse · 500 coins',w=>{w.s.purse=(w.s.purse||0)+500;say(w,'Do not spend it all at once.')}],
 ['Everybody trusts you',w=>{for(const a of w.s.actors)if(person(a))a.trust=5;w.s.law=0;w.s.alarm=null;say(w,'Doors open everywhere.')}],
 ['Heal everyone',w=>{for(const a of w.s.actors)if(a.hp>0&&person(a)){a.hp=a.maxHP||100;a.injury=null}say(w,'Nobody is hurt.')}],
 ['Bring back the dead',w=>{if(!vale(w))return;const l=deadPeople(w);for(const a of l){const g=w.s.graves?.find(g=>g.id===a.id),x=g?a.x:a.fall?.points[0][0]??a.x,z=g?a.z:a.fall?.points[0][2]??a.z;if(g)w.s.graves=w.s.graves.filter(q=>q!==g);raisePerson(w,{type:'corpse',a,hours:1,pos:v(x,w.land.floor(x,z),z)},ways[2]);a.killer=null}settle(w);say(w,l.length?l.length+' came back.':'Nobody is dead.')}],
 ['Repair every building',w=>{let n=0;for(const o of w.town.objects)if(o.key&&ruinOf(w,o.id)){delete w.s.ruins[w.s.zone+o.id];o.falls=null;o.blaze=null;mend(w,o);w.refurnish?.(o.id);n++}for(const b of [...w.loose.bodies])if(b.from)w.loose.remove(b);say(w,n?n+' stand again.':'Nothing is broken.')}],
 ['Bring down the nearest house',w=>{const o=nearest(w);if(!o||dist(o.mid,w.p)>60)return say(w,'No house near you.');collapse(w,o,v(sin(w.p.yaw),0,cos(w.p.yaw)))}],
 ['Skip a day',w=>{w.s.day=(w.s.day||0)+1;say(w,'A day has gone by.')}],
 ...workDeeds,...siteDeeds,...altarDeeds,...maimDeeds,...frailDeeds,
 ...valeDeeds,
 ['Finish Una’s lodge',w=>{if(!vale(w))return;if(w.s.lodge>=lodgeSteps)return say(w,'It is finished.');w.s.crown??='free';w.s.lodge=lodgeSteps;w.town.lodge();w.space.rebuild();say(w,'The lodge is ready.')}],
 ['Finish Newhollow',w=>{if(!vale(w))return;let n=0;while(current(w.s)>=0&&n++<60)advance(w);say(w,'Four roofs, four chimneys.')}],
 ...[['wolf','Call a wolf'],['bear','Call a bear'],['stag','Call a stag'],['horse','Call a horse']].map(([k,t])=>[t,w=>{if(!vale(w))return;const q=beside(w);if(!q)return say(w,'There is no room here.');const b=make(w,k,q.x,q.z,'called'+(w.s.called=(w.s.called||0)+1),Math.random,{x:q.x,z:q.z,r:12});(w.beasts??=[]).push(b)}])
]
