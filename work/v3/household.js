import {v,min,hypot} from './core'
import {setHour,clockText} from './days'
import {pack,GOODS} from './shops'
// What stands in one's own house can be used. In a bed one sleeps, in chests, cabinets,
// wardrobes, crates and barrels one keeps things. Only pieces that the traveller has
// built count (s.own), everybody else's belong to somebody.
//   s.stores={thing:{stick:4, coins:20, log:2}}
const BEDS=new Set(['oakbed']),BOXES=new Set(['oakchest','cabinet2','wardrobe','crate','barrel'])
export const isBed=b=>BEDS.has(b.spec.name),isBox=b=>BOXES.has(b.spec.name)
export const useful=(w,b)=>!!w.s.own?.[b.id]&&!b.fire&&(isBed(b)||isBox(b))&&b.R[4]>.7
export const storeOf=(w,b)=>w.s.stores?.[b.id]||{}
const count=S=>Object.values(S).reduce((a,n)=>a+n,0)
export const homeLabel=(w,b)=>{if(isBed(b))return [b.spec.title,'Choose'];const n=Object.values(storeOf(w,b)).filter(n=>n>0).length;return [b.spec.title+(n?' · '+n+(n>1?' kinds of things':' kind of thing'):' · Empty'),'Choose']}
export const carriedOf=w=>{const l=Object.entries(pack(w.s)).filter(([k,n])=>n>0&&(GOODS[k]||k==='hide'));if(w.p.logs>0)l.push(['log',w.p.logs]);if((w.s.purse||0)>=1)l.push(['coins',Math.floor(w.s.purse)]);return l}
// way 1 puts it in, -1 takes it out. A back carries four logs at most.
export function moveStore(w,b,k,way){
 const S=(w.s.stores??={})[b.id]??={},P=pack(w.s),s=w.s;let n
 if(way>0){n=k==='log'?w.p.logs:k==='coins'?Math.floor(s.purse||0):P[k]||0;if(!(n>0))return 0;if(k==='log')w.p.logs-=n;else if(k==='coins')s.purse-=n;else delete P[k];S[k]=(S[k]||0)+n}
 else{n=S[k]||0;if(k==='log')n=min(n,4-(w.p.logs||0));if(!(n>0)){if(k==='log')w.say?.('Four logs are all your back takes.',1.6);return 0}if(k==='log')w.p.logs=(w.p.logs||0)+n;else if(k==='coins')s.purse=(s.purse||0)+n;else P[k]=(P[k]||0)+n;S[k]-=n;if(!S[k])delete S[k]}
 if(!Object.keys(S).length)delete s.stores[b.id];w.event?.('stored',k);return n
}
// A chest that breaks or burns gives back what was in it.
export function emptied(w,b){
 const S=w.s.stores?.[b.id];delete w.s.own[b.id];if(!S)return;delete w.s.stores[b.id];if(!count(S))return;const P=pack(w.s);for(const [k,n] of Object.entries(S))if(k==='coins')w.s.purse=(w.s.purse||0)+n;else if(k==='log')P.billet=(P.billet||0)+4*n;else P[k]=(P[k]||0)+n
 w.say?.('You save what was in it.',2);w.record?.('The '+b.spec.title.toLowerCase()+' broke. You saved what was in it.')
}
export const unsafe=w=>{const s=w.s,p=w.p;if(s.alarm&&s.alarm.end>s.time)return 'The watch is looking for you.';if((w.folk||[]).some(a=>a.hp>0&&['bandit','wolf','wraith'].includes(a.role)&&hypot(a.x-p.x,a.z-p.z)<22))return 'Not with enemies so close.';if(p.burning||w.town.boxes==null)return 'Not now.';return null}
export function sleepIn(w,b){
 const s=w.s,p=w.p,no=unsafe(w);if(no){w.say(no,1.8);return false}const h=s.night||s.clock<6.4;setHour(s,h?6.6:20.6);p.hp=p.stamina=p.mana=100;s.slept=(s.slept||0)+1;w.record(h?'You slept in your own bed.':'You rested until dusk.');w.event('slept',b.id);w.say('It is '+clockText(s)+'.',2.4);return true
}
// The eyes close, time passes, the eyes open.
export function doze(w,f){
 if(typeof document==='undefined'||!document.body||w.silent){f();return}const d=document.createElement('div');d.id='doze';document.body.appendChild(d);requestAnimationFrame(()=>requestAnimationFrame(()=>d.className='shut'));setTimeout(()=>{f();d.className=''},1100);setTimeout(()=>d.remove(),2500)
}
void v
