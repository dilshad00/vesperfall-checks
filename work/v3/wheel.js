import {glyph} from './glyphs'
import {toolIcons} from './pages'
import {armory,learned,costOf,RAISE,MATTER,BOW,SPADE,PICK,HOE,LASSO} from './equipment'
import {art} from './painted'
import {armsTier} from './shops'
import {forms} from './matter'
import {ways} from './raise'
import {ui,clamp,sin,cos,hypot,PI,TAU} from './core'
// The spell wheel. One big round button shows what is in the hand. Around it stand seven groups of things
// that belong together; a touch on one unfolds it, and there one chooses. On a phone the ring opens with a
// tap, or with a press, a slide and a release in one movement. Weapons show the one in use: which sword,
// axe or bow that is, is decided in the bag.
const hues=['#b9c8d8','#c9925a','#ff8a3c','#9be08a','#a9e4dc','#63c558','#b98cff','#8f7bff','#7fdcff','#ffc94a','#4dff7a','#e9dcff','#c79a6a','#d8b070','#e6c79a','#d9b679','#b7bcc4','#9fc06a','#ffb321','#7ff0dc','#ffd9c4']
const KEYS={10:'-',11:'=',12:'F',13:'T',15:'L',16:'K',17:'N',18:'U',19:'Z',14:'6',20:'M'}
export const GROUPS=[
 {name:'Weapons',icon:'weapons',hue:'#b9c8d8',items:[[0],[1],[BOW]]},{name:'Fire',icon:'ember',hue:'#ff8a3c',items:[[2],[9],[18]]},
 {name:'Storm and frost',icon:'storm',hue:'#8fa8ff',items:[[7],[8]]},{name:'Force',icon:'ascend',hue:'#b98cff',items:[[20],[19],[6],[4]]},
 {name:'Elements',icon:'matter',hue:'#7ed957',items:forms.map((_,i)=>[MATTER,i])},{name:'Life and death',icon:'curse',hue:'#9be08a',items:[[3],[10],...ways.map((_,i)=>[RAISE,i])]},
 {name:'Tools',icon:'tools',hue:'#c79a6a',items:[[SPADE],[PICK],[HOE],[LASSO]]}]
// The picture of a tool as it is now: the sword in use, the side of Matter that was chosen last.
export function iconOf(s,i,sub){const t=k=>armsTier(s,k);return i===0?'sword'+(t('sword')||''):i===1?'axe'+(t('axe')||''):i===BOW?'bow'+t('bow'):i===MATTER?forms[sub??s.matter??0].id:i===RAISE?ways[sub??s.raise??0].id:toolIcons[i]}
const R=104
export class Wheel{
 constructor(g){
  this.g=g;this.open=false;this.near=-1;this.group=-1
  const box=this.box=ui('wheel'),hub=this.hub=ui('spells')
  const press=(el,f)=>{el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();f()});el.addEventListener('click',e=>{if(e.detail===0)f()})}
  this.groups=GROUPS.map((q,i)=>{
   const el=document.createElement('button'),a=-PI/2+TAU*i/GROUPS.length;el.className='spell';el.setAttribute('aria-label',q.name);el.dataset.group=i;el.innerHTML=art(q.icon)
   el.style.setProperty('--hue',q.hue);el.style.setProperty('--x',(cos(a)*R).toFixed(1)+'px');el.style.setProperty('--y',(sin(a)*R).toFixed(1)+'px');box.appendChild(el);press(el,()=>this.unfold(i));return el})
  // What is in a group stands in an arc of its own, each with its name.
  this.items=GROUPS.flatMap((q,k)=>q.items.map(([i,sub],n)=>{
   const el=document.createElement('button'),form=sub==null?null:(i===MATTER?forms:ways)[sub],name=form?.name||armory[i];el.className='way';el.setAttribute('aria-label',name);el.dataset.spell=i;if(sub!=null)el.dataset.sub=sub
   el.innerHTML='<span></span><i>'+name+'</i>'+(sub?'':'<b>'+(KEYS[i]||(i+1)%10)+'</b>');el.style.setProperty('--hue',form?.hue||hues[i]);el.style.setProperty('--n',n-(q.items.length-1)/2);el.style.setProperty('--gap',(q.items.length>4?60:74)+'px');el.hidden=true;box.appendChild(el);press(el,()=>this.pick(i,sub));return {el,i,sub,k}}))
  this.label=document.createElement('span');this.label.id='spellName';box.appendChild(this.label)
  hub.addEventListener('pointerdown',e=>{
   e.preventDefault();if(this.open){this.show(false);return}
   hub.setPointerCapture(e.pointerId);this.finger=e.pointerId;this.slid=false;this.show(true)
  })
  hub.addEventListener('pointermove',e=>{
   if(e.pointerId!==this.finger||!this.open)return
   const b=hub.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,d=hypot(x,y)
   // Sliding on over an unfolded group chooses in it.
   if(this.group>=0){const q=this.items.find(q=>q.k===this.group&&(({left,top,width,height})=>hypot(e.clientX-left-width/2,e.clientY-top-height/2)<width*.6&&height)(q.el.getBoundingClientRect()));for(const o of this.items)o.el.classList.toggle('near',o===q);this.over=q||null;return}
   const N=GROUPS.length;let near=-1;if(d>R*.45&&d<R*1.75){this.slid=true;near=Math.round((Math.atan2(y,x)+PI/2)/TAU*N+N)%N}
   if(near!==this.near){this.near=near;this.groups.forEach((el,i)=>el.classList.toggle('near',i===near));this.label.textContent=near<0?'':GROUPS[near].name}
  })
  const lift=e=>{
   if(e.pointerId!==this.finger)return
   this.finger=null;const i=this.near;this.near=-1;this.groups.forEach(el=>el.classList.remove('near'));for(const o of this.items)o.el.classList.remove('near')
   if(e.type==='pointerup'&&this.over){const q=this.over;this.over=null;return this.pick(q.i,q.sub)}
   if(e.type==='pointerup'&&i>=0)this.unfold(i);else if(this.slid&&this.group<0)this.show(false)
  }
  hub.addEventListener('pointerup',lift);hub.addEventListener('pointercancel',lift)
  hub.addEventListener('click',e=>{if(e.detail===0)this.show(!this.open)})
  // Touching the world anywhere else puts the ring away.
  ui('stage').addEventListener('pointerdown',()=>this.show(false),{capture:true})
 }
 show(on){
  if(!on||!this.open)this.unfold(-1)
  if(this.open===on)return
  this.open=on;document.body.classList.toggle('choosing',on);this.hub.setAttribute('aria-expanded',on);if(on){this.name(this.g.w.p.tool);this.g.sound.fx('select')}
 }
 // Opens one group; the same again closes it.
 unfold(k){
  if(k===this.group&&k>=0)k=-1;const was=this.group;this.group=k;this.over=null;if(k>=0&&!this.open){this.open=true;document.body.classList.add('choosing');this.hub.setAttribute('aria-expanded',true)}
  document.body.classList.toggle('raising',k>=0);for(const q of this.items)q.el.hidden=q.k!==k;if(k>=0){this.label.textContent=GROUPS[k].name;this.g.sound.fx('select');this.g.hooks.vibrate(8);this.key=''}else if(was>=0)this.name(this.g.w.p.tool)
 }
 name(i){const s=this.g.w.s;this.label.textContent=armory[i]+(learned(s,i)?i>1&&![12,13,15,16,17].includes(i)?' · '+costOf(s,i)+' focus':'':' · not learned')}
 pick(i,sub){
  const g=this.g,s=g.w.s;if(g.mode!=='play'||g.panel)return
  const many=i===RAISE||i===MATTER,k=i===RAISE?'raise':'matter',list=i===RAISE?ways:forms
  // By the key: the same one again goes on to the next way.
  if(many&&sub==null&&g.w.p.tool===i)sub=((s[k]||0)+1)%list.length
  if(many&&learned(s,i)){if(sub!=null)s[k]=sub;const f=list[s[k]||0];g.w.equip(i);g.w.say(f.name+' · '+f.what,2.6)}else g.w.equip(i)
  this.key='';if(learned(s,i))this.show(false);g.hooks.vibrate(12);g.dirty=true
 }
 update(){
  const {w}=this.g,s=w.s,p=w.p,key=[p.tool,s.magic,s.chimed,s.frost,s.raise||0,s.matter||0,s.cheats?.spells,s.bowless,armsTier(s,'sword'),armsTier(s,'axe'),armsTier(s,'bow'),this.group].join('/')
  const full=Math.round(clamp(p.mana/100)*100);if(full!==this.full){this.full=full;this.hub.style.setProperty('--full',full+'%')}
  if(key!==this.key){this.key=key;const now=q=>q.i===p.tool&&(q.sub==null||q.sub===(q.i===RAISE?s.raise||0:s.matter||0)),mine=this.items.find(now)
   this.hub.innerHTML=art(iconOf(s,p.tool))||glyph(toolIcons[p.tool]);this.hub.style.setProperty('--hue',mine?.el.style.getPropertyValue('--hue')||hues[p.tool])
   this.items.forEach(q=>{const ic=iconOf(s,q.i,q.sub);if(q.icon!==ic){q.icon=ic;q.el.firstChild.innerHTML=art(ic)||glyph(ic)}q.el.classList.toggle('chosen',now(q));q.el.classList.toggle('locked',!learned(s,q.i))})
   this.groups.forEach((el,k)=>{el.classList.toggle('chosen',mine?.k===k);el.classList.toggle('locked',!this.items.some(q=>q.k===k&&learned(s,q.i)))});if(this.group<0)this.name(p.tool)}
  this.items.forEach(q=>{const dry=q.i>1&&p.mana<costOf(s,q.i);if(q.dry!==dry)q.el.classList.toggle('dry',q.dry=dry)})
 }
}
