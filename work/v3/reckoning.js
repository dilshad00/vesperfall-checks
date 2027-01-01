import {v,at,sin,cos,PI,TAU,hypot,dist,turn,planar,rng,tint,min,clamp} from './core'
import {Mesh,MAT as M} from './mesh'
import {gameHours} from './decay'
import {near,isChild,parentsOf} from './kin'
import {news} from './routine'
import {hour} from './days'
import {YARDS,spot} from './mortal'
// What follows from calling the dead back.
//  The Paid Debt     Una's father knows where the king's receipt lies
//  Dead man walking  the watch wants the restless put down
//  Back to the quiet some of those who came back would rather not have
const get=(s,id)=>s.actors.find(a=>a.id===id)
const says=(w,a,line,far=16)=>{if(!w.silent&&dist(w.p,a)<far)w.say(a.name+': '+line,4.4)}
export const SLEDGE={x:11,z:-30}
export const debtStep=s=>s.debt?.step||null
const steps=['heard','tin','proof','paid']
const move=(w,step,how)=>{const s=w.s,d=s.debt??={};if(steps.indexOf(step)<=steps.indexOf(d.step))return false;d.step=step;if(how)d.how=how;w.event('debt',step);sites(w);return true}
// ------------------------------------------------------------- the place
// Emmet lies alone on the hill west of Bellwick: a debtor gets no bell. Called on
// loading, so that journeys begun before 6.1 have the grave as well.
export function layEmmet(w){
 const s=w.s,a=get(s,'emmet');if(!a||s.emmetLaid)return
 s.emmetLaid=true;const k=spot('lone',0);Object.assign(a,{hp:0,buried:true,fall:null,x:k.x,z:k.z,diedAt:gameHours(s)-26400})
 ;(s.graves??=[]).push({yard:'lone',slot:0,id:'emmet',name:'Emmet',day:1,flowers:0,kin:['una'],early:true})
}
export function sites(w){
 const t=w.town,s=w.s;if(s.zone)return
 t.interactions=t.interactions.filter(q=>q.id!=='sledge')
 const y=w.land.floor(SLEDGE.x,SLEDGE.z);if(s.debt?.step!=='paid')t.interactions.push({id:'sledge',title:'A broken sledge',x:SLEDGE.x,y:y+.45,z:SLEDGE.z,rad:.7})
}
let sled,tin
const model=()=>sled??=(()=>{
 const m=new Mesh(),r=rng(613),oak=0x6d5038
 for(const s of [-1,1]){m.box(v(s*.42,.07,0),.075,.1,1.9,tint(oak,s>0?.92:1.06),M.wood);m.rod(v(s*.42,.08,.93),v(s*.42,.4,1.2),.04,.03,oak,7,M.wood);for(const z of [-.7,0,.7])m.box(v(s*.42,.21,z),.06,.2,.07,tint(oak,.8),M.wood)}
 for(let i=0;i<7;i++){if(i===4)continue;m.local(at(v((r()-.5)*.05,.33,-.82+i*.27),(r()-.5)*.09,i===5?.18:0),()=>m.box(v(),1.02,.04,.2,tint(oak,.85+.4*r()),M.wood))}
 m.local(at(v(.75,.04,.5),.7,.05),()=>m.box(v(),.9,.04,.19,tint(oak,.9),M.wood))
 for(const x of [-.2,.16])m.rod(v(x,.45,-.75),v(x+.03,.45,.42),.1,.09,tint(0x7a6650,.9+.2*r()),9,M.wood)
 return m.pack()})()
const box=()=>tin??=(()=>{const m=new Mesh();m.box(v(0,.09,0),.3,.17,.2,0x8a8d90,M.metal);m.box(v(0,.185,0),.32,.035,.22,0xa4a6a4,M.metal);m.box(v(0,.12,.105),.05,.06,.015,0xb9863c,M.metal);return m.pack()})()
export function drawReckoning(w,r){
 const s=w.s;if(s.zone||r.enclosed)return
 const {x,z}=SLEDGE,eye=r.cam.position;if(hypot(x-eye.x,z-eye.z)>75)return
 const y=w.land.ground(x,z),p=v(x,y+.3,z);r.draw(model(),at(v(x,y,z),.65,-.05,.06),p,1.5,1)
 if(s.debt?.found&&s.time-s.debt.found<40)r.draw(box(),at(v(x-.95,w.land.ground(x-.95,z+.5),z+.5),.5),v(x-.95,y,z+.5),.4,1)
}
// ------------------------------------------------------------- the goal
export function debtGoal(s){
 const d=s.debt;if(!d)return null
 const a=get(s,'emmet'),una=get(s,'una'),up=a?.hp>0
 if(d.step==='paid')return 'Emmet’s debt was paid long ago, and now everybody knows it.'
 if(d.step==='proof')return s.pardon?'You have the king’s receipt. Una should see it.':'You have the king’s own receipt for three cords of pine. Lay it before Mael at the High Court.'
 if(d.step==='tin')return 'The receipt lies in a tin by the broken sledge, over the northern bridge and right of the road, on Alder Rise.'
 if(up&&a.undead?.kind==='restless')return 'Something walks about with Emmet’s face, and it knows nobody. Put it to rest. Then he could be called again.'
 if(up)return a.undead?'Emmet cannot speak any more. Perhaps his hands still remember where he hid the receipt.':'Emmet is awake. Ask him about the receipt.'
 return 'Una’s father swore he had paid King Mael. He lies alone on the hill west of Bellwick, above the wood. The dead know what the living forgot'+(s.magic?'.':', but you would need magic to ask them.')
}
// Lines about the raised, for the journal.
export function raisedNow(s){
 const list=[];for(const a of s.actors){if(a.hp<=0||a.zone!==0)continue
  if(a.undead)list.push(a.name+' · '+(a.undead.kind==='thrall'?a.undead.post?'keeps watch for you':a.undead.seek?'searches for you':'follows you':'walks, and knows nobody'))
  else if(a.returned)list.push(a.name+' · alive again'+(a.returned.weary?', but restless in the heart':''))}
 return list
}
// ------------------------------------------------------------- what people say
export function unaDebt({w,s,ui,act,talk,bond,find}){
 const o=find('una'),a=find('emmet'),d=s.debt;if(!a)return
 if(d?.step==='paid')return
 if(d?.step==='proof'&&s.pardon){
  talk('“That is his hand. ‘Three cords, received in full.’ He told the truth. All those years, and he told the truth.”')
  act('Give Una the receipt','Una keeps the receipt in a frame above her bed.',()=>{move(w,'paid');bond(o,'You proved that my father was an honest man.',3)},'journal');return
 }
 if(a.hp>0&&a.undead){
  if(a.undead.kind==='thrall'){talk('“That is my father. You put a string on my father.”');ui.text('She does not look at you when she says it.')}
  else talk('“I saw him at the edge of the wood. He looked straight at me, and he did not know me. Please. Make it stop.”')
  return
 }
 if(a.hp>0){talk(a.metUna?'“He snores. I had forgotten that he snores.”':'“They say somebody walked down from the hill last night. Do not tell me who. Not until I see it.”');return}
 if(!d)act('Ask about her father','Emmet lies alone on the hill west of Bellwick.',()=>{move(w,'heard');w.say('Una: “He swore he had paid. He hauled the wood to court himself. But nobody there remembered it, so nobody rang the bell for him. He lies on the hill, alone.”',7)},'journal')
 else if(d.step==='heard'){talk('“He swore to his last day that he had paid. If I could ask him one thing, it would be where he put that paper.”');if(d.wronged&&!d.sorry)act('Tell her what you did',null,()=>{d.sorry=true;bond(o,'You told me yourself what you did to my father.',2);w.say('Una: “I know. I saw. But you said it to my face. Not many would.”',4.5)},'mend')}
}
export function emmetTalk({w,s,p,ui,act,talk,bond,find}){
 const o=find('emmet'),d=s.debt,una=find('una')
 if(!d||d.step==='heard'){
  talk('“Paid? Of course I paid. Three cords of straight pine, over the bridge and up to the gate, and Mael’s own steward put his seal on it. I am dead, not a liar.”')
  act('Ask where the receipt is','The receipt lies in a tin by the broken sledge on Alder Rise.',()=>{move(w,'tin','life');w.say('Emmet: “The sledge broke on Alder Rise on the way home, over the bridge and right of the road. I buried the tin beside it. I meant to go back when my cough was better.”',7)},'journal')
 }else if(d.step==='tin')talk('“Over the bridge, right of the road. You cannot miss the sledge. Nobody ever mended anything on that hill.”')
 else if(d.step==='proof')talk('“That is it! Look at the date. Now go and read it to Mael, slowly. And look at his face for me, will you?”')
 else talk(una?.hp>0?'“They rang the bell. Not for a burial, just for me. My girl had them ring it.”':'“I got my name back. I would have given it for one more day of hers.”')
}
// A servant has no voice left, but it does what it is told.
export function thrallErrand({w,s,act},o){
 if(o.id!=='emmet'||['tin','proof','paid'].includes(debtStep(s))||o.undead.seek)return
 act('Find the receipt',null,()=>{move(w,'heard');o.undead.post=null;o.undead.seek={...SLEDGE};w.say('Emmet turns his head to the north, and begins to walk.',4)},'journal')
}
export function digTin({w,s,ui,act}){
 const d=s.debt
 if(d?.step==='tin')act('Dig beside the sledge','A tin, sealed with wax. Inside: “Three cords, received in full. Mael.”',()=>unearth(w,'life'),'dig')
 else ui.text(d?.step==='proof'?'The hole beside the sledge is empty now.':'A runner has snapped. The load was left where it fell, years ago. Whoever pulled this walked home.')
}
function unearth(w,how){
 const s=w.s,y=w.land.floor(SLEDGE.x,SLEDGE.z);if(!move(w,'proof',how))return
 s.debt.found=s.time;w.fx('dig',v(SLEDGE.x-.9,y+.1,SLEDGE.z+.5),18);w.fx('tap',v(SLEDGE.x-.9,y,SLEDGE.z+.5));w.hook.changed?.()
}
// The king is shown his own seal. This clears Una whatever was signed before.
export function kingDebt({w,s,act,talk,bond,find}){
 if(debtStep(s)!=='proof'||s.pardon)return false
 const e=find('emmet'),alive=e?.hp>0&&!e.undead,una=find('una')
 talk(alive?'“This is my seal. And they tell me the man himself is walking about in Bellwick, asking for an apology. I have fought wars that were less embarrassing.”':'“This is my seal. Three cords, received in full. Then I have taxed a dead man’s daughter for my own steward’s bad memory.”')
 act('“Now write that she is free.”','Mael tore up the levy. Una owes nothing, and never did.',()=>{
  move(w,'paid');s.crown='free';s.pardon=true;s.law=0;s.alarm=null
  news(w,'proved that Una’s father had paid his debt',2,['una','edric','mael','lucan'].filter(id=>find(id)))
  if(una)bond(una,'You proved that my father was an honest man.',4);if(e?.hp>0&&!e.undead)bond(e,'You gave me my name back.',3);bond(find('mael'),'You showed me my own mistake, and did not smile.',1);bond(find('edric'),'I heard the king tear up the levy.',1)
 },'journal')
 return true
}
// The watch does not ask who called them. Not the first time.
export function watchTalk({w,s,p,act,talk,bond,find,ui},o){
 const h=s.hunt,walking=s.actors.find(a=>a.hp>0&&a.zone===0&&a.undead?.kind==='restless')
 if(h?.done){
  const n=(s.hunts||0)+1,odd=n>2
  talk(odd?'“That makes '+n+', traveller. Each time the dead get up, there you are, and each time you are kind enough to put them down again. I can count.”':'“'+h.name+' is lying still? Good. Then the children can go out for water again.”')
  act(odd?'Say nothing':'Take the watch’s thanks',odd?o.name+' is watching you.':'The watch sharpened your blades and closed your page in their book.',()=>{s.hunt=null;s.hunts=n;if(odd){bond(o,'The dead walk wherever you have been.',-1);return}s.law=0;s.alarm=null;p.edge=48;p.axe=64;p.hp=100;bond(o,'You put '+h.name+' to rest for us.',1);news(w,'put the walking dead to rest',1,[o])},'sword');return true
 }
 if(!walking)return false
 const far=Math.round(dist(o,walking)),dir=['north','north-west','west','south-west','south','south-east','east','north-east'][Math.round(((planar(o,walking)-PI)/TAU+2)*8)%8]
 if(h&&h.id===walking.id){talk('“'+walking.name+' is still out there. '+far+' paces '+dir+', by the last report. Be quick. They do not get tired.”');return true}
 talk('“You will think I have been drinking. '+walking.name+' was dead, and now '+walking.name+' is up and walking, '+far+' paces '+dir+' of here. My people will hold a bridge against anything that breathes.”')
 act('Promise to put '+walking.name+' to rest','You promised the watch to deal with '+walking.name+'.',()=>{s.hunt={id:walking.id,name:walking.name}},'sword');return true
}
export const fellBack=(w,a)=>{const h=w.s.hunt;if(h?.id===a.id&&!h.done){h.done=true;w.record(a.name+' lies still. The watch will want to know.')}}
export function huntGoal(s){const h=s.hunt;return !h?null:h.done?h.name+' is at rest. Tell the watch.':'The watch asked you to put '+h.name+' to rest.'}
// ------------------------------------------------------------- back to the quiet
export function wearyTalk({w,s,act,talk,bond},o){
 const q=o.returned;if(!q?.weary)return false
 if(gameHours(s)-q.at<10){talk('“The sun is very loud. Was it always? Give me a while.”');return true}
 talk('“You meant it kindly. I know. But I eat and taste nothing, and I sleep and get no closer to where I was. I had finished. Do you understand? Let me go back.”')
 act('Let '+o.name+' go',null,()=>{
  const kin=s.actors.filter(b=>b!==o&&b.hp>0&&near(s,b,o)>1);o.eased=true;o.returned=null;o.trust=min(5,o.trust+3)
  w.damage(o,999,'curse',false,v(o.x,o.y+1.1,o.z),v(0,0,.2));o.killer=null;for(const b of kin){bond(b,'You let '+o.name+' go gently.',1)}
  w.fx('bell',v(o.x,o.y+1,o.z),0);w.record(o.name+' went back to the quiet, and thanked you.');w.event('eased',o.id)
 },'mend')
 if(!(q.asked>gameHours(s)))act('Ask for one more spring',null,()=>{
  const kin=s.actors.find(b=>b!==o&&b.hp>0&&!b.undead&&near(s,b,o)>1)
  if(kin){q.weary=false;bond(o,'You asked me to stay. '+kin.name+' was glad of it.',2);w.record(o.name+' will stay, for '+kin.name+'.');w.event('stayed',o.id)}
  else{q.asked=gameHours(s)+24;w.say(o.name+': “For whom? Name me one person who set a place for me.”',4.5)}
 },'bloom')
 return true
}
// ------------------------------------------------------------- in the world
// Emmet goes to find his daughter first. Later he keeps near her, and those who
// want to go back come looking for whoever woke them.
export function returnedMind(w,a,dt,motion){
 const s=w.s,p=w.p,t=s.time,q=a.returned
 if(a.id==='emmet'&&!a.metUna){
  const una=w.folk.find(b=>b.id==='una'&&b.hp>0);if(!una)return false
  if(dist(a,una)<2.2){a.metUna=true;return false}
  motion(w,a,dt,una,'Looking for Una',1.3,dist(a,una)>30?2.1:1.5);return true
 }
 if(q?.weary&&!p.away&&gameHours(s)-q.at>10&&gameHours(s)>(q.called||0)&&dist(a,p)<28&&hour(s)>6.5&&hour(s)<21&&!p.mount&&!p.broom){
  if(motion(w,a,dt,p,'Looking for you',2,1.7)||dist(a,p)<2.3){q.called=gameHours(s)+24;a.yaw=planar(a,p);says(w,a,'“There you are. May I ask you for something?”')}
  return true
 }
 return false
}
const days=[[-9,8,-PI/2,'mend','Whittling a spoon'],[-2,5,.4,'idle','Telling old stories'],[2,8,1,'read','Reading the king’s letter again']]
export function emmetDay(w,a,dt,motion){
 const [x,z,yaw,action,task]=days[(a.leg||0)%3];if(!motion(w,a,dt,v(x,0,z),'Taking a slow walk',.3,1.2)){a.postAt=0;return}
 a.postAt||=w.s.time;a.yaw=turn(a.yaw,yaw,dt*3);a.action=action;a.task=task;if(w.s.time-a.postAt>26){a.postAt=0;a.leg=(a.leg||0)+1}
}
// The servant on its errand. True while it is busy with it.
export function seekMind(w,a,dt,motion){
 const k=a.undead.seek,t=w.s.time;if(!k)return false
 const to=v(k.x-.95,0,k.z+1.15);if(!motion(w,a,dt,to,'Walking where it once walked',.35,1.9)){k.t=0;return true}
 k.t||=t;a.yaw=turn(a.yaw,PI,dt*5);a.action='kneel';a.task='Digging with its hands';if(w.number%36<2)w.fx('dig',v(k.x-.95,a.y+.05,k.z+.5),5)
 if(t-k.t>7){a.undead.seek=null;a.undead.post={x:a.x,z:a.z,yaw:PI};unearth(w,'thrall');w.record('Emmet holds out a tin. “Three cords, received in full. Mael.”')}
 return true
}
export function wakeEmmet(w,a){
 const q=a.returned,una=get(w.s,'una');move(w,'heard');a.trust=min(5,(a.trust||0)+3)
 says(w,a,'“Who are you? … No, that can wait. Where is Una? Where is my girl?”')
 return !!una
}
export const wrongEmmet=(w,kind)=>{move(w,'heard');w.s.debt.wronged=kind}
export const reunited=(b,a)=>b.id==='una'&&a.id==='emmet'
