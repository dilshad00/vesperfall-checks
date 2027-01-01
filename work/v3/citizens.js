import {stepTumble,tumble} from './impact'
import {v,UP,add,sub,mix,point,scale,towards,abs,PI,TAU,min,max,dist,hypot,planar,turn,angleDiff,cos,sin,lerp,clamp,approach} from './core'
import {trail as trailAt,supper,kitchen,firePit,table,counter,seats,rack,site,lodgeSteps,lodgeWork,half} from './layout'
import {contact,pose} from './motion'
import {nearXZ} from './timber'
import {routine,resting,stepSleep,stepGossip,watchman} from './routine'
import {hour} from './days'
import {crew,working,build,aloft} from './hollow'
import {duty} from './mortal'
import {mendWork} from './mending'
import {upkeepWork} from './upkeep'
import {isChild,childhood} from './kin'
import {lawMind} from './law'
import {faithMind} from './faith'
import {marvelMind} from './worthy'
import {officeMind} from './offices'
import {wardMind,staffMind,bearerMind} from './ward'
import {riteMind} from './rite'
import {classMind,teacherMind} from './classes'
import {weddingMind} from './lives'
import {pioneerMind} from './growth'
import {SMALL} from './crowd'
import {paleMind} from './lessons'
import {strideOf} from './moves'
import {undeadMind,reunion} from './raise'
import {newcomers,newPosts,paces,onTheWay} from './townsfolk'
import {report} from './crashlog'
import {hunting,butchering} from './hunt'
import {shopping} from './money'
import {fieldwork} from './estates'
import {tasks,beats} from './work'
import {floodMind} from './deluge'
import {reclothe} from './reclothe'
import {returnedMind,emmetDay} from './reckoning'
import {hurtBeast} from './fauna'
import {aloft as skyborne} from './broom'
import {paceOf,maimMind} from './maim'

const roles=[
 ['orr','Orr','forester',-4.75,11.255,0,0],
 ['vale','Vale','mason',-3.7,7.96,-half,0],
 ['iva','Iva','cook',4.92,4.93,-half,0],
 ['una','Una','una',3.357,7.45,half,0],
 ['rin','Rin','healer',-3.75,-4.63,1.05,0],
 ['ansel','Ansel','sage',3.5,-11.21,-1,0],
 ['edric','Edric','guard',.4,1.89,.2,0],
 ['mael','Mael','king',.05,-101,0,0],
 ['briar','Briar','wolf',-1,-45.2,0,0],
 ['shade','The Unburied','wraith',0,-10,0,1],
 ['bell','The Bell Keeper','sage',2.6,-5.84,.42,2],
 ['bram','Bram','courier',7.3,5.36,half,0],
 ['sera','Sera','host',11.53,1.6,half,0],
 ['tomas','Tomas','soldier',.82,-21.4,PI,0],
 ['hale','Hale','soldier',-1.05,-22.3,PI,0],
 ['corvin','Corvin','merchant',-2.35,13.1,1.35,0],
 ['isolde','Lady Isolde','lady',1.75,-100.3,-.5,0],
 ['wren','Wren','captive',-12.9,-103.4,.6,0],
 ['crow','Crow','bandit',7.6,57.4,-1.9,0],
 ['nettle','Nettle','bandit',9.1,59.2,-2.2,0],
 ['slate','Slate','bandit',8.2,61.1,-1.6,0],
 ['marrow','Old Marrow','fisher',189,2.9,PI,0],
 ['tamsin','Tamsin','netter',133.4,.9,.4,0],
 ['odessa','Odessa','harbour',147.8,1.3,.5,0],
 ['hob','Hob','monger',156.6,10.1,PI,0],
 ['jory','Jory','docker',164,4.4,half,0],
 ['pip','Pip','lad',180.6,16.9,PI,0],
 ['grete','Grete','brewer',137.2,6.3,PI,0],
 ['wat','Wat','farmer',53.6,17.2,0,0],
 ['maud','Maud','goodwife',50.8,11.8,half,0],
 ['robin','Robin','herdboy',67,19.2,0,0],
 ['garrick','Garrick','hunter',-48.2,-10.4,0,0],
 ['oswin','Oswin','miller',61.8,29,PI,0],
 ['edda','Edda','angler',80.4,-56,-half,0],
 ['bertram','Bertram','warden',99.8,50.6,0,0],
 ['torvald','Torvald','smith',-126.6,-134.2,PI,0],
 ['sigrid','Sigrid','hostess',-133.8,-127,half,0],
 ['nils','Nils','goatherd',-132.6,-120.2,0,0],
 ['astrid','Astrid','weaver',-122.2,-134.6,-half,0],
 ['joan','Joan','baker',-10.6,-88.5,0,0],
 ['hugh','Hugh','soldier',2,-88.4,PI,0],
 ['lucan','Lucan','scribe',10,-92.5,0,0],
 ['hask','Hask','joiner',-57.2,20.6,-half,0],
 ['dunstan','Dunstan','sawyer',-56.4,27.6,-half,0],
 ['linnet','Linnet','thatcher',-49.4,22,PI,0],
 ['maren','Maren','settler',-51.8,25.6,PI,0],
 ['tib','Tib','youth',-47.8,18.8,0,0],
 ['ysolde','Ysolde','magistra',53.4,59.9,-half,0],
 ['corbin','Corbin','pyrist',31.4,57.2,-half,0],
 ['thane','Thane','warder',36.6,69.4,-1,0],
 ['nia','Nia','kid4',30.2,57.6,-half,0],
 ['osric','Osric','kid0',29.8,61,-half,0],
 ['fen','Fen','kid3',30.2,64.4,-half,0],
 ['emmet','Emmet','woodman',-2,5,0,0],
 ...newcomers
]
// Work that can be learned from someone, and what it is called.
export const hasTrade=b=>!!posts[b.trade||b.id]||crew.includes(b.trade||b.id)
const trades={farmer:'Farmer',goodwife:'Gardener',herdboy:'Shepherd',hunter:'Hunter',miller:'Miller',angler:'Fisher',warden:'Warden',baker:'Baker',smith:'Smith',hostess:'Brewer',goatherd:'Goatherd',weaver:'Weaver',scribe:'Scribe',fisher:'Fisher',netter:'Net-mender',harbour:'Harbour clerk',monger:'Fishmonger',docker:'Dockhand',lad:'Fisher',brewer:'Brewer',joiner:'Carpenter',sawyer:'Sawyer',thatcher:'Roofer',settler:'Cook',youth:'Carpenter',soldier:'Guard',mage:'Mage',conjurer:'Conjurer',messenger:'Messenger',worker:'Labourer',maid:'Maid',bondsman:'Labourer',bondswoman:'Labourer',blacksmith:'Smith',apprentice:'Smith',butcher:'Butcher',butcherwife:'Butcher',tailor:'Tailor',grocer:'Grocer',priest:'Chaplain',pauper:'Labourer'}
export const tradeName=b=>{const by=b.trade&&roles.find(r=>r[0]===b.trade);return trades[by?by[2]:SMALL[b.role]||b.role]||'Worker'}
export function citizens(){
 return roles.map(([id,name,role,x,z,yaw,zone,town],i)=>({...(town?{town}:{}),
   id,name,role,x,z,y:0,home:{x,z},yaw,zone,hp:100,maxHP:100,memory:[],trust:0,scared:0,task:'Resting',seed:i,action:'idle',
   start:0,duration:0,actionLocked:false,stride:0,gait:0,route:[],speed:0,stuck:0,
   hunger:[5,16,0,73,47,31,6,0,0,0,0,78,2][i]||0,seat:-1,bites:0,meals:0,carry:null,
   tree:i===0?'grove0':null,work:0,leg:0,...(role==='bandit'?{hp:74,maxHP:74}:{})
 }))
}
export function remember(a,s){
 a.memory=a.memory.filter(x=>x!==s)
 a.memory.unshift(s);a.memory.length=min(a.memory.length,14)
}
export function hostile(w,a){if(a.bound||a.tied||a.roped||a.altar!=null)return false;if(a.undead)return a.undead.kind==='restless';return a.act!=='kneel'&&(a.role=='wolf'||a.role=='wraith'||a.role==='bandit'||watchman(a)&&w.s.law>0)}
const taskNames={fell:'Felling a pine',buck:'Cutting the trunk',take:'Lifting timber',drop:'Placing timber',hammer:'Driving a peg',hoist:'Hauling the rope',stir:'Stirring the stew',eat:'Eating stew',serve:'Filling a bowl',seating:'Sitting down',stand:'Leaving the table',mend:'Dressing a wound',read:'Reading',strike:'Attacking',cast:'Calling the dead',stock:'Stacking wood'}
export function begin(w,a,action,duration,focus=null,data=null){
 a.action=action;a.duration=duration;a.start=w.s.time;a.actionLocked=true;a.focus=focus?point(focus):null;a.done=false;a.data=data
 a.task=taskNames[action]||action;a.route=[];a.look=null
 if(focus&&dist(a,focus)>.12)a.yaw=planar(a,focus)
 w.event(action,a.id)
}
function clear(a){
 a.action='idle';a.actionLocked=false;a.done=false;a.duration=0;a.focus=null;a.data=null;a.load=null
}
export function interrupt(w,a){
 if(a.role==='mason'&&w.s.hoist){
  let q=w.s.hoist.timber
  if(q)w.timber.spawnLoad(q.pos,{rad:q.rad,len:q.len,axis:v(0,0,1)},'forester')
  w.s.hoist=null
 }
 if(a.role==='mason'&&w.s.placement&&!a.carry){
  const q=w.s.placement;w.s.placement=null
  w.timber.spawnLoad(q.pos,{rad:q.rad,len:q.len,axis:v(0,0,1)},'forester')
 }
 if(a.carry||a.action==='take'&&a.load){
   // A pickup has already removed the real log from the ground or rack. Drop
   // that exact length at the current hand pose when an emergency interrupts.
   const load=a.carry||a.load,limbs=pose(a,w.s.time,(x,z)=>w.land.floor(x,z))
   const pos=limbs.log?mix(limbs.log.a,limbs.log.b,.5):v(a.x,a.y+.68,a.z).add(towards(a.yaw,.43))
   const axis=limbs.log?sub(limbs.log.b,limbs.log.a).normalize():load.axis
   w.timber.spawnLoad(pos,{...load,axis},'forester');a.carry=null
 }
 if(a.seat===4){
   a.x=supper.approach.x;a.z=supper.approach.z
   if(w.s.innMeal==='counter')w.s.food=min(6,w.s.food+1)
   w.s.innMeal=null
 }
 if(a.role==='host'&&w.s.innMeal&&w.s.innMeal!=='set'){
   if(w.s.innMeal==='counter')w.s.food=min(6,w.s.food+1)
   w.s.innMeal=null
 }
 if(a.seat>=0){a.seat=-1;a.bites=0}
 a.tree=null;a.work=0;a.dish=false;a.route=[];a.perch=0;a.climbing=null;a.job=null
 clear(a)
}
function hit(w,a){
 let tag=a.action,id=a.data?.id
 if(tag=='fell'){
   let o=w.wilds.trees.get(id)
   if(o&&!o.felled&&dist(a,o)<2.22)w.timber.chop(o,a)
 }
 if(tag=='buck'){
  let log=w.timber.get(id)
  if(log&&log!==w.timber.held&&dist(a,nearXZ(log,a))<1.8)w.timber.split(log,a)
 }
 if(tag=='hammer')w.fx('tap',a.focus,6)
 if(tag=='eat'){w.fx('bite',v(a.x,a.y+1.16,a.z),0);a.hunger=max(0,a.hunger-29)}
 if(tag=='stir')w.fx('simmer',firePit,0)
 if(tag=='mend'){
   let patient=w.folk.find(o=>o.id===id&&o.hp>0)
   if(patient&&dist(a,patient)<2.22){
     patient.hp=min(100,patient.hp+28);patient.bandagedUntil=w.s.time+53
     w.fx('heal',v(patient.x,patient.y+1.13,patient.z),11)
     if(patient.hp>=89){remember(a,'I tended '+patient.name+' after the injury.');remember(patient,a.name+' dressed my wounds.');patient.inCare=false;w.event('treated',patient.id)}
   }
 }
 if(tag=='strike'||tag=='cast'){
  if(a.data?.beast){const b=w.beasts?.find(b=>b.id===id&&b.hp>0);if(b&&dist(a,b)<2.6)hurtBeast(w,b,a.undead?17:14,'blade',v(sin(a.yaw),0,cos(a.yaw)));return}
  let other=id=='player'?w.p:w.folk.find(o=>o.id===id&&o.hp>0)
  if(!other)return
  if(!clearStrike(w,a,other))return
  if(tag=='cast')w.castAt(a,other)
  else if(dist(a,other)<1.93)w.damage(other,a.undead?a.undead.kind==='thrall'?19:14:watchman(a)?21:a.role==='bandit'?12:13,a.undead?'blow':a.role,false,null,null,a)
 }
}
function finish(w,a){
 let tag=a.action,data=a.data
 if(tag=='fell'&&w.s.stumps[data.id]){a.tree=null;remember(a,'I cut down a tree for the lodge.')}
 if(tag=='take')a.carry=a.load
 if(tag=='drop'){
  if(a.role=='forester'){
   w.s.stock++;w.event('delivered',a.id)
   remember(a,'A new log for Vale.')
  }else{a.work=3;w.s.placement={pos:point(a.focus),rad:a.carry.rad,len:a.carry.len}}
  a.carry=null
 }
 if(data?.site){clear(a);return}
 if(tag=='hammer'){
   a.work--
   if(a.work<=0){
    if(w.s.lodge<lodgeSteps)a.work=-1
    else{w.s.placement=null;w.s.fuel=min(w.s.fuel+4,16);w.event('firewood',a.id)}
   }
 }
 if(tag=='hoist'){
    a.work=0;w.s.hoist=null
    w.s.lodge++;if(w.s.ruins)delete w.s.ruins['0lodge'];w.town.lodge();w.space.rebuild();w.event('built',w.s.lodge)
    w.fx('thump',v(-5.07,1,5.17),7)
    if(w.s.lodge===lodgeSteps){
      w.record('The lodge is finished. Una can claim it if she is free.')
      remember(a,'The roof is sound. The beams will hold through winter.')
    }
 }
 if(tag=='stir')a.work++
 if(tag=='serve'){a.dish=true;a.work=0}
 if(tag=='portion'){
  a.dish=false;w.s.food=min(w.s.food+2,6);w.s.fuel=max(0,w.s.fuel-1);w.event('meal',a.id)
 }
 if(tag==='collect'){a.dish=!!w.s.innMeal;if(a.dish)w.s.innMeal='carried'}
 if(tag==='lay'){
   a.dish=false
   if(w.s.innMeal){w.s.innMeal='set';w.event('supper',a.id);remember(a,'I brought Bram a bowl of stew.')}
 }
 if(tag=='seating'){a.bites=3;if(a.seat!==4)w.s.food=max(0,w.s.food-1)}
 if(tag=='eat'){
   a.bites--
   if(!a.bites){if(a.seat===4){w.s.innMeal=null;remember(a,'Sera brought me supper by the fire.')}a.meals++;a.hunger=0;remember(a,'I shared a meal at the Ash & Stag.');w.event('ate',a.id)}
 }
 if(tag=='stand'){a.seat=-1}
 clear(a)
}
function motion(w,a,dt,dest,task,reach=.19,pace=1.52,anim){
 a.task=task;a.action=anim||(a.carry?'haul':a.dish?'service':a.basket>w.s.time&&pace<2?'gather':'walk')
 let distance=dist(a,dest)
 if(distance<=reach){a.route=[];return true}
 let t=w.s.time,want=pace*(1-.42*(a.thin||0))*(a.hp<48&&!a.summoned?.7:1)*(a.chill>t?.4:1)*(a.hp<89&&a.injury?.part.endsWith('leg')?.63:1)*paceOf(a)
 if(!a.route.length||!a.to||dist(a.to,dest)>.58||a.wait<t||a.stuck>.57){
   a.wait=t+2.6;a.stuck=0;a.to={x:dest.x,z:dest.z}
   a.route=w.space.path(a,dest,.259,reach)
   if(!a.route.length)a.route=[{x:dest.x,z:dest.z}]
 }
 // Nobody is at full speed at once, and nobody stops dead.
 const speed=a.pace=min(max(a.pace||0,.3)+dt*(want>2.4?8.5:4.6),want,distance>1.1?99:.42+want*distance*.95)
 let node=a.route[0]
 if(dist(a,node)<.195&&a.route.length>1){a.route.shift();node=a.route[0]}
 let yaw=planar(a,node)
 a.yaw=turn(a.yaw,yaw,(speed>2.6?6.9:4.96)*dt)
 let q=clamp(1.12-abs(angleDiff(yaw,a.yaw))*.53,.06,1)
 let step=min(distance,dt*speed*q),dx=sin(yaw)*step,dz=cos(yaw)*step
 // Passing workers give each other a little space. The final approach to a tool
 // is reserved for that task so both hands can hit a fixed point in the world.
 if(distance>1.23){
  for(let b of w.folk){
   if(b===a||b.hp<=0||dist(b,a)>.805)continue
   let d=max(.001,dist(a,b)),away=dt*min(1.27,(.825-d)*1.81)
   if((b.x-a.x)*dx+(b.z-a.z)*dz>0){dx+=(a.x-b.x)*away/d;dz+=(a.z-b.z)*away/d}
  }
 }
 if(a.scared>t||speed>2.8){
   // Sidestep approaching neighbours, preserving the speed limit.
   for(let b of w.folk){
    if(b===a||b.hp<=0||abs(a.y-b.y)>1.5)continue
    let x=a.x+dx-b.x,z=a.z+dz-b.z,gap=hypot(x,z)
    if(gap>.66)continue
    const k=min(.112,(.68-gap)*.77)/max(.008,gap)
    dx+=x*k-sin(yaw+half)*.024;dz+=z*k-cos(yaw+half)*.024
   }
 }
 let moved=w.space.move(a,dx,dz,.243)
 if(moved<step*.33)a.stuck+=dt
 a.speed=moved/dt;a.stepLength=approach(a.stepLength||strideOf(a,a.speed),strideOf(a,a.speed),6,dt)
 a.stride+=moved/a.stepLength;a.walked=true
 a.y=w.land.floor(a.x,a.z)
 return false
}
// Saltmere works in rounds. Each stop is x, z, facing, action, task and seconds.
// The Glass School: practice in the yard, reading indoors, bread on the bench.
const pupil=(x,z,u,k)=>[[x,z,-half,'practise','Practising at the straw targets',34,'the yard'],[47.6-k*.2,59.5+k*2.3,half,'read','Copying a lesson',22,'the great hall'],[34.6+k*.9,55.1,PI,'toast','Eating lunch in the sun',12,'the bench'],[x,z,-half,'practise','Practising at the straw targets',28,'the yard']]
const schooled={
 nia:pupil(30.2,57.6,0,0),osric:pupil(29.8,61,0,1),fen:pupil(30.2,64.4,0,2),
 ysolde:[[53.4,59.9,1.1,'idle','Studying the broken Glass',26,'the Great Glass'],[43.8,59.4,-half,'read','Correcting papers',16,'the porch'],[36.6,63.4,-half,'idle','Watching a lesson',18,'the yard']],
 corbin:[[31.8,59.3,-half,'idle','Watching the aim of the pupils',24,'the yard'],[35.4,57.6,-2.2,'warm','Warming his hands',12,'a brazier'],[47.4,55.6,PI,'mend','Mixing powders',20,'the workshop']],
 thane:[[36.9,70.6,-.7,'idle','Looking into the pond',20,'the pond'],[31.2,66.2,-2.1,'read','Reading in the wind',18,'the wall'],[49.6,68.4,half,'read','Searching the shelves',18,'the library']]
}
// Newhollow. The crew takes these up once the last roof is on.
const settled={
 maren:[[-52,25.12,PI,'potstir','Stirring the kettle',20,'the fire'],[-48.6,18.9,-half,'scrub','Washing the linen',14,'the camp'],[-55.2,25.2,half,'idle','Watching the walls go up',12,'the green']],
 tib:[[-55.4,16.4,2.4,'shoulder','Carrying nails',3],[-49.4,28.7,.8,'pails','Fetching water',3],[-54.2,22.2,-.9,'idle','Counting the logs',9,'the green'],[-50.1,20.2,.2,'toast','Eating a crust',8,'the green']],
 hask:[[-57.4,16.6,-half,'plane','Planing a door',22,'the hall'],[-57.6,24.6,half,'idle','Listening for loose boards',10,'his porch'],[-54.6,23.2,half,'read','Drawing a bridge',14,'the green']],
 dunstan:[[-57.2,11.2,-half,'split','Splitting firewood',20,'the hall'],[-54.6,29.8,PI,'idle','Looking at his own front door',12,'his house'],[-49.6,25.6,-half,'toast','Drinking to the roof',9,'the green']],
 linnet:[[-39.6,21.8,half,'gather','Minding the hives',22,'the hives'],[-46.2,24.4,-half,'read','Reading the weather',10,'her door'],[-50.6,21.8,-.4,'idle','Humming to the bees',10,'the green']]
}
export const posts={
 marrow:[[189.2,2.95,PI,'fish','Fishing off the long pier',46,'the pier'],[196.4,9.6,half,'fish','Trying the deep side',38,'the pier']],
 pip:[[180.6,18.35,0,'fish','Learning to fish',34,'the small pier'],[158.4,5.2,-half,'idle','Watching the square',9,'the square'],[176.4,16.7,PI,'fish','Catching crabs',30,'the small pier']],
 tamsin:[[133.4,1.1,PI,'sew','Mending a net',16,'her nets'],[128.6,1.5,PI,'sweep','Sweeping the step',14,'the step']],
 odessa:[[147.6,1.2,.4,'write','Checking the harbour ledger',15,'the office'],[165.2,4.9,half,'read','Counting the boats',13,'the pier head'],[157.4,4.6,1.2,'idle','Watching the tide',9,'the square']],
 hob:[[156.6,10.35,PI,'idle','Selling the morning catch',28,'his stall'],[153.9,-10.7,half,'cleave','Gutting the morning catch',14,'the racks']],
 jory:[[179.6,3.1,half,'idle','Waiting for a boat',6,'the pier'],[159.6,-3.6,PI,'crate','Stacking crates',3],[163.4,9.8,1.2,'warm','Catching his breath',7,'the quay']],
 grete:[[137.2,6.4,PI,'sweep','Sweeping the inn step',15,'the inn'],[140.6,5.9,PI,'toast','Tasting the new barrel',9,'the inn'],[148.4,6.4,PI,'read','Reading the price of barley',10,'the lamp']]
}
Object.assign(posts,newPosts,{
 wat:[[57.4,12.6,half,'scythe','Cutting the first of the corn',24,'the field'],[53.4,22.6,-half,'shoulder','Carrying sacks to the barn',3],[56,18.4,half,'idle','Looking over the herd',11,'the gate']],
 maud:[[50.9,13.4,2.4,'scatter','Feeding the hens',16,'the yard'],[45.5,3.9,PI,'weed','Weeding the cabbages',18,'the garden'],[51.2,9.2,half,'idle','Resting on the step',9,'the door']],
 robin:[[66,19.2,0,'idle','Counting sheep',13,'the pasture'],[73.6,19.2,0,'toast','Eating an apple',8,'the pasture'],[79.6,18.8,-.4,'idle','Watching the road',9,'the corner']],
 garrick:[[-52.2,-9.7,PI,'scrape','Scraping a hide',20,'the frame'],[-47.4,-8.4,.5,'idle','Listening to the wood',12,'the clearing'],[-50.8,-1.2,0,'read','Reading tracks in the mud',10,'the path']],
 oswin:[[64.9,28.4,PI,'sweep','Sweeping up flour',14,'the mill'],[60.6,28.9,1.6,'shoulder','Stacking sacks',3],[66.6,28.6,0,'idle','Watching the sails',11,'the mill']],
 edda:[[77.2,-56,-half,'fish','Fishing for trout',42,'the jetty'],[81.4,-52.2,2,'sew','Mending a net',15,'the shore'],[80,-56,-half,'fish','Trying a new fly',30,'the jetty']],
 torvald:[[-126.6,-134.6,PI,'smith','Beating a blade straight',22,'the forge'],[-125.2,-129.4,-half,'warm','Warming at the great fire',14,'the fire'],[-131.6,-134.8,1,'crate','Stacking iron',3]],
 sigrid:[[-133.8,-126.9,half,'sweep','Clearing snow from the step',18,'the hall'],[-130.9,-129.2,half,'warm','Minding the great fire',16,'the fire'],[-133.6,-130.8,half,'toast','Tasting the mead',9,'the hall']],
 nils:[[-139,-120.6,0,'idle','Counting goats',16,'the pen'],[-137.6,-118.4,2,'fork','Forking hay',16,'the pen'],[-128.2,-125,PI,'warm','Thawing his fingers',12,'the fire']],
 astrid:[[-122.2,-134.4,-half,'sew','Winding wool',20,'her door'],[-125,-126.4,-2.2,'warm','Sitting out by the fire',14,'the fire'],[-122.6,-124.6,.6,'read','Reading the old stone',12,'the rune stone']],
 joan:[[-10.6,-88.6,0,'potstir','Stirring the king’s broth',22,'the hearth'],[-11.75,-89.7,half,'knead','Kneading dough',18,'the long table'],[-13.2,-91.05,-half,'scrub','Scrubbing pots',12,'the sink']],
 hugh:[[2,-88.4,PI,'sentry','Guarding the great door',30,'the great door'],[-9.4,-103.2,-2,'drill','Training with the spear',12,'the guardroom'],[-10.5,-102.4,-half,'idle','Watching the cells',18,'the cells']],
 lucan:[[10,-92.5,0,'write','Copying a chronicle',34,'the long desk'],[11.9,-87.9,0,'read','Searching the shelves',14,'the shelves'],[7.4,-89.6,0,'idle','Setting the orrery',12,'the orrery']],
 ...settled,...schooled,
 bertram:[[101.6,49.8,.8,'idle','Watching the sea road',15,'the hill'],[93.8,50.2,-1,'idle','Watching the farm',15,'the hill'],[98.4,52.4,0,'read','Writing up the watch',10,'the gate']]
})
export const walkTo=(w,a,dt,to,task,reach,pace)=>motion(w,a,dt,to,task,reach,pace)
function seatMeal(w,a,dt){
 if(a.seat<0){
   if(a.hunger<69||w.s.food<1||w.s.zone||a.carry||a.dish||a.work!==0)return false
   let i=seats.findIndex((p,i)=>!w.folk.some(b=>b.hp>0&&b.seat===i))
   if(i<0)return false
   a.seat=i;a.bites=-1
 }
 let p=seats[a.seat]
 if(a.bites<0&&!w.s.food){a.seat=-1;return false}
 if(!motion(w,a,dt,p,'Going for stew',.084))return true
 a.yaw=turn(a.yaw,p.yaw,dt*5.2)
 if(abs(angleDiff(a.yaw,p.yaw))>.06)return true
 if(a.bites<0)begin(w,a,'seating',.88)
 else if(a.bites>0)begin(w,a,'eat',2.42)
 else begin(w,a,'stand',.883)
 return true
}
function pickPoint(w,b){
 let side=v(-b.axis.z,0,b.axis.x).normalize()
 for(let f of [1,-1])for(let offset of [.72,.855,.97]){
   let p=b.c.clone().addScaledVector(side,offset*f)
   if(w.space.free(p.x,p.z,.28))return p
 }
 return add(b.c,v(.73,0,0))
}
function take(w,a,focus,load,rawBody){
 begin(w,a,'take',1.39,focus,rawBody?{rawBody:load}:null);a.load=load
}
function forester(w,a,dt){
 if(a.carry){
   let spot=add(rack,v(-.924,0,0))
   if(motion(w,a,dt,spot,'Carrying a log',.13,1.33)){
    let p=add(rack,v(-.12,.351+.211*floorStock(w),0));a.carry.axis=Zaxis
    begin(w,a,'drop',1.16,p)
   }
   return
 }
 if(w.s.stock>=5||w.s.lodge>=lodgeSteps&&w.s.stock>=2){
    if(motion(w,a,dt,v(-2.68,0,5.61),'Inspecting the lodge')){a.yaw=turn(a.yaw,-half,dt*3);a.task='Inspecting the joinery'}
    return
 }
 let log=null,d=1000
 for(let b of w.timber.bodies)if(b.owner===a.role&&b!==w.timber.held&&dist(b.c,a)<d){
    d=dist(b.c,a);log=b
 }
 if(log){
   if(log.tree||log.vel.length()>.45){a.task='Watching the fall';a.yaw=turn(a.yaw,planar(a,log.c),dt*4);return}
   let location=pickPoint(w,log)
   if(!motion(w,a,dt,location,log.len>2.34?'Approaching the trunk':'Collecting a log',.116,1.69))return
   if(log.len>2.34){
     let focus=log.c.clone().addScaledVector(UP,log.rad*.67)
     begin(w,a,'buck',1.7,focus,{id:log.id})
   }else{
     take(w,a,log.c,{rad:log.rad,len:log.len,axis:point(log.axis)},true)
     w.timber.remove(log)
   }
   return
 }
 let tree=w.wilds.trees.get(a.tree)
 if(!tree||tree.felled){
   let best=999
   tree=null
   for(let o of w.wilds.trees.values()){
    if(o.felled||o.x>-.4||o.z<10||o.z>38||o.cut?.hits||dist(o,rack)>31)continue
    if(!w.space.free(o.x,o.z-1.24,.29))continue
    let score=dist(o,rack)+.3*dist(o,a)+(o.id.startsWith('grove')?0:4)
    if(score<best){tree=o;best=score}
   }
   if(!tree){a.task='Looking for straight pine';return}
   a.tree=tree.id
 }
 let pos=v(tree.x,0,tree.z-.923-tree.rad)
 if(motion(w,a,dt,pos,'Finding a straight trunk',.086)){
   begin(w,a,'fell',1.475,add(tree.p,v(0,.657*tree.size,-.944*tree.rad)),{id:tree.id})
 }
}
function floorStock(w){return Math.floor(w.s.stock/3)}
function mason(w,a,dt){
 let finished=w.s.lodge>=lodgeSteps
 let target=finished?v(-3.65,0,6.72):lodgeWork
 if(a.work<0&&!finished){
  if(motion(w,a,dt,target,'Reaching for the rope',.092)){
    begin(w,a,'hoist',3.12,v(-5.011,1.23,5.17))
    w.s.hoist={start:a.start,duration:a.duration,stage:w.s.lodge+1,timber:w.s.placement}
    w.s.placement=null
  }
 }else if(a.work>0){
  if(motion(w,a,dt,target,'Setting pegs',.084)){
   let h=.997
   let x=finished?-4.3:-5.083
   begin(w,a,'hammer',.893,v(x,h,target.z))
  }
 }else if(a.carry){
  if(motion(w,a,dt,target,finished?'Taking wood to the block':'Carrying a beam',.091,1.274)){
    a.carry.axis=Zaxis;begin(w,a,'drop',1.435,v(finished?-4.3:-5.083,.897,target.z))
  }
 }else if(w.s.stock>0&&(!finished||w.s.fuel<10)){
  if(motion(w,a,dt,v(-3.74,0,7.96),'Fetching timber',.09)){
   w.s.stock--
   take(w,a,add(rack,v(.104,.346+.211*floorStock(w),0)),{axis:Zaxis,rad:.105,len:1.801},false)
  }
 }else{
  if(motion(w,a,dt,v(-3.9,0,5.71),finished?'Checking the roof':'Waiting for timber',.16))a.yaw=turn(a.yaw,-half,3.1*dt)
 }
}
const Zaxis=v(0,0,1)
function cook(w,a,dt){
 if(a.dish){
  if(motion(w,a,dt,v(4.15,0,6.035),'Serving a meal',.07,1.185,'service')){
    begin(w,a,'portion',.96,counter);a.task='Setting out bowls'
  }
 }else if(w.s.food>=5||!w.s.fuel){
  if(motion(w,a,dt,v(5.4,0,5.957),'Checking provisions',.175))a.task=w.s.fuel?'Waiting for guests':'Waiting for firewood'
 }else if(motion(w,a,dt,kitchen,'Returning to the pot',.062)){
   if(a.work>=3)begin(w,a,'serve',2.16,firePit)
   else begin(w,a,'stir',2.31,firePit)
 }
}

// The indoor table has one reserved portion, handed from worktop to steward
// to diner. Only one of those three owns its visible bowl at any time.
function steward(w,a,dt){
 if(!w.s.innMeal)a.dish=false
 if(a.dish){
  if(motion(w,a,dt,supper.server,'Bringing Bram his supper',.052,1.14,'service')){
   begin(w,a,'lay',1.74,supper.table)
   a.task='Putting down the stew'
  }
  return
 }
 if(w.s.innMeal==='counter'){
  if(motion(w,a,dt,supper.station,'Collecting supper',.072,1.494)){
   w.s.innMeal='lifting';begin(w,a,'collect',1.366,supper.counter)
   a.task='Lifting the bowl'
  }
  return
 }
 if(w.s.innMeal==='set'){
   if(motion(w,a,dt,v(8.961,0,2.974),'Clearing the aisle',.14,1.34)){
    a.yaw=turn(a.yaw,planar(a,supper.seat),dt*3.98);a.look=supper.seat;a.task='Checking the table'
   }
   return
 }
 // Visit the hearth, then check the ledger. Both stations leave the door clear.
 const ledger=w.s.time%30<19||w.s.innMeal
 let at=ledger?supper.station:supper.rest
 if(motion(w,a,dt,at,ledger?'Returning to the bar':'Checking the hearth',.067,1.421)){
   a.yaw=turn(a.yaw,ledger?0:half,dt*3.986)
   a.task=ledger?'Reading the ledger':'Warming her hands';a.action=ledger?'read':'warm'
 }
}
const courierRoute=[v(2.81,0,1.93),v(-4.13,0,-5.45),v(2.365,0,-11.343),v(1.834,0,4.391)]
const delivery=['Checking directions','Delivering a letter to Rin','Collecting letters','Reading a letter']
function courier(w,a,dt){
 const host=w.folk.find(p=>p.id==='sera'&&p.hp>=89&&p.scared<=w.s.time)
 if(a.seat===4){
   a.yaw=PI
   if(a.bites>0&&w.s.innMeal==='set'){begin(w,a,'eat',2.42);return}
   if(!a.bites||!w.s.innMeal||!host||w.s.time>a.seatedAt+22){
     if(w.s.innMeal==='counter')w.s.food=min(6,w.s.food+1)
     w.s.innMeal=null;begin(w,a,'stand',.924);return
   }
   a.task='Waiting for Sera';a.action='waiting';a.look=v(host.x,host.y+1.32,host.z)
   return
 }
 if(a.seat>=0||!host&&a.hunger>=69&&w.s.food>0){if(seatMeal(w,a,dt))return}
 if(host&&a.hunger>=69&&w.s.food>0&&!w.s.innMeal){
   if(motion(w,a,dt,supper.approach,'Taking a seat at the inn',.054,1.468)){
     a.yaw=turn(a.yaw,PI,dt*5)
     if(abs(angleDiff(a.yaw,PI))<.053){
       w.s.food--;w.s.innMeal='counter'
       a.seat=4;a.seatedAt=w.s.time;a.yaw=PI
       begin(w,a,'seating',1.12)
     }
   }
   return
 }
 const n=a.leg%courierRoute.length
 if(motion(w,a,dt,courierRoute[n],'Carrying letters',.319,1.66)){
   a.task=delivery[n];a.action='read'
   if(!a.leaveAt)a.leaveAt=w.s.time+5.42
   if(w.s.time>a.leaveAt){
     if(n===1)remember(a,'I took the college letters to the infirmary.')
     a.leaveAt=0;a.leg++
   }
 }
}

function dodge(w,a,dt){
 for(let b of w.timber.bodies){
  if(!b.hinge)continue
  let h=b.hinge,dx=a.x-h.pivot.x,dz=a.z-h.pivot.z
  let f=dx*h.heading.x+dz*h.heading.z,z=dx*h.heading.z-dz*h.heading.x
  if(f>.24&&f<b.len+1&&abs(z)<1.24){
    if(a.actionLocked)interrupt(w,a)
    let k=z>0?2.4:-2.4
    motion(w,a,dt,{x:a.x+h.heading.z*k,z:a.z-h.heading.x*k},'Dodging falling timber',.18,3.92)
    return true
  }
 }
 return false
}
function clearStrike(w,a,b){
 return w.space.line(v(a.x,a.y+(a.role==='wolf'?.61:1.28),a.z),v(b.x,b.y+1.03,b.z),.042,null,true)
}
function flee(w,a,dt){
 const t=w.s.time,dread=a.fearOf&&w.folk.find(b=>b.id===a.fearOf),p=dread?{x:dread.x,y:dread.y,z:dread.z,eye:v(dread.x,dread.y+1.6,dread.z)}:w.p
 if(!a.shelter||a.coverTime<t&&(dist(a.shelter,p)<4.93||a.stuck>.44)){
  let best=-Infinity,goal=null,away=planar(p,a)
  // Compare reachable escape routes, reserving space for each separate witness.
  for(let j=0;j<15;j++){
   let angle=away+(((j*7+a.seed*3)%15)-7)*.211
   let q=add(point(a),towards(angle,4.47+1.232*((j+a.seed)%3)))
   q.y=w.land.floor(q.x,q.z)
   if(q.y<-.42||!w.space.free(q.x,q.z,.335))continue
   let value=min(11.72,dist(q,p))-dist(a,q)*.31
   if(!w.space.line(p.eye,v(q.x,q.y+1.1,q.z),.049))value+=1.1
   if(w.space.straight(a,q,.279))value+=2.46
   for(let b of w.folk){
    if(b===a||b.hp<=0||b.scared<=t)continue
    let d=dist(q,b.shelter||b)
    value-=max(0,3.32-d)*2.11
   }
   if(value>best){goal=q;best=value}
  }
  a.shelter=goal||add(point(a),towards(away,2.96))
  a.coverTime=t+1.2;a.route=[]
 }
 if(motion(w,a,dt,a.shelter,'Fleeing to safety',.41,a.carry?2.14:3.82)){
   a.task='Taking cover';a.action=a.carry?'haul':'cover';a.look=p.eye
   a.yaw=turn(a.yaw,planar(a,p),dt*4.12)
 }
}
function defend(w,a,dt,other){
 let wraith=a.role=='wraith',wolf=a.role=='wolf',reach=wraith?6.3:1.321
 const visible=clearStrike(w,a,other);a.alarm=w.s.time
 if(dist(a,other)>reach||!visible){
   motion(w,a,dt,other,wolf?'Hunting':wraith?'Drifting closer':'Pursuing',visible?reach-.13:.266,wolf?3.72:3.48)
 }else{
   a.yaw=turn(a.yaw,planar(a,other),dt*7)
   if(w.s.time>(a.nextStrike||0)){
    let aim=v(other.x,other.y+1.07,other.z)
    begin(w,a,wraith?'cast':'strike',wolf?.88:1.236,aim,{id:other.id})
    a.nextStrike=w.s.time+(wraith?3.41:1.923)
   }else{
    // Between blows, sidestep around the opponent and keep striking distance.
    a.task='Circling'
    const t=w.s.time,side=sin(t*.71+a.seed*2.1)>0?1:-1,gap=dist(a,other)
    const back=!wraith&&gap<.98?.9:0,k=dt*(wolf?1.62:1.07)
    const moved=w.space.move(a,(cos(a.yaw)*side-sin(a.yaw)*back)*k,(-sin(a.yaw)*side-cos(a.yaw)*back)*k,.243)
    a.action='walk';a.speed=moved/dt;a.stepLength=strideOf(a,a.speed);a.stride+=moved/a.stepLength;a.walked=true
    a.y=w.land.floor(a.x,a.z)
   }
 }
}
function think(w,a,dt){
 if(a.lifted&&!a.ward?.by){if(w.s.time-a.lifted<1)return;a.lifted=0;a.abed=null;a.lie=null}
 if(a.tumble)return stepTumble(w,a,dt)
 let t=w.s.time,job=a.role,p=w.p,d=dist(a,p)
 a.speed=0;a.walked=false;a.look=null
 if(a.hp<=0||a.fall)return
 if(a.id==='pale'){paleMind(w,a,dt);return}
 if(a.snared>t){a.action='brace';a.task='Roped';a.gait=0;return}
 // Off his feet nearly: he sways and cannot raise a hand.
 if(a.reel>t&&!a.tumble){a.action='clip:stagger';a.task='Reeling';a.gait=0;return}
 if(a.risen>t){a.action='idle';a.task='Rising';return}
 if(a.ward&&wardMind(w,a,dt,motion))return
 if(!a.riter&&!a.visit&&!a.bier&&resting(w,a,dt))return
 const wind=a.gust
 if(wind){
   const f=clamp((t-wind.born)/.533)
   if(f<1){
     const amount=dt*6.77*(1-f)*wind.strength
     w.space.move(a,amount*wind.x,amount*wind.z,.259)
     a.action='brace';a.task=wind.hand?'Stepping aside':'Bracing against the wind'
     return
   }
   a.gust=null
 }
 const injury=a.injury
 if(injury&&t-injury.at<.374&&job!=='wraith'){
   const recoil=max(0,1-(t-injury.at)/.374)*1.37*dt*injury.force
   w.space.move(a,recoil*injury.dx,recoil*injury.dz,.245)
   a.action='idle';a.task='Reeling from the blow'
   return
 }
 if(dodge(w,a,dt))return
 if(!a.undead&&!watchman(a)&&job!=='bandit'&&!a.bound&&a.scared>t&&!p.away&&(d<11||a.shelter||a.fearOf)){
   if(a.actionLocked||a.seat>=0)interrupt(w,a)
   flee(w,a,dt);return
 }
 if(a.shelter)a.shelter=null
 if(a.fearOf&&!(a.scared>t))a.fearOf=null
 if(a.undead&&undeadMind(w,a,dt,{motion,begin,defend}))return
 if(a.reunion&&!a.actionLocked&&reunion(w,a,dt,motion))return
 if(a.actionLocked){
  let f=(t-a.start)/a.duration
  if(a.seat===4&&(a.action==='seating'||a.action==='stand')){
   const u=clamp(f),tuck=u*u*(3-2*u)
   a.x=supper.seat.x;a.z=lerp(supper.approach.z,supper.seat.z,a.action==='stand'?1-tuck:tuck)
  }
  if(!a.done&&f>=(contact[a.action]??.52)){hit(w,a);a.done=true}
  if(f<1)return
  finish(w,a)
 }
 a.action='idle'
 const watch=watchman(a)
 if((watch||job=='wolf'||job=='wraith'||job==='bandit')&&w.s.zone===p.zone){
   // Robbers lie low by day unless someone walks into their camp.
   const reach=watch?21:job==='bandit'?(hour(w.s)>19.5||hour(w.s)<6||a.hp<74?13:6.2):14
   if(hostile(w,a)&&d<reach&&!w.s.safe&&!p.away&&!(job!=='wraith'&&skyborne(w))){
     defend(w,a,dt,p);return
   }
   if(watch&&w.s.law&&w.s.alarm?.end>t){motion(w,a,dt,w.s.alarm,'Responding to a witness',1.6,3.06);return}
   if(watch&&!w.s.law){
    let wolf=w.folk.find(b=>(b.role=='wolf'||b.role==='bandit'||b.undead&&!b.undead.seek)&&b.hp>0&&dist(a,b)<13)
    if(wolf){defend(w,a,dt,wolf);return}
   }
   if(job==='bandit'){
    const foe=w.folk.find(b=>watchman(b)&&b.hp>0&&dist(a,b)<11)
    if(foe){defend(w,a,dt,foe);return}
    if(dist(a,a.home)>1.1)motion(w,a,dt,a.home,'Slipping back to camp',.5,1.9)
    else{a.yaw=turn(a.yaw,a.home.yaw??planar(a,{x:0,z:a.z}),dt);a.task='Watching the road'}
    return
   }
   if(job=='wolf'||job=='wraith'){
    if(dist(a,a.home)>2.12)motion(w,a,dt,a.home,'Returning to the den',.4,1.43)
    else {a.yaw=turn(a.yaw,planar(a,p),dt*2);a.task='Keeping watch'}
    return
   }
 }
 if(a.riter&&riteMind(w,a,dt,motion))return
 if(!w.s.deluge&&(bearerMind(w,a,dt,motion)||staffMind(w,a,dt,motion)))return
 if((a.office||a.cheer>t)&&!w.s.zone&&officeMind(w,a,dt,motion))return
 if(a.marvel&&!w.s.deluge&&marvelMind(w,a,dt,motion))return
 if(a.wedding&&!a.law&&weddingMind(w,a,dt,motion))return
 if((a.law||a.plot)&&lawMind(w,a,dt,motion,begin))return
 if(w.s.deluge&&floodMind(w,a,dt,motion))return
 if(a.class&&!w.s.zone&&classMind(w,a,dt,motion))return
 if(!a.mend&&teacherMind(w,a,dt,motion))return
 if(a.mend&&!w.s.zone&&mendWork(w,a,dt,motion,begin))return
 if(a.chore&&!w.s.zone&&!a.actionLocked&&upkeepWork(w,a,dt,motion,begin))return
 if(a.perch>0&&aloft(w,a,dt,begin))return
 if(a.duty&&!w.s.zone){
  if(a.seat>=0||a.carry||a.dish)interrupt(w,a)
  if(duty(w,a,dt,motion))return
 }
 if(a.inCare&&a.hp>=89)a.inCare=false
 if(a.far&&a.hp<100)a.hp=min(100,a.hp+dt*.35)
 if(!w.s.zone&&a.hp<89&&job!='healer'&&!a.far){
   let healer=w.folk.find(q=>q.role=='healer'&&q.hp>0)
   if(healer&&dist(a,healer)<2){a.inCare=true;a.task='Receiving care';a.yaw=turn(a.yaw,planar(a,healer),dt*3)}
   else if(motion(w,a,dt,v(-3.78,0,-4.32),'Seeking treatment',healer?1.7:3.6,1.06)&&!healer){a.hp=min(92,a.hp+dt*1.8);a.task='Tending the wound himself';a.action='sew';a.start=t-(t%2.6);a.duration=2.6}
   return
 }
 if(job=='healer'){
   a.hp=min(100,a.hp+dt*1.32)
   let hurt=w.folk.filter(b=>b!==a&&b.hp>0&&b.hp<89&&!hostile(w,b)&&dist(a,b)<39).sort((l,r)=>l.hp-r.hp)[0]
   if(hurt){
    const part=hurt.injury?.part
    const height=part?.endsWith('leg')?.42:part==='head'?1.62:1.13
    if(motion(w,a,dt,hurt,'Hurrying to '+hurt.name,.938,2.613))begin(w,a,'mend',2.81,v(hurt.x,hurt.y+height,hurt.z),{id:hurt.id})
    return
   }
 }
 if(a.chat?.until>t&&!a.carry&&!a.dish&&a.seat<0&&!a.work&&['guard','soldier','una','courier','merchant','healer'].includes(job)&&!a.visit){
   const other=w.folk.find(b=>b.id===a.chat.with)
   if(other){a.look=v(other.x,other.y+1.55,other.z);a.yaw=turn(a.yaw,planar(a,other),dt*4);a.action='idle';a.task='Talking to '+other.name;return}
 }
 if(!w.s.zone&&(a.returned||a.id==='emmet')&&returnedMind(w,a,dt,motion))return
 if(a.maim&&!a.actionLocked&&!a.carry&&!a.dish&&a.seat<0&&maimMind(w,a,dt,motion))return
 if(a.needs&&!a.carry&&!a.dish&&a.seat<0&&reclothe(w,a,dt,motion))return
 if(job==='hunter'&&!a.trade&&!a.abed&&!a.carry&&(a.prey||!a.actionLocked)&&hunting(w,a,dt,motion))return
 if(job==='hunter'&&a.wield!=null&&!a.prey){a.wield=null;a.draw=a.raised=a.sneak=0}
 if(job==='butcher'&&!a.mend&&butchering(w,a,dt,motion))return
 if(!a.actionLocked&&a.seat<0&&!a.carry&&!a.dish&&!a.abed&&!a.mend&&!a.work&&faithMind(w,a,dt,motion))return
 if(a.village&&!a.house&&!a.actionLocked&&!a.carry&&pioneerMind(w,a,dt,motion))return
 if(!a.actionLocked&&a.seat<0&&!a.carry&&!a.dish&&!a.abed&&!a.mend&&!hostile(w,a)&&shopping(w,a,dt,motion))return
 if(!a.actionLocked&&a.seat<0&&!a.carry&&!a.dish&&!a.abed&&!a.mend&&!a.work&&fieldwork(w,a,dt,motion))return
 if(hour(w.s)>17.9&&a.seat>=0&&a.seat<4&&seatMeal(w,a,dt))return
 if(routine(w,a,dt))return
 const trade=a.trade||a.id
 if(!w.s.zone&&(a.born!=null||a.id==='tib'||a.town==='school')&&isChild(w.s,a)&&hour(w.s)>6.5){childhood(w,a,dt,motion);return}
 if(crew.includes(trade)&&!a.infant&&!w.s.zone&&working(w)&&build(w,a,dt,motion,begin))return
 if(job==='host'){steward(w,a,dt);return}
 if(job==='courier'){courier(w,a,dt);return}
 // Only Bellwick's own people eat at its table.
 if(job!='cook'&&job!='king'&&job!=='merchant'&&abs(a.home.x)<14&&abs(a.home.z)<17&&seatMeal(w,a,dt))return
 if(a.id==='emmet'){emmetDay(w,a,dt,motion);return}
 if(job=='forester'){forester(w,a,dt);return}
 if(job=='mason'){mason(w,a,dt);return}
 if(job=='cook'){cook(w,a,dt);return}
 if(job=='guard'){
   let posts=[v(.58,0,12.56),v(-1.02,0,-7.44),v(.02,0,-26.96),v(1.51,0,-11.71)]
   if(motion(w,a,dt,posts[a.leg%4],'Patrolling',.43,1.62))a.leg++
   return
 }
 if(job==='soldier'&&!posts[trade]){
   // The pair walk the road between the bridge and the court.
   const beat=[[0,-21.6],[0,-31.5],[0,-44],[0,-57],[0,-63.5],[0,-52],[0,-38],[0,-28.6]],off=a.id==='hale'?-1.02:.86
   const q=beat[a.leg%beat.length],lead=w.folk.find(b=>b.id==='tomas'&&b.hp>0)
   if(a.id==='hale'&&lead&&dist(a,lead)>4.4&&a.leg%beat.length!==lead.leg%beat.length)a.leg=lead.leg
   if(motion(w,a,dt,v(q[0]+off+trailAt(q[1]),0,q[1]),hour(w.s)>19||hour(w.s)<6?'On the night watch':'Patrolling the king’s road',.6,1.55))a.leg++
   return
 }
 const post=posts[trade]
 if(post){
   const q=post[a.leg%post.length],[X,z,yaw,action,task,stay]=q,carry=action==='crate'||!!tasks[action]?.walk&&action!=='gather',x=X+(a.trade?.85:0)
   if(!motion(w,a,dt,v(x,0,z),carry?a.x>100?'Unloading the catch':task:'Walking to '+(q[6]||'work'),.16,carry?1.12:paces[job]||1.36,carry?action:onTheWay[job])){a.postAt=0;return}
   a.postAt||=t;a.yaw=turn(a.yaw,yaw,dt*3.2);a.task=task;a.action=action;a.style=/net/i.test(task)?1:0
   if(t-a.postAt>stay){a.postAt=0;a.leg++}
   return
 }
 if(job==='merchant'){
   if(motion(w,a,dt,a.home,'Setting out his wares',.16,1.4)){a.yaw=turn(a.yaw,1.35,dt*2.4);a.task='Selling to travellers';a.action=(t+3)%17<5?'read':'idle'}
   return
 }
 if(job==='lady'){a.task='Attending the court';a.look=t%13<7?v(p.x,p.y+1.45,p.z):v(0,w.p.y+1.6,-101);a.yaw=turn(a.yaw,-.5,dt);return}
 if(job==='captive'){
   if(!w.s.wren){a.task='Held for an unpaid levy';a.yaw=turn(a.yaw,.6,dt);return}
   const to=t%47<24?v(-4.21,0,-6.42):v(-2.35,0,-3.05)
   if(motion(w,a,dt,to,'Carrying water for Rin',.3,1.5)){a.task='Helping at the infirmary';a.action=t%47<24?'read':'idle'}
   return
 }
 if(job=='king'&&!w.s.zone&&dist(a,a.home)>.06){
  // Home by the bridge, the road and the great door, and up to the throne from the front.
  const way=[[.2,-17],[.2,-31],[trailAt(-45),-45],[trailAt(-58),-58],[0,-70],[0,-80],[0,-90],[.05,-98.7]];if(a.homeAt==null||t-(a.homeSeen||0)>3){a.homeAt=way.findIndex(q=>q[1]<a.z-.4);if(a.homeAt<0||a.z< -84&&abs(a.x)<16)a.homeAt=a.z< -84&&abs(a.x)<16?7:0;if(a.z< -97.5&&a.z>-101.5&&abs(a.x)<1.6)a.homeAt=8}a.homeSeen=t
  const q=way[a.homeAt];if(q){if(motion(w,a,dt,v(q[0],0,q[1]),'Returning to the throne',a.homeAt<7?1.3:.3,1.5))a.homeAt++;return}
  const d=dist(a,a.home),k=min(1,dt*1.1/max(.01,d));a.x+=(a.home.x-a.x)*k;a.z+=(a.home.z-a.z)*k;a.y=w.land.floor(a.x,a.z);a.speed=1.1;a.walked=true;a.stride=(a.stride||0)+dt*1.5;a.action='walk';a.task='Going up to the throne';a.yaw=turn(a.yaw,d>.4?planar(a,a.home):0,dt*6);return
 }
 if(a.homeAt!=null)a.homeAt=null
 if(job=='king'){a.yaw=turn(a.yaw,0,dt*3);a.task='Holding court';a.look=v(p.x,p.y+1.42,p.z);return}
 if(job==='sage'&&a.id==='bell'&&w.dragon&&w.s.chimed){
   const state=w.s.roost?.state,afraid=state==='hostile'
   const farewell=state==='slain'||state==='falling',good=state==='befriended'
   const to=afraid?v(1.29,0,-5.62):good?a.home:v(3.372,0,-10.857)
   const task=afraid?'Seeking shelter':good?'Following Rhyl’s flight':farewell?'Keeping vigil':'Watching over Rhyl'
   if(motion(w,a,dt,to,task,.339,afraid?3.08:1.49)){
     a.gait=0
     a.action=farewell?'read':'idle'
     a.task=task;a.look=w.dragon.face
     a.yaw=turn(a.yaw,planar(a,a.look),dt*2.483)
   }
   return
 }
 if(job=='sage'){
  if(motion(w,a,dt,a.home,'Going to the college',.48)){
    a.yaw=turn(a.yaw,-.78,dt*1.83);a.task='Studying';a.action='read'
  }
  return
 }
 if(job=='una'){
   let home=w.s.lodge>=lodgeSteps&&w.s.crown=='free'
   let target=home?v(-6.676,0,3.82):t%41<20?v(-2.87,0,-.17):v(3.18,0,3.15)
   if(motion(w,a,dt,target,home?'Returning to her lodge':'Gathering herbs',.56)){
     a.task=home?'Safe at home':'Sorting leaves';a.action='read'
   }
   return
 }
 if(motion(w,a,dt,a.home,'Returning home',.43))a.task='Keeping watch'
}
export function fault(w,a,e){
 if(!(w.faults??=new Set()).has(e.message)){w.faults.add(e.message);console.error(a.id,a.action,e)}
 report('fault',e,{who:a.id,role:a.role,doing:a.action,task:a.task,hisHp:Math.round(a.hp),garb:a.garb||null,undead:a.undead?.kind||null})
 Object.assign(a,{action:'idle',actionLocked:false,route:[],day:null,job:null,indoors:null,speed:0,walked:false})
}
export function stepCitizens(w,dt){
 stepSleep(w)
 if(w.number%20===0)stepGossip(w)
 for(let a of w.folk){
   if(a.hp<=0)continue
   a.hunger=min(100,a.hunger+dt*(a.carry?1.34:.788))
   // In the real game a fault in one person's mind never stops the world.
   if(w.forgiving)try{think(w,a,dt)}catch(e){fault(w,a,e)}else think(w,a,dt)
   if((w.number+a.seed*2)%24===0){const o=w.town.rooms.find(o=>abs(a.x-o.mid.x)<o.hx-.1&&abs(a.z-o.mid.z)<o.hz-.1);a.within=o?o.id:null}
   const spin=a.yawWas==null?0:angleDiff(a.yawWas,a.yaw)/dt,was=a.speedWas||0;a.yawWas=a.yaw;a.speedWas=a.walked?a.speed:0
   a.turning=approach(a.turning||0,clamp(spin,-6,6),9,dt);a.surge=approach(a.surge||0,clamp((a.speedWas-was)/dt*.18,-1,1),7,dt)
   if(!a.walked){a.pace=max(0,(a.pace||0)-9*dt)
    // Turning on the spot takes small steps.
    const k=abs(a.turning);if(k>.5&&!a.actionLocked&&!(a.seat>=0)&&!a.abed&&!a.back&&!tasks[a.action]){a.stepLength=approach(a.stepLength||.4,.4,12,dt);a.stride+=k*dt*.34;a.gait=approach(a.gait,clamp(k*.2,0,.5),12,dt)}else a.gait=approach(a.gait,0,8,dt)
   }else a.gait=approach(a.gait,clamp(a.speed/.684),8,dt)
   if(!w.silent&&w.number%2===0&&tasks[a.action]&&dist(w.p,a)<24)beats(w,a)
   // A friendly face lifts a hand when you come by.
   if((w.number+a.seed)%30===0&&!w.p.away&&dist(w.p,a)<6.5&&dist(w.p,a)>2&&!(a.waved>w.s.time)&&(a.trust||0)>=0&&!a.undead&&!a.garb&&!a.duty&&!w.s.law&&!(a.scared>w.s.time)&&!a.actionLocked&&!a.abed&&['idle','walk'].includes(a.action)&&!hostile(w,a)&&a.role!=='wraith'&&a.role!=='captive'&&abs(angleDiff(planar(a,w.p),a.yaw))<.95){a.waved=w.s.time+140;a.wave=w.s.time;a.look=w.p.eye}
   a.talking=approach(a.talking||0,a.chat?.until>w.s.time?1:0,4,dt)
   a.run=approach(a.run||0,clamp((a.speed-1.57)/2.05),10,dt)
   if(!a.walked){a.y=w.land.floor(a.x,a.z)+(a.perch||0);if(!a.actionLocked&&dist(w.p,a)<3.7)a.look=w.p.eye}
 }
}
