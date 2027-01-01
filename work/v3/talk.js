import {school,goal,advance,takeShard,startDuel,endSchool,giveOrbs} from './lessons'
import {hour,setHour} from './days'
import {news} from './routine'
// What the people of the Glass School say. Returns false for anyone else.
export function schoolTalk(id,{w,s,p,ui,act,talk,bond,find}){
 const q=school(s),step=q.step
 if(id==='shard')return false
 const teach=['ysolde','corbin','thane'].includes(id)
 if(['ysolde','school','desk'].includes(id)){
  if(step==='new'){
   talk(id==='ysolde'?'“You walked up here on your own feet. That is the entrance examination. Fire, hands, frost: three lessons. After that you may be of use to me.”':'A book lies open. Every page has a name, and the last line is empty.')
   act('Write your name in the book',s.magic?'You are a pupil of the Glass School. Corbin has your first lesson in the yard.':'You are a pupil of the Glass School. The first five spells are yours. Corbin has your first lesson in the yard.',()=>{if(!s.magic){s.magic=true;p.mana=100}w.equip(2);bond(find('ysolde'),'You wrote your name in our book.',1);advance(w,'fire')},'journal')
  }else if(['fire','hands','frost'].includes(step))talk('“Finish your lessons first. The Glass has waited ninety years. It can wait for you to stop burning your sleeves.”')
  else if(step==='shards'){talk('“My teacher’s teacher made this Glass to hold back the night, and then stepped into it to see what was there. It broke behind him. Three pieces are missing. Bring them, and we shall finally know what we are living next to.”');if(!q.told){q.told=true;news(w,'was asked to mend the Great Glass',1,['ysolde','corbin'])}}
  else if(step==='ritual')talk('“You have them. All three. Set them after dark, when the Glass is awake. And keep something in your hand.”')
  else if(step==='done')talk(q.end==='freed'?'“Ninety years, and you let him go with a word. I would not have had the courage. Teach me that one day.”':'“He is quiet in there. I check every night. You did what I would have done, and I have not slept well since.”')
  if(id==='ysolde'&&step!=='new')act('Refill focus','Ysolde breathes on a cold lamp, and your focus returns.',()=>p.mana=100,'mend')
 }else if(id==='corbin'){
  if(step==='new')talk('“Name in the book first. Then fire. Those are the rules, and the rules are why we still have a roof.”')
  else if(step==='fire'){talk('“Four braziers, one fire each, and all of them burning together. They go out in less than half a minute, so do not stand there admiring the first.”');act('Begin','Corbin steps back. Light all four braziers with Ember.',()=>{w.equip(2);p.mana=100},'ember')}
  else talk('“Your Ember has a proper weight to it now. Mind the thatch when you go down the hill.”')
 }else if(id==='thane'){
  if(step==='hands'){talk('“Hands next, the ones you do not have. Three orbs, three rings. Lift, carry, let go gently.”');act('Ask for the orbs again','Thane rolls three star orbs onto the lawn.',()=>{for(const b of [...w.loose.bodies])if(b.spec.name==='orb')w.loose.remove(b);giveOrbs(w);w.equip(6);p.mana=100},'grasp')}
  else if(step==='frost'&&!s.frost){talk('“Frost is only patience, thrown hard. It holds a fire still, it holds a wolf still, and it holds water still enough to walk on.”');act('Learn Frost','You learned Frost. Freeze the pond beside the yard.',()=>{s.frost=true;p.mana=100;w.equip(8);w.fx('heal',p.eye,12)},'frost')}
  else if(step==='frost')talk('“The pond. Aim at the water, not at me.”')
  else talk(['new','fire'].includes(step)?'“Corbin will want you first. Come back when you smell of smoke.”':'“Ice lasts about half a minute. Count, and do not stop to look at the fish.”')
 }else if(['nia','osric','fen'].includes(id)){
  talk({nia:step==='done'?'“I saw the light in the windows that night. I am going to be exactly like you. Do not tell Corbin.”':'“I hit the straw nine times out of ten. We do not talk about the tenth.”',osric:'“If you freeze the soup it keeps for weeks. I am working on it.”',fen:step==='shards'?'“There is a ring of stones west of the new village. It hums after dark. I did not stay to hear the tune.”':'“Lightning is easy. Lightning where you meant it is second year.”'}[id])
 }else if(id==='pale'){
  if(step!=='choice'){talk('He does not seem to hear you.');return true}
  talk('“I stepped in to look at the night, and the night kept me. Ninety winters on the wrong side of a window. Finish it, child. Either way I shall be warm.”')
  ui.text('The choice stays in this save.')
  act('Let him go',null,()=>endSchool(w,'freed'),'mend');act('Bind him in the Glass',null,()=>endSchool(w,'bound'),'storm')
 }else if(id==='glass'){
  if(step==='ritual'){const h=hour(s),dark=h>=20.4||h<5;ui.text('Three shards, three empty places. The surface is as dark as deep water.');act(dark?'Set the shards in the Glass':'Wait for nightfall and set the shards',null,()=>{if(!dark)setHour(s,22);startDuel(w)},'time');ui.small('Come rested and with full focus. You cannot tell what will come out.')}
  else if(step==='done')talk('The Glass is whole. '+(q.end==='freed'?'It shows the stars, and nothing else.':'Now and then somebody inside it turns a page.'))
  else ui.text('A mirror as wide as a cart, cracked from edge to edge. '+(q.shards.length?q.shards.length+' of three missing pieces hang in the frame.':'Three pieces are missing.'))
 }else return false
 if(teach&&step!=='done'&&step!=='new')ui.small(goal(s))
 return true
}
// Lucan has used the third shard as a paperweight for years.
export function lucanTalk({w,s,ui,act,talk,bond,find}){
 const q=school(s);if(q.step!=='shards'||q.shards.includes('king'))return
 const lucan=find('lucan'),friend=lucan.trust>0||s.pardon||s.collected
 talk('“This? I found it in a drawer. It holds down the reign of Aldric the Damp very nicely. Why, is it something?”')
 if(friend)act('Tell him what it is','“Then take it, take it, before it hears us.” Lucan gave you the shard.',()=>{bond(lucan,'You told me the truth about my paperweight.',1);takeShard(w,'king')},'journal')
 else act('Copy a page for him in exchange · 3 hours','You copied the reign of Aldric the Damp. Lucan gave you the shard.',()=>{setHour(s,(hour(s)+3)%24);bond(lucan,'You copied a page for me.',2);takeShard(w,'king')},'journal')
 act('Slip it into your sleeve','You took the shard while Lucan looked for his glasses.',()=>{lucan.trust=Math.max(-5,lucan.trust-2);lucan.memory.unshift('My paperweight disappeared when you were here.');takeShard(w,'king')},'grasp')
}
export function takeLabel(shard){return shard==='lake'?'The isle was only ever reached by boat, or by someone with cold hands.':'The stones are silent. The light in them belonged to this.'}
