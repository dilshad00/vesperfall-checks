import {v,sin,cos,abs,min,max,hypot,floor,hash,PI} from './core'
import {gameHours} from './decay'
import {posts} from './citizens'
import {present} from './kin'
import {looks} from './body'
import {stranger,childOf} from './crowd'
// The people of the wide country. Who lives in a place follows from the place
// itself, like its houses: the same faces every time one comes back. They are
// in the world only while the traveller is near. What must not be forgotten,
// who died and who is a friend, stays in s.far.
const men=['Alric','Bevin','Cuthbert','Doran','Eadric','Falk','Godwin','Harald','Ivo','Kenric','Ludo','Merrick','Norris','Oslac','Piers','Randal','Sigmar','Tobias','Ulf','Wystan'],women=['Agnes','Bertha','Cwen','Dagny','Elspeth','Frida','Gisela','Hedda','Ingrid','Jorunn','Kendra','Liesel','Mabel','Nora','Ottilie','Petra','Rowena','Solveig','Thyra','Winifred'],girls=['Aelith','Bibi','Dora','Emmi','Greta','Hanne','Lotte','Mina'],boys=['Alwin','Benno','Dirk','Edmund','Finnian','Gerrit','Jasper','Lutz']
export const names={men,women,girls,boys}
const his={
 woodsman:['Woodsman',[['yard','split','Splitting firewood',26],['road','shoulder','Carrying wood home',3],['side','plane','Shaping a beam',22]]],
 field:['Farmhand',[['side','fork','Turning the hay',24],['road','shoulder','Carrying a sack',3],['side','weed','Hoeing the beans',22]]],
 digger:['Ditcher',[['side','delve','Digging a ditch',24],['well','toast','Drinking at the well',9],['road','idle','Watching the road',12]]],
 carter:['Carter',[['road','crate','Loading the cart',3],['yard','split','Splitting kindling',18],['well','idle','Hearing the news',14]]],
 old:['Grandfather',[['yard','read','Reading an old letter',22],['well','idle','Telling the well a story',18],['yard','toast','Eating an apple',12]]]
},hers={
 weaver:['Weaver',[['yard','sew','Sewing a shirt',26],['yard','sweep','Sweeping the step',14],['well','pails','Fetching water',3]]],
 gardener:['Gardener',[['side','weed','Weeding the cabbages',24],['well','pails','Fetching water',3],['yard','idle','Resting in the sun',10]]],
 washer:['Washerwoman',[['well','scrub','Washing linen',24],['yard','sweep','Sweeping the step',14],['side','fork','Turning the hay',16]]],
 farmwife:['Farmer’s wife',[['side','scatter','Feeding the hens',18],['well','pails','Fetching water',3],['yard','scrub','Scrubbing pots',18]]]
}
export const callings={his:['woodsman','field','digger','carter'],hers:Object.keys(hers).slice(0,4)}
export const callingOf=a=>a.calling&&(his[a.calling]||hers[a.calling]||[({hermit:'Hermit',wanderer:'Wanderer',child:'Child'})[a.calling]])[0]
// A free place close to where the work should be.
function clear(w,x,z){for(const r of [0,.7,1.3,2])for(let i=0;i<(r?8:1);i++){const X=x+sin(i*.785)*r,Z=z+cos(i*.785)*r;if(w.space.free(X,Z,.36))return [X,Z]}return null}
export function workOf(w,q,h,a){
 const f=h?[sin(h.angle),cos(h.angle)]:[0,1],hd=/w\d+$/.test(a.id)?-1:1,o=h&&w.town.rooms.find(o=>o.id===h.id),d=h&&w.town.doors[h.id]||{x:q.x,z:q.z},well=w.town.boxes.find(b=>b.id===q.id&&abs(b.maxX-b.minX-1.9)<.01&&abs(b.maxZ-b.minZ-1.9)<.01),deep=o?hypot(f[0]*o.hx,f[1]*o.hz):3,wide=o?hypot(f[1]*o.hx,f[0]*o.hz):3,out=[]
 const put=(kind,action,task,stay)=>{
  let x,z,look;if(kind==='yard'){x=d.x+f[0]*.9+f[1]*1.7*hd;z=d.z+f[1]*.9-f[0]*1.7*hd;look=h?h.angle:0}
  else if(kind==='side'){x=h.x+f[1]*(wide+1.9)*hd;z=h.z-f[0]*(wide+1.9)*hd;look=h.angle+.6*hd}
  else if(kind==='well'&&well){x=well.x+sin(a.seed)*1.75;z=well.z+cos(a.seed)*1.75;look=Math.atan2(well.x-x,well.z-z)}
  else{x=d.x+f[0]*2.6-f[1]*3.4*hd;z=d.z+f[1]*2.6+f[0]*3.4*hd;look=h?h.angle:0}
  const p=clear(w,x,z);if(p)out.push([p[0],p[1],look,action,task,stay,{yard:'the front door',side:'the field',well:'the well',road:'the road'}[kind]])
 }
 const jobs=(his[a.calling]||hers[a.calling])?.[1]
 if(jobs)for(const j of jobs)put(...j)
 else if(a.calling==='hermit'){put('yard','read','Reading by the door',26);put('side','weed','Digging for roots',20);put('yard','split','Splitting firewood',18)}
 else if(a.calling==='wanderer')for(const [i,action,task,stay] of [[0,'warm','Warming at the fire',30],[1.1,'toast','Eating bread',14],[2.1,'read','Reading a worn map',16]]){const t=q.seed*6.28+2.2+i,p=clear(w,q.x+sin(t)*1.5,q.z+cos(t)*1.5);if(p)out.push([p[0],p[1],Math.atan2(q.x-p[0],q.z-p[1]),action,task,stay,'the fire'])}
 return out
}
// Everybody who belongs to a place, without looking at the world.
export function peopleOf(q){
 const h=n=>hash(q.i*31+n*7,q.j*53-n*13),l=[],homes=q.houses.filter(o=>/^(gable|wood|hut)/.test(o.type)),pick=(a,n)=>a[floor(h(n)*a.length)]
 const add=(id,name,role,calling,o)=>{let n=name,k=1;while(l.some(a=>a.name===n)){const list=men.includes(name)?men:women.includes(name)?women:girls.includes(name)?girls:boys;n=list[(list.indexOf(name)+k++)%list.length]}l.push({id:q.id+id,name:n,role,calling,h:o})}
 if(q.kind==='camp'){if(q.seed<.6)add('p0',q.seed<.3?pick(men,50):pick(women,50),q.seed<.3?'far1':'far6','wanderer',null);return l}
 if(q.kind==='hut'){add('p0',h(51)<.5?pick(men,50):pick(women,50),h(51)<.5?'far4':'far9','hermit',homes[0]);return l}
 homes.forEach((o,i)=>{
  if(l.length>8)return;const m=Object.keys(his),w=Object.keys(hers),a=floor(h(60+i)*4),b=floor(h(70+i)*4),old=h(80+i)<.22
  add('m'+i,pick(men,90+i),stranger(false,old,h(170+i)),old?'old':m[(a+i)%4],o)
  if(h(100+i)<.85)add('w'+i,pick(women,110+i),stranger(true,old,h(190+i)),w[(b+i)%4],o)
  if(!old&&h(120+i)<.5&&l.length<9){const g=h(130+i)<.5;add('k'+i,pick(g?girls:boys,140+i),childOf(looks,l.find(a=>a.id===q.id+'w'+i)?.role,l.find(a=>a.id===q.id+'m'+i)?.role,g,h(150+i)),'child',o)}
 })
 return l
}
export function populate(w,q){
 const s=w.s,far=s.far??={};let n=0
 for(const p of peopleOf(q)){
  const known=far[p.id];if(known?.dead)continue
  let a=s.actors.find(a=>a.id===p.id)
  if(!a){
   const d=p.h?w.town.doors[p.h.id]:null,o=p.h&&w.town.rooms.find(o=>o.id===p.h.id),c=s.clock??9.5,home=d||{x:q.x+1.7,z:q.z+1},kid=p.calling==='child',seed=200+floor(hash(q.i*7+n,q.j*11+n*3)*797)
   a={id:p.id,name:p.name,role:p.role,calling:p.calling,far:true,x:home.x,z:home.z,y:0,home:{x:home.x,z:home.z},yaw:0,zone:0,hp:100,maxHP:100,memory:known?.memory||[],trust:known?.trust||0,scared:0,task:'Resting',seed,action:'idle',start:0,duration:0,actionLocked:false,stride:0,gait:0,route:[],speed:0,stuck:0,hunger:0,seat:-1,bites:0,meals:0,carry:null,tree:null,work:0,leg:seed,town:q.id,house:p.h?.id||null}
   if(kid)Object.assign(a,{born:gameHours(s)-(62+60*hash(seed,3)),walks:true,parents:[q.id+'m'+p.id.split('k').pop(),q.id+'w'+p.id.split('k').pop()],girl:girls.includes(p.name),skills:{}})
   const list=workOf(w,q,p.h,a),night=c>21.6||c<5.8;if(night&&o){a.x=o.mid.x;a.z=o.mid.z}else if(list.length){const k=list[a.leg%list.length];a.x=k[0];a.z=k[1];a.yaw=k[2]}
   const free=clear(w,a.x,a.z);if(free)[a.x,a.z]=free;a.y=w.land.floor(a.x,a.z);s.actors.push(a)
  }
  if(a.calling!=='child'){const l=workOf(w,q,p.h,a);if(l.length)posts[a.id]=l}
  n++
 }
 if(n){w.folk=s.actors.filter(a=>present(s,a));w.growUp?.()}
}
export function depart(w,q){
 const s=w.s,far=s.far??={},go=new Set()
 for(const a of s.actors){
  if(!a.far||!a.id.startsWith(q.id+'p')&&!a.id.startsWith(q.id+'m')&&!a.id.startsWith(q.id+'w')&&!a.id.startsWith(q.id+'k'))continue
  // Whoever was called back from the dead, or is being carried, comes along.
  if(a.undead||w.hold?.a===a||a.buried){a.far=false;far[a.id]={dead:1};continue}
  if(a.hp<=0)far[a.id]={dead:1};else if(a.trust||a.memory.length)far[a.id]={trust:a.trust,memory:a.memory.slice(0,3)}
  go.add(a.id);delete posts[a.id]
 }
 if(go.size){s.actors=s.actors.filter(a=>!go.has(a.id));w.folk=w.folk.filter(a=>!go.has(a.id))}
}
const said={
 woodsman:['“Trees go down, trees come up. I only decide the order.”','“Come winter, everybody is my friend.”'],field:['“This ground gives you stones first. After ten years, barley.”','“If it rains tonight I am a rich man. If it rains all week I am a wet one.”'],digger:['“Water goes where it likes. I only make suggestions.”','“Since the rains got real, nobody laughs at my ditches.”'],carter:['“Bellwick is a day up the road, if the wheel holds.”','“I have been to the sea. It is a lot of water and nobody has dug it.”'],old:['“I was born in that house. It was smaller then. So was I.”','“The king? Which one?”'],
 weaver:['“A good hem outlives the shirt.”','“Tell me about the city. Do they still wear those collars?”'],gardener:['“The cabbages know when somebody is in a hurry. Slow down.”','“You walk over my beans, you eat my soup. Fair is fair.”'],washer:['“You can read a whole village on a washing line.”','“That cape of yours has seen things. Bring it here one day.”'],farmwife:['“Eggs in the morning, feathers all day.”','“Sit down if you like. The bench has nothing better to do.”'],
 hermit:['“I came for a week of quiet. That was thirty years ago.”','“You are the second one this year. It is getting crowded.”'],wanderer:['“Fire is free. Sit. The road will still be there.”','“I walk until the names change, and then I walk back.”']
}
export function farTalk(o,{s,p,act,talk,bond,ui}){
 if(!o.calling||o.calling==='child')return false
 const l=said[o.calling];talk(l[((s.day||0)+(o.seed||0))%l.length])
 if(o.calling==='wanderer'||o.calling==='hermit')act('Share the fire','You sat by the fire with '+o.name+' and got your breath back.',()=>{p.stamina=100;p.mana=100;p.hp=min(100,p.hp+20);bond(o,'You sat with me for a while.',1)},'time')
 else if(o.trust>=2&&o.gave!==(s.day||0))act('Accept a bite to eat',o.name+' would not let you leave hungry.',()=>{o.gave=s.day||0;p.hp=min(100,p.hp+30);p.stamina=100},'use')
 else if(p.logs>0)act('Give a log for the fire','You gave '+o.name+' a log.',()=>{p.logs--;bond(o,'You brought us firewood.',1)},'pack')
 return true
}
