import {v,at,xf,mul,add,sub,scale,mix,min,max,clamp,lerp,abs,sin,cos,hypot,dist,turn,planar,angleDiff,smooth,rng,tint,PI,TAU,UP,Z} from './core'
import {Mesh,MAT as M} from './mesh'
import {gameHours} from './decay'
import {bouquet} from './rooms'
import {near,person,isChild,townOf} from './kin'
import {opening} from './raise'
import {drawRemains,shown} from './remains'
import {isBaby} from './kin'
import {begin} from './citizens'
import {seekAhead,YARDS,HEARTS,DEEP,spot,plot,gate,syncYards,labour,finish,sow,trench,mound,level,fence} from './graveyard'
// Death has consequences only for those who learn of it. A body has to be seen,
// in the light, in front of someone, with nothing in between. Whoever finds it
// kneels down, fetches a second pair of hands, and brings it to the burial
// ground of its own settlement. The bell calls the neighbours. Nobody goes
// looking for the dead they have not heard about.
export {YARDS,spot}
const get=(s,id)=>s.actors.find(a=>a.id===id)
const middle=a=>a.fall?{x:a.fall.points[0][0],y:a.fall.points[0][1],z:a.fall.points[0][2]}:a
const night=s=>{const h=s.clock??9.5;return h<6.4||h>20.6}
const adult=(w,b)=>b.hp>47&&!b.far&&person(b)&&!isChild(w.s,b)&&!['king','lady','captive'].includes(b.role)&&!b.actionLocked&&!b.abed&&!(b.scared>w.s.time)&&!b.duty&&!(b.perch>0)&&b.seat<0
const says=(w,a,line,far=11)=>{if(!w.silent&&dist(w.p,a)<far)w.say(a.name+': '+line,3.8)}
export function sees(w,b,a){
 if(b.abed)return false
 const p=middle(a),d=hypot(p.x-b.x,p.z-b.z),far=(night(w.s)?8.5:16)*(w.air?.fog>.6?.6:1)
 if(d>far||abs(p.y-b.y)>6)return false
 if(d>2.4&&abs(angleDiff(planar(b,p),b.yaw))>1.35)return false
 return w.space.line(v(b.x,b.y+1.52*(b.size||1),b.z),v(p.x,p.y+.22,p.z),.02,null,true)
}
export function learn(w,b,a,how,from=null){
 b.knows??=[];if(b.knows.includes(a.id))return false
 b.knows.push(a.id);if(b.knows.length>16)b.knows.shift()
 const k=near(w.s,b,a);if(k)b.grief=gameHours(w.s)+(k>1?60:12)
 b.memory=[how==='saw'?'I found '+a.name+' dead.':from?from.name+' told me that '+a.name+' is dead.':'The bell rang for '+a.name+'.',...b.memory].slice(0,14)
 w.event(how==='saw'?'found':'told',b.id+'>'+a.id);return true
}
const bodies=s=>s.actors.filter(a=>a.hp<=0&&!a.far&&a.zone===s.zone&&!a.buried&&!a.hanged&&a.fall&&!a.fall.under&&!a.rite&&a.role!=='wolf'&&a.role!=='wraith')
export function stepMortal(w){seekAhead(w);
 const s=w.s;if(s.zone)return
 const now=gameHours(s),jump=now-(s.mortalAt??now);s.mortalAt=now;syncYards(s);s.burials??=[];s.graves??=[]
 const dead=bodies(s)
 for(const a of dead){
  let q=s.burials.find(q=>q.id===a.id)
  if(!q&&!a.fall.rest)continue
  for(const b of w.folk){
   if(b===a||b.hp<=0||!person(b)||b.knows?.includes(a.id)||a.wrapped)continue
   if(!sees(w,b,a))continue
   learn(w,b,a,'saw');if(near(s,b,a)>1)says(w,b,'“No. No, no. '+a.name+'!”');else if(!q)says(w,b,'“Somebody help! It is '+a.name+'.”')
  }
  // Whoever knows and is able takes it on. A child runs to tell a grown-up.
  if(!q){
   const who=w.folk.filter(b=>b.knows?.includes(a.id)&&adult(w,b)&&dist(b,middle(a))<70).sort((x,y)=>dist(x,middle(a))-dist(y,middle(a)))[0]
   if(who){const m=middle(a),own=HEARTS[townOf(a)],town=hypot(own.x-m.x,own.z-m.z)<120?townOf(a):Object.keys(HEARTS).sort((x,y)=>hypot(HEARTS[x].x-m.x,HEARTS[x].z-m.z)-hypot(HEARTS[y].x-m.x,HEARTS[y].z-m.z))[0],p=plot(w,town);if(p){q={id:a.id,name:a.name,phase:'check',finder:who.id,helper:null,...p,town,t:s.time,x:m.x,z:m.z,yaw:0};s.burials.push(q);who.duty=a.id}}
   else for(const b of w.folk)if(b.knows?.includes(a.id)&&b.hp>0&&isChild(s,b)&&!b.duty){const to=w.folk.filter(c=>adult(w,c)&&!c.knows?.includes(a.id)&&dist(b,c)<60).sort((x,y)=>dist(b,x)-dist(b,y))[0];if(to){b.duty=a.id;b.errand=to.id}}
  }
 }
 for(const q of [...s.burials]){
  const a=get(s,q.id);if(!a){s.burials=s.burials.filter(x=>x!==q);continue}
  // A night's sleep or a long wait: the people have seen to it meanwhile.
  if(jump>2.5&&q.phase!=='check'||jump>9){q.quick=true;bury(w,q,a);continue}
  const f=w.folk.find(b=>b.id===q.finder&&b.hp>0&&b.duty===q.id)
  if(!f){
   const next=w.folk.find(b=>b.id===q.helper&&b.hp>0&&!b.asleep)||w.folk.filter(b=>b.knows?.includes(a.id)&&adult(w,b)&&dist(b,q)<(q.phase==="wait"?280:90)).sort((x,y)=>dist(x,q)-dist(y,q))[0]
   if(next&&!(night(s)&&q.phase==='wait')){if(next.id===q.helper)q.helper=null;q.finder=next.id;next.duty=q.id;q.t=s.time;if(q.phase==='carry'&&!a.wrapped)q.phase='check'}
  }
 }
 // A levelled field turns green again when nobody is looking, or in a day or so.
 for(const f of Object.values(s.fields||{}))if(f.stage>3&&!f.pad&&!s.burials.some(q=>q.yard===f.key)){const d=dist(w.p,f),h=now-(f.done||0);if(d>75||h>9&&d>40||h>26)sow(w,f)}
 // Let go of people whose burial is over.
 for(const b of w.folk)if(b.duty&&!s.burials.some(q=>q.id===b.duty)&&!(b.errand&&dead.some(a=>a.id===b.duty)))release(b)
}
const release=b=>{b.duty=null;b.errand=null;b.place=null}
export const free=release
function wrap(w,q,a){const m=middle(a);a.wrapped=true;a.fall.rest=true;q.x=m.x;q.z=m.z;q.y=w.land.floor(m.x,m.z)+.02;if(w.hold?.a===a)w.hold=null}
function call(w,q,a){
 // The bell rings over the settlement and all of it comes. Family further off gets word a little later.
 const s=w.s,Y=YARDS[q.yard],H=HEARTS[Y.town]||Y,town=Y.town;q.guests=[];w.fx('bell',v(Y.x,w.land.floor(Y.x,Y.z)+3,Y.z),0)
 const can=b=>b!==a&&b.hp>20&&person(b)&&b.id!==q.finder&&b.id!==q.helper&&(!b.duty||b.duty===q.id)&&!(b.scared>s.time)&&!isBaby(s,b)&&!['king','lady','captive'].includes(b.role)
 const list=w.folk.filter(b=>can(b)&&(near(s,b,a)>1&&dist(b,Y)<190||a.role!=='bandit'&&b.role!=='bandit'&&(townOf(b)===town&&dist(b,H)<110)&&!['guard','soldier'].includes(b.role))).sort((x,y)=>near(s,y,a)-near(s,x,a)||dist(x,H)-dist(y,H)).slice(0,30)
 for(const b of list){learn(w,b,a,'told',dist(b,H)>46?get(s,q.finder):null);b.duty=q.id;b.place=q.guests.length;b.paid=null;b.marched=dist(b,H)>75||dist(b,Y)<dist(H,Y)*.5;q.guests.push(b.id)}
 // They meet on open ground in the middle of the settlement, on the side towards the field.
 const g=gate(Y),yaw=Math.atan2(g.x-H.x,g.z-H.z);let S={x:H.x,z:H.z};for(let i=0;i<60;i++){const e=i*2.4,R=1.6*Math.sqrt(i),x=H.x+sin(yaw)*5+sin(e)*R,z=H.z+cos(yaw)*5+cos(e)*R;let ok=true;for(let k=0;k<6&&ok;k++)ok=w.space.free(x-sin(yaw)*k*1.2,z-cos(yaw)*k*1.2,.7)&&w.land.deck(x-sin(yaw)*k*1.2,z-cos(yaw)*k*1.2)==null;if(ok){S={x,z};break}}
 q.square=S;q.way=yaw;q.leave=null;q.flowers=0;q.called=s.time
}
function bury(w,q,a){
 const s=w.s,k=spot(q.yard,q.slot)
 const g={yard:q.yard,slot:q.slot,id:a.id,name:a.name,day:(s.day||0)+1,flowers:q.quick?4:min(12,q.flowers||0)||((q.guests?.length||0)>0?2:0),kin:s.actors.filter(b=>b.hp>0&&near(s,b,a)>1).map(b=>b.id)}
 const F=YARDS[q.yard];if(!F.bare){if(F.stage<4)finish(w,F);trench(w,q.yard,q.slot,0,1);mound(w,q.yard,q.slot)}
 s.graves.push(g);a.diedAt??=a.fall?.died??gameHours(s);if(a.fall?.died!=null)a.diedAt=a.fall.died;a.buried=true;a.wrapped=false;a.fall=null;a.x=k.x;a.z=k.z
 for(const b of s.actors)if(b.duty===q.id){b.memory=['We buried '+a.name+' at '+YARDS[q.yard].name+'.',...b.memory].slice(0,14);release(b)}
 s.burials=s.burials.filter(x=>x!==q);w.folk=w.folk.filter(b=>b!==a);settle(w);w.record(a.name+' was laid to rest at '+YARDS[q.yard].name+'.');w.event('buried',a.id)
}
// ------------------------------------------------------------- what each one does
const eulogy=(a,s)=>{
 const by={una:'planted the herbs by the well. We will keep them alive',orr:'knew every tree on this hill by its lean',vale:'raised half the roofs we sleep under',iva:'never let anyone leave the fire hungry',rin:'sat up with all of us, one night or another',marrow:'could smell a storm two days out',wat:'worked this field for forty summers',maud:'had a chair for whoever knocked',hask:'saw a village where we saw trees',dunstan:'carried more than his share, and sang while he did it',linnet:'could hear if a hive was happy',torvald:'never sent out a blade he would not carry himself'}[a.id]
 return ['“We are here for '+a.name+'.”','“'+a.name+' '+(by||'was one of us, and the days are longer without them')+'.”','“Go gently. We will look after the rest.”']
}
export function duty(w,a,dt,walk){
 const s=w.s,t=s.time
 if(a.errand){
  // A child who saw something terrible runs for help.
  const b=w.folk.find(b=>b.id===a.errand&&b.hp>0),dead=get(s,a.duty);if(!b||!dead||dead.buried){release(a);return false}
  if(walk(w,a,dt,b,'Running for help',1.3,3.2)){learn(w,b,dead,'told',a);says(w,a,'“Come quickly! '+dead.name+' is not getting up!”');release(a)}return true
 }
 const q=s.burials?.find(q=>q.id===a.duty),d=q&&get(s,q.id);if(!q||!d){release(a);return false}
 const main=q.finder===a.id,help=q.helper===a.id,k=spot(q.yard,q.slot),since=t-q.t,next=p=>{q.phase=p;q.t=t}
 const face=(x,z)=>{a.yaw=turn(a.yaw,planar(a,{x,z}),dt*4)},pause=(action,task)=>{a.action=action;a.task=task;a.start=t-(t%2.4);a.duration=2.4}
 const F=YARDS[q.yard]
 // The field first. Those who were called to work it stay for the funeral.
 if(q.phase==='clear'){
  if(F.stage>3){for(const id of q.crew||[]){const b=get(s,id);if(b?.duty===q.id&&b.id!==q.finder&&b.id!==q.helper)release(b)}if(main){next('lift');q.yaw=planar(q,k)}else pause('mourn','Standing by '+d.name);return true}
  if(night(s)){if(main&&since>6)next('wait');pause('mourn','Keeping watch by '+d.name);return true}
  const crew=[q.finder,q.helper,...(q.crew||[])].filter(id=>w.folk.some(b=>b.id===id&&b.hp>0&&b.duty===q.id)),i=max(0,crew.indexOf(a.id))
  if(!labour(w,a,dt,walk,F,i,max(1,crew.length),{face,pause,begin}))pause('idle','Catching breath');return true
 }
 if(!main&&!help)return attend(w,a,dt,walk,q,d,k,face,pause)
 const m=d.wrapped?q:middle(d)
 // Nobody can tend a body while someone is dragging it about.
 if(w.hold?.a===d){face(m.x,m.z);pause('idle','Staring at you');if(main&&since>4){q.t=t;says(w,a,'“Put them down. Have you no shame?”');a.trust=max(-5,a.trust-1)}return true}
 if(since>420&&['carry','check','fetch','wrap'].includes(q.phase)){q.quick=true;bury(w,q,d);return true}
 if(q.phase==='check'){
  if(!walk(w,a,dt,v(m.x+.75,0,m.z),'Running to '+d.name,.35,2.9)){q.t=t;return true}
  face(m.x,m.z);pause('kneel',near(s,a,d)>1?'Holding '+d.name:'Kneeling by '+d.name)
  if(since>4.5){
   const b=w.folk.filter(b=>b!==a&&adult(w,b)&&dist(b,m)<75).sort((x,y)=>(dist(x,m)-near(s,x,d)*12)-(dist(y,m)-near(s,y,d)*12))[0]
   if(b){q.helper=b.id;next('fetch')}else next('wrap')
  }return true
 }
 if(q.phase==='fetch'){
  if(help){face(...(o=>[o.x,o.z])(get(s,q.finder)));pause('idle','Listening');return true}
  const b=w.folk.find(b=>b.id===q.helper&&b.hp>0);if(!b){q.helper=null;next('wrap');return true}
  if(walk(w,a,dt,b,'Fetching '+b.name,1.35,2.7)){if(!b.duty||b.duty===q.id){learn(w,b,d,'told',a);b.duty=q.id;says(w,a,'“'+b.name+', come. It is '+d.name+'.”');next('wrap')}else{q.helper=null;next('wrap')}}
  return true
 }
 if(q.phase==='wrap'){
  const side=main?1:-1;if(!walk(w,a,dt,v(m.x+.72*side,0,m.z),'Going back to '+d.name,.3,1.9)){if(main)q.t=max(q.t,t-.1);return true}
  face(m.x,m.z);pause('kneel','Wrapping '+d.name+' in linen')
  const b=help||q.helper&&w.folk.find(b=>b.id===q.helper);if(main&&since>5&&(!b||dist(b,m)<1.3||since>40)){wrap(w,q,d);q.yaw=planar(m,k);next('lift')}return true
 }
 if(q.phase==='lift'||q.phase==='carry'){
  const other=q.helper&&w.folk.find(b=>b.id===q.helper&&b.hp>0&&b.duty===q.id),L=1.36
  if(q.phase==='lift'){
   // In a narrow place they take hold as well as they can.
   const e=main?1:-1,to=v(q.x+sin(q.yaw)*L*e,0,q.z+cos(q.yaw)*L*e);if(since<9&&!walk(w,a,dt,to,'Taking hold',.16,1.2))return true
   a.yaw=turn(a.yaw,q.yaw,dt*5);pause('idle','Taking hold');if(main&&since>1&&(!other||dist(other,v(q.x-sin(q.yaw)*L,0,q.z-cos(q.yaw)*L))<.35||since>14))next('carry');return true
  }
  if(main){
   const ready=F.bare||F.stage>3,g0=ready?null:gate(F),end=ready?v(k.x+.1,0,k.z+2.1):v(g0.x,0,g0.z+3.4),there=walk(w,a,dt,end,'Carrying '+d.name+' home',.45,1.12,'bear')
   // The stretcher trails the one in front and swings round after them.
   const x=a.x-sin(a.yaw)*.1,z=a.z-cos(a.yaw)*.1,yaw=planar(q,{x,z}),gap=hypot(x-q.x,z-q.z);if(gap>L){q.x+=(x-q.x)*(gap-L)/gap;q.z+=(z-q.z)*(gap-L)/gap}q.yaw=turn(q.yaw,yaw,dt*6);const g=w.land.floor(q.x,q.z);q.y=lerp(q.y??g,g+(other?.72:.16),min(1,dt*4))
   if(there&&!ready){
    // No field yet, or one still under the trees: hands are called to make it.
    q.y=w.land.floor(q.x,q.z)+.05;next('clear');settle(w);w.fx('bell',v(a.x,a.y+3,a.z),0);says(w,a,'“This will be the place. Bring axes and spades.”',20);q.crew=w.folk.filter(b=>b!==a&&b.id!==q.helper&&adult(w,b)&&townOf(b)===F.town&&!['guard','soldier','healer','bandit'].includes(b.role)&&dist(b,F)<150).sort((x,y)=>dist(x,F)-dist(y,F)).slice(0,4).map(b=>{learn(w,b,d,'told',a);b.duty=q.id;b.bed=null;return b.id});return true
   }
   if(there){next('dig');q.y=w.land.floor(q.x,q.z)+.05;settle(w)}return true
  }
  const x=q.x-sin(q.yaw)*L,z=q.z-cos(q.yaw)*L,far=hypot(x-a.x,z-a.z)
  walk(w,a,dt,v(x,0,z),'Carrying '+d.name+' home',.04,far>.9?2.4:1.16,'bear');if(far<.6)a.yaw=turn(a.yaw,q.yaw,dt*6);a.action='bear';return true
 }
 if(q.phase==='wait'&&!(q.depth>=1)&&!F.bare){
  if(main&&!night(s)&&(s.clock??9)>7.2){next(F.stage<4?'clear':'dig');return true}
  if(since<8){face(q.x,q.z);pause('mourn','Keeping watch');return true}
  for(const id of [q.finder,q.helper,...(q.crew||[]),...(q.guests||[])]){const b=get(s,id);if(b?.duty===q.id)release(b)}q.guests=[];q.crew=[];return true
 }
 const big=!F.bare,at0=big?v(k.x-1.02,0,k.z+(main?.55:-.6)):main?v(k.x-.78,0,k.z+.2):v(k.x+.8,0,k.z+.35)
 if(!walk(w,a,dt,at0,'At the grave',.22,1.2)){return true}
 face(k.x,k.z)
 if(q.phase==='dig'){
  // Two spades, and the earth heaps up on the far side.
  const L=big?17:13;q.depth=clamp(since/L);pause('delve','Digging a grave');if(big&&main&&w.number%12<2){trench(w,q.yard,q.slot,q.depth);if(!w.silent&&w.number%48<2){w.fx('dig',v(k.x,a.y+.1,k.z),4);w.land.dirt.cast(v(k.x-.2,a.y+.1,k.z),v(k.x+1.15,a.y+.3,k.z),.0012,6,.3)}}
  if(main&&since>L){if(big)trench(w,q.yard,q.slot,1);if(night(s)){next('wait');return true}call(w,q,d);next('gather')}return true
 }
 if(q.phase==='wait'){
  if(main&&!night(s)&&(s.clock??9)>7.2){if(!F.bare&&F.stage<4)next('clear');else if(!(q.depth>=1))next('dig');else{if(!q.guests?.length||since>30)call(w,q,d);next('gather')}return true}
  if(since<8){pause('mourn','Keeping watch');return true}
  // They will come back in the morning.
  for(const id of [q.finder,q.helper,...(q.guests||[])]){const b=get(s,id);if(b?.duty===q.id)release(b)}q.guests=[];return true
 }
 if(q.phase==='gather'){
  pause('mourn','Waiting for the others')
  if(main){const all=(q.guests||[]).map(id=>w.folk.find(b=>b.id===id&&b.duty===q.id)).filter(Boolean),met=all.filter(b=>b.marched||dist(b,q.square)<5.5).length
   if(q.leave==null&&(met>=all.length*.85&&since>4||since>42)){q.leave=t;q.at=v(q.square.x,0,q.square.z);if(!w.silent&&dist(w.p,q.square)<26)w.say('The people of '+(HEARTS[F.town]||F).name+' set out together.',3.4)}
   const paid=all.filter(b=>b.paid===q.id).length;if(q.leave!=null&&(paid>=all.length*.92||t-q.leave>190))next('lay')}return true
 }
 if(q.phase==='lay'){pause('kneel','Laying '+d.name+' to rest');q.down=clamp(since/5);if(main&&since>6)next(d.role==='bandit'?'fill':'speak');return true}
 if(q.phase==='speak'){
  pause('mourn','Remembering '+d.name);if(main){const i=Math.floor(since/4.6),lines=eulogy(d,s);if(i!==q.line&&i<3){q.line=i;says(w,a,lines[i],14)}
   const saw=(q.guests||[]).map(id=>get(s,id)).find(b=>b?.memory.some(m=>m==='I saw you injure '+d.name+'.'));if(saw&&!q.shame&&dist(w.p,k)<9&&since>9.4){q.shame=true;says(w,saw,'“You dare to stand here? I saw what you did.”',14);for(const id of q.guests){const b=get(s,id);if(b)b.trust=max(-5,b.trust-1)}}
   else if(!q.met&&dist(w.p,k)<7&&since>12&&!saw){q.met=true;for(const id of [q.finder,...q.guests]){const b=get(s,id);if(b){b.trust=min(5,b.trust+1);b.memory=['You stood with us at '+d.name+'’s grave.',...b.memory].slice(0,14)}}}
   if(since>15)next('fill')}return true
 }
 if(q.phase==='fill'){const L=big?9:7;q.full=clamp(since/L);if(big&&main&&w.number%12<2){trench(w,q.yard,q.slot,1,q.full);if(!w.silent&&w.number%48<2)w.fx('dig',v(k.x,a.y+.1,k.z),4)}pause(main?'delve':'mourn',main?'Filling the grave':'Standing by '+d.name);if(main&&since>L+.5)bury(w,q,d);return true}
 return true
}
// Everybody meets in the village, goes out two by two, and steps up to the dead
// one after the other. Then they stand round the grave, the family closest.
function attend(w,a,dt,walk,q,d,k,face,pause){
 const s=w.s,t=s.time,n=max(1,q.guests?.length||1),i=a.place??0,close=near(s,a,d)>1,row=i>>1,side=i%2?1:-1
 if(!q.square||!q.guests?.includes(a.id)){pause('mourn','Standing by '+d.name);return true}
 if(q.phase==='gather'&&!a.marched){
  const Sx=sin(q.way),Cz=cos(q.way)
  if(q.leave==null){const to=v(q.square.x-Sx*row*1.25+Cz*side*.62,0,q.square.z-Cz*row*1.25-Sx*side*.62);if(!walk(w,a,dt,to,'Gathering for '+d.name,.3,dist(a,to)>14?2.3:1.5))return true;a.yaw=turn(a.yaw,q.way,dt*3);pause('mourn','Waiting to set out');return true}
  if(t-q.leave<row*1.05){pause('mourn','Waiting to set out');return true}
  a.marched=true
 }
 if(q.phase==='gather'&&a.paid!==q.id){
  // The march, and the tribute: four at a time beside the stretcher.
  const Y=YARDS[q.yard],g=Y.bare?v(q.x,0,q.z+2):v(Y.x+side*.4,0,Y.z+Y.hz-1.2)
  if(a.tribute!==q.id){if(!walk(w,a,dt,g,'Walking to the burial of '+d.name,1.1,q.leave==null||t-q.leave>95?1.9:1.22))return true;a.tribute=q.id;a.turnAt=null}
  const busy=w.folk.filter(b=>b!==a&&b.duty===q.id&&b.turnAt!=null&&b.paid!==q.id)
  if(a.turnAt==null){const spare=[0,1,2,3].find(e=>!busy.some(b=>b.stand===e));if(spare==null){face(q.x,q.z);pause('mourn','Waiting to pay respects');return true}a.stand=spare;a.turnAt=0}
  const e=a.stand,u=(q.yaw||0)+(e%2?PI/2:-PI/2),o=e<2?.45:-.45,to=v(q.x+sin(u)*1.02+sin(q.yaw||0)*o,0,q.z+cos(u)*1.02+cos(q.yaw||0)*o)
  if(!a.turnAt&&!walk(w,a,dt,to,'Paying respects to '+d.name,.3,1.35)){a.waitTurn=(a.waitTurn||0)+dt;if(a.waitTurn<14)return true}
  if(!a.turnAt){a.turnAt=t;a.waitTurn=0}
  face(q.x,q.z);pause('kneel','Laying flowers for '+d.name);if(t-a.turnAt>(close?4.2:2.6)){a.paid=q.id;a.turnAt=null;q.flowers=(q.flowers||0)+1;if(!w.silent&&dist(w.p,q)<14)w.fx('soft',v(q.x,a.y+.4,q.z),0)}
  return true
 }
 // Rings at the foot of the grave, clear of the heap.
 const per=9,ring=Math.floor(i/per),m=min(per,n-ring*per),u=((i%per+.5)/m-.5)*2.7,R=(close?1.95:2.35)+ring*.95,to=v(k.x-.25+sin(u)*R,0,k.z+.5+cos(u)*R)
 if(!walk(w,a,dt,to,'At the burial of '+d.name,.35,1.45))return true
 face(k.x,k.z);pause(close&&['lay','speak','fill'].includes(q.phase)&&i%2===0?'kneel':'mourn',close?'Mourning '+d.name:'Paying respects to '+d.name);return true
}
// ------------------------------------------------------------- graves
let kit
const clod=(m,r,x,y,z,k,c=0x5a4230)=>m.local(at(v(x,y,z),r()*TAU,(r()-.5)*1.3,(r()-.5)*1.3),()=>{const a=k*(.8+.5*r()),b=k*(.45+.35*r()),d=k*(.7+.5*r()),q=tint(c,.62+.62*r()),P=[[-a,0,-d*.7],[a*.8,0,-d],[a,0,d*.6],[-a*.6,0,d]].map(p=>v(...p)),t=v(a*(r()-.5),b*1.5,d*(r()-.5)),u=v(a*(r()-.5),-b,d*(r()-.5));for(let i=0;i<4;i++){m.tri(P[(i+1)%4],P[i],t,tint(q,.9+.2*r()),M.ground);m.tri(P[i],P[(i+1)%4],u,q,M.ground)}})
function models(){
 if(kit)return kit
 const make=f=>{const m=new Mesh();f(m,rng(71));return m.pack()}
 const linen=0xe4dac4,earth=0x5a4230,oak=0x5b4030,stone=0x8a848a
 kit={
  body:make((m,r)=>{m.loft([[-.86,.1,.09],[-.72,.13,.11],[-.3,.19,.13],[.12,.2,.14],[.42,.24,.15],[.58,.13,.12],[.72,.13,.13],[.86,.05,.05]].map(([y,a,b])=>[y,a,b]),linen,12,M.cloth);for(const y of [-.6,-.18,.24,.52])m.loft([[y-.025,.205-.05*(y<-.4||y>.45),.15],[y+.025,.205-.05*(y<-.4||y>.45),.15]],0x9c7f52,12,M.cloth,false)}),
  sheet:make(m=>{const r=rng(9),id=[];for(let j=0;j<=12;j++)for(let i=0;i<=6;i++){const u=i/3-1,w=j/6-1,n=.5+.5*sin(u*7+w*9+2*sin(w*5)),y=.012+.05*u*u+.022*n;id.push(m.vertex(v(u*(.36+.03*sin(j*1.7)),y,w*(.96+.02*sin(i*2))),v(.5*Math.cos(u*7+w*9)-u*.4,1,.4*Math.cos(w*9)).normalize(),tint(0x8f7d62,.55+.5*n+.12*r()),M.cloth,.7+.3*n));if(i&&j){const q=id.length-1;m.i.push(id[q-8],id[q-1],id[q],id[q-8],id[q],id[q-7])}}}),
  litter:make(m=>{for(const s of [-1,1])m.rod(v(s*.3,0,-1.42),v(s*.3,0,1.42),.03,.027,0x8a6440,7,M.wood);m.box(v(0,-.015,0),.58,.02,1.86,0xb7a27a,M.cloth);for(const z of [-.8,.8])m.rod(v(-.31,.0,z),v(.31,.0,z),.022,.022,0x7a5434,6,M.wood)}),
  // Earth is crumbs, not balls: each clod is a small crooked block, and none lies level.
  hole:make((m,r)=>{m.box(v(0,.004,0),.92,.02,2.06,0x1b130e,M.ground);for(let i=0;i<96;i++){const a=i*TAU/96+r()*.06,q=.92+.26*r();clod(m,r,sin(a)*.52*q,.015+.03*r(),cos(a)*1.1*q,.045+.075*r()*r())}}),
  heap:make((m,r)=>{m.loft([[-.03,.5,.86],[.08,.42,.74],[.17,.27,.52],[.225,.1,.24],[.235,.01,.02]].map(([y,a,b],k)=>[y,a,b,.03*sin(k*2),.04*sin(k*3)]),tint(earth,.68),13,M.ground,false);for(let i=0;i<120;i++){const a=r()*TAU,q=Math.sqrt(r())*1.08;clod(m,r,sin(a)*q*.48,.215*(1-q*q*.93)+.005,cos(a)*q*.84,.035+.08*r()*r())}}),
  mound:make((m,r)=>{const L=[];for(const [y,a,b] of [[-.02,.43,1.02],[.09,.39,.96],[.16,.29,.84],[.2,.13,.62],[.205,.01,.02]])L.push([y,a,b]);m.loft(L,tint(earth,.7),15,M.ground,false);for(let i=0;i<230;i++){const a=r()*TAU,q=Math.sqrt(r())*1.06,g=i%9===0;clod(m,r,sin(a)*q*.42,.19*(1-q**3*.93)+.004,cos(a)*q*1.0,.03+.07*r()*r(),g?0x5f6a3a:earth)}}),
  cross:make((m,r)=>{m.box(v(0,.45,0),.1,1.1,.07,oak,M.wood);m.box(v(0,.68,.01),.56,.1,.06,tint(oak,1.2),M.wood);m.rod(v(-.09,.59,.05),v(.09,.77,.05),.012,.012,0x9c7f52,4,M.cloth);m.rod(v(.09,.59,.05),v(-.09,.77,.05),.012,.012,0x9c7f52,4,M.cloth)}),
  stone:make((m,r)=>{m.loft([[-.2,.31,.09],[.5,.29,.085],[.72,.24,.08],[.86,.1,.06]],stone,10,M.rock);m.box(v(0,.02,.02),.78,.12,.3,tint(stone,.8),M.rock);for(let j=0;j<3;j++)m.box(v(0,.56-j*.12,.087),.3-.06*j,.02,.012,0x4a464c,M.rock)}),
  flowers:make((m,r)=>{for(const x of [-.17,.16])m.local(at(v(x,.17,.32+x),x*4,1.1),()=>bouquet(m,v(),.62,r,true))})
 };return kit
}
// Fences are solid, and a grave can be read. Called after loading and burying.
export function settle(w){
 const t=w.town,s=w.s;if(s.zone)return
 t.boxes=t.boxes.filter(b=>b.id!=='graves');t.interactions=t.interactions.filter(q=>!q.grave)
 syncYards(s);adopt(w)
 for(const q of Object.values(s.fields||{})){if(q.stage<4)continue
  const y=w.land.ground(q.x,q.z),wall=(x0,x1,z0,z1)=>t.boxes.push({id:'graves',x:(x0+x1)/2,z:(z0+z1)/2,minX:x0,maxX:x1,minZ:z0,maxZ:z1,y0:y-2,y1:y+1}),X=q.hx,Z=q.hz
  wall(q.x-X-.05,q.x+X+.05,q.z-Z-.06,q.z-Z+.06);for(const e of [-1,1]){wall(q.x+e*X-.06,q.x+e*X+.06,q.z-Z,q.z+Z);wall(e<0?q.x-X:q.x+1,e<0?q.x-1:q.x+X,q.z+Z-.06,q.z+Z+.06)}
 }
 for(const g of s.graves||[]){const k=spot(g.yard,g.slot);t.interactions.push({id:'grave',grave:g,title:'Grave of '+g.name,x:k.x,y:w.land.ground(k.x,k.z)+.55,z:k.z-.85,rad:.6})}
 t.revision=(t.revision||0)+1
 const open=[...(s.opened||[]),...(s.graves||[]),...(s.burials||[]).filter(q=>['dig','wait','gather','lay','speak','fill'].includes(q.phase))],key=open.map(g=>g.yard+g.slot).join()
 if(key!==(w.land.tendedKey||'')){
  w.land.tendedKey=key
  w.land.tended=open.map(g=>({...spot(g.yard,g.slot),w:g.at!=null?1.25:.72,d:g.at!=null?2.1:1.45}));w.land.shrubs?.clear();w.land.revision=(w.land.revision||0)+1
 }
}
// Graves of older games lay in a cramped yard between the houses. They move to a field.
function adopt(w){
 const s=w.s,lost=[...(s.graves||[]),...(s.burials||[]),...(s.opened||[])].filter(g=>!YARDS[g.yard]||g.town&&!YARDS[g.yard])
 for(const g of lost){const town=HEARTS[g.yard]?g.yard:'bell',p=plot(w,town);if(!p)continue;Object.assign(g,p);const f=YARDS[p.yard];if(f.stage<4)finish(w,f);if((s.graves||[]).includes(g)){const a=get(s,g.id),k=spot(g.yard,g.slot);if(a){a.x=k.x;a.z=k.z}mound(w,g.yard,g.slot)}}
 for(const g of s.opened||[])if(!YARDS[g.yard]?.bare&&!g.flat&&!(s.graves||[]).some(q=>q.yard===g.yard&&q.slot===g.slot)){g.flat=true;mound(w,g.yard,g.slot,false)}
}
export function drawMortal(w,r){
 const s=w.s;if(s.zone||r.enclosed||!s.graves?.length&&!s.burials?.length&&!s.opened?.length&&!s.fields)return
 const eye=r.cam.position,K=models(),put=(m,x,z,yaw=0,y=0,k=1)=>{const p=v(x,w.land.ground(x,z)+y,z);r.draw(m,at(p,yaw,0,0,k),p,1.5,1)}
 const live=(s.burials||[]).filter(q=>['dig','wait','gather','lay','speak','fill'].includes(q.phase))
 for(const q of Object.values(s.fields||{}))if(q.stage>0&&hypot(q.x-eye.x,q.z-eye.z)<120)r.draw(fence(w,q),undefined,v(q.x,w.land.ground(q.x,q.z)+1,q.z),hypot(q.hx,q.hz)+2,1)
 // Graves that somebody has climbed out of.
 for(const g of s.opened||[]){const k=spot(g.yard,g.slot);if(s.graves?.some(q=>q.yard===g.yard&&q.slot===g.slot))continue;if(hypot(k.x-eye.x,k.z-eye.z)<60){const {open:o,shake:e}=opening(w,g),j=e*.02*sin(s.time*41);if(o>.05)put(K.hole,k.x,k.z,0,.012,.4+.6*o);for(const q of [-1,1])if(o>.02)put(K.heap,k.x+q*(.78+.2*o),k.z-.12+.1*q,q*.4,-.14*(1-o),.2+.5*o);if(o<.97)put(K.mound,k.x+j,k.z,j,.05+e*.03*sin(s.time*29)-.2*o,1-.25*o);put(/^(high|bell)/.test(g.yard)||g.slot%3===2?K.stone:K.cross,k.x-.1*o,k.z-1.13,.06*sin(g.slot*3)+.24*o+j)}}
 for(const g of s.graves||[]){
  const k=spot(g.yard,g.slot),d=hypot(k.x-eye.x,k.z-eye.z);if(d>70)continue
  const own=!YARDS[g.yard]?.bare;if(!own&&w.land.dirt.delta(k.x,k.z)>-.08&&!g.empty)put(K.mound,k.x,k.z,0,.05);put(/^(high|bell)/.test(g.yard)||g.slot%3===2?K.stone:K.cross,k.x,k.z-(own?1.3:1.12),.06*sin(g.slot*3));if(g.flowers&&d<34)for(let i=0;i<max(1,min(6,g.flowers/2|0));i++)put(K.flowers,k.x+(i%2-.5)*.3*(i>0),k.z-.15*i+.3*(i>2),i*1.7,own?-.03:0,1)
 }
 drawRemains(w,r,K.sheet)
 for(const q of s.burials||[]){
  const a=s.actors.find(a=>a.id===q.id),k=spot(q.yard,q.slot);if(!a)continue
  if(live.includes(q)&&YARDS[q.yard]?.bare){const e=q.depth??1;put(K.hole,k.x,k.z,0,.01,.35+.65*e);if(!(q.full>.98))put(K.heap,k.x+1.02,k.z-.1,.2,0,max(.1,e*(1-(q.full||0))));if(q.full)put(K.mound,k.x,k.z,0,-.16*(1-q.full),1)}
  if(a.wrapped&&!(q.full>.4)){
   const down=q.down||0,x=lerp(q.x,k.x,smooth(0,.55,down)),z=lerp(q.z,k.z,smooth(0,.55,down)),g=w.land.floor(x,z),y=lerp(q.y??g,g+.3,smooth(0,.4,down))-(YARDS[q.yard]?.bare?.42:DEEP+.12)*smooth(.55,1,down),m=at(v(x,y,z),lerp(q.yaw||0,0,smooth(0,.5,down)))
   if(!down)r.draw(K.litter,m,v(x,y,z),1.6,1);r.draw(K.body,mul(m,at(v(0,.13,0),0,PI/2,0,a.size||1)),v(x,y,z),1.4,1);for(let i=0;i<min(12,q.flowers||0)&&!(q.full>0);i++){const e=i*2.4,p=xf(m,v(.34*sin(e)*(i%3?1:.3),.2-.05*(i%3),.75*cos(e)));r.draw(K.flowers,mul(at(p,e),at(v(0,-.15,-.3))),p,.6,1)}
  }
 }
}
