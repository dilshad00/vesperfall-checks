import {v,clamp,max,min,round,dist} from './core'
import {gameHours} from './decay'
import {isChild,isBaby,person} from './kin'
import {pack,GOODS} from './shops'
import {remember} from './citizens'
// Hunger. Who could not pay for food, or finds nobody left who sells any, gets
// thinner from day to day: a.thin runs from 0 to 1 and a.frail are the four
// stages the bodies are modelled in. Nobody dies of it. At the end they are skin
// and bones, bent and slow, until somebody feeds them. The altar uses the same.
export const WEEK=110,MENDS=60
export const starved=a=>(a.thin||0)>=.999
export function thinner(a,by){
 a.thin=clamp((a.thin||0)+by);const x=a.thin*4,f=a.frail||0;if(Math.abs(x-f)>.6||a.thin===1&&f<4||a.thin===0&&f)a.frail=clamp(round(x),0,4)
 if(!a.thin){delete a.thin;delete a.frail}else if(a.thin>.5&&a.hp>0)a.hp=min(a.hp,max(20,round(100-72*(a.thin-.5)*2)))
}
export function stepFrail(w){
 const s=w.s;if(w.number%30!==7)return;const now=gameHours(s),h=clamp(now-(s.frailAt??now),0,72);s.frailAt=now;if(!h)return
 for(const a of s.actors){
  if(a.hp<=0||a.altar!=null||!person(a)||a.undead||isBaby(s,a)||isChild(s,a)||a.role==='king')continue
  if((a.hungryDays||0)>0)thinner(a,h/WEEK);else if(a.thin)thinner(a,-h/MENDS)
 }
}
const FOOD=['bread','apple','cheese','fish','pie','roast'],LOOK=['','has eaten little lately','has grown thin','is all bones and hollow cheeks','is skin and bones, and can barely stand']
export function fed(w,a,k){
 const q=pack(w.s);if(!q[k])return false;q[k]--;if(!q[k])delete q[k];a.hungryDays=0;thinner(a,-(k==='roast'||k==='pie'?.4:.25));a.hp=min(100,a.hp+12);a.trust=min(5,(a.trust||0)+1);remember(a,'You gave me food when I had none.');w.fx('bite',v(a.x,a.y+1.2,a.z),0);w.event('fed',a.id);return true
}
export function hungerTalk(o,{w,s,act,ui}){
 if(isChild(s,o)||!(o.frail||(o.hungryDays||0)>0))return
 ui.small(o.name+' '+(LOOK[o.frail||0]||'goes hungry today')+'.');const k=FOOD.find(k=>pack(s)[k]>0)
 if(k)act('Give '+GOODS[k].name.toLowerCase(),o.name+' eats at once, with both hands.',()=>fed(w,o,k),'use');else ui.small('You have no food with you.')
}
export const frailDeeds=[
 ['Nearest person starves',w=>{const a=near(w);if(!a)return w.say('Nobody is near.',1.6);thinner(a,a.thin>=1?-1:.25);a.hungryDays=a.thin?1:0;w.say(a.thin?a.name+' '+LOOK[a.frail||0]+'.':a.name+' is well fed again.',2)}]
]
const near=w=>w.folk.filter(a=>a.hp>0&&person(a)&&!a.undead&&!isChild(w.s,a)&&a.role!=='king'&&dist(a,w.p)<14).sort((a,b)=>dist(a,w.p)-dist(b,w.p))[0]
