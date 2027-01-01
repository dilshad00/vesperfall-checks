import {v,hypot,clamp} from './core'
import {hostile} from './citizens'
import {reeling} from './poise'
// Signs of a fight, drawn over the picture: a small shield above everybody who fights, red as far
// as there is life in him, gold when he has lost his footing. No numbers (the user's wish).
const SHIELD='<svg viewBox="0 0 24 28"><defs><clipPath id="ID"><path d="M3 3h18v11q0 7-9 12Q3 21 3 14z"/></clipPath></defs><path class="b" d="M3 3h18v11q0 7-9 12Q3 21 3 14z"/><rect class="l" x="0" y="0" width="24" height="28" clip-path="url(#ID)"/><path class="e" d="M3 3h18v11q0 7-9 12Q3 21 3 14z"/></svg>'
const POOL=6
export class Marks{
 constructor(host){
  this.box=document.createElement('div');this.box.id='marks';host.appendChild(this.box)
  this.shields=Array.from({length:POOL},(_,i)=>{const e=document.createElement('div');e.className='foe';e.innerHTML=SHIELD.replaceAll('ID','sh'+i);e.hidden=true;this.box.appendChild(e);return {e,life:e.querySelector('.l'),y:-1}})
 }
 at(r,p){const q=v(p.x,p.y,p.z).project(r.cam);return q.z<1&&Math.abs(q.x)<1.05&&Math.abs(q.y)<1.05?[(q.x*.5+.5)*100,(.5-q.y*.5)*100]:null}
 update(w,r,on){
  this.box.hidden=!on;if(!on)return;const t=w.s.time,p=w.p;let k=0
  const list=[];for(const a of w.folk){if(a.hp<=0||a.fall||a.role==='wraith'&&!hostile(w,a))continue;if(!hostile(w,a)&&!(t-(a.markAt??-99)<6))continue;const d=hypot(a.x-p.x,a.z-p.z);if(d>17||!(t-(a.markAt??-99)<9||d<8||reeling(w,a)))continue;list.push([d,a])}list.sort((a,b)=>a[0]-b[0])
  for(const [d,a] of list){if(k>=POOL)break;const low=a.tumble?.s?.points?a.tumble.s.points[0]:null,at=this.at(r,low?{x:low[0],y:low[1]+.4,z:low[2]}:{x:a.x,y:a.y+2.12*(a.size||1),z:a.z});if(!at)continue;const s=this.shields[k++],e=s.e;e.hidden=false;e.style.left=at[0]+'%';e.style.top=at[1]+'%';e.style.setProperty('--s',clamp(1.25-d*.035,.62,1.2));const y=Math.round(28*(1-clamp(a.hp/(a.maxHP||100))));if(s.y!==y){s.y=y;s.life.setAttribute('y',y)}e.classList.toggle('open',reeling(w,a));e.classList.toggle('hit',t-(a.markAt??-9)<.16)}
  for(;k<POOL;k++)this.shields[k].e.hidden=true
 }
}
