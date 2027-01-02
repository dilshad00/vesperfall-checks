import {nearest,grabOrSet} from './ascend'
import {wearRole} from './wardrobe'
import {remember as keepLast,between} from './tween'
import {titleCamera} from './wayfarer'
import {glade} from './layout'
import {ui,v,at,add,PI,TAU,max,min,sin,cos,atan2,clamp,lerp,approach,round,dist} from './core'
import {Renderer} from './render'
import {green} from './greens'
import {World,fresh,slot,armory} from './world'
import {drawWorld,chapters,camera,prepareScene} from './view'
import {Controls} from './input'
import {Pages,toolIcons,trips} from './pages'
import {siteName,focusLabel} from './story'
import {glyph,icons} from './glyphs'
import {Sound,tread,scene} from './sound'
import {Wheel,iconOf} from './wheel'
import {art} from './painted'
import {heldSpell} from './magic'
import {nightAmount} from './days'
import {buildBody,waiting} from './body'
import {ABOVE,isAbove} from './above'
import {open,serve,hands} from './workshop'
import {freshPicture,pictureDone} from './spare'
import {arrowsLeft} from './bow'
import {purse} from './money'
import {report,pace,watch,asText,copyText,crashes} from './crashlog'
import {Choosing} from './choosing'
import {openMill} from './millhand'
import {Prepare} from './prepare'
import {moodOf,SAGAS} from './moods'
import {holdsOn} from './hurl'
import {Marks} from './marks'
import {Recorder} from './recorder'
const read=(key,d=null)=>{try{return JSON.parse(localStorage.getItem(key))??d}catch{return d}}
const write=(key,str)=>{try{localStorage.setItem(key,str);return true}catch{return false}}
const text=(key,value)=>{let e=ui(key);if(e.textContent!==value)e.textContent=value}
const button=(id,icon)=>{
 let e=ui(id)
 if(e.shown!==icon){e.shown=e.dataset.icon=icon;e.innerHTML=art(icon)||glyph(icon)}
}
const rate=1/60
// The text of this very script: the second thread starts from it.
const script=typeof document==='undefined'?null:document.currentScript?.textContent
const labelAngles=['N','NE','E','SE','S','SW','W','NW']
const settingsKey=slot+':preferences'
function fail(reason){
 report('crash',reason);const copy=ui('copyCrash');if(copy)copy.onclick=async()=>copy.textContent=await copyText(asText(crashes().slice(0,1)))?'Copied':'Copying was refused'
 ui('loading').hidden=true;ui('error').hidden=false;text('reason',reason?.message||reason)
 if(__TEST__)window.errorMessage=reason?.stack||String(reason)
 console.error(reason)
}
class Game{
 constructor(){
   this.mode='loading';this.panel=null;this.time=0;this.last=0;this.clock=0;this.saveAt=15
   this.count=0;this.elapsed=0;this.fps=0;this.dirty=true
   this.quality='balanced';this.input=null
   this.opts={quality:'balanced',style:'painted',shader:'natural',grass:'lush',leaves:'lush',screenControls:false,sensitivity:1,invert:false,vibration:true,music:true,limit:60,stats:false,marks:true,audio:true,...read(settingsKey,{})}
   this.saved=read(slot);this.hasSave=this.saved?.version===3
   this.sound=new Sound(this.opts.audio,this.opts.music);this.r=new Renderer(ui('stage'))
   this.demo=null;this.game=null;this.watchBack='home';this.speed=1;this.hold=false
   watch(this)
   this.ready=this.initialize()
 }
 async initialize(){
   await this.r.decoded;icons()
   this.input=new Controls(this);this.pages=new Pages(this);this.wheel=new Wheel(this);this.choosing=new Choosing(this);this.recorder=new Recorder(this)
   this.bind()
   this.hooks={
    interact:t=>t.type==='home'?this.open('store',{o:t.obj}):this.open('interact',t),
    choose:q=>this.choosing.show(q),
    saved:()=>this.save(),
    changed:()=>this.saveAt=min(this.saveAt,1),
    audio:(cue,p)=>this.sound.fx(cue==='step'?tread(this.w,this.r):cue,p),
    vibrate:ms=>{if(this.input.touch&&this.opts.vibration)navigator.vibrate?.(ms)},
    zone:()=>{this.saveAt=.5;this.refresh()}
   }
   this.title=new World();this.title.s.safe=true
   // The traveller first, everybody else on a second thread while the title is shown.
   for(const d of [0,1])buildBody('wayfarer',d)
   open(script,()=>{this.models=waiting().reverse()});openMill(typeof __MILL__==='undefined'?'':__MILL__)
   this.r.setup();this.setQuality()
   this.stage('home');this.refresh()
   this.marks=new Marks(document.body);this.render();this.prepare=__TEST__||location.hash==='#quick'?null:new Prepare(this)
   ui('loading').hidden=true
   this.testFreeze=false
   if(__TEST__){
     window.game=this
     window.inspectFrame=()=>[this.r.calls,this.r.tris,this.r.gl.getError()]
     window.tick=(seconds=0,input={})=>{
       const n=Math.round(seconds*60)
       for(let i=0;i<n;i++)if(!this.panel)this.advance(input)
       this.render()
       return this.debug()
     }
     this.testFreeze=location.hash==='#lab'
   }
   window.vesperBack=()=>this.back()
   requestAnimationFrame(t=>this.frame(t))
 }
 debug(){
   let w=this.w
   return {mode:this.mode,panel:this.panel,chapter:this.chapter,time:w.s.time,x:w.p.x,z:w.p.z,health:w.p.hp,zone:w.s.zone,focus:w.focus?.obj?.id,tool:w.p.tool,horse:w.p.mount,scale:this.r.scale,quality:this.r.quality,triangles:this.r.tris,calls:this.r.calls,err:this.r.gl.getError()}
 }
 bind(){
   for(let name of ['enter','fresh','forest','watch','camera','homeAudio','options','journal','menu','tool','leave','hold','speed','join','close']){
    ui(name).addEventListener('click',()=>this.action(name))
   }
   document.querySelectorAll('.full').forEach(el=>{
    el.hidden=!document.fullscreenEnabled||!!window.VesperApp
    el.onclick=()=>this.full()
   })
   for(let i=0;i<chapters.length;i++){
     const el=document.createElement('button');el.textContent=chapters[i].title;el.onclick=()=>this.scene(i)
     ui('scenes').appendChild(el)
   }
   ui('shade').addEventListener('pointerdown',e=>{if(e.target===ui('shade')){e.preventDefault();this.close()}})
   const resize=()=>{this.r.resize();this.input.reset();this.refresh()}
   window.addEventListener('resize',resize)
   document.addEventListener('fullscreenchange',resize)
   ui('stage').addEventListener('webglcontextrestored',()=>this.refresh())
   const blur=()=>{
    if(this.mode==='play'){this.save();if(!this.panel)this.open('menu')}
    this.input.reset();this.sound.quiet();this.last=0
   }
   window.addEventListener('blur',blur)
   window.addEventListener('pagehide',blur)
   document.addEventListener('visibilitychange',()=>{
    if(document.hidden)blur()
    else{this.last=0;this.refresh();this.sound.start()}
   })
   window.addEventListener('focus',()=>{this.last=0;this.refresh()})
 }
 refresh(){this.dirty=true;this.last=0;this.clock=0}
 // How grass and leaves are grown (greens.js). What was sown the other way is sown anew.
 greens(){const g=this.opts.grass!=='classic',l=this.opts.leaves!=='classic';if(green.grass!==g||green.leaves!==l){green.grass=g;green.leaves=l;green.rev++}}
 setQuality(){
   this.greens()
   let mode=this.opts.quality
   if(mode==='auto')mode=this.opts.quality='balanced'
   this.r.lazy=!!this.input?.detectedTouch
   const st=this.opts.style;this.r.ink=st==='pixel'||st==='retro';this.r.saga=st==='saga';this.r.sagaKind=SAGAS.findIndex(q=>q[0]===(this.opts.saga||'first'));this.r.mood=moodOf(this.opts.shader);this.r.retro=this.opts.style==='retro'
   this.r.configure(mode);this.refresh()
 }
 option(key,val){
   this.opts[key]=val
   if(key==='grass'||key==='leaves'){this.greens();this.refresh()}
   if(key==='quality'||key==='style'||key==='shader'||key==='saga')this.setQuality()
   if(key==='screenControls'){
     this.input.reset();this.input.unlock()
     this.input.setTouch(this.input.detectedTouch||val)
   }
   if(key==='audio'&&val!==this.sound.enabled)this.sound.toggle()
   if(key==='music')this.sound.tunes=val
   button('homeAudio',this.opts.audio?'sound':'mute')
   ui('perf').hidden=!this.opts.stats
   write(settingsKey,JSON.stringify(this.opts))
   this.refresh()
 }
 async full(){
   try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen({navigationUI:'hide'})
   }catch{}
 }
 open(tab,arg){
  if(!['gear','shop','interact'].includes(tab)||tab!==this.panel)this.stand=null
  this.panel=tab;ui('panel').dataset.page=ui('shade').dataset.page=document.body.dataset.panel=tab;this.standing=0
  if(tab==='interact'&&arg?.type==='npc'&&arg.obj.role!=='wolf')buildBody(arg.obj.role,2)
  this.input.unlock();this.input.reset()
  ui('shade').hidden=false
  this.pages.show(tab,arg)
  this.refresh()
 }
 close(lock=true){
  this.panel=null;this.stand=null;document.body.dataset.panel='';ui('shade').hidden=true
  this.input.reset()
  if(lock&&this.mode==='play')this.input.lock()
  this.refresh()
 }
 // Choosing what to paint: a frame before the world, and two buttons.
 pose(){
  this.close(false);const f=this.easel=document.createElement('div');f.id='easel';f.innerHTML='<div class="window"></div><div class="row"><button class="gold" id="paintIt">Paint this view</button><button id="noPaint">Cancel</button></div>';document.body.appendChild(f);document.body.dataset.easel='1'
  const end=()=>{f.remove();this.easel=null;delete document.body.dataset.easel;this.game.p.posing=false};this.endPose=end
  f.querySelector('#noPaint').onclick=()=>{end();this.open('book',{go:'paint'})}
  f.querySelector('#paintIt').onclick=()=>{this.wantPicture=c=>{end();this.pages.book.paint(c)};this.sound.fx('select');this.dirty=true}
 }
 back(){
  if(this.easel){this.endPose();return true}
  if(this.panel)this.close()
  else if(this.mode==='play')this.open('menu')
  else if(this.mode==='watch')this.action('leave')
  else return false
  return true
 }
 action(id){
   if(id==='close')return this.close()
   if(this.panel)return
   if(id==='homeAudio')return this.option('audio',!this.opts.audio)
   if(id==='options')return this.open('settings')
   if(id==='enter'){if(this.prepare&&!this.prepare.ready){this.eager=true;return}return this.play()}
   if(id==='fresh')return this.open('reset')
   if(id==='forest'){
     this.play();this.travel(glade.x,glade.z,glade.yaw,glade.pitch,false,'Mothlight Wood');return
   }
   if(id==='watch')return this.watch()
   if(this.mode==='watch'){
      if(id==='leave'){if(this.watchBack==='home')this.home();else this.play()}
      if(id==='hold'){this.hold=!this.hold;button('hold',this.hold?'play':'pause')}
      if(id==='speed'){this.speed=this.speed===1?2:this.speed===2?.5:1;text('speed',this.speed+'×')}
      if(id==='join'){this.play();this.travel(...trips.find(t=>t[0]==='Bellwick').slice(1),'Bellwick')}
      this.refresh();return
   }
   if(this.mode!=='play')return
   let w=this.w
   if(id==='style'){
    const all=['painted','pixel','retro','saga'],next=(all.indexOf(this.opts.style)+1)%4;this.option('style',all[next])
    return w.say(['Painted','Pixel art, clean','Pixel art, classic','Pixel saga'][next],1.1)
   }
   if(id==='camera'){
    const p=w.p
    if(w.s.zone)return w.say('Change views in the vale.')
    p.stroll=false;w.viewBack=null
    if(p.broom?.sky){p.broom.mode=p.broom.mode===2?0:2;return w.say(p.broom.mode?'First person':'Behind the hero',1)}
    if(p.broom){p.broomView=p.broom.mode=(p.broom.mode+1)%3;return w.say(['Close behind','Far behind','First person'][p.broom.mode],1)}
    p.view=p.view===2?1:p.view===1?ABOVE:p.view===ABOVE?0:1;w.cursor=null;w.aboveNow=null
    if(p.view===ABOVE){p.above=null;this.input.unlock()}else this.input.lock()
    w.say(p.view===ABOVE?'From above':p.view?(p.mount?'Behind the rider':'Behind the traveller'):'First person',1.1)
   }else if(id==='journal')this.open('book',{go:'journal'});else if(id==='menu')this.open(id)
   else if(id==='gear'||id==='tool')this.open('gear')
   else if(/^tool\d+$/.test(id))id==='tool11'?this.wheel.pick(11):w.equip(Number(id.slice(4)))
   else if(id==='dig')w.startDig()
   else if(id==='blink')w.dodge(this.input.state())
   else if(id==='grab')grabOrSet(w)
   else if(id==='beam'){}
   else if(id==='choices'){if(!w.choices())w.use()}
   else if(id==='hit'&&heldSpell(w)&&(!w.p.mount||w.p.tool===15))w.pressed=true
   else if(['hit','use','jump','ride','pack','broom'].includes(id))w[id]()
   this.dirty=true
 }
 stage(mode){
   this.mode=mode;document.body.dataset.phase=mode
   this.lastGesture=performance.now()
   ui('hud').classList.remove('scenic')
   this.w=mode==='play'?this.game:mode==='home'?this.title:this.demo
   this.night=this.w?nightAmount(this.w.s):0
   this.input.reset()
   if(mode!=='play')this.input.unlock()
   for(let [id,on] of [['home',mode==='home'],['hud',mode==='play'],['director',mode==='watch']])ui(id).hidden=!on
   if(mode==='home'){text('enterLabel',this.hasSave?'Continue':'Enter the Vale');ui('fresh').hidden=!this.hasSave}
   button('homeAudio',this.opts.audio?'sound':'mute')
   ui('perf').hidden=!this.opts.stats
   ui('injury').style.opacity='0';this.refresh()
 }
 save(){
   if(!this.game||this.unplayed)return
   this.hasSave=true;this.saveAt=15
   try{this.failedSave=!write(slot,this.game.snapshot())}catch{this.failedSave=true}
 }
 home(){
   if(this.mode==='play')this.save()
   this.close(false);this.demo=null;this.stage('home')
 }
 get previous(){const s=read(slot+':previous');return s?.version===3?s:null}
 // Swap the current journey with the one that was set aside.
 restore(){
   const old=this.previous
   if(!old)return
   if(this.game)this.save()
   const now=read(slot)
   if(now)write(slot+':previous',JSON.stringify(now))
   write(slot,JSON.stringify(old));this.game=null;this.saved=old;this.hasSave=true;this.play()
 }
 // The journey itself: a saved one or a new one. On the start screen this is done ahead (prepare.js).
 wake(reset=false){
   if(this.game&&!reset)return
   this.unplayed=true
   if(reset||!this.game){
     const state=reset||!this.hasSave?null:this.saved
     try{this.game=new World(state,this.hooks)}
     catch(err){if(!state)throw err;report('fault',err,{doing:'opening a saved journey'});this.game=new World(null,this.hooks);this.game.say('Could not open the previous journey. A new Vale is ready.')}
     if(!state)this.game.say(this.input.touch?'Left stick to ride · Drag to look':'Follow the road north to Bellwick',5)
     // A new journey begins without a bow: make one, or buy one.
     if(!state){this.game.s.bowless=true;this.game.s.arrows=0}
     this.saved=null
   }
 }
 play(reset=false){
   if(reset){
     // Keep the journey being replaced, so a new game never destroys it.
     if(this.game)this.save()
     const now=read(slot);if(now?.version===3)write(slot+':previous',JSON.stringify(now))
   }
   if(reset||!this.game)this.wake(reset)
   this.unplayed=false;this.r.hoard=true;setTimeout(()=>{this.r.hoard=false},60000)
   this.autoAfter=0;this.demo=null;this.stage('play');this.close()
   this.sound.start();this.save()
   if(!hands&&!this.models)for(const d of [0,1])buildBody('wayfarer',d)
   if(this.game.p.view)buildBody(wearRole(this.game.s),2)
 }
 travel(x,z,yaw,pitch,mounted,label){
   let w=this.game
   if(w.timber.held)w.timber.release(false)
   if(w.s.zone!==0)w.changeZone(0)
   const forest=label==='Mothlight Wood'
   this.lastGesture=performance.now()
   const top=w.p.view===ABOVE;w.p.mount=mounted;w.p.view=top?ABOVE:forest?2:0;w.p.stroll=forest&&!top;w.aboveNow=null;w.p.walkYaw=yaw;w.p.walkWeight=forest?1:0;w.p.stride=0
   w.warp(x,z,yaw,pitch);w.focus=w.target()
   w.s.travelled=true;w.say(forest?(this.input.touch?'Tap for controls · Drag to explore':'WASD to explore · C changes view'):label,forest?4.4:1.5);this.save()
   if(this.panel)this.close()
   this.refresh()
 }
 watch(){
   this.watchBack=this.mode
   if(this.mode==='play')this.save()
   this.close(false);this.demo=null;this.scene(0);this.stage('watch')
   this.speed=1;text('speed','1×')
 }
 scene(index){
   this.chapter=(index+chapters.length)%chapters.length
   let start=chapters[this.chapter].start
   this.orbit=this.lift=0;this.zoom=1;this.hold=false
   button('hold','pause')
   if(!this.demo||this.demo.accident||this.demo.s.time>start+.009){
     this.demo=new World()
     this.demo.s.safe=true;this.demo.p.mount=false;this.demo.warp(.7,11.8)
   }
   this.demo.hook={}
   this.w=this.demo;prepareScene(this.w,this.chapter)
   while(this.w.s.time+.008<start)this.w.step(rate,{},true)
   this.w.hook=chapters[this.chapter].pace?{}:{audio:this.hooks.audio}
   Array.from(ui('scenes').children).forEach((el,i)=>el.classList.toggle('active',i===this.chapter))
   this.refresh()
 }
 // One more piece of what is made ahead, and how far it has come.
 ahead(){
   const q=this.prepare,home=this.mode==='home';if(this.mode==='watch'||home&&this.panel)return
   if(q.step(home?this.eager?120:30:.5)&&home)this.night=this.w?nightAmount(this.w.s):0
   const el=ui('ahead');if(home&&!q.done){el.hidden=false;el.firstElementChild.firstElementChild.style.width=Math.round(q.share*100)+'%';text('aheadWord',(this.eager?'One moment · ':'')+q.word+' · '+Math.round(q.share*100)+' %')}else el.hidden=true
   if(this.eager&&q.ready){this.eager=false;if(home)this.play()}
 }
 advance(input){this.w.forgiving=!__TEST__;
   let w=this.w
   if(this.mode==='play'&&w.halt>0){
     // A solid hit holds the picture for a few frames.
     w.halt-=rate;return
   }
   if(this.mode==='play'){
     if(this.input.attack!==null&&!heldSpell(w)&&w.p.tool!==20&&!holdsOn(w)&&!w.p.deed&&!w.p.swing&&!(w.p.load>0)&&w.s.time>(this.autoAfter||0)){
       w.hit();this.autoAfter=w.s.time+.258
     }
     keepLast(w,(w.number+1)%2===0);w.step(rate,input)
     this.night=approach(this.night,nightAmount(w.s),1.6,rate)
     if((this.saveAt-=rate)<=0)this.save()
   }else if(this.mode==='watch'&&!this.hold){
     let n=chapters[this.chapter].pace||1
     for(let j=0;j<n;j++)w.step(rate,{},true)
     if(w.s.time>=chapters[this.chapter].end)this.scene(this.chapter+1)
   }else if(this.mode==='home')this.time+=rate
   // Prepare one character model at a time while there is nothing to interrupt.
   if(this.models?.length&&this.mode==='home'&&(this.rested=(this.rested||0)+1)%20===0)buildBody(...this.models.pop())
 }
 hud(){
    let w=this.w,s=w.s,p=w.p,held=!!w.timber.held||!!w.hold
    let direction=Math.round((PI-p.yaw)*4/PI)
    text('direction',labelAngles[(direction%8+8)%8]);text('place',siteName(w))
    // The mark from the map: which way, and how far.
    {const f=w.s.flag,q=ui('mark'),d=f&&!w.s.zone?Math.hypot(f.x-p.x,f.z-p.z):0;q.hidden=!(d>0);if(d>0){if(d<5){w.s.flag=null;w.say('This is the place I marked.',2.6)}else{q.firstChild.style.transform='rotate('+Math.round((p.yaw-Math.atan2(f.x-p.x,f.z-p.z))*180/Math.PI)+'deg)';q.lastChild.textContent=Math.round(d)+' m'}}}
    this.choosing.tick();let [label,verb]=p.stroll?['','Use']:focusLabel(w)
    text('focus',label?label+(this.input.touch?'':'\nE  ·  '+verb):'')
    text('useLabel',verb)
    const scenic=p.stroll&&p.view===2&&!this.panel&&(w.until||0)<=s.time&&performance.now()-this.lastGesture>5150&&this.input.stick===null&&this.input.drag===null
    ui('hud').classList.toggle('scenic',!!scenic)
    ui('aim').hidden=p.view===2||isAbove(w)||!!p.broom&&(p.tool<2||p.tool===12)
    // The power in hand brings its own buttons.
    {const on=p.tool===20&&!p.mount&&!p.seated,near=on?nearest(w):null,arms=!!p.broom?.carry;document.body.classList.toggle('ascendant',on);if(on){ui('grab').hidden=!near;text('grabLabel',arms?'Set down':'Carry');ui('grab').classList.toggle('ready',arms);ui('beam').classList.toggle('ready',!!w.beam||p.deed?.act==='skycharge');ui('beam').disabled=arms;text('beamLabel',p.mana<8?'No focus':'Beam')}}
    ui('broom').classList.toggle('ready',!!p.broom);button('jump',p.broom?'up':'jump');button('guard',p.broom?'down':w.timber.held||w.layout?'turn':'guard')
    ui('camera').hidden=!!s.zone
    ui('aim').classList.toggle('ready',!!label);ui('aim').classList.toggle('roping',!!w.ropeMark);ui('use').classList.toggle('ready',!!label)
    ui('injury').style.opacity=String(clamp((p.flash-s.time)*2))
    text('purse',purse(s)+'');
    ui('manaBar').hidden=!s.magic&&!s.cheats?.spells
    for(let id of ['hp','mana','stamina'])ui(id).style.transform='scaleX('+clamp(p[id]/100)+')'
    this.wheel.update()
    let tool=held?'pack':iconOf(s,p.tool)
    button('tool',tool);button('hit',held?'arrow':tool)
    let durability=p.tool===0?p.edge:p.tool===1?p.axe:Math.floor(p.mana)
    text('item',held?'Carrying':armory[p.tool]+(p.tool===12||p.tool===15?'':' · '+(p.tool===13?arrowsLeft(s)+' arrows':durability)))
    text('note',w.until>s.time?w.message:'')
 }
 render(){
   if(this.r.lost)return
   this.dirty=false
   const w=this.w,r=this.r
   let view
   // How far the clock has run on since the last step of the world.
   w.lead=this.clock/rate
   if(this.mode==='watch'){
     let ch=chapters[this.chapter],a=w.folk.find(a=>a.id===ch.id)
     view=camera(w,this.chapter,r.cam.aspect,this.orbit,this.lift,this.zoom)
     text('subject',ch.pace?'Lodge · '+w.s.lodge+' / 10 · '+ch.pace*this.speed+'×':this.chapter===7?'Edric · '+Math.ceil(a.hp)+' health':this.chapter===8&&w.s.innMeal==='set'?'Bram · Eating stew':a.name+' · '+(w.s.time<.034?'Felling a pine':a.task))
     ui('elapsed').style.transform='scaleX('+clamp((w.s.time-ch.start)/(ch.end-ch.start))+')'
   }else if(this.mode==='home'){
     w.s.time=this.time
     view=titleCamera(w,r.cam.aspect,this.time)
   }else{
     this.hud()
     // Behind the bag, a shop or a conversation: a close look at who it is about.
     if(this.panel&&this.stand)try{view=this.stand.view(r.cam.aspect,this.standing||0)}catch(e){if(__TEST__)throw e;this.stand=null}
   }
   if(this.easel)w.p.posing=true;const settle=this.mode==='play'&&!w.halt?between(w,w.lead):null
   // The eye of the painter: the view inside the frame is drawn once more, large and rich.
   try{drawWorld(w,r,view,this.night);if(this.wantPicture){const f=this.wantPicture,q=r.canvas,W=q.width,H=q.height;this.wantPicture=null;const s=r.sitting(1440,900,Math.min(W/16,H/10)*9.4/H,()=>drawWorld(w,r,view,this.night));drawWorld(w,r,view,this.night);f(s)}this.marks?.update(w,r,this.mode==='play'&&!this.panel&&!w.p.posing&&this.opts.marks!==false);this.recorder?.frame()}finally{settle?.()}
   if(!this.panel&&this.mode!=='home')this.sound.update(isAbove(w)?{position:w.p.eye,matrixWorld:r.cam.matrixWorld}:r.cam,w.s.zone,this.night,r.air.rain*(r.enclosed?.35:1),w.p.broom?clamp(w.p.broom.speed/25):0,{...scene(w,r),ray:w.beam?.a?{a:w.beam.a,b:w.beam.b,hit:w.beam.end}:null})
 }
 adaptive(dt){
   this.elapsed+=dt;this.count++
   if(this.elapsed<1.45)return
   this.fps=this.count/this.elapsed;this.elapsed=this.count=0;if(this.mode==='play'&&!this.panel)pace(this.fps,siteName(this.w),{steps:this.stepMs,draw:this.drawMs,chip:this.r.chip})
   let r=this.r
   // The picture keeps the quality the player chose. Nothing here may change it.
   if(this.w)this.w.heavy=this.fps<24
   // How long the picture has been too slow while the script, not the graphics chip, holds it up (population.js).
   if(this.w&&this.mode==='play'&&!this.panel){const cap=this.opts.limit===30?30:60,late=this.fps<cap*.8&&(this.stepMs||0)+(this.drawMs||0)>560/cap;this.w.strain=late?min(60,(this.w.strain||0)+1.45):max(0,(this.w.strain||0)-2.9)}
   if(this.opts.stats)text('perf',round(this.fps)+' fps · '+r.canvas.width+'×'+r.canvas.height+' · '+r.calls+' draws · game '+(this.stepMs||0).toFixed(1)+' · drawing '+(this.drawMs||0).toFixed(1)+' · chip '+(r.chip==null?'?':r.chip.toFixed(1))+' ms')
 }
 frame(now){
   try{
    let diff=this.last?max(0,(now-this.last)/1000):0
    let paused=this.panel||this.hold&&this.mode==='watch'||this.testFreeze
    const live=this.panel&&this.stand&&this.mode==='play'&&!this.testFreeze&&now-(this.livedAt||0)>31
    if(live){this.standing=(this.standing||0)+min(.1,(now-(this.livedAt||now))/1000);this.livedAt=now;this.dirty=true}
    if(!document.hidden&&!this.r.lost&&((!paused&&(this.mode!=='home'||diff>.065||!this.last||this.prepare&&!this.prepare.ready))||this.dirty)){
      const frameLimit=this.opts.limit===30?30:60
      if(this.mode!=='home'&&!this.dirty&&diff>0&&diff<1/frameLimit-.0011){
        requestAnimationFrame(t=>this.frame(t))
        return
      }
      this.last=now
      if(!paused){
        this.clock+=min(.134,diff)*(this.mode==='watch'?this.speed:this.mode==='play'?this.w.s.cheats?.pace??1:1)
        let input=this.input.state()
        const t=performance.now();let n=0
        // A late picture is never paid for by an even later one: when the steps take too long, time
        // runs a little slower for a moment instead of the picture standing still.
        while(this.clock+1e-5>=rate){this.clock-=rate;this.advance(input);if(++n>1&&this.mode==='play'&&performance.now()-t>17){this.clock=min(this.clock,rate*.9);break}}
        this.stepMs=(this.stepMs||0)*.95+(performance.now()-t)*.05
        if(this.mode==='play'){freshPicture(this.w.p.x,this.w.p.z);this.w.spare=2.5;this.r.ahead=diff<.03;this.r.watched=this.opts.stats;if(!this.opts.stats)this.r.chip=null}
        if(diff>0&&diff<10)this.adaptive(diff)
      }
      const t=performance.now();if(this.prepare&&!this.prepare.done)this.ahead();try{this.render()}finally{pictureDone()}this.drawMs=(this.drawMs||0)*.95+(performance.now()-t)*.05
    }else if(paused){this.last=now;if(this.recorder?.on)this.recorder.frame()}
    requestAnimationFrame(t=>this.frame(t))
    this.faults=0
   }catch(error){
    // One bad moment is skipped. Only when nothing works any more does the game give up.
    if(__TEST__||(this.faults=(this.faults||0)+1)>40)return fail(error)
    if(this.faults===1)console.error(error)
    report('fault',error)
    this.clock=0;requestAnimationFrame(t=>this.frame(t))
   }
 }
}
if(typeof document==='undefined')serve()
else try{new Game().ready.catch(fail)}catch(err){fail(err)}
