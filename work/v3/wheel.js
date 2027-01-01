import {glyph} from './glyphs'
import {toolIcons} from './pages'
import {armory,learned,costOf,RAISE,MATTER} from './equipment'
import {forms,formOf} from './matter'
import {ways,wayOf} from './raise'
import {ui,clamp,sin,cos,hypot,PI,TAU} from './core'
// The spell wheel. One big round button shows what is in the hand. Around it
// stands everything else, each with its own icon and colour. On a phone the ring
// opens with a tap, or with a press, a slide and a release in one movement. With
// a keyboard it always stands open in the corner and shows the number keys.
const hues=['#b9c8d8','#c9925a','#ff8a3c','#9be08a','#a9e4dc','#63c558','#b98cff','#8f7bff','#7fdcff','#ffc94a','#4dff7a','#e9dcff','#c79a6a','#d8b070','#e6c79a','#d9b679','#b7bcc4','#9fc06a','#ffb321','#7ff0dc']
const R=104
export class Wheel{
 constructor(g){
  this.g=g;this.open=false;this.near=-1
  const box=this.box=ui('wheel'),hub=this.hub=ui('spells')
  // One place is empty since Bloom became a part of Matter: the others close up.
  const ring=this.ring=armory.map((_,i)=>i).filter(i=>i!==5)
  this.items=armory.map((name,i)=>{
   const el=document.createElement('button'),a=-PI/2+TAU*ring.indexOf(i)/ring.length;if(i===5){el.hidden=true;return el}
   el.className='spell';el.setAttribute('aria-label',name);el.dataset.spell=i;el.innerHTML=glyph(toolIcons[i])+'<b>'+(i<10?(i+1)%10:i===10?'-':i===11?'=':i===12?'F':i===13?'T':i===15?'L':i===16?'K':i===17?'N':i===18?'U':i===19?'Z':'6')+'</b>'
   el.style.setProperty('--hue',hues[i]);el.style.setProperty('--x',(cos(a)*R).toFixed(1)+'px');el.style.setProperty('--y',(sin(a)*R).toFixed(1)+'px')
   box.appendChild(el)
   el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();this.pick(i)})
   el.addEventListener('click',e=>{if(e.detail===0)this.pick(i)})
   return el
  })
  // Raise has three ways and Matter four sides, each on a small arc of their own.
  const arc=(list,tool,key)=>list.map((k,i)=>{const el=document.createElement('button');el.className='way';el.dataset.of=tool;el.setAttribute('aria-label',k.name);el.innerHTML=glyph(k.id)+'<i>'+k.name+'</i>';el.style.setProperty('--hue',k.hue);el.style.setProperty('--n',i-(list.length-1)/2);box.appendChild(el);const go=()=>{g.w.s[key]=i;this.key='';g.w.equip(tool);g.w.say(k.name+' · '+k.what,2.8);this.show(false);g.dirty=true};el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();go()});el.addEventListener('click',e=>{if(e.detail===0)go()});return el})
  this.ways=arc(ways,RAISE,'raise');this.forms=arc(forms,MATTER,'matter')
  this.label=document.createElement('span');this.label.id='spellName';box.appendChild(this.label)
  hub.addEventListener('pointerdown',e=>{
   e.preventDefault();if(this.open){this.show(false);return}
   hub.setPointerCapture(e.pointerId);this.finger=e.pointerId;this.slid=false;this.show(true)
  })
  hub.addEventListener('pointermove',e=>{
   if(e.pointerId!==this.finger||!this.open)return
   const b=hub.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,d=hypot(x,y)
   let near=-1;if(d>R*.45&&d<R*1.75){this.slid=true;near=this.ring[Math.round((Math.atan2(y,x)+PI/2)/TAU*this.ring.length+this.ring.length)%this.ring.length]}
   if(near!==this.near){this.near=near;this.items.forEach((el,i)=>el.classList.toggle('near',i===near));this.name(near<0?g.w.p.tool:near)}
  })
  const lift=e=>{
   if(e.pointerId!==this.finger)return
   this.finger=null;const i=this.near;this.near=-1;this.items.forEach(el=>el.classList.remove('near'))
   if(e.type==='pointerup'&&i>=0)this.pick(i);else if(this.slid&&![RAISE,MATTER].includes(this.g.w.p.tool))this.show(false)
  }
  hub.addEventListener('pointerup',lift);hub.addEventListener('pointercancel',lift)
  hub.addEventListener('click',e=>{if(e.detail===0)this.show(!this.open)})
  // Touching the world anywhere else puts the ring away.
  ui('stage').addEventListener('pointerdown',()=>this.show(false),{capture:true})
 }
 show(on){
  if(this.open===on)return
  this.open=on;document.body.classList.toggle('choosing',on);document.body.classList.toggle('raising',on&&[RAISE,MATTER].includes(this.g.w.p.tool));this.hub.setAttribute('aria-expanded',on);if(on){this.name(this.g.w.p.tool);this.g.sound.fx('select')}
 }
 name(i){const s=this.g.w.s;this.label.textContent=armory[i]+(learned(s,i)?i>1&&i!==12&&i!==13&&i!==15&&i!==16&&i!==17?' · '+costOf(s,i)+' focus':'':' · not learned')}
 pick(i){
  const g=this.g;if(g.mode!=='play'||g.panel)return
  // Choosing Raise keeps the wheel open until one of its ways is chosen. The
  // same key again goes on to the next way.
  const many=i===RAISE||i===MATTER,again=many&&g.w.p.tool===i;if(again&&!this.open){const k=i===RAISE?'raise':'matter';g.w.s[k]=((g.w.s[k]||0)+1)%(i===RAISE?3:4);this.key='';const f=i===RAISE?wayOf(g.w.s):formOf(g.w.s);g.w.say(f.name+' · '+f.what,2.4);return}
  if(learned(g.w.s,i)&&!many)this.show(false)
  g.w.equip(i);if(many&&learned(g.w.s,i)){this.show(true);document.body.classList.add('raising');if(i===MATTER)g.w.say(formOf(g.w.s).name+' · '+formOf(g.w.s).what,3)}else document.body.classList.remove('raising');g.hooks.vibrate(12);g.dirty=true
 }
 update(){
  const {w}=this.g,p=w.p,key=p.tool+'/'+w.s.magic+w.s.chimed+w.s.frost+(w.s.raise||0)+'/'+(w.s.matter||0)
  const full=Math.round(clamp(p.mana/100)*100);if(full!==this.full){this.full=full;this.hub.style.setProperty('--full',full+'%')}
  if(key!==this.key){this.key=key;const k=p.tool===MATTER?formOf(w.s):wayOf(w.s),up=p.tool===RAISE||p.tool===MATTER;this.hub.innerHTML=glyph(up?k.id:toolIcons[p.tool]);this.hub.style.setProperty('--hue',up?k.hue:hues[p.tool]);for(const [l,of,now] of [[this.ways,RAISE,w.s.raise||0],[this.forms,MATTER,w.s.matter||0]])l.forEach((el,i)=>{el.classList.toggle('chosen',i===now);el.hidden=p.tool!==of});this.items.forEach((el,i)=>{el.classList.toggle('chosen',i===p.tool);el.classList.toggle('locked',!learned(w.s,i))});this.name(p.tool)}
  this.items.forEach((el,i)=>{const dry=i>1&&p.mana<costOf(w.s,i);if(el.dry!==dry)el.classList.toggle('dry',el.dry=dry)})
 }
}
