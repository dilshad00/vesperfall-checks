import {fallen,setUpright} from './shoving'
import {seatIn,sitOn} from './sitting'
import {canLift,liftUp} from './ascend'
import {v,hypot,sin,cos} from './core'
import {grab,release,putDown} from './grasp'
import {useful,isBed,sleepIn,unsafe,doze,storeOf} from './household'
import {hoursDead} from './decay'
import {useWork,kindOfLog} from './works'
import {hurtWork} from './breaking'
import {loadOf,useSledge,canStack,putBackLoad} from './haul'
import {tie} from './lasso'
import {gather} from './craft'
import {stonesIn,gatherStones,loadStone,unloadStones,PER_STONE} from './quarry'
import {roomOn} from './haul'
import {PICK} from './equipment'
import {altarOf,takeOff} from './altar'
// One button for everything. Use on something that allows more than one thing opens
// a short list beside it; what allows only one thing is simply done. Held down, the
// button always shows the list. New kinds of action belong here, never on the screen.
//   a choice: {label, icon, run, note}      the first one is what a plain Use does
const heavy=b=>b.spec.mass>17,near=(w,o,r)=>hypot(o.x-w.p.x,o.z-w.p.z)<r
const shove=(w,b)=>{w.loose.wake(b);const f=w.forward,k=Math.min(4.5,190/b.spec.mass+1);b.vx+=f.x*k;b.vz+=f.z*k;b.vy+=.6;b.wx+=f.z*k*.8;b.wz-=f.x*k*.8;b.moved=true;b.owner='player';w.fx('thump',b.c,3);w.event('shoved',b.id)}
export function choicesFor(w,t,all=false){
 const l=[],add=(label,icon,run,note)=>l.push({label,icon,run,note}),p=w.p
 // What is in the hands already.
 if(w.hold){const h=w.hold,name=(h.b?.spec.title||h.a?.name||'').toLowerCase();if(h.drag&&all&&h.a){add('Let go','use',()=>release(w));add('Take on the shoulder','use',()=>{const a=h.a;release(w);grab(w,{type:'corpse',obj:a,part:1,len:1})})}
  else if(h.shoulder&&all){add('Put down gently','use',()=>putDown(w));add('Throw off','arrow',()=>release(w,true));if(h.a)add('Drag instead','use',()=>{const a=h.a;release(w);drag(w,{type:'corpse',obj:a,part:5,len:1})})}
  else if(all){add('Put down','use',()=>putDown(w));add('Throw','arrow',()=>release(w,true))}void name;return l}
 if(!t||p.pull||w.setting||w.layout)return l;const o=t.obj
 if(t.type==='npc'&&all&&t.len<=2.75&&canLift(w,o)){add('Talk','journal',()=>w.hook.interact?.(t));add('Carry through the air','up',()=>liftUp(w,o));return l}
 if(t.type==='corpse'&&o.altar==null&&t.len<=2.75){
  const tied=o.hp>0;if(tied&&!o.tied){add('Tie up','use',()=>tie(w,o));if(!all)return l}
  if(!tied||o.tied){add(tied?'Carry on the shoulder':'Carry','use',()=>grab(w,t,false));add('Drag along the ground','use',()=>drag(w,t))}
  if(tied&&o.tied)add('Speak, untie …','journal',()=>w.hook.interact?.({type:'npc',obj:o,pos:t.pos,len:t.len}));return l
 }
 if(t.type==='corpse'&&o.altar!=null&&o.hp<=0||t.type==='altar'&&o.who){const A=t.type==='altar'?o:altarOf(w.s,o),a=w.s.actors.find(a=>a.id===A?.who);if(a&&a.hp<=0){add('Lift off the stone','use',()=>takeOff(w,A));add('Look at the altar','journal',()=>w.hook.interact?.({type:'altar',obj:A,pos:t.pos,len:t.len}))}return l}
 if(t.type==='thing'&&t.len<=2.75){
  const b=o,q=b.spec;if(!p.mount&&fallen(b))add('Set upright','use',()=>setUpright(w,b))
  if(!p.mount&&!w.hold&&seatIn(b))add('Sit down','time',()=>sitOn(w,b))
  if(!p.mount&&['stick','bough'].includes(q.name)){add(q.name==='stick'?'Pick up':'Strip','use',()=>gather(w,b));if(all)add('Take in hand','use',()=>grab(w,t,false));return l}
  if(!p.mount&&useful(w,b)){const no=isBed(b)&&unsafe(w);if(isBed(b))add(w.s.night||w.s.clock<6.4?'Sleep until morning':'Rest until dusk','time',()=>{if(no)return w.say(no,1.8);doze(w,()=>sleepIn(w,b)&&w.hook.saved?.())},no);else add('Open','pack',()=>w.hook.interact?.({type:'home',obj:b}),Object.keys(storeOf(w,b)).length?null:'empty');add('Move it','use',()=>grab(w,t,false));if(heavy(b))add('Push it','arrow',()=>shove(w,b));return l}
  if(stonesIn(b)){const S=w.s.sledge,room=S&&!w.s.zone&&near(w,S,7)?roomOn(S):0;if(q.name==='fieldstone'){add('Put in the pack','pack',()=>gatherStones(w,b),'all that lie here');if(room>PER_STONE)add('Load on the sledge','use',()=>loadStone(w,S,b,room));add('Take in hand','use',()=>grab(w,t,false))}else{if(room>PER_STONE*4)add('Load on the sledge','use',()=>loadStone(w,S,b,room),'worth four stones');add('Drag','use',()=>grab(w,t,false));add('Break it','axe',()=>w.toil(PICK));add('Push it','arrow',()=>shove(w,b))}return l}
  if(q.carcass&&q.mass>9&&q.mass<150){add('Carry on the shoulder','use',()=>grab(w,t,false));add('Drag along the ground','use',()=>drag(w,t))}
  else if(heavy(b)){add('Drag','use',()=>grab(w,t,false));add('Push over','arrow',()=>shove(w,b))}
  else{add('Take','use',()=>grab(w,t,false));if(all)add('Push away','arrow',()=>shove(w,b))}return l
 }
 if(t.type==='log'&&o.len<=2.34&&!w.timber.held){
  add('Carry on the shoulder','use',()=>{if(p.mount)w.ride();w.timber.hold(o)});if(!all)return l
  add(o.part?'Put in the pack as billets':'Put in the pack','pack',()=>{w.focus=t;w.pack()},p.logs?p.logs+' in the pack':null);const S=w.s.sledge;if(S&&!w.s.zone&&near(w,S,7)&&loadOf(S)<14)add('Load on the sledge','use',()=>putBackLoad(w,S,o),Math.ceil(loadOf(S))+' / 14');return l
 }
 if(t.type==='rock'){add('Break it with the pickaxe','axe',()=>w.toil(PICK));return l}
 if(t.type==='stonework'){add('Take it down with the pickaxe','axe',()=>w.toil(PICK));return l}
 if(t.type==='sledge'){const S=o.sledge,n=S.logs.length;if(w.timber.held){add('Load it','use',()=>useSledge(w,o));return l}const pull=()=>useSledge(w,{sledge:S,end:'rope'}),take=()=>useSledge(w,{sledge:S,end:'load'});if(n&&o.end==='load'){add('Take a log','use',take);add('Pull the sledge','arrow',pull)}else{add('Pull the sledge','arrow',pull);if(n)add('Take a log','use',take)}if(S.stones)add('Take the stones','pack',()=>unloadStones(w,S),S.stones+' of them');return l}
 if(t.type==='work'&&!w.timber.held){const door=o.k==='door'&&o.n>=3;add(door?o.open?'Close':'Open':o.k==='rack'&&o.n?'Take a log':'Take down','use',()=>useWork(w,t));if(all&&(door||o.k==='rack'&&o.n))add('Tear it down','axe',()=>hurtWork(w,o,999,t.pos,null));return l}
 return l
}
export const drag=(w,t)=>grab(w,{...t,drag:true},false)
// Use was pressed. True when a list or a choice has taken care of it.
export function choose(w,t,all=false){
 const l=choicesFor(w,t,all);if(!l.length)return false;if(!all&&l[0].label==='Sit down'){l[0].run();return true} // a seat is for sitting; held down, the button shows the rest
if(l.length>1&&w.hook.choose){w.hook.choose({title:t?.obj?.spec?.title||t?.obj?.name||(t?.type==='log'?'Log':t?.type==='sledge'?'Sledge':w.hold?w.hold.b?.spec.title||w.hold.a?.name:''),list:l,at:t?.pos?.clone?.()||null});return true}l[0].run();return true
}
void v;void sin;void cos;void hoursDead;void kindOfLog;void canStack
