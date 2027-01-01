import {ui,clamp,hypot,max} from './core'
import {TAP} from './combat'
import {hostile} from './citizens'
import {learned,armory} from './equipment'
import {isAbove,turnView,zoomView,rayAt,aimFor} from './above'
const keymap={KeyP:'style',KeyC:'camera',KeyQ:'gear',KeyE:'use',KeyO:'choices',KeyK:'tool16',KeyN:'tool17',KeyU:'tool18',KeyZ:'tool19',KeyM:'tool20',KeyR:'ride',KeyB:'broom',KeyJ:'journal',Space:'jump',KeyG:'pack',KeyF:'dig',KeyT:'tool13',KeyL:'tool15',KeyY:'tool14',Digit9:'tool8',Digit0:'tool9',Minus:'tool10',Equal:'tool11',Digit1:'tool0',Digit2:'tool1',Digit3:'tool2',Digit4:'tool3',Digit5:'tool4',Digit6:'tool14',Digit7:'tool6',Digit8:'tool7',Tab:'menu',KeyV:'watch'}
const typing=e=>e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement
export class Controls{
 constructor(g){
  this.g=g;this.revealing=false;this.keys={};this.analog={x:0,z:0};this.drag=null;this.attack=null;this.stick=null
  let stage=ui('stage'),stick=ui('stick')
  this.detectedTouch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0||location.hash==='#touch'
  this.setTouch(this.detectedTouch||g.opts.screenControls)
  document.addEventListener('contextmenu',e=>e.preventDefault())
  document.addEventListener('keydown',e=>{
    g.lastGesture=performance.now()
   let code=e.code
    if(typing(e)&&code!=='Escape')return
    if(code==='Escape'){
      if(!e.repeat&&!document.pointerLockElement)g.back()
      return
    }
    if(g.panel||g.mode==='home')return
    if(g.mode==='watch'){
     if(['Space','ArrowRight','ArrowLeft'].includes(code)){
       e.preventDefault();if(e.repeat)return
       if(code==='Space')g.action('hold')
       else g.scene(g.chapter+(code==='ArrowRight'?1:-1))
     }
     return
    }
    if(code in keymap||code.startsWith('Arrow')){
     e.preventDefault()
     if(!e.repeat&&keymap[code])g.action(keymap[code])
    }
    if(code==='KeyX'&&!e.repeat)this.raise('key')
    this.keys[code]=true
  })
  document.addEventListener('keyup',e=>{delete this.keys[e.code];if(e.code==='KeyX')this.lower('key')})
  document.addEventListener('mouseup',e=>{if(e.button===2)this.lower('mouse')})
  document.addEventListener('pointerlockchange',()=>{
   if(document.pointerLockElement===stage)this.locked=true
   else{
    const pause=this.locked&&g.mode==='play'&&!g.panel
    this.locked=false;this.reset()
    if(pause)g.open('menu')
   }
  })
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement===stage)this.look(e.movementX,e.movementY,false)})
  document.addEventListener('pointerdown',e=>{
   g.lastGesture=performance.now()
   this.revealing=g.mode==='play'&&ui('hud').classList.contains('scenic')
   if(this.revealing)ui('hud').classList.remove('scenic')
   if(e.pointerType==='touch'&&!this.touch)this.setTouch(true)
   g.sound.start()
  },{capture:true})
  stage.addEventListener('pointerdown',e=>{
    if(g.panel||g.mode==='home')return
    this.tap=false;e.preventDefault()
    if(this.above(e))return
    if(this.revealing&&e.pointerType==='mouse'&&!this.touch)return
    if(g.mode==='play'&&e.pointerType==='mouse'){
      if(document.pointerLockElement===stage){
        if(e.button===2){
          const o=g.w.focus,talk=o&&!(o.type==='npc'&&hostile(g.w,o.obj)||o.type==='tree')||g.w.timber.held||g.w.hold
          if(talk)g.action('use');else this.raise('mouse')
        }
        else if(e.button===0){this.attack=e.pointerId;g.action('hit')}
        return
      }
      if(e.button===2)return g.action('use')
      if(!this.touch&&!this.noLock&&this.lock())return
    }
    if(this.drag===null){
     this.drag=e.pointerId;this.wakingDrag=this.revealing;this.moved=0;this.dx=e.clientX;this.dy=e.clientY
     stage.setPointerCapture(e.pointerId)
    }
  })
  stage.addEventListener('wheel',e=>{
   if(g.mode==='watch')g.zoom=clamp(g.zoom+e.deltaY*.001,.74,1.41)
   else if(g.mode==='play'&&!g.panel){
    if(isAbove(g.w)&&!g.w.hold)return zoomView(g.w.p,1+Math.sign(e.deltaY)*.1)
    if(g.w.hold){g.w.hold.dist=clamp(g.w.hold.dist-Math.sign(e.deltaY)*.18,.9,g.w.hold.mode==='mind'?5:1.7);return}
    let i=g.w.p.tool;do i=(i+armory.length+(e.deltaY>0?1:-1))%armory.length;while(!learned(g.w.s,i));g.action('tool'+i)
   }
  })
  stick.addEventListener('pointerdown',e=>{
    if(this.stick!==null)return
    e.preventDefault();stick.setPointerCapture(e.pointerId)
    this.stick=e.pointerId;this.bounds=stick.getBoundingClientRect()
    this.steer(e)
  })
  // Let the original tap end before displaying a dialog. Android dispatches
  // its synthetic click to the element now under the finger.
  // A tap does it, or opens the choices where there are several. Held down, it always shows them.
  {const use=ui('use');let timer=0,held=false;const stop=()=>clearTimeout(timer);use.addEventListener('pointerdown',()=>{held=false;stop();timer=setTimeout(()=>{held=true;g.action('choices')},380)});for(const k of ['pointerup','pointercancel','pointerleave'])use.addEventListener(k,stop);use.addEventListener('contextmenu',e=>e.preventDefault())
   use.addEventListener('click',()=>{if(held){held=false;return}g.action('use')})}
  stage.addEventListener('click',()=>{
   if(this.tap&&g.mode==='play'&&!g.panel&&(g.w.focus||g.w.timber.held||g.w.hold||isAbove(g.w))){if(isAbove(g.w)){this.point(this.dx,this.dy);aimFor(g.w,false);g.w.cursor=null;if(!g.w.target()&&!g.w.hold&&!g.w.timber.held){this.tap=false;return}}g.action('use')}
   this.tap=false
  })
  // Chrome can swallow the click of the first tap after a quick look drag. If
  // a finger lifts over a button and no click follows, send that click once.
  for(const id of ['tool','journal','menu','camera','use']){
   const el=ui(id);let timer=0,sent=-1e9
   el.addEventListener('pointerup',e=>{
    if(e.pointerType!=='touch')return
    const b=el.getBoundingClientRect()
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)return
    clearTimeout(timer)
    timer=setTimeout(()=>{timer=0;sent=performance.now();el.click()},90)
   })
   el.addEventListener('click',e=>{
    if(!e.isTrusted)return
    clearTimeout(timer);timer=0
    if(performance.now()-sent<450){e.stopImmediatePropagation();e.preventDefault()}
   },{capture:true})
  }
  const shield=ui('guard')
  shield.addEventListener('pointerdown',e=>{e.preventDefault();shield.setPointerCapture(e.pointerId);this.raise('touch')})
  for(const type of ['pointerup','pointercancel','lostpointercapture'])shield.addEventListener(type,()=>this.lower('touch'))
  // The buttons of Ascendant: the beam lasts as long as the finger stays on it.
  {const el=ui('beam');el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);this.ray=e.pointerId;g.action('beam')});for(const id of ['blink','grab'])ui(id).addEventListener('pointerdown',e=>{e.preventDefault();g.action(id)})}
  for(let id of ['hit','ride','jump','broom']){
   let el=ui(id)
   el.addEventListener('pointerdown',e=>{
    e.preventDefault();el.setPointerCapture(e.pointerId)
    if(id==='hit')this.attack=e.pointerId
    if(id==='jump')this.up=e.pointerId
    g.action(id)
   })
   el.addEventListener('click',e=>{if(e.detail===0)g.action(id)})
  }
  window.addEventListener('pointermove',e=>{
    if(e.pointerId===this.pinch?.id||this.pinch&&e.pointerId===this.drag){this.squeeze(e);return}
    if(e.pointerType==='mouse'&&!this.touch&&g.mode==='play'&&!g.panel&&isAbove(g.w))this.point(e.clientX,e.clientY)
    if(e.pointerId===this.stick){this.steer(e);return}
    if(e.pointerId!==this.drag)return
    let x=e.clientX-this.dx,y=e.clientY-this.dy
    this.dx=e.clientX;this.dy=e.clientY;this.moved+=Math.abs(x)+Math.abs(y)
    this.look(x,y,this.touch||e.pointerType!=='mouse')
  })
  const release=e=>{
    if(this.pinch&&(e.pointerId===this.pinch.id||e.pointerId===this.drag)){this.pinch=null;this.drag=null;this.moved=99;return}
    if(e.pointerId===this.stick)this.rest()
    if(e.pointerId===this.attack)this.attack=null
    if(e.pointerId===this.up)this.up=null
    if(e.pointerId===this.ray)this.ray=null
    if(e.pointerId===this.drag){
      this.drag=null
      if(!this.wakingDrag&&this.moved<5&&e.type==='pointerup'&&g.mode==='play'&&!g.panel){
       if(e.pointerType==='mouse'&&!this.touch)g.action('hit')
       else this.tap=true
      }
    }
  }
  for(let type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,release)
 }
 // From above the mouse stays free: it points at what is meant. Left strikes,
 // right uses or blocks, the middle button turns the view. Two fingers zoom.
 above(e){
  const g=this.g;if(g.mode!=='play'||!isAbove(g.w))return false
  if(e.pointerType==='mouse'&&!this.touch){
   this.point(e.clientX,e.clientY)
   if(e.button===1){if(this.drag===null){this.drag=e.pointerId;this.moved=99;this.dx=e.clientX;this.dy=e.clientY}}
   else if(e.button===2){aimFor(g.w,false);const t=g.w.target(),talk=t&&!(t.type==='npc'&&hostile(g.w,t.obj)||t.type==='tree')||g.w.timber.held||g.w.hold;if(talk)g.action('use');else this.raise('mouse')}
   else{this.attack=e.pointerId;g.action('hit')}
   return true
  }
  if(this.drag!==null&&e.pointerId!==this.drag){this.pinch={id:e.pointerId,x:e.clientX,y:e.clientY,X:this.dx,Y:this.dy};this.moved=99;return true}
  return false
 }
 point(x,y){const c=ui('stage').getBoundingClientRect();this.g.w.cursor=rayAt(this.g.r.cam,(x-c.left)/c.width*2-1,1-(y-c.top)/c.height*2)}
 squeeze(e){
  const q=this.pinch,was=hypot(q.x-q.X,q.y-q.Y);if(e.pointerId===q.id){q.x=e.clientX;q.y=e.clientY}else{q.X=e.clientX;q.Y=e.clientY}
  const now=hypot(q.x-q.X,q.y-q.Y);if(was>20&&now>20)zoomView(this.g.w.p,was/now)
 }
 setTouch(on){this.touch=on;document.body.classList.toggle('touch',on)}
 lock(){
  let el=ui('stage')
  if(this.touch||!el.requestPointerLock||this.noLock||this.g.mode==='play'&&this.g.w&&isAbove(this.g.w))return false
  try{
   const p=el.requestPointerLock()
   p?.catch(()=>{this.noLock=true})
   return true
  }catch(e){this.noLock=true;return false}
 }
 unlock(){this.locked=false;if(document.pointerLockElement)document.exitPointerLock()}
 // Hold to block. A quick tap steps out of the way instead.
 raise(source){this.guard=source;this.guardAt=performance.now()}
 lower(source){
  if(this.guard!==source)return
  this.guard=null
  const g=this.g
  if(performance.now()-this.guardAt<TAP*1000&&g.mode==='play'&&!g.panel)g.w.dodge(this.state())
 }
 rest(){this.stick=null;this.analog.x=this.analog.z=0;ui('knob').style.transform=''}
 reset(){this.tap=false;this.pinch=null;this.guard=null;this.drag=this.attack=this.up=null;this.keys={};this.rest()}
 steer(e){
   let b=this.bounds,dx=e.clientX-(b.left+b.width/2),dz=b.top+b.height/2-e.clientY,l=hypot(dx,dz),radius=b.width*.348
   let d=clamp(l/radius),u=max(.0001,l)
   ui('knob').style.transform='translate('+dx/u*d*radius+'px,'+-dz/u*d*radius+'px)'
   let k=clamp((d-.098)*1.15)/u
   this.analog.x=dx*k;this.analog.z=dz*k
 }
 look(x,y,touch){
   let g=this.g
   if(g.panel)return
   if(g.mode==='watch'){g.orbit-=x*.006;g.lift=clamp(g.lift+y*.006,-.86,2.75);return}
   if(g.mode!=='play')return
   let sens=g.opts.sensitivity*(touch?2.6/Math.min(540,innerWidth,innerHeight):.0023)
   let p=g.w.p
   if(isAbove(g.w)){turnView(p,x*sens*1.1,y*sens*.7*(g.opts.invert?-1:1));return}
   if(p.view===2){p.stroll=false;p.view=1}
   p.yaw-=x*sens;p.pitch=clamp(p.pitch+y*sens*(g.opts.invert?-1:1),-1.04,1.13)
   g.w.updateLook()
 }
 state(){
  let k=this.keys,dir=(a,b)=>(k[a]?1:0)-(k[b]?1:0)
  let f=this.analog
  return {cast:this.attack!==null,beam:this.ray!=null||!!k.KeyH,up:!!k.Space||this.up!=null,guard:!!this.guard,x:f.x+dir('KeyD','KeyA'),z:f.z+dir('KeyW','KeyS'),lookX:dir('ArrowRight','ArrowLeft'),lookY:dir('ArrowDown','ArrowUp'),run:k.ShiftLeft||k.ShiftRight||hypot(f.x,f.z)>.935}
 }
}
