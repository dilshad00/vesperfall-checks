import {v,at,xf,sin,cos,min,max,abs,hypot,clamp,floor,dist,turn,planar,rng,tint,PI,TAU,Matrix4} from './core'
import {Mesh,MAT as M} from './mesh'
import {plan} from './shards'
import {ruinOf,restore,kindOf} from './destroy'
import {gameHours} from './decay'
import {hour} from './days'
import {HEARTS} from './graveyard'
import {person,isChild,townOf} from './kin'
import {interrupt} from './citizens'
// Neighbours put a broken building together again. They pick up what lies about,
// dig the rest out of the heap, cut new timber or stone for what is past use, and
// set piece after piece where it belongs, from the ground up. What happens while
// nobody looks on is worked out from the hours that have gone by.
const DAY=[6.4,19.2],GANG=3,PACE=11,skip=new Set(['king','lady','captive','guard','soldier','merchant','bandit','wolf','wraith','magistra'])
const skilled=new Set(['mason','forester','joiner','sawyer','thatcher','smith','woodman','settler'])
const yardOf=o=>Object.keys(HEARTS).sort((a,b)=>hypot(HEARTS[a].x-o.mid.x,HEARTS[a].z-o.mid.z)-hypot(HEARTS[b].x-o.mid.x,HEARTS[b].z-o.mid.z))[0]
const placed=(o,p)=>o.mat?xf(o.mat,p):v(p.x,p.y,p.z)
const inv=o=>o.inv??=(o.mat||new Matrix4()).clone().invert()
const usable=(w,b,o)=>b.spec.scrap&&b.sleep&&b.from===o.id&&!b.claimed&&!b.fire
const quiet=(w,o)=>{if(o.blaze||o.falls?.length||o.check)return false;for(const f of w.fires?.values()||[])if(hypot(f.x-o.mid.x,f.z-o.mid.z)<o.radius)return false;return true}
// Where the salvaged boards and stones are stacked.
export function stackAt(w,o){
 if(o.stackAt)return o.stackAt
 let best=null;for(let k=0;k<28&&!best;k++){const a=k*2.4+.7,r=min(o.radius,9)*.72+2+.12*k,x=o.mid.x+sin(a)*r,z=o.mid.z+cos(a)*r;if(w.space.free(x,z,.8)&&abs(w.land.floor(x,z)-w.land.floor(o.mid.x,o.mid.z))<1.6)best=v(x,w.land.floor(x,z),z)}
 return o.stackAt=best||v(o.mid.x+o.radius,w.land.floor(o.mid.x+o.radius,o.mid.z),o.mid.z)
}
// Whoever lives there, or had it built, is the first to take hold.
export const ownersOf=(s,id)=>new Set([...s.actors.filter(a=>a.hp>0&&a.house===id).map(a=>a.id),...(s.built||[]).filter(b=>b.id===id).map(b=>b.owner),...(s.estates?.[id]?.owner?[s.estates[id].owner]:[])])
export function stepMend(w){
 const s=w.s;if(s.zone||w.p.away)return
 const now=gameHours(s),h=hour(s),day=h>DAY[0]&&h<DAY[1],gap=now-(s.mendAt??now);s.mendAt=now
 for(const a of w.folk)if(a.mend&&(!ruinOf(w,a.mend)||!day||a.hp<48||a.duty)){a.mend=null;a.job=null;a.perch=0}
 for(const [k,q] of Object.entries(s.ruins||{})){
  if(k[0]!=='0'||!q.lost?.length||q.poor)continue
  const o=w.town.objects.find(o=>o.id===k.slice(1)&&o.key);if(!o){continue}
  q.most=max(q.most||0,q.lost.length);q.pile??=0
  const far=hypot(o.mid.x-w.p.x,o.mid.z-w.p.z)>62
  // Hours slept through, or work beyond the horizon.
  if((gap>.6||far)&&now-q.at>1){
   const light=gap>.6?daylight(now-gap,now):day?gap:0;q.credit=(q.credit||0)+light*PACE*(s.cheats?.haste?6:1);let n=0;while(q.credit>=1&&n++<400){q.credit--;if(w.loose){const b=w.loose.bodies.find(b=>usable(w,b,o));if(b)w.loose.remove(b)}if(restore(w,o)===true){done(w,o);break}}
   if(!s.ruins[k])continue
  }
  if(far||!day||w.s.time-(o.brokeAt||0)<18||!quiet(w,o))continue
  const town=yardOf(o),gang=w.folk.filter(a=>a.mend===o.id).length,mess=w.loose?w.loose.bodies.reduce((n,b)=>n+(usable(w,b,o)?1:0),0):0,want=(q.lost.length>60?GANG+1:q.lost.length>8?GANG:1)+(mess>100?4:mess>40?2:mess>14?1:0),own=ownersOf(s,o.id)
  if(gang<want){
   // The owner leaves whatever he is doing, wherever in the country he is working.
   const lord=w.folk.find(a=>own.has(a.id)&&!a.mend&&!a.abed&&a.hp>60&&!isChild(s,a)&&!a.infant&&!a.duty&&!a.law&&!a.bound&&!a.tied&&!a.office&&!a.patient&&!a.tumble&&!a.fall&&!a.ail&&!(a.scared>s.time)&&!['king','lady','healer'].includes(a.role)&&dist(a,o.mid)<150)
   if(lord){if(lord.actionLocked||lord.carry||lord.dish||lord.seat>=0)interrupt(w,lord);lord.chore=null}
   const a=lord||w.folk.filter(a=>!a.mend&&!a.chore&&!a.abed&&a.hp>60&&person(a)&&!isChild(s,a)&&!skip.has(a.role)&&!a.duty&&!a.reunion&&!a.infant&&!(a.scared>s.time)&&!a.actionLocked&&!a.carry&&!a.dish&&a.seat<0&&!(a.perch>0)&&(townOf(a)===town||dist(a,o.mid)<30)).sort((x,y)=>dist(x,o.mid)-(own.has(x.id)?200:skilled.has(x.role)?25:0)-dist(y,o.mid)+(own.has(y.id)?200:skilled.has(y.role)?25:0))[0]
   if(a){a.mend=o.id;a.job={kind:'mend',step:'choose'};if(!q.told&&dist(a,w.p)<14&&!w.silent){q.told=true;w.say(a.name+(own.has(a.id)?': “My house! Help me clear this, then we build it up again.”':': “Well, it will not stand up by itself. Who has a hammer?”'),3.6)}}
  }
 }
}
function daylight(a,b){let sum=0;for(let d=floor(a/24);d<=floor(b/24);d++)sum+=max(0,min(b,d*24+DAY[1])-max(a,d*24+DAY[0]));return sum}
function done(w,o){for(const a of w.folk)if(a.mend===o.id){a.mend=null;a.job=null;a.perch=0}if(hypot(o.mid.x-w.p.x,o.mid.z-w.p.z)<50)w.record((w.town.interactions.find(q=>q.id===o.id)?.title||'It')+' stands again.')}
// ------------------------------------------------------------- one pair of hands
export function mendWork(w,a,dt,walk,begin){
 const o=w.town.objects.find(o=>o.id===a.mend&&o.key),q=o&&ruinOf(w,o.id);if(!q?.lost?.length){a.mend=null;a.perch=0;return false}
 const j=a.job?.kind==='mend'?a.job:a.job={kind:'mend',step:'choose'},t=w.s.time,kind=kindOf(o),stone=kind==='stone',P=plan(o.key),stack=stackAt(w,o)
 const face=(x,z)=>{a.yaw=turn(a.yaw,planar(a,{x,z}),dt*5)},load=stone?'crate':'plank'
 if(t-(j.since??=t)>45){if(j.body)j.body.claimed=null;a.job=null;a.perch=0;return true}
 const next=step=>{j.step=step;j.since=t;j.t=0}
 if(j.step==='choose'){
  a.perch=0;a.action='idle'
  const mess=w.loose.bodies.reduce((n,b)=>n+(usable(w,b,o)?1:0),0)
  const n=w.folk.indexOf(a),carriers=w.folk.filter(b=>b.mend===o.id&&b!==a&&b.job?.step!=='build').length
  // First the rubble goes, then the wall comes back.
  if(q.pile>=1&&(carriers||q.pile>3)&&(mess<8||n%4===0&&q.pile>6)){j.cell=restore(w,o,true,(n%3));if(j.cell){j.spot=spotFor(w,o,j.cell);next('build');return true}}
  const b=w.loose.bodies.filter(b=>usable(w,b,o)).sort((x,y)=>dist(x.c,a)-dist(y.c,a))[0]
  if(b){b.claimed=a.id;j.body=b;next('fetch');return true}
  // What is left lies under the heap. About half of a house can be used again.
  if((q.raked||0)<(q.most||0)*.5){const id=q.lost[(n*17+floor(t))%q.lost.length],c=P.cells.get(id);if(c){const p=placed(o,v(c.mid[0]*1.15,c.ground,c.mid[2]*1.15));j.at={x:p.x,z:p.z};next('rake');return true}}
  // The rest has to be made anew.
  const from=stone?w.wilds.rocks.map(r=>r.p):[...w.wilds.trees.values()].filter(o=>!o.felled).map(o=>o.p),src=from.map(p=>({p,d:hypot(p.x-o.mid.x,p.z-o.mid.z)})).filter(e=>e.d>o.radius*.8&&e.d<44).sort((x,y)=>x.d-y.d)[n%3];if(src){j.at={x:src.p.x,z:src.p.z,y:src.p.y};j.cuts=0;next('cut');return true}
  q.pile+=2;return true
 }
 if(j.step==='fetch'){
  const b=j.body;if(!b||b.gone||w.hold?.b===b){j.body=null;next('choose');return true}
  if(!walk(w,a,dt,b.c,'Gathering the pieces',.75+min(.8,b.rad*.5),1.6)){return true}
  face(b.c.x,b.c.z);a.action='kneel';a.task='Picking up '+b.spec.title.toLowerCase();j.t||=t;if(t-j.t>.9){j.gain=b.spec.cells?1+b.spec.cells.length:.8;for(const e of w.loose.bodies.filter(e=>e!==b&&usable(w,e,o)&&(!e.spec.cells||e.spec.mass<160)&&dist(e.c,b.c)<2.8).sort((x,y)=>dist(x.c,b.c)-dist(y.c,b.c)).slice(0,9)){j.gain+=e.spec.cells?1+e.spec.cells.length:.8;w.loose.remove(e)}w.fx('thump',b.c,3);w.loose.remove(b);j.body=null;next('carry')}return true
 }
 if(j.step==='rake'){
  if(!walk(w,a,dt,v(j.at.x,0,j.at.z),'Going to the heap',1.5,1.5))return true
  face(j.at.x,j.at.z);a.action='kneel';a.task='Digging through the rubble';j.t||=t;if(w.number%44<2)w.fx('dig',v(j.at.x,a.y+.3,j.at.z),3);if(t-j.t>2.4){q.raked=(q.raked||0)+4;j.gain=4;next('carry')}return true
 }
 if(j.step==='cut'){
  if(!walk(w,a,dt,v(j.at.x,0,j.at.z),stone?'Going for new stone':'Going for new timber',1.15,1.6))return true
  if(a.actionLocked)return false
  if(j.cuts++<4){begin(w,a,'fell',1.15,v(j.at.x,(j.at.y??a.y)+.8,j.at.z),{});a.task=stone?'Breaking new stone':'Cutting new timber';w.fx(stone?'tap':'chop',v(j.at.x,a.y+.9,j.at.z),4);return true}
  j.gain=7;next('carry');return true
 }
 if(j.step==='carry'){
  if(!walk(w,a,dt,stack,j.gain>2?'Carrying a good piece back':'Bringing it to the stack',.95,1.2,load))return true
  q.pile+=j.gain||1;w.fx(stone?'tap':'thump',stack,4);next('choose');return true
 }
 if(j.step==='build'){
  const c=j.cell,s=j.spot;if(!s){next('choose');return true}
  if(!(a.perch>0)&&!walk(w,a,dt,s.stand,'Bringing the next piece',.22,1.25,load))return true
  // High places are reached from a trestle.
  const want=clamp(s.mark.y-w.land.floor(a.x,a.z)-1.75,0,6.2);if(want>.4&&(a.perch||0)<want-.02){a.perch=min(want,(a.perch||0)+dt*1.5);a.action='hoist';a.start=t-(t*1.1%1)*2;a.duration=2;a.focus=null;a.task='Climbing the trestle';a.speed=0;a.walked=false;a.y=w.land.floor(a.x,a.z)+a.perch;face(s.mark.x,s.mark.z);return true}
  j.blows=(j.blows||0)+1;if(j.blows<=2){begin(w,a,'hammer',.9,s.mark,{site:1});a.task='Setting it back in place';return true}
  j.blows=0;q.pile=max(0,q.pile-1);let r=restore(w,o,false,0,c.id);const fast=w.s.cheats?.haste;for(let i=0;i<(fast?14:2)&&r!==true&&(q.pile>=1||fast)&&q.lost.length>4;i++){q.pile=max(0,q.pile-1);r=restore(w,o)}w.fx('thump',s.mark,8);w.dusts?.(s.mark,.5,1,t);a.perch=0
  if(r===true)done(w,o);else next('choose');return true
 }
 next('choose');return true
}
// Outside the wall, right below the place of the piece.
function spotFor(w,o,c){
 const L=inv(o),mid=v(...c.mid),mark=placed(o,mid),cx=o.fixture?0:c.mid[0],cz=o.fixture?0:c.mid[2]
 if(o.fixture)return {mark,stand:v(mark.x+.8,0,mark.z)}
 const P=plan(o.key),W=max(...P.solid.map(e=>abs(e.mid[0]))),D=max(...P.solid.map(e=>abs(e.mid[2]))),side=W-abs(cx)<D-abs(cz)
 for(const e of [.55,1,1.6]){const p=side?v(Math.sign(cx||1)*(W+e),0,cz):v(cx,0,Math.sign(cz||1)*(D+e)),q=placed(o,p);if(w.space.free(q.x,q.z,.26)){q.y=0;return {mark:mark.lerp(v(q.x,mark.y,q.z),.25),stand:q}}}
 const q=placed(o,v(cx*.6,0,cz*.6));return {mark,stand:v(q.x,0,q.z)}
}
// ------------------------------------------------------------- what is seen
let boards,blocks,trestle
const stackMesh=stone=>{if(stone?blocks:boards)return stone?blocks:boards;const list=[];for(let n=1;n<=6;n++){const m=new Mesh(),r=rng(77+n);for(let j=0;j<n;j++)for(let i=0;i<(stone?4:5);i++)if(stone)m.local(at(v(-.6+i*.4,.13+.23*j,(r()-.5)*.08),(r()-.5)*.2),()=>m.box(v(),.36,.21,.34+.1*r(),tint(0x8f8894,.8+.35*r()),M.rock));else m.local(at(v(-.4+i*.2,.05+.075*j,(r()-.5)*.14),(r()-.5)*.05),()=>m.box(v(),.17,.055,1.7+.4*r(),tint([0x7a5232,0x94683e,0xb08a5a][i%3],.8+.4*r()),M.wood));list.push(m.pack())}return stone?blocks=list:boards=list}
const stagingOf=()=>trestle??=[1,2,3,4,5,6,7].map(h=>{const m=new Mesh(),c=0x8a6440;for(const x of [-.55,.55])for(const z of [-.36,.36])m.rod(v(x*1.18,0,z*1.25),v(x,h*.9,z),.038,.03,c,6,M.wood);for(let y=.45;y<h*.9;y+=.42)m.rod(v(-.62,y,.4),v(.62,y,.4),.022,.022,0x6d5038,5,M.wood);for(const z of [-.36,.36])m.rod(v(-.6,.2,z),v(.56,h*.8,z),.02,.02,0x6d5038,5,M.wood);for(let i=0;i<4;i++)m.box(v(0,h*.9,-.33+i*.22),1.3,.04,.2,tint(c,.85+.1*i),M.wood);return m.pack()})
export function drawMending(w,r){
 if(w.s.zone||r.enclosed)return
 const eye=r.cam.position
 for(const [k,q] of Object.entries(w.s.ruins||{})){if(!(q.pile>=1))continue;const o=w.town.objects.find(o=>o.id===k.slice(1)&&o.key);if(!o||hypot(o.mid.x-eye.x,o.mid.z-eye.z)>60)continue;const p=stackAt(w,o);r.draw(stackMesh(kindOf(o)==='stone')[min(5,floor(q.pile/3))],at(v(p.x,w.land.floor(p.x,p.z),p.z),o.mid.x),p,1.6,1)}
 for(const a of w.folk)if(a.mend&&a.perch>.35){const h=clamp(Math.ceil(a.perch/.9),1,7),y=w.land.floor(a.x,a.z);r.draw(stagingOf()[h-1],at(v(a.x,y+a.perch-h*.9-.03,a.z),a.yaw),v(a.x,y+1.5,a.z),3.4,1)}
}
