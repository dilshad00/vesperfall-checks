import {v,at,min,max,floor,round,hypot,dist,planar,turn,sin,cos,clamp} from './core'
import {gameHours} from './decay'
import {hour} from './days'
import {person,isChild,townOf} from './kin'
import {gear} from './gear'
import {keeperOf,KEEPERS,openNow,counterOf,restock} from './shops'
import {wageOf} from './maim'
// Money. Gold coins go round: work brings them in by the hour, food, clothes and
// tools take them out again and into the purse of whoever sells, and the crown
// has its share. Nobody is paid while asleep, and hours nobody watches count too.
export const WAGE={kidpip:4,kidrobin:4,kidtib:4,forester:10,mason:12,cook:9,una:6,healer:10,sage:12,guard:9,king:0,courier:9,host:11,soldier:9,merchant:14,lady:0,fisher:9,netter:8,harbour:13,monger:9,docker:6,lad:4,brewer:11,farmer:14,goodwife:7,herdboy:4,hunter:3,miller:14,angler:9,warden:9,smith:12,hostess:10,goatherd:8,weaver:10,baker:9,scribe:11,joiner:13,sawyer:12,thatcher:12,settler:8,youth:4,magistra:18,pyrist:14,warder:14,woodman:5,mage:18,conjurer:12,messenger:10,worker:7,maid:7,bondsman:0,bondswoman:0,blacksmith:12,apprentice:5,butcher:8,butcherwife:7,tailor:9,grocer:8,priest:6,pauper:3,physician:15,surgeon:14,nurse:8,headmaster:18,armsmaster:12,bowmaster:12,spellmistress:16}
// Savings when the story begins. Everybody else has a few weeks' worth.
const START={mael:900,isolde:260,merlec:190,oswin:170,wat:150,odessa:140,ysolde:170,hollis:130,brannoc:150,osgood:120,lisbet:110,sera:120,grete:110,hask:100,jonas:2,jory:6,wren:0,dob:0,mira:0,tib:3,pip:3,robin:4,crow:14,nettle:9,slate:11,colm:8,emmet:5,garrick:30}
const crown=new Set(['king','lady','soldier','guard','mage','conjurer','messenger','worker','maid','scribe','baker'])
const DAY0=7,DAY1=18,FOOD=4
export const purse=s=>s.purse??=20
export const coinsOf=a=>floor(a.coins??(a.coins=START[a.id]??((WAGE[a.role]||0)*3+(a.seed||0)%7)))
export const earn=(w,n,why)=>{const s=w.s;s.purse=purse(s)+n;if(n>0)w.fx('coins',w.p.eye,0);if(why)w.say((n>0?'+':'')+n+' coins · '+why,1.8);w.event('coins',n)}
export const pay=(w,n)=>{if(purse(w.s)<n)return false;w.s.purse-=n;w.fx('coins',w.p.eye,0);w.event('coins',-n);return true}
export const standing=a=>{const c=coinsOf(a);return c<12?'Poor':c<60?'Gets by':c<160?'Comfortable':c<320?'Well off':'Rich'}
const lives=(s,a)=>a.hp>0&&!a.far&&person(a)&&!a.buried&&!a.garb&&(a.zone||0)===0&&a.id!=='pale'&&!a.summoned
function workday(a,b){let n=0;for(let d=floor(a/24);d<=floor(b/24);d++)n+=max(0,min(b,d*24+DAY1)-max(a,d*24+DAY0));return n}
// Rewards that the story owes are paid once.
const DEEDS=[['beacon',40,'Odessa rewards you for the Gull Light'],['hrimPaid',70,'the goats of Frosthold are avenged'],['pearl',80,'Saltmere thanks you for its boats'],['pardon',50,'Una pays back the first of her savings'],['collected',80,'the crown pays its collector']]
export function stepMoney(w){
 const s=w.s;if(s.zone||w.number%60!==17)return
 const now=gameHours(s),q=s.econ??={at:now,day:floor(now/24),treasury:600,paid:{},outlaws:0};const h=now-q.at;q.at=now;purse(s)
 for(const [k,n,why] of DEEDS)if(s[k]&&!q.paid[k]){q.paid[k]=true;if(q.old)earn(w,n,why)}q.old=true
 if(h<=0)return
 const work=workday(now-h,now),kids=a=>isChild(s,a)
 for(const a of s.actors){if(!lives(s,a)||kids(a))continue;coinsOf(a)
  if(work){const pay1=(WAGE[a.role]||0)*wageOf(a)*work/(DAY1-DAY0)*(a.free?1.6:1);if(crown.has(a.role)&&a.role!=='king'){const p=min(q.treasury,pay1);q.treasury-=p;a.coins+=p}else a.coins+=pay1}
 }
 const day=floor(now/24);while(q.day<day){q.day++;nextDay(w,q)}
}
// Dusk to dawn: what was not bought in person is settled now, and the crown sends for its share.
function nextDay(w,q){
 const s=w.s;for(const a of s.actors){if(!lives(s,a)||isChild(s,a))continue
  if(a.fed!==q.day-1&&a.role!=='king'){const n=min(a.coins,FOOD);a.coins-=n;const k=s.actors.find(k=>k.id==='osgood');if(k?.hp>0)k.coins=(k.coins||0)+n*.12;a.hungryDays=n<FOOD||!s.actors.some(k=>k.hp>0&&KEEPERS[keeperOf(k)||0]?.food)?(a.hungryDays||0)+1:0}else if(a.role!=='king')a.hungryDays=0
  if(a.coins>40&&!crown.has(a.role)){const t=a.coins*.03;a.coins-=t;q.treasury+=t}
 }
 q.treasury=min(1500,q.treasury+90);restock(s,q.day)
}
// ------------------------------------------------------------- shopping
// Once a day everybody goes to the nearest shop that sells food, pays at the
// counter and carries a basket home.
const slot=a=>8.4+(a.seed||0)*1.73%7.4
export function shopping(w,a,dt,motion){
 const s=w.s,t=s.time,h=hour(s),day=floor(gameHours(s)/24);if(w.staged||s.zone||w.silent&&!w.wild)return false
 let q=a.trip
 if(!q){
  if(a.fed===day||h<slot(a)||h>slot(a)+2.2||isChild(s,a)||keeperOf(a)||['king','lady','captive','bandit'].includes(a.role)||coinsOf(a)<2||a.needs||a.prey||a.infant||w.air?.storm>.7)return false
  const k=w.folk.filter(k=>KEEPERS[keeperOf(k)||0]?.food&&openNow(w,k)&&dist(a,k)<74).sort((x,y)=>dist(a,x)-dist(a,y))[0];if(!k){a.fed=day;a.coins-=min(a.coins,FOOD);return false}
  Object.defineProperty(a,'trip',{value:q={keeper:k.id,at:t},writable:true,enumerable:false,configurable:true})
 }
 const k=w.folk.find(k=>k.id===q.keeper&&k.hp>0);if(!k||t-q.at>95||a.scared>t||h>19.4||h<7||a.duty){a.trip=null;a.fed=day;return false}
 const c=counterOf(k,a);if(!q.there){if(!motion(w,a,dt,v(c.x,0,c.z),'Going to '+KEEPERS[keeperOf(k)].at,.45,1.45))return true;q.there=t}
 a.yaw=turn(a.yaw,planar(a,k),dt*5);a.action='idle';a.task='Buying supper from '+k.name;a.look=v(k.x,k.y+1.5,k.z);if(!k.actionLocked)k.look=v(a.x,a.y+1.5,a.z)
 if(!q.spoke){q.spoke=true;a.chat={with:k.id,until:t+3};k.chat={with:a.id,until:t+3}}
 if(t-q.there>3.4){const n=min(coinsOf(a),FOOD+(coinsOf(a)>120?4:0));a.coins-=n;k.coins=(k.coins||0)+n*.4;a.fed=day;a.trip=null;a.basket=t+40;w.fx('coins',v(a.x,a.y+1,a.z),0);w.event('bought',a.id);if(KEEPERS[keeperOf(k)].meat&&s.larder)s.larder.meat=max(0,s.larder.meat-1)}
 return true
}
// ------------------------------------------------------------- a purse on the ground
export function dropCoins(w,a){
 const n=floor(coinsOf(a)*(a.role==='bandit'?1:.5));a.coins=(a.coins||0)-n;if(n<1||w.silent)return
 const p=a.fall?.points?.[0],x=(p?p[0]:a.x)+.35,z=(p?p[2]:a.z)+.2;(w.s.bags??=[]).push({x,z,y:w.land.floor(x,z),n,zone:w.s.zone,from:a.name});if(w.s.bags.length>30)w.s.bags.shift()
}
export function stepBags(w){
 const l=w.s.bags,p=w.p;if(!l?.length||w.number%8)return
 for(const b of [...l])if(b.zone===w.s.zone&&hypot(b.x-p.x,b.z-p.z)<.95&&Math.abs(b.y-p.y)<1.4&&!p.broom){l.splice(l.indexOf(b),1);earn(w,b.n,b.from+'’s purse')}
}
export function drawBags(w,r){
 const e=r.cam.position;for(const b of w.s.bags||[])if(b.zone===w.s.zone&&hypot(b.x-e.x,b.z-e.z)<26)r.draw(gear('coinbag'),at(v(b.x,b.y,b.z),b.x*3,0,0,1.5),v(b.x,b.y+.1,b.z),.3,1)
}
