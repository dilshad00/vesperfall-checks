import {Book} from './book'
import {showBag,showShop,showStore,layTalk} from './hold'
import {crashes,connected,asText,copyText,clear,BUILD} from './crashlog'
import {skyJournal} from './skywatch'
import {goal} from './lessons'
import {v,ui,clamp,PI,min,max,cos,sin} from './core'
import {glyph} from './glyphs'
import {armory} from './world'
import {objective,encounter,siteName} from './story'
import {debtGoal,huntGoal,raisedNow} from './reckoning'
import {clockText,dayPart,forecast} from './days'
import {cheat,set as setCheat,switches,skies,hours,flows,paces,skyText,skyNow,hourNow,deeds} from './cheats'
import {lodgeSteps,pass,village,glade,half} from './layout'
import {filmPage,canRecord} from './recorder'
import {MOODS,SAY as MOOD_SAY,SAGAS,SAGA_SAY} from './moods'
export const trips=[
 ['Amber Pass',...pass,PI,.036,true],['Autumn trail',0,43,PI,.016,true],['Bellwick',...village,PI,.051,false],['The lodge',-2.11,8.68,-2.46,.143,false],
 ['Ash & Stag',1.49,6.19,1.45,.126,false],['Infirmary',-1.56,-4.68,-1.69,.134,false],['College',1.16,-11.35,1.71,.083,false],
 ['Harrow Farm',56,-1.5,.1,.05,false],['Mirrormere',82.6,-49.5,-2.9,.06,false],['Watch Hill',98,55.5,PI,-.02,false],['Hunter’s cabin',-50,1.5,PI,.02,false],['Iva’s house',16.6,-1.4,PI/2,.02,false],['Sera’s house',-18.4,12,-PI/2,-.02,false],['Bram’s cabin',-33.4,-7,-PI/2,.02,false],['Corvin’s house',5.6,32,PI/2,-.02,false],
 ['Observatory',3.59,-5.42,1.52,.053,false],['Crypt stairs',-3.71,-13.85,-1.56,.038,false],['Frosthold',-116.2,-119.6,-2.18,.0,false],['High Court',0,-65.44,PI,.062,false],['Saltmere',126.5,4.2,half,.05,false],['Gull Light',151,-41,-2.75+PI,-.06,false],['Newhollow',-52.3,6.5,.02,.03,false],['Glass School',21.5,53.4,1.24,.0,false],['Mothlight Wood',glade.x,glade.z,glade.yaw,glade.pitch,false]
]
export const toolIcons=['sword','axe','ember','mend','gale','bloom','grasp','storm','frost','blast','curse','raise','dig','bow','matter','lasso','pickaxe','hoe','sunfall','palehand','ascend']
function tag(type,parent,c='',s=''){
 let el=document.createElement(type);if(c)el.className=c;el.textContent=s;parent.appendChild(el);return el
}
function map(p){
 const out=document.createElementNS('http://www.w3.org/2000/svg','svg')
 out.setAttribute('viewBox','0 0 560 202')
 out.style.cssText='width:100%;height:auto;stroke-width:1;pointer-events:none;background:#293535;border-radius:2px'
 let x=p.z<-58&&p.x<-14?clamp(183+(p.x+14)*.62,60,183):p.x>28?clamp(370+(p.x-28)*.98,370,552):clamp(188+p.x*6.48,10,370);const far=p.z<-58&&p.x<-14;let y=clamp(far?30:p.z>20?155+(p.z-20)*.436:126+p.z*1.52,10,191),a=(PI-p.yaw)*180/PI
 out.innerHTML='<g stroke="none"><path fill="#1b282a" d="M0 5 35 45 89 28 124 46 101 69 142 97 97 110 123 160 90 177 120 202H0z M380 0H255L230 43 296 61 254 120 292 158 228 202H380z"/><path fill="none" stroke="#61909b" stroke-width="9" d="M0 86Q60 68 130 89T274 86T390 96"/><path fill="none" stroke="#ceb991" stroke-width="3" d="M187 20Q179 42 187 55V147Q206 175 187 202M183 36Q140 44 112 24"/><g fill="#f3d399"><path d="M179 29V16l4 4 4-7 5 7 4-4v13zM30 26l8-13 8 13z"/><rect x="167" y="114" width="9" height="11"/><rect x="209" y="106" width="8" height="9"/><rect x="222" y="129" width="12" height="13"/><rect x="145" y="130" width="12" height="12"/><circle cx="187" cy="184" r="3"/><path d="M226 190v-12l3-7 3 7v3h5v-6l3-7 3 7v15z"/><path d="M36 146v-9l7-6 7 6v9zM54 146v-7l6-5 6 5v7z"/></g><g fill="#f5e3bf" font-size="13" font-family="Georgia,serif"><text x="207" y="24">High Court</text><text x="50" y="22">Frosthold</text><text x="22" y="164">Newhollow</text><text x="246" y="186">Glass School</text><text x="23" y="75">Crossing</text><text x="224" y="114">College</text><text x="91" y="120">Infirmary</text><text x="245" y="140">Ash &amp; Stag</text><text x="91" y="142">Lodge</text><text x="208" y="186">Pass</text></g><path fill="#35606c" d="M500 0Q520 40 506 78 494 104 512 132 526 168 512 202H560V0z"/><path fill="none" stroke="#ceb991" stroke-width="3" d="M187 118Q230 104 290 116T400 112 466 126H498"/><path fill="none" stroke="#61909b" stroke-width="7" d="M388 96Q440 88 506 92"/><g fill="#f3d399"><rect x="470" y="115" width="9" height="8"/><rect x="483" y="130" width="9" height="8"/><path d="M497 60h7l-1-19h-5z"/></g><g fill="#f5e3bf" font-size="13" font-family="Georgia,serif"><text x="436" y="156">Saltmere</text><text x="432" y="48">Gull Light</text><text x="306" y="134">River Road</text></g></g><g transform="translate('+x+' '+y+') rotate('+a+')"><circle r="9" fill="#1a262c" stroke="#fff3c2"/><path d="M0-7 5 5 0 2-5 5z" fill="#fff5cd" stroke="none"/></g>'
 return out
}
export class Pages{
 constructor(g){this.g=g;this.root=ui('content');this.book=new Book(g)}
 header(title,above='Vesperfall'){
   ui('panelTabs').replaceChildren();ui('panelPurse').hidden=true;ui('panelOver').textContent=above;ui('panelTitle').textContent=title
   this.root.replaceChildren();this.root.scrollTop=0
 }
 text(s,c){return tag('p',this.root,c,s)}
 small(s){return tag('small',this.root,'',s)}
 line(){return tag('div',this.root,'line')}
 grid(c='grid'){return tag('div',this.root,c)}
 btn(label,fn,icon=null,box=this.root,c=''){
   let el=tag('button',box,c,label)
   if(icon)el.insertAdjacentHTML('afterbegin',glyph(icon))
   el.onclick=ev=>{ev.stopPropagation();this.g.sound.fx('select');fn()}
   return el
 }
 show(name,arg){
  let g=this.g,w=g.w,s=w.s,p=w.p,o=g.opts
  const button=this.btn.bind(this),open=name=>()=>g.open(name)
  let set=(key,value)=>{g.option(key,value);g.open('settings')}
  switch(name){
   case 'interact':g.stand=null;encounter(g,arg);if(g.panel==='interact')layTalk(this,arg);return
   case 'menu':{
     this.header('Journey paused',siteName(w))
     button('Resume',()=>g.close(),'play',this.root,'gold')
     let grid=this.grid()
     for(let [name,label,icon] of [['gear','Inventory','pack'],['journal','Your book','journal'],['travel','Travel','compass'],['settings','Settings','settings'],['cheats','Cheats','time'],['help','Controls','use']])button(label,open(name),icon,grid)
     button('Village life',()=>g.watch(),'eye',grid)
    if(canRecord()){button(g.recorder?.on?'Stop recording':'Record without buttons',()=>{g.close();g.recorder.toggle()},'play',grid);if(g.recorder?.film&&!g.recorder.on)button('Your last film',open('film'),'eye',grid)}
     button('New game',open('reset'),'restart',grid)
     button('Save & return to title',()=>g.home(),'home')
     this.small(g.failedSave?'This browser blocked storage. Keep this page open to keep playing.':'Your journey saves here automatically.')
     break
   }
   case 'journal':g.panel='book';ui('panel').dataset.page=ui('shade').dataset.page=document.body.dataset.panel='book';this.book.show(this.root,{go:'journal'});break
   case 'book':this.book.show(this.root,arg);break
   case 'travel':{
    this.header('Travel',siteName(w))
    if(s.zone===0)this.root.appendChild(map(p))
    else this.text('Use the tower south of the landing to return to the vale.')
    if(w.timber.held){this.text('Pack or drop your log before travelling.');break}
    if(s.zone!==0)button('Return to Bellwick',()=>{w.changeZone(0);g.close()},'compass')
    else{
      this.small('Choose a destination to travel there.')
      let box=this.grid()
      trips.forEach(([label,x,z,yaw,pitch,mounted])=>button(label,()=>{g.travel(x,z,yaw,pitch,mounted,label)},null,box))
    }
    break
   }
   case 'film':filmPage(this);break
   case 'gear':showBag(this,arg);break
   case 'shop':showShop(this,arg);break
   case 'store':ui('panel').dataset.page=ui('shade').dataset.page=document.body.dataset.panel='shop';showStore(this,arg);break
   case 'settings':{
    this.header('Settings',g.input.touch?'Touch controls':'Mouse & keyboard')
    tag('h3',this.root,'','Art style')
    const styles=this.grid('row')
    for(const [key,title] of [['painted','Painted'],['pixel','Pixel · Clean'],['retro','Pixel · Classic'],['saga','Pixel · Saga']])button(title,()=>set('style',key),null,styles,o.style===key?'selected':'')
    if(o.style==='saga'){const kinds=this.grid('row');kinds.classList.add('sub');for(const [key,title] of SAGAS)button(title,()=>set('saga',key),null,kinds,(o.saga||'first')===key?'selected':'');this.small(SAGA_SAY[o.saga||'first'])}
    this.small('Clean gathers near things into smooth patches of colour. Classic is sharper and weaves its colours like early games. Saga lays sky and distance in broad blocks and paints what is near.')
    tag('h3',this.root,'','Shader')
    const shaders=this.grid('row');shaders.style.cssText='display:grid;grid-template-columns:repeat(3,1fr)';for(const [key,title] of MOODS)button(title,()=>set('shader',key),null,shaders,(o.shader||'natural')===key?'selected':'');this.small(MOOD_SAY[o.shader||'natural']+' Every shader goes with every art style.')
    for(const [name,key,say] of [['Grass','grass','Lush is a dense meadow of fine blades and full wheat. Classic is the grass from before.'],['Leaves','leaves','Lush gives every tree and bush real sprigs of leaves and layered fir boughs. Classic is the crowns from before.']]){tag('h3',this.root,'',name);const line=this.grid('row');for(const [k,title] of [['lush','Lush · new'],['classic','Classic']])button(title,()=>set(key,k),null,line,(o[key]||'lush')===k?'selected':'');this.small(say)}
    tag('h3',this.root,'','Graphics')
    const row=this.grid('row')
    for(let [key,title] of [['fine','Fine'],['balanced','High'],['light','Light'],['low','Low']])
      button(title,()=>set('quality',key),null,row,o.quality===key?'selected':'')
    this.small('The game never changes this by itself. Light and Low reduce battery use.')
    let cap=this.grid('row')
    tag('span',cap,'','Frame limit')
    for(let n of [30,60])button(n+' fps',()=>set('limit',n),null,cap,o.limit===n?'selected':'')
    if(!g.input.detectedTouch){
      const controlMode=this.grid('row')
      tag('span',controlMode,'','Controls')
      for(let [on,label] of [[false,'Mouse'],[true,'On-screen']])button(label,()=>set('screenControls',on),null,controlMode,!!o.screenControls===on?'selected':'')
      this.small('Choose On-screen if your remote desktop sends taps as mouse clicks. Drag to look and use the stick to move.')
    }
    let controls=this.grid('row')
    tag('label',controls,'','Look sensitivity').htmlFor='sens'
    let sensitivity=tag('input',controls);sensitivity.id='sens';sensitivity.type='range';sensitivity.min=.35;sensitivity.max=2.4;sensitivity.step=.05;sensitivity.value=o.sensitivity
    sensitivity.oninput=()=>g.option('sensitivity',+sensitivity.value)
    const grid=this.grid()
    for(let [label,key,icon] of [['Sound','audio',o.audio?'sound':'mute'],['Music','music',o.music?'sound':'mute'],['Frame rate','stats','fast'],['Invert Y','invert','down'],['Fight marks','marks',o.marks!==false?'sword':'mute'],['Vibration','vibration','use']]){
      button(label+(o[key]?' on':' off'),()=>set(key,!o[key]),icon,grid)
    }
    button('How to play',open('help'),'journal',grid)
    button('Cheats',open('cheats'),'time',grid)
    button('Crash log'+(crashes().length?' · '+crashes().length:''),open('crashes'),'journal',grid)
    if(document.fullscreenEnabled&&!window.VesperApp)button('Full screen',()=>g.full(),'full',grid)
    if(g.mode==='home'&&g.hasSave)button('Start a new journey',open('reset'),'restart')
    this.small('Animals after models by WildMesh_3D (deer, doe, elk, moose, bear), henry_7 (horse), Animal Animator (wolf), rukh3d (cow), anru97580 (boar), igor-lir (sheep) and MAXDESIGN-3D (chicken) on sketchfab.com, licensed CC BY 4.0, changed for the game. People, hands and movements by Quaternius (CC0). The traveller walks and runs after recordings from the Carnegie Mellon University Motion Capture Database (mocap.cs.cmu.edu) and the 100STYLE dataset by Ian Mason, Sebastian Starke and Taku Komura, licensed CC BY 4.0, changed for the game.')
    break
   }
   case 'crashes':{
    this.header('Crash log','Version '+BUILD);const l=crashes()
    this.small(connected()?'Every crash is sent to the workshop by itself. You do not have to do anything.':'Crashes are kept on this device. Copy the report and paste it into the chat.')
    if(!l.length)this.text('Nothing has gone wrong.')
    for(const e of l.slice(0,12)){this.text(({crash:'The game stopped',fault:'Skipped a fault',page:'Page error',graphics:'Graphics lost',vanished:'Closed without warning'}[e.kind]||e.kind)+(e.count>1?' ×'+e.count:'')+' · '+e.message);this.small(new Date(e.at).toLocaleString()+(e.who?' · '+e.who+', '+e.doing:'')+(e.sent?' · sent':''))}
    if(l.length){const row=this.grid('row'),b=button('Copy report',async()=>{const ok=await copyText(asText());g.w?.say?.(ok?'The report is copied.':'Copying was refused.',2);if(b?.lastChild)b.lastChild.textContent=ok?'Copied':'Refused'},'journal',row);button('Empty the log',()=>{clear();open('crashes')()},'restart',row)}
    button('Back',open('settings'),'arrow');break
   }
   case 'cheats':{
    this.header('Cheats',g.mode==='play'?skyText(s):'Settings')
    if(g.mode!=='play'){this.text('Cheats change a journey while you are in it. Enter the vale, then open this page from the menu.');button('Back',open('settings'),'arrow');break}
    const again=fn=>()=>{fn();const y=this.root.scrollTop;g.save();g.open('cheats');this.root.scrollTop=y},row=(title,list,now,fn)=>{tag('h3',this.root,'',title);let box=null;list.forEach(([x,label],i)=>{if(i%(list.length===6?3:4)===0)box=this.grid('row');button(label,again(()=>fn(x)),null,box,now!==undefined&&now===x?'selected':'')})}
    this.small('These change this journey only, and stay on until you switch them off.')
    tag('h3',this.root,'','Powers')
    const powers=this.grid();for(const [k,label] of switches)button(label+(cheat(s,k)?' · on':''),again(()=>setCheat(w,k,!cheat(s,k))),null,powers,cheat(s,k)?'selected':'')
    row('Hour',hours,undefined,h=>hourNow(w,h))
    row('How fast the day passes',flows,cheat(s,'flow')??1,x=>setCheat(w,'flow',x))
    row('Weather',skies,cheat(s,'sky')??null,x=>skyNow(w,x))
    row('Speed of the game',paces,cheat(s,'pace')??1,x=>setCheat(w,'pace',x))
    tag('h3',this.root,'','At once')
    const once=this.grid();for(const [label,fn] of deeds)button(label,()=>{fn(w);g.save();g.close()},null,once)
    if(Object.values(s.cheats||{}).some(x=>x!=null&&x!==false&&x!==1))button('Switch everything off',again(()=>{if(s.cheats?.peace)s.safe=false;s.cheats={};s.weather.until=s.time+30}),'restart')
    button('Back',open('menu'),'arrow')
    break
   }
   case 'help':{
    this.header('How to play','Field guide')
    this.text('Forest walk starts a stroll through Mothlight Wood. Move or aim to take control. Use the eye button or C to switch views on foot or horseback in the vale.')
    if(g.input.touch){
     this.text('Push the left stick to walk and push it to the edge to run. Drag the world to look around.')
     this.text('Use the hand to talk, interact or pick up logs. Hold the weapon to keep swinging. Blows link into three. Attack at a run to thrust, or with the shield held to shove. Hold the shield to block. Tap it to roll, or to slide while sprinting. Jump at a wall or crate to climb. Tap the horse to dismount and the arrow to jump.')
     this.text('Tap the upper-left weapon for spells, digging and timber. The book opens your journal. Use the menu for travel.')
    }else{
     this.text('WASD moves, Shift runs, Space jumps and R mounts or dismounts. Click the game to capture the mouse. Drag or use the arrow keys to look if mouse capture is unavailable.')
     this.text('Click to strike, and keep clicking to link three blows. Strike at a run to thrust, or while blocking to shove. E or right click to use. Hold X, or right click with nothing to use, to block. Tap it to roll, or to slide while sprinting. Choose Sword again (1, or in the wheel) to put it away or draw it; you run faster with it away. Jump at a wall, rock or crate to climb it. Block just before a blow lands to parry. Change weapons with 1–6. F digs, G packs a log, Q opens equipment and J opens the journal. P switches between painted and pixel art.')
     this.text('Esc or Tab opens the menu. Use it to travel or change graphics.')
    }
    this.line()
    this.text('Ride north into Bellwick. Look at a person or doorway to interact. The carpenter works west of the road, opposite the kitchen.')
    this.text('Village life shows an independent, live village. Drag to orbit a worker. Switch jobs along the bottom. Returning leaves your own save unchanged.')
    button('Back',()=>g.open(g.mode==='home'?'settings':'menu'),'arrow')
    break
   }
   case 'reset':
    this.header('Begin again?','New journey')
    this.text('A new world begins on Amber Pass. Your current journey is set aside and you can return to it from this page.')
    button('Start a new game',()=>g.play(true),'restart',this.root,'gold')
    if(g.previous)button('Return to my earlier journey · Day '+((g.previous.day||0)+1),()=>g.restore(),'journal')
    button('Back',()=>g.mode==='play'?g.open('menu'):g.close(),'arrow')
    break
  }
 }
}
