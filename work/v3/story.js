import {swordName,keeperOf} from './shops'
import {seatIn} from './sitting'
import {fallen} from './shoving'
import {ghostLabel,workLabel} from './works'
import {canStack,sledgeLabel,stackOf,MOST} from './haul'
import {stumpLabel} from './regrow'
import {kindOfLog} from './works'
import {lawTalk,docket} from './law'
import {faithTalk} from './faith'
import {tiedPanel} from './lasso'
import {hungerTalk} from './frail'
import {loftOf,loftLabel} from './loft'
import {altarPanel,altarLabel,altarOf} from './altar'
import {placeName} from './places'
import {species} from './critters'
import {fowl} from './birds'
import {treeNames} from './flora'
import {hoursDead,phase,PHASES} from './decay'
const o0=t=>t.obj
import {skyJournal,mendDragon} from './skywatch'
import {armory} from './world'
import {remember,hostile} from './citizens'
import {newTitles,voices} from './townsfolk'
import {KEEPERS,openNow} from './shops'
import {purse,pay,earn,standing,WAGE} from './money'
import {wealthOf} from './estates'
import {v,clamp,max,min,PI} from './core'
import {eastRoad,lodgeSteps,rack} from './layout'
import {news,sleepers,knock} from './routine'
import {setHour,clockText,forecast} from './days'
import {gameHours} from './decay'
import {schoolTalk,lucanTalk,takeLabel} from './talk'
import {takeShard} from './lessons'
import {RAISE} from './equipment'
import {aimLabel,letGo} from './raise'
import {unaDebt,emmetTalk,thrallErrand,digTin,kingDebt,watchTalk,wearyTalk} from './reckoning'
import {isChild,ageOf,GROWN,parentsOf,spouseOf,childrenOf,person} from './kin'
import {personAge} from './lives'
import {villagesOf,census} from './growth'
import {current,finished,giveLogs,crew} from './hollow'
import {plots} from './places'
import {drainText,turnSluice,drains} from './drains'
import {farTalk,callingOf} from './settlers'
import {stageName} from './newhomes'
import {layoutLabel,siteLabel,sitePanel} from './blueprint'
import {maimWords} from './maim'
import {useful,homeLabel} from './household'
import {STONEWORK} from './quarry'
import {water} from './fish'
export const titles={...newTitles,kidpip:'Apprentice',kidtib:'Settler’s son',kidrobin:'Shepherd boy',woodman:'Una’s father',magistra:'Headmistress of the Glass School',pyrist:'Master of fire',warder:'Master of frost',kid0:'Pupil',kid3:'Pupil',kid4:'Pupil',joiner:'Master builder of Newhollow',sawyer:'Sawyer',thatcher:'Roofer and beekeeper',settler:'Settler',youth:'Settler’s son',farmer:'Farmer',goodwife:'Farmer’s wife',herdboy:'Shepherd boy',hunter:'Hunter',miller:'Miller',angler:'Fisher of the mere',warden:'Warden of the hill',baker:'Cook to the king',smith:'Smith of Frosthold',hostess:'Keeper of the Wolf’s Head',goatherd:'Goatherd',weaver:'Weaver',scribe:'Keeper of the chronicle',fisher:'Fisherman',netter:'Net-mender',harbour:'Harbourmaster',monger:'Fishmonger',docker:'Dockhand',lad:'Apprentice',brewer:'Innkeeper',soldier:'King’s soldier',merchant:'Travelling merchant',lady:'Lady of the court',captive:'Prisoner',bandit:'Robber',host:'Steward',courier:'Courier',forester:'Forester',mason:'Carpenter',sage:'Scholar',una:'Indentured herbalist',guard:'Watch captain',healer:'Healer',king:'King of the Vale',cook:'Innkeeper',wolf:'Wolf',wraith:'Wraith'}
export function siteName(w){
 let {zone}=w.s,p=w.p
 if(zone)return zone===1?'The Deep':'Cloudrest'
 if(p.x<0){const spot=placeName(p.x,p.z);if(spot)return spot}
 if(p.x< -23&&Math.abs(p.z-4)<44)return 'Mothlight Wood'
 if(p.x>121)return p.z<-34?'Gull Head':'Saltmere'
 const spot=placeName(p.x,p.z);if(spot)return spot
 if(p.x>22&&Math.abs(p.z-eastRoad(p.x))<9)return 'River Road'
 if(Math.abs(p.x)>29)return 'Thornwood'
 if(p.z>20)return 'Amber Pass'
 if(p.z> -18)return 'Bellwick'
 if(p.z> -29)return 'The Crossing'
 return p.z> -58?'Alder Rise':'High Court'
}
export function focusLabel(w){
 let t=w.focus
 if(w.p.seated)return ['','Stand up']
 if(w.p.tool===RAISE&&!w.hold)return aimLabel(w)
 if(w.layout)return layoutLabel(w)
 if(w.p.pull)return ['Pulling the sledge','Let go']
 if(t?.type==='sledge')return sledgeLabel(w,t.obj)
 if(loftOf(w))return loftLabel(w)
 if(w.loftAim&&!w.timber.held&&!w.hold&&(!t||['site','log'].includes(t.type)))return ['Log · Attack lifts it, hold for more','Grasp']
 if(w.timber.held&&!w.ghost&&t?.type==='log'&&canStack(w,t.obj))return ['One more on the shoulder · '+(stackOf(w).length+1)+' / '+MOST[kindOfLog(w.timber.held)],'Take']
 if(t?.type==='stump')return stumpLabel(w,t.obj)
 if(w.timber.held)return w.setting?['','Building']:ghostLabel(w)
 if(t?.type==='altar')return altarLabel(w,t.obj)
 if(t?.type==='plan')return siteLabel(w,t.obj)
 if(t?.type==='rock')return ['Boulder'+(w.p.tool===16?' · Attack breaks it':''),'Choose']
 if(t?.type==='stonework')return [STONEWORK[t.obj.k].name,'Choose']
 if(t?.type==='blade')return [swordName(t.obj.tier||0),'Take up']
 if(t?.type==='chest')return ['An old chest · '+t.obj.name,'Open']
 if(t?.type==='fish'){const q=water[t.obj.kind];return [q.name+(t.obj.hp>0?' · Out of the water':''),'Take']}
 if(t?.type==='corpse'&&t.obj.altar!=null&&!w.hold){const A=altarOf(w.s,t.obj);if(A)return altarLabel(w,A)}
 if(w.hold)return [(w.hold.b?w.hold.b.spec.title:w.hold.a.name)+' · Attack to throw',w.hold.shoulder?'Put down':'Drop']
 if(!t)return ['','Use']
 if(t.type==='thing'&&t.obj.spec.carcass){const h=hoursDead(w,t.obj.died);return [t.obj.spec.title+' · '+PHASES[phase(h)]+(phase(h)<2&&(t.obj.cuts||0)<t.obj.spec.meat?' · Strike for meat':''),t.len>2.75?'Grasp':t.obj.spec.mass>17?'Drag':'Take']}
 if(t.type==='thing'&&t.obj.spec.name==='stick')return ['Stick','Pick up']
 if(t.type==='thing'&&t.obj.spec.name==='bough')return ['Bough','Strip']
 if(t.type==='thing'&&t.len<=2.75&&!w.p.mount&&!fallen(t.obj)&&seatIn(t.obj))return [t.obj.spec.title+' · hold for more','Sit']
 if(t.type==='thing'&&t.len<=2.75&&useful(w,t.obj))return homeLabel(w,t.obj)
 if(t.type==='thing')return t.len>2.75?[t.obj.spec.title,'Grasp']:[t.obj.spec.title,t.obj.spec.mass>17?'Drag':'Take']
 if(t.type==='beast'){const q=species[o0(t).kind]||fowl[o0(t).kind];return [q.name+(['hrim','nerith'].includes(o0(t).kind)?' · '+Math.ceil(o0(t).hp)+' health':''),q.tame?'Stroke':'Strike']}
 if(t.type==='work')return workLabel(w,t)
 if(t.type==='coat')return ['Your cape','Put on']
 if(t.type==='door')return ['Door',Math.abs(t.obj.open)>.3?'Close':'Open']
 if(t.type==='remains'){const a=w.s.actors.find(a=>a.id===t.obj.id);return [t.obj.name+' · '+PHASES[phase(hoursDead(w,a?.diedAt??0))],t.len>2.75?'Grasp':'Lift out']}
 if(t.type==='corpse'&&t.obj.hp>0)return [t.obj.name+(t.obj.tied?' · Tied up':t.obj.knot?' · Tying':' · Roped'),t.obj.tied?'Look':'Tie up']
 if(t.type==='corpse')return [t.obj.name+(t.obj.fall?.died!=null?' · '+PHASES[phase(hoursDead(w,t.obj.fall.died))]:''),'Carry']
 let o=t.obj
 if(t.type==='dragon'){
   if(o.state==='slain')return ['A storm scale','Take']
   if(o.state==='waiting')return ['Rhyl · Torn wing','Approach']
   return ['Rhyl · '+o.hp+' health','Attack']
 }
 if(t.type==='npc')return [o.name+' · '+(hostile(w,o)?Math.ceil(o.hp)+' HP':o.task),hostile(w,o)?'Attack':'Talk']
 if(t.type==='tree')return [(treeNames[o.kind]||'Pine')+(o.cut?' · '+Math.min(99,Math.round(o.cut.hits/Math.ceil(3*o.size+1)*100))+' % through':''),'Chop']
 if(t.type==='limb')return ['Bough','Cut off']
 if(t.type==='log')return o.len>2.34?['Fallen trunk','Cut']:[o.part===.5?'Half log':o.part===.25?'Billet':'Log',w.p.tool===1&&w.p.armed!==false?'Lift · Attack to split':'Lift']
 return [o.title,o.to!=null?'Travel':o.id==='sign'?'Read':'Use']
}
export function objective(w){
 const s=w.s,a=s.actors.find(a=>a.id==='una')
 if(a.hp<=0)return 'Una’s seat is empty. Only someone who can call back the dead could change that.'
 if(!s.crown)return 'Find Una near the Ash & Stag in Bellwick. She needs an answer before the king’s levy arrives.'
 if(s.crown==='free'){
  if(s.lodge<lodgeSteps)return 'Una’s papers are gone. Carry short logs to the rack west of the inn so Vale can finish her home.'
  if(!s.keyGiven)return 'The lodge is ready. Speak to Una and give her the key.'
  if(!s.pardon)return 'Ask the king for a pardon at the court beyond the northern bridge.'
  return 'Una has a home and the king has lifted the levy.'
 }
 if(!s.collected)return 'You signed the levy. Report to Mael at the High Court, north beyond the river.'
 return 'The crown holds the lodge. Una must work for the court.'
}
export function encounter(g,t){
 const w=g.w,s=w.s,p=w.p,o=t.obj,id=o.id
 let ui=g.pages
 let npc=t.type==='npc',guest=npc?o:null
 let find=id=>s.actors.find(a=>a.id===id)
 const bond=(a,word,delta=1)=>{if(a){remember(a,word);a.trust=clamp(a.trust+delta,-5,5)}}
 const act=(label,event,fn,icon='arrow')=>ui.btn(label,()=>{
  fn?.()
  if(event)w.record(event)
  g.save();g.close()
 },icon)
 const talk=line=>ui.text(line,'quote')
 const heal=()=>{
   p.hp=100;p.stamina=100;p.mana=100;w.fx('heal',p.eye,10);bond(find('rin'),'I treated you at the infirmary.')
 }
 const repair=()=>{
  p.edge=48;p.axe=64;w.fx('tap',p.eye);bond(guest,'I honed your blades.',0)
 }
 const food=()=>{
   if(!s.food){ui.text('The pot is empty. Iva needs time and firewood.');return}
   act('Eat stew · '+s.food+' bowls left','Iva’s stew restored your strength.',()=>{s.food--;p.hp=min(100,p.hp+38);p.stamina=100;w.fx('bite',p.eye)},'use')
 }
 const timber=()=>{
  ui.text(s.stock+' logs on the rack · '+p.logs+' in your pack · '+s.fuel+' firewood')
  const n=min(6-s.stock,p.logs)
  if(n>0)act('Deliver '+n+(n>1?' logs':' log'),'You helped stock the village.',()=>{
    p.logs-=n;s.stock+=n;bond(find('vale'),'You brought us timber.');bond(find('orr'),'You shared the work.')
  },'pack')
  if(p.logs>0&&s.fuel<15)act('Chop a log for the hearth','You replenished the hearth.',()=>{p.logs--;s.fuel=min(16,s.fuel+4);bond(find('iva'),'You brought us firewood.')},'axe')
  if(!p.logs)ui.text('Fell a tree with an axe, split the trunk, then pack a short log from your inventory.')
 }
 const spells=()=>{
  if(!s.magic)act('Learn Ember, Mend, Gale, Grasp and Storm','You learned fire, healing, force, lightning, and how to lift things from afar.',()=>{
    s.magic=true;p.mana=100;w.equip(2);w.fx('heal',p.eye,11);bond(find('ansel'),'You studied the old arts with me.')
  },'ember')
  else{ui.text('Ember hurts anyone in its path. Mend heals a person in your sights, or yourself when you aim away. Gale can push timber, topple a nearly cut tree and knock people off balance.');act('Refill focus','Focus restored.',()=>p.mana=100,'mend')}
 }
 const bounty=()=>{const n=s.econ?.outlaws||0;if(n)act('Claim the bounty · '+n*18+' coins',o.name+' paid you for '+n+(n>1?' robbers.':' robber.'),()=>{s.econ.outlaws=0;s.econ.treasury=Math.max(0,s.econ.treasury-n*18);earn(w,n*18);bond(o,'You made the road safer.')},'guard')}
 const absolve=()=>{
  if(s.law>0)act('Seek sanctuary','The watch stood down. Witnesses still remember.',()=>{s.law=0;s.alarm=null;bond(find('edric'),'You accepted sanctuary.',0)},'home')
 }
 const meetKing=()=>{
  const paid=kingDebt(ctx)
  if(paid);else if(s.crown==='free'){
   if(s.pardon)talk('“You have my seal. She answers to no one.”')
   else if(s.keyGiven){
     talk('“A house that rose without my silver, and a village ready to defend it. I know a lost cause when I see one.”')
     act('Take the pardon','Mael lifted the levy. Una is free.',()=>{
       s.pardon=true;news(w,'won Una’s pardon from Mael',2,['una','edric','mael']);s.law=0;s.alarm=null;bond(find('una'),'You won my pardon.',2);bond(find('edric'),'I heard the king pardon her.')
     },'journal')
   }else talk('“Ashes have no standing in court. Bring me proof she can keep a roof over her head.”')
  }else if(s.crown==='crown'&&!s.collected){
    talk('“Give me the ledger. Bellwick will pay its due.”')
    act('Deliver the signed levy','The crown claimed the lodge and repaired your weapons.',()=>{s.collected=true;repair();bond(find('mael'),'You kept your word.',2)})
  }else talk(s.collected?'“You have served the crown well.”':'“A woman called Una holds the last contract. Bring her name to my ledger.”')
  if(!s.wren&&find('wren')?.hp>0){
   if(s.pardon||s.collected)act('Ask Mael to release Wren','Mael released the prisoner. Wren will work beside Rin.',()=>{
     s.wren='pardoned';news(w,'spoke for the prisoner Wren',1,['mael','wren','isolde']);bond(find('wren'),'You asked the king for my freedom.',4)
   },'journal')
   else ui.small('A prisoner stands in the yard. Mael might listen once your business here is settled.')
  }
  absolve()
 }
 if(t.type==='altar'){altarPanel(o,{w,g,ui,act});return}
 if(t.type==='plan'){sitePanel(o,{w,g,ui,act});return}
 if(npc&&o.tied&&o.hp>0){tiedPanel(o,{w,s,p,g,ui,act});return}
 if(npc&&o.undead){
  // It does not speak. It listens.
  ui.header(o.name,'Thrall  ·  '+['Hardly touched by death','Rotting','Flesh and bone','Bare bone','Bone and moss'][Math.min(4,[8,26,60,96].filter(h=>o.undead.hours>=h).length)])
  ui.text(o.name+' stands before you and waits. There is a cold light where the eyes were.')
  if(o.undead.post)act('Follow me',o.name+' follows you.',()=>{o.undead.post=null},'arrow')
  else act('Stay here and keep watch',o.name+' will not leave this spot.',()=>{o.undead.post={x:o.x,z:o.z,yaw:o.yaw}},'guard')
  thrallErrand({w,s,act},o)
  act('Let go',null,()=>letGo(w,o),'mend');ui.btn('Leave',()=>g.close(),'arrow');return
 }
 if(npc&&o.abed){ui.header(o.name,'Asleep');ui.text(o.name+' is fast asleep.');act('Wake '+o.name,o.name+' sits up and blinks at you.',()=>knock(w,o),'use');ui.btn('Leave',()=>g.close(),'arrow');return}
 ui.header(npc?o.name:o.title,npc?(o.born!=null||o.trade?isChild(s,o)?'Child':w.tradeName(o):callingOf(o)||titles[o.role])+'  ·  '+(o.trust>0?'Trusted':o.trust<0?'Wary':'Neutral'):siteName(w))
 if(npc){
  ui.small(o.task+' · '+Math.ceil(o.hp)+' health');for(const t of maimWords(o))ui.small(t)
  if(o.injury&&(o.hp<89||o.bandagedUntil>s.time)){
    const kind=o.injury.kind==='fire'?'Burn':o.injury.kind==='timber'?'Bruise':'Wound'
    ui.small(kind+' · '+o.injury.part+(o.bandagedUntil>s.time?' · Dressed by Rin':' · Untreated'))
  }
 }
 if(npc&&!o.undead)hungerTalk(o,{w,s,act,ui})
 if(npc&&!o.undead){lawTalk(o,{s,w,p,act,talk,bond,ui});faithTalk(o,{s,w,act})}
 if(npc&&!o.undead&&!hostile(w,o)&&!isChild(s,o)&&o.role!=='captive'){
  const wealth=wealthOf(s,o);ui.small(standing(o)+(wealth?', '+wealth:'')+'.')
  if(keeperOf(o)){if(s.law>0)ui.small(o.name+' will not trade with somebody the watch is looking for.');else if(openNow(w,o))ui.btn('Trade · '+KEEPERS[keeperOf(o)].title,()=>g.open('shop',{o}),'pack',undefined,'gold');else ui.small('The shop is closed until morning.')}
  const h=s.clock??9.5,wage=Math.max(3,Math.round((WAGE[o.role]||0)*.55));if((WAGE[o.role]||0)>5&&o.trust>=0&&h>=7&&h<15.5&&!o.duty&&!o.needs&&s.workedDay!==(s.day||0)&&!s.law)act('Work for '+o.name+' until dusk · '+wage+' coins','You worked beside '+o.name+' and earned '+wage+' coins.',()=>{s.workedDay=s.day||0;setHour(s,17.5);p.stamina=25;earn(w,wage);bond(o,'You put in an honest day.')},'axe')
 }
 const age=npc&&o.born!=null?Math.max(1,Math.round(ageOf(s,o)/GROWN*15)):0
 if(id==='board'){const l=docket(s);if(!l.length)ui.text('Nobody is wanted, and nobody waits for the king. Somebody has drawn a duck in the corner.');for(const c of l){ui.small(c.name+' · '+c.what+'. '+c.text);act('Mark where '+c.name+' is','The arrow shows the way.',()=>{s.flag={x:c.at.x,z:c.at.z}},'journal')}}
 if(id==='village'){const q=villagesOf(s).find(q=>q.id===o.village),c=census(s),n=c.towns.find(t=>t[0]===q?.name)?.[1]||0;ui.text(q?.name+' · founded on day '+(Math.floor(q.at/24)+1)+'. '+n+' people live here.');ui.small((s.annals||[]).filter(a=>a.text.includes(q.name)).slice(0,3).map(a=>a.text).join(' '))}
 if(id==='grave'){
  const q=o.grave;ui.text(q.early?'“'+q.name+'. Woodcutter.” The rest of the board was left empty.':'Here lies '+q.name+'. Buried on day '+q.day+'.','quote')
  const kin=(q.kin||[]).map(find).filter(a=>a?.hp>0);if(kin.length)ui.small('Missed by '+kin.map(a=>a.name).join(', ')+'.')
  if(q.empty)ui.small('The grave is open. Nobody lies in it.');else if(!q.laid)act('Lay flowers','You laid flowers on the grave of '+q.name+'.',()=>{q.laid=true;q.flowers=2;w.fx('bloom',p.eye);for(const a of kin)bond(a,'You left flowers for '+q.name+'.',1)},'mend');else ui.small('Your flowers are still here.')
 }
 if(npc){
  if(o.duty&&!o.errand)ui.text('“Not now. We are burying '+(find(o.duty)?.name||'a friend')+'.”','quote')
  else if(o.grief>gameHours(s)){
   const lost=(o.knows||[]).map(find).filter(Boolean).pop();if(lost){ui.text('“I still turn round to tell '+lost.name+' things.”','quote');if(o.eased!==lost.id)act('Say you are sorry','You sat with '+o.name+' for a while.',()=>{o.eased=lost.id;bond(o,'You were kind when I lost '+lost.name+'.',1)},'mend')}
  }
  if(o.returned){const q=o.returned;ui.small('Was dead'+(q.grave?' and buried':'')+', and lives again.');act('Ask what it was like',null,()=>w.say(o.name+': '+['“Quiet. Like snow falling on snow.”','“There was a door, and warm light under it. Then your voice.”','“Nothing. And then the smell of grass. I had forgotten grass.”','“I do not want to speak of it. Not yet.”'][(o.seed||0)%4],4),'journal')}
  if(o.uneasy?.until>gameHours(s)){const q=find(o.uneasy.id);if(q)ui.text('“I hear '+q.name+' at night, walking. The dead should not walk.”','quote')}
  if(o.due)ui.small(o.name+' is expecting a child.');if(o.infant){const b=s.actors.find(a=>a.bedOf===o.id&&a.born!=null&&ageOf(s,a)<30);if(b)ui.small('Asleep on '+o.name+'’s arm: '+b.name+'.')}
  if(o.far)farTalk(o,{s,p,act,talk,bond,ui})
  const mate=spouseOf(s,o);if(mate&&find(mate)?.hp>0)ui.small('Married to '+find(mate).name+'.')
  if(!o.far&&!isChild(s,o)&&person(o)){const l=childrenOf(s,o).filter(b=>b.hp>0).map(b=>b.name),y=personAge(s,o);ui.small(y+' years old'+(l.length?' · '+(l.length>1?'children':'child')+': '+l.slice(0,5).join(', '):'')+(o.village?' · lives in '+(villagesOf(s).find(q=>q.id===o.village)?.name||'a new village'):'')+'.')}
  if(o.born!=null){
   ui.small('Child of '+parentsOf(o).map(q=>find(q)?.name).filter(Boolean).join(' and ')+' · '+(isChild(s,o)?'about '+age+' years old':'grown up'))
   const best=Object.entries(o.skills||{}).sort((x,y)=>y[1]-x[1])[0],m=best&&find(best[0])
   talk(isChild(s,o)?m&&best[1]>2?'“When I am big I want to work like '+m.name+'. I already know how. Mostly.”':'“You cannot catch me. Nobody can catch me!”':o.trade?'“I learned this from '+(find(o.trade)?.name||'a friend')+'. Some days I even do it right.”':'“I used to think this place was the whole world.”')
  }
 }
 const rest=()=>act(s.night?'Sleep until dawn':'Rest until dusk',null,()=>{setHour(s,s.night?6.6:20.6);p.hp=100;p.stamina=100;p.mana=100},'time')
 if(id==='shard'){ui.text(takeLabel(o.shard));act('Take the shard',null,()=>takeShard(w,o.shard),'mend');ui.btn('Leave',()=>g.close(),'arrow');return}
 const ctx={g,w,s,p,ui,act,talk,bond,find};if(id==='lucan')lucanTalk(ctx)
 if(npc&&o.returned&&wearyTalk(ctx,o)){ui.btn('Leave',()=>g.close(),'arrow');return}
 if(npc&&['edric','tomas','hale','hugh'].includes(id))watchTalk(ctx,o)
 if(!schoolTalk(id,ctx))switch(id){
 case 'rhyl':
  if(o.state==='waiting'){
    ui.text('A silver thorn is caught in the membrane of the wing. Rhyl lowers her head and holds still.')
    if(!s.magic)ui.text('Learn Mend from the manuscript in the College of Glass, then bring it here.')
    else if(p.mana<21)ui.text('You need 21 focus to close the wound.')
    else act('Mend the wing · 21 focus',null,()=>mendDragon(w),'mend')
    ui.small('You can also aim Mend at Rhyl from a distance. A strike will provoke her.')
  }else if(o.state==='slain'&&!s.scaleTaken){
    ui.text('One intact scale lies beneath a folded wing. A smith could use it to protect a cutting edge.')
    act('Fit the storm scale','Your sword and axe now wear half as quickly.',()=>{s.scaleTaken=true;s.scaleCount=0;w.fx('tap',p.eye)},'sword')
  }
  break
 case 'supper':
  if(!s.zone)food()
  else talk('“Bread with cloud honey. Leave the last loaf for the keeper.”')
  rest();break
 case 'embers':case 'cellar':
  if(!s.zone){
   ui.text('The fire is shared with the cook outside. There are '+s.fuel+' pieces of firewood and '+s.food+' servings of stew.')
   if(s.fuel>0&&s.food<=3)act('Simmer two bowls · 1 firewood','You cooked for the village.',()=>{s.fuel--;s.food+=2;w.fx('bite',p.eye);bond(find('iva'),'You helped with supper.')},'use')
   if(p.logs>0&&s.fuel<15)act('Split a log for the cook','You cut firewood.',()=>{p.logs--;s.fuel=min(16,s.fuel+4)},'axe')
   if(id==='cellar')food()
  }else ui.text('Warm spiced tea and a bed for the night.')
  rest();break
 case 'cot':rest();break
 case 'linen':
  if(!p.wrap)act('Pack clean bandages','Bandages added to your bag.',()=>p.wrap=1,'pack')
  else ui.text('You have a bundle of clean bandages in your bag.')
  break
 case 'apothecary':
  ui.text('Meadowsweet and willow bark hang above the still.')
  act('Take a restorative','You recovered at the apothecary.',()=>{p.hp=100;p.stamina=100;w.fx('heal',p.eye,8)},'mend')
  absolve();break
 case 'bench':
  act('Sharpen your tools','You repaired your sword and axe at the lodge.',repair,'axe');break
 case 'folio':spells();break
 case 'atlas':
  ui.text('A red line runs west from Bellwick to the flower meadows of Mothlight Wood.')
  ui.btn('Open the travel map',()=>g.open('travel'),'compass');break
 case 'orrery':
  ui.text('Two brass rings bear the same inscription. Turn the sky until the bell touches its shadow.')
  act(s.night?'Align the sun':'Align the moon','You turned the sky in the College of Glass.',()=>{setHour(s,s.night?7:21);w.fx('heal',p.eye,11)},'time')
  break
 case 'una':
  if(!s.crown){
   talk('“My father died owing Mael three cords of pine. The debt passed to me. That deed in your hand could keep me bound for life.”')
   ui.text('The choice stays in this save.')
   act('Burn the deed · Free Una','You burned the deed. Help Vale build Una a home.',()=>{
    s.crown='free';news(w,'burned Una’s debt papers',1,['una','vale']);bond(o,'You burned my debt papers.',3);bond(find('vale'),'You gave Una a chance.');bond(find('edric'),'I know you broke the king’s seal.',-2)
   },'ember')
   act('Sign the levy · Serve Mael','You signed the levy. Mael awaits at court.',()=>{
    s.crown='crown';news(w,'signed Una over to the king',-1,['una','edric']);bond(o,'You sold my work to Mael.',-4);bond(find('edric'),'You sided with the crown.',2)
   },'journal')
  }else if(s.crown==='crown')talk('“The king owns my hands now. What did he promise you?”')
  else if(s.lodge<lodgeSteps)talk('“When the last beam goes up I can sleep without hearing the bailiff at my door.”')
  else if(!s.keyGiven){
   talk('“I’ve never held a key to a place of my own.”')
   act('Give Una the key','Una took the key. Petition Mael for a pardon.',()=>{s.keyGiven=true;bond(o,'You gave me my first home.',2)},'home')
  }else talk(s.pardon?'“Even the land beneath the house is mine now. Come in.”':'“I have a roof. If you can get the king’s seal, I’ll have my freedom too.”')
  unaDebt(ctx);break
 case 'emmet':emmetTalk(ctx);break
 case 'sledge':digTin(ctx);break
 case 'orr':case 'vale':
  talk(id==='orr'?'“Watch the lean before you swing. Keep clear once the heartwood cracks.”':'“Each timber buys another piece of roof. I’ll put a fresh edge on that blade for you.”')
  timber()
  act('Repair sword and axe','Sword and axe repaired.',repair,'axe')
  break
 case 'iva':case 'inn':case 'stew':case 'meal':
  talk('“Carrots, half an onion and the last of the boar. Eat while it’s hot.”')
  if(s.zone===0)food()
  if(id==='inn'||id==='iva')act(s.night?'Rest until sunrise':'Rest until dusk',null,()=>{setHour(s,s.night?6.6:20.6);p.hp=100;p.stamina=100},'time')
  break
 case 'sera':
  talk(s.innMeal?'“Mind the bowl. The stew is still hot.”':'“Iva keeps the pot over the fire outside. I serve the tables in here.”')
  food()
  break
 case 'bram':
  talk(o.seat===4?'“It’s a long walk from the college. Let me sit a moment.”':
    s.crown==='free'?'“I heard about the deed. You should have seen Una’s face.”':
    '“I carry letters between the college and the infirmary. If you’re hurt, follow the green door vines to Rin.”')
  break
 case 'ingram':talk(voices.ingram[0]);bounty();break
 case 'edric':
  bounty()
  talk(s.crown==='free'&&!s.pardon?'“The seal was broken. You’ll have no peace until you talk to Mael.”':'“Stay on the bridge. The wolf hunts on the far bank.”')
  break
 case 'light':
  if(s.beacon)ui.text('The great lamp turns above you. Far out, a hull answers with a lantern.')
  else{
   ui.text('The stair is swept, but the lamp basket is cold. It needs three dry logs.')
   if(p.logs>=3)act('Light the lamp · 3 logs','The Gull Light burns again. A ship turns towards Saltmere.',()=>{
    p.logs-=3;s.beacon=true;w.fx('heal',p.eye,14);news(w,'lit the Gull Light',2,['odessa','marrow','pip']);bond(find('odessa'),'You lit the lamp when nobody else would climb.',2)
   },'ember')
   else ui.small(p.logs+' of 3 logs in your pack')
  }
  break
 case 'odessa':
  talk(s.beacon?'“The Petrel came in on your light. First ship since the thaw.”':'“No light on the head, no ships in the bay. The keeper’s knees gave out and the wood is gone. Three logs would do it.”')
  if(s.beacon&&!s.harbourGift)act('Accept the harbour’s thanks','Odessa gave you a sea-forged edge. Your weapons are like new.',()=>{s.harbourGift=true;repair();s.charm=true},'sword')
  if(s.nerith==='slain'){if(!s.pearl)act('Show the light you pulled from the water','Odessa set the serpent’s lamp in silver. You swim like an otter now, and Storm strikes a third harder.',()=>{s.pearl=true;p.hp=100;bond(find('odessa'),'You gave us our bay back.',2)},'heart')}
  else{ui.text('Three boats gone since autumn, and always on a still night. Something very old lies under the pier head.');if(!s.nerith)act('Promise to wait for it','Odessa told you of Nerith. Stand on the pier head after dark and wait. When it strikes and bites the planks, its head is yours. Lightning likes wet skin.',()=>{s.nerith='sworn'})}
  ui.small('It is '+clockText(s)+'. The lighthouse stands north, over the bridge.')
  break
 case 'marrow':
  talk(o.action==='fish'?'“Quiet feet on the boards. They feel you before they see you.”':'“Forty years on this water, and it still won’t tell me its name.”')
  if(!s.fishing)act('Learn to read the water','Marrow taught you patience. You breathe easier.',()=>{s.fishing=true;p.stamina=100;bond(o,'You sat and listened.')},'eye')
  break
 case 'tamsin':talk('“Every knot is somebody’s supper. Mind the floats.”');break
 case 'hob':
  talk('“Caught before you were awake. Smells of nothing but salt, go on.”')
  if(p.logs>=1)act('Trade 1 log · Smoked fish','You ate well at the quay.',()=>{p.logs--;p.hp=100;p.stamina=100;w.fx('bite',p.eye);bond(o,'You buy fair.')},'use')
  else ui.small('Hob trades smoked fish for one log.')
  break
 case 'jory':talk(s.beacon?'“Ship’s crates now, not just herring. My back hates you. My purse doesn’t.”':'“Herring, herring, more herring. When the ships came, it was silk and oranges.”');break
 case 'wat':talk((s.killed&&Object.keys(s.killed).some(k=>k.startsWith('farm')))?'“Something has been at my animals. If I find out it was you, traveller, we will have words.”':'“Good soil, bad neighbours. The wolves come down when the snow does. Mind the corn, it burns like paper.”');act('Buy bread and cheese','Wat wraps a loaf in cloth.',()=>{s.food+=2},'pack');break
 case 'maud':talk('“Wipe your feet and you are welcome inside. There is always a pot over the fire.”');act('Eat at her table','You feel stronger.',()=>{p.hp=min(100,p.hp+35)});break
 case 'robin':talk('“That one is Buttercup, that one is Thunder, and the goat bites. The dog likes you. She does not like many.”');break
 case 'raising':case 'hask':case 'dunstan':case 'linnet':case 'maren':case 'tib':{
  const i=current(s),n=finished(s),site=i>=0&&plots[i]
  if(id==='hask')talk(i<0?'“Four roofs and nobody fell off one. Now I sit on my own porch and hear every board I nailed.”':'“Bellwick has no room and Saltmere has no trees. So we bring our own village. Bring me a log and you own a piece of it.”')
  if(id==='dunstan')talk(i<0?'“I sawed the whole house, and she still says the door squeaks.”':'“Measure twice, saw once, blame Hask. Mind your toes by the stack.”')
  if(id==='linnet')talk(n>=3?'“The bees moved in before I did. That is how you know a house is good.”':'“From up there I can see the smoke of three villages. Soon they will see ours.”')
  if(id==='maren')talk(n>=2?'“A door that shuts. You do not know what that is until you have slept a spring under canvas.”':'“Tib was born in that wagon. I would like him to grow up in a house.”')
  if(id==='tib')talk(i<0?'“That swing is mine. You can have a go if you ask.”':'“I have carried a hundred nails today. A hundred and one!”')
  if(site){
   ui.text(site.title+' · '+(s.hollow.stage[i]?stageName[s.hollow.stage[i]]:'Work is about to begin')+' · step '+s.hollow.stage[i]+' of 10')
   ui.small(n+' of '+plots.length+' houses finished'+(s.hollow.gifts?' · You gave '+s.hollow.gifts+(s.hollow.gifts>1?' logs':' log'):'')+' · '+p.logs+' logs in your pack')
   const all=word=>{for(const q of crew)bond(find(q),word)}
   if(p.logs>0)act('Give '+p.logs+(p.logs>1?' logs':' log')+' for the house','You brought timber to Newhollow.',()=>{const k=p.logs;all('You brought us timber.');if(!s.hollow.gifts)news(w,'brought timber to Newhollow',1,['hask','dunstan','linnet']);giveLogs(w,k)},'pack')
   else ui.small('Fell a tree with an axe, split the trunk and pack the short logs. Each one speeds the work.')
   const h=s.clock;if(h>=6.5&&h<16.5)act('Work with them until evening',null,()=>{s.hollow.work+=(18-h)*1.2;setHour(s,18);p.stamina=30;all('You worked a day beside us.');w.record('You worked beside the builders until evening.')},'axe')
  }
  if(id==='maren'&&p.hp<100)act('Eat from her kettle','Barley, onions and smoke. It helps.',()=>{p.hp=min(100,p.hp+40);w.fx('bite',p.eye)},'use')
  if(id==='hask')act('Sharpen sword and axe','Hask drew your blades over his best stone.',repair,'axe')
  break}
 case 'new0':case 'new1':case 'new2':case 'new3':
  ui.text(id==='new3'?'The hall belongs to everybody who carried a board for it.':sleepers(w,id).length?'Somebody is snoring behind the shutter.':'The wood still smells of the saw.');break
 case 'garrick':talk('“Walk slowly and the deer will let you near. Run, and you will only see their tails. A bear gives one warning. Listen for it.”');act('Ask what lives here','You learn how to read the woods.',()=>w.say('Deer by the lake at dawn. Wolves hunt at night.',4));if((s.arrowDay??-1)!==(s.day||0)&&!(o.trust<0))act('Ask for a dozen arrows','Garrick counts twelve arrows into your hand.',()=>{s.arrowDay=s.day||0;s.arrows=min(60,(s.arrows??24)+12)},'bow');break
 case 'torvald':talk('“Down there they fold iron and call it steel. Up here the cold does half the work, and it never asks for wages.”');act('Sharpen sword and axe','Torvald put a Frosthold edge on your blades.',()=>{p.edge=48;p.axe=64});
  if(s.hrim==='slain'&&!s.fang)act('Have Hrim’s tooth set in your sword','Torvald forged Hrimfang. It bites a quarter deeper, and frost slows whoever it cuts.',()=>{s.fang=true;p.edge=48})
  break
 case 'sigrid':talk('“Sit, stamp your boots, mind the dog. The great fire has burned since my grandmother’s wedding. If it dies, we all carry coals.”');if(p.hp<100)act('Drink hot mead','Warmth spreads to your fingers.',()=>{p.hp=min(100,p.hp+30)});break
 case 'nils':talk('“Forty goats and every one of them thinks she is queen of the rock. Listen at dusk. If they go quiet, so do I.”');
  if(s.hrim==='slain'){if(!s.hrimPaid)act('Tell Nils that Hrim is dead','Nils wept, laughed, and filled your pack with food.',()=>{s.hrimPaid=true;s.food=min(99,s.food+8);bond(find('nils'),'You avenged my goats.',2)})}
  else{ui.text('Something white took six goats this winter. It sleeps among the boulders north-west of the village.');if(!s.hrim)act('Promise to deal with the white bear','Nils told you of Hrim. Its lair lies north-west of Frosthold. It cannot turn when it charges, and it fears nothing but trees.',()=>{s.hrim='sworn'})}
  break
 case 'astrid':talk('“The stone by the path? It says the snow came down one winter and never left. It says we stayed anyway.”');break
 case 'joan':talk('“Forty bowls at noon and forty at dusk, and he says it wants salt. Take a loaf if you like. I count the spoons, not the bread.”');break
 case 'hugh':talk(s.law>0?'“You have a nerve, walking in here.”':'“Boots clean, blade down, and speak when he looks at you. That is all there is to a court.”');break
 case 'lucan':talk('“Every winter of the Vale is on these shelves. The one with the burned pages is the one everybody asks for.”');break
 case 'sluice':ui.text(drainText(w));act(drains(w).open?'Close the sluice':'Open the sluice',null,()=>{const on=turnSluice(w);w.say(on?'The wheel turns. Water rushes out below the bank.':'The wheel turns shut. What falls now stays in the street.',2.6)},'use');ui.small('Vale laid these pipes. Six grates in the street lead here.');break
 case 'oswin':talk('“When the wind turns, I turn with it. Come in out of the dust, but keep your sleeves away from the stones.”');break
 case 'edda':talk('“The trout see your shadow before you see them. Sit still. The heron does it better than I do.”');act('Share her catch','Two trout, wrapped in dock leaves.',()=>{s.food+=2},'pack');break
 case 'bertram':talk('“From up here you can see the farm, the mere and the sea in one turn of the head. I have the best seat in the kingdom and nobody to tell.”');break
 case 'pip':talk(s.beacon?'“I saw it from my window! The whole sea went gold!”':'“I climbed the lighthouse once. Don’t tell Tamsin.”');break
 case 'grete':case 'quay':case 'chowder':case 'barrels':case 'stove':
  talk('“Chowder’s thick, beds are dry, and the bell under the bay only rings for fools.”')
  act('Eat chowder','Grete’s chowder warmed you through.',()=>{p.hp=min(100,p.hp+60);p.stamina=100;w.fx('bite',p.eye)},'use')
  rest();break
 case 'salt1':case 'salt2':case 'salt3':case 'salt4':case 'salt5':
  ui.text(sleepers(w,id).length?'A lamp burns low behind the shutter.':'Nobody answers. The people of Saltmere are out by the water.')
  break
 case 'dob':case 'mira':{
  if(o.free)talk('“I still wake up counting stones. Then I remember that I get paid for them now.”')
  else{talk((voices[id]||[])[((s.day||0)+(o.leg||0))%(voices[id]?.length||1)]);ui.small('Bound to the crown for a debt of 45 coins.');if(purse(s)>=45)act('Pay the debt · 45 coins',o.name+' is free. Mael’s clerk struck the name from the book.',()=>{pay(w,45);o.free=true;o.coins=5;if(s.econ)s.econ.treasury+=45;bond(o,'You bought my freedom and asked for nothing.',5);news(w,'paid the debt of '+o.name,2,[o.id,'ilse','joan','isolde'])},'journal');else ui.small('You have '+purse(s)+'.')}
  break}
 case 'jonas':talk((o.coins||0)<12?voices.jonas[0]:'“I have work, and the roof hardly drips any more. Funny what a few coins do to a man’s back. It gets straighter.”');if(purse(s)>=5&&s.gaveDay!==(s.day||0))act('Give him 5 coins','Jonas held the coins as if they were warm.',()=>{pay(w,5);s.gaveDay=s.day||0;o.coins=(o.coins||0)+5;bond(o,'You gave when I had nothing.',1)},'mend');break
 case 'tomas':case 'hale':
  talk(s.law>0?'“You there. Hold still.”':s.actors.some(a=>a.role==='bandit'&&a.hp>0)?'“Three robbers are camped above Amber Pass. They come down to the road after dark.”':'“The pass is quiet. That was your work, I hear.”')
  ui.small('It is '+clockText(s)+'. '+(s.night?'The watch walks until dawn.':'The gate stays open until nightfall.'))
  break
 case 'corvin':{
  const soon=forecast[s.weather?.kind]||'Clear skies'
  talk('“Timber buys anything on this blanket. '+soon+' over the ridge, if my knee is right.”')
  ui.text(p.logs+' logs in your pack')
  if(p.logs>=1&&!p.wrap)act('Trade 1 log · Clean bandage','You traded timber for bandages.',()=>{p.logs--;p.wrap=1;bond(o,'You trade fairly.')},'mend')
  if(p.logs>=2)act('Trade 2 logs · Oil and whetstone','Your sword and axe are like new.',()=>{p.logs-=2;repair();bond(o,'You trade fairly.')},'axe')
  if(p.logs>=3&&!s.charm)act('Trade 3 logs · Heron charm','You recover stamina faster.',()=>{p.logs-=3;s.charm=true;bond(o,'You bought my best charm.')},'bloom')
  if(!p.logs)ui.small('Split a fallen trunk and pack the short logs to trade.')
  const last=(s.news||[]).filter(n=>o.heard?.includes(n.id)).pop()
  if(last)ui.text('“They say a traveller '+last.text+'. Would that be you?”')
  break}
 case 'isolde':
  talk(s.wren?'“You spoke up for someone who could never repay you. The court is still talking about it.”':'“The one in the yard owes less than the wine at this table. Nobody here will say so aloud.”')
  break
 case 'wren':
  if(!s.wren){
   talk('“Two seasons’ levy. That’s all it was. My sister thinks I’m still at the mill.”')
   act('Cut the bonds · The watch will come','You cut Wren loose. The watch is after you.',()=>{
    s.wren='escaped';s.law++;s.alarm={x:o.x,z:o.z,end:s.time+40}
    news(w,'cut the prisoner Wren loose',1,['wren','isolde']);bond(o,'You cut me loose with your own blade.',4);bond(find('mael'),'You stole my prisoner.',-2);bond(find('edric'),'You broke the king’s peace.',-1)
   },'sword')
   ui.small('You could also settle your business with Mael and ask for a release.')
  }else talk(s.wren==='pardoned'?'“Signed and sealed. I’ve read it forty times.”':'“If a soldier asks, I was never at that court.”')
  break
 case 'healer':case 'rin':
  talk('“Sit by the fire. A few stitches, then you can ride.”')
  act('Accept treatment','Rin treated your wounds.',heal,'mend')
  absolve();break
 case 'college':case 'ansel':
  talk('“Fire asks what you would destroy. Glass asks what you would put back together.”')
  spells();break
 case 'royal':case 'mael':meetKing();break
 case 'sky':case 'burial':case 'exit':
  ui.text(o.to===1?'A cold stair descends below the graves. The Unburied waits at the far end.':o.to===2?'A lift of brass and glass rises into the cloud villages.':'The wind carries the sound of bells from home.')
  act('Travel to '+['Bellwick','the Deep','Cloudrest'][o.to],null,()=>w.changeZone(o.to),'compass')
  break
 case 'hall':case 'bell':
  if(s.echo&&!s.chimed)act('Restore the bell','Cloudrest’s bell rings again. Focus returns twice as fast.',()=>{s.chimed=true;w.fx('heal',p.eye,16);bond(find('bell'),'You gave the sky its voice.',3)},'time')
  else if(s.chimed){
    const phase=s.roost?.state
    talk(phase==='befriended'?'“She’s flying again. Jump a second time and you’ll feel the wind lift you too.”':
      phase==='hostile'?'“Get behind the shrine. You’ve angered her.”':
      phase==='slain'||phase==='falling'?'“I rang this bell to bring her home.”':
      '“Rhyl came when she heard the bell. She’s hurt. Please, go gently.”')
    ui.text(skyJournal(s))
  }else talk('“Below the graves the Unburied keeps a tongue of silver. Bring it back to the sky.”')
  break
 case 'low':
  if(find('shade').hp>0)ui.text('The Unburied holds the lock. Defeat it to open the vault.')
  else if(!s.echo)act('Recover the bell tongue','Take the silver tongue to Cloudrest.',()=>s.echo=true,'pack')
  else ui.text('The vault is empty.')
  break
 case 'sign':
  ui.text('North over the bridge leads to the High Court. The infirmary and crypt stand on the west side of this road. The observatory and college are on the east.')
  ui.btn('Open the travel map',()=>g.open('travel'),'compass');break
 case 'rack':timber();break
 case 'grave':break
 case 'hollis':{const L=s.larder??={meat:6,hides:0,sold:0};talk('“If it had legs this morning, I can make it supper by night.”');ui.small(Math.floor(L.meat)+' cuts of meat and '+L.hides+' hides on his hooks.');break}
 default:if(npc){const l=voices[id];if(l)talk(l[((s.day||0)+(o.leg||0))%l.length]);break}ui.text(s.zone?'A quiet house with a view across the clouds.':'Smoke rises from the chimney. The door is on the latch; push it and walk in.')
 }
 if(!npc&&!s.zone)for(const a of sleepers(w,id))act('Knock for '+a.name,a.name+' comes to the door.',()=>knock(w,a),'use')
 if(guest?.memory.length){ui.line();ui.small(o.name+' remembers: “'+o.memory.slice(0,3).join(' ')+'”')}
 ui.btn('Leave',()=>g.close(),'arrow')
}
