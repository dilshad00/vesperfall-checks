import {ui,hypot} from './core'
import {glyph} from './glyphs'
// The short list of what can be done with something. On a phone it lies under the
// right thumb, in the place of the other buttons; with a keyboard beside the cross
// hair, with a number for every line. The world goes on meanwhile.
const el=(tag,c,parent,text)=>{const e=document.createElement(tag);if(c)e.className=c;if(text!=null)e.textContent=text;parent?.appendChild(e);return e}
const known={use:1,arrow:1,time:1,pack:1,axe:1,journal:1}
export class Choosing{
 constructor(g){
  this.g=g;this.box=null
  addEventListener('keydown',e=>{if(!this.box)return;const n=/^Digit([1-9])$/.exec(e.code);if(n&&this.list[n[1]-1]){e.preventDefault();e.stopImmediatePropagation();this.pick(+n[1]-1)}else if(e.code==='KeyE'||e.code==='Enter'){e.preventDefault();e.stopImmediatePropagation();this.pick(0)}else if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();this.close()}},{capture:true})
  document.addEventListener('pointerdown',e=>{if(this.box&&!this.box.contains(e.target)&&!e.target.closest?.('#stick'))this.close()},{capture:true})
 }
 show({title,list,at}){
  this.close();const g=this.g,p=g.w.p;this.list=list;this.at=at;this.from={x:p.x,z:p.z,time:g.w.s.time};document.body.classList.add('deciding')
  const b=this.box=el('div','',ui('hud'));b.id='choices';b.setAttribute('role','menu');if(title)el('h4','',b,title)
  list.forEach((q,i)=>{const e=el('button',i?'':'first',b);e.setAttribute('role','menuitem');e.innerHTML=known[q.icon]?ICON[q.icon]:'';const t=el('span','',e,q.label);if(q.note)el('small','',t,q.note);el('kbd','',e,String(i+1));let sent=false;const go=ev=>{ev.preventDefault();ev.stopPropagation();if(sent)return;sent=true;this.pick(i)};e.addEventListener('click',go)})
  g.sound.fx('select')
 }
 pick(i){const q=this.list[i];this.close();if(!q)return;q.run();this.g.dirty=true}
 close(){if(!this.box)return;this.box.remove();this.box=null;document.body.classList.remove('deciding')}
 // Walked away, looked at a panel, or left it open for too long.
 tick(){if(!this.box)return;const g=this.g,p=g.w.p;if(g.panel||g.mode!=='play'||p.hp<=0||hypot(p.x-this.from.x,p.z-this.from.z)>1.5||g.w.s.time-this.from.time>14)this.close()}
}
const line=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'
const ICON={use:line('M7 12V6.5a1.4 1.4 0 0 1 2.8 0V11V4.6a1.4 1.4 0 0 1 2.8 0V11V5.4a1.4 1.4 0 0 1 2.8 0V12V8a1.4 1.4 0 0 1 2.8 0v6.4c0 3.600-2.500 6.100-5.800 6.100-2.700 0-4.100-1.200-5.500-3.600L4.400 13.400c-.6-1.200 1-2.100 1.900-1.100z'),arrow:line('M4 12h15M13 6l6 6-6 6'),time:line('M20 14.500A8.500 8.500 0 1 1 9.500 4a6.800 6.800 0 0 0 10.500 10.500z'),pack:line('M4 10h16v9H4zM4 10l2-5h12l2 5M10 13h4'),axe:line('M6 20L15 7M12 5c3-2 6-1 8 2-1 3-4 4-7 3z'),journal:line('M4 5h16v11H11l-4 4v-4H4z')}
void glyph
