import {SMALL} from './crowd'
import {tumble} from './impact'
import {pickUp,wearing} from './wardrobe'
import {wakeSky,stepSky,dragonNear,handleDragonHit,hitDragonBolt,mendDragon} from './skywatch'
import {startDay,stepDay} from './days'
import {spawn,furnish,equipRoom,keep,stepThings,strike,outrage,blast} from './things'
import {HIGH} from './places'
import {stepWater,splash} from './water'
import {stepFauna,hurtBeast,lastPose} from './fauna'
import {stuff,wallAt,strikeWall,mend,ruinOf,torch,stepBlazes,ownerOf,convert,foreseeWalls} from './destroy'
import {moves,startSwing,land,lunge} from './duel'
import {shatter,lose,brokenParts,prepareParts} from './things'
import {gameHours} from './decay'
import {stepHollow} from './hollow'
import {cycle} from './moves'
import {present,isChild,sizeOf,stepKin,isBaby} from './kin'
import {stepMortal,settle} from './mortal'
import {stepFaith} from './faith'
import {stepLives,stepWedding} from './lives'
import {stepGrowth} from './growth'
import {stepLasso,tie,ropeDrag} from './lasso'
import {kindOfLog} from './works'
import {stackOf,MOST,stackDrag,takeMore,canStack,useSledge,sledgeSpots,stepSledge,pullDrag,letGo} from './haul'
import {stepRegrow,uproot,axePower} from './regrow'
import {turnPiece,keepOut,stepWorks,standOn,headroom,aimWork,useWork,chopWork,build} from './works'
import {stepLaw,stepScenes,stepRope} from './law'
import {stepMend} from './mending'
import {stepUpkeep} from './upkeep'
import {stepFrail} from './frail'
import {stepLoft,loftPress,loftOf,setDown as setDownLog} from './loft'
import {stepAltars,altarSpots,offer,altarOf,sacrifice,beaconFlow} from './altar'
import {stepMoney,stepBags,dropCoins} from './money'
import {stepEstates} from './estates'
import {armour,bite,armsTier,swordAway,enchanted} from './shops'
import {stepWorthy} from './worthy'
import {stepOffices} from './offices'
import {stepWard} from './ward'
import {stepRite} from './rite'
import {stepClasses} from './classes'
import {thunderHit} from './brand'
import {lop,work,limbPlace} from './woodcraft'
import {stepCheats} from './cheats'
import {climb} from './upstairs'
import {stepCountry} from './country'
import {stepAtlas} from './atlas'
import {stepWind} from './wind'
import {stepPopulation} from './population'
import {stepLeaves} from './leaffall'
import {stepShoving,shoveDrag} from './shoving'
import {stepSitting,standUp,seatNear} from './sitting'
import {washing} from './washline'
import {hangDoors,stepDoors,doorAimed,useDoor} from './doors'
import {stepFlames,burst,ignite,kindle} from './flames'
import {lookAtThings,grab,release,stepHold,burden,putDown} from './grasp'
import {upTo} from './carry'
import {gather,stepStoop} from './craft'
import {stepMotion,sheathe,startClimb,climbAt,stepDefence,startDodge,defend,shake,DODGE} from './combat'
import {castStorm} from './storm'
import {burstAt,stepBlasts,cloud} from './blast'
import {castRaise,stepRaise,fellAgain} from './raise'
import {layEmmet,sites} from './reckoning'
import {isAbove,stepAbove,aimFor,ownWay,ABOVE} from './above'
import {stepCast,heldSpell,castCurse,trailBall,burstBall} from './magic'
import {fly,callBroom,leaveBroom,rollBroom,stepStraws,aloft} from './broom'
import {reachOf,startToss,stepShovel} from './shovel'
import {stepDirt,spadeful,tread,drag,settleOn,blowEarth} from './dirt'
import {stepBow,stepArrows} from './bow'
import {BOW,SPADE,LASSO,STORM,GRASP,BLAST,CURSE,RAISE,MATTER,PICK,HOE,isTool,armory,costOf,strength,learned} from './equipment'
import {stepSchool,schoolBolt,castFrost,chill,placeShards,throughWard,kneel} from './lessons'
import {castGale,advanceGale} from './arcana'
import {horseStride} from './mount'
import {heartOf,washStains,strikePoint,markImpact,beginFall,stepFall,bleed,spatter} from './impact'
import {v,UP,add,sub,point,scale,towards,at,mix,abs,min,max,PI,TAU,round,dist,hypot,sin,cos,clamp,atan2,planar,approach,lerp,turn,angleDiff,smooth} from './core'
import {Terrain} from './terrain'
import {Wilds} from './wilds'
import {Buildings} from './buildings'
import {Timber,nearXZ,closestPart} from './timber'
import {Space} from './space'
import {news,watchman} from './routine'
import {citizens,stepCitizens,hostile,interrupt,remember,hasTrade,tradeName,posts} from './citizens'
import {SEA,shore,pass,village,firePit,lodgeSteps,gladePath,trodden,trail as roadAt} from './layout'
export const slot='vesperfall:timber-oath:3'
import {species} from './critters'
import {fowl} from './birds'
import {specOf} from './things'
import {Quaternion} from './core'
import {waterNow,stepFlood} from './flood'
import {tapMatter,stepMatter} from './matter'
import {commit,cancel,useSite,siteSpots} from './blueprint'
import {strikeWorks,hurtAltar,hurtSledge,stepBreaking} from './breaking'
import {takeLimb,stepMaim} from './maim'
import {stepGore} from './gore'
import {pack as packOf} from './shops'
import {choose} from './choices'
import {pick,isRock,stoneSpots,stepStonework} from './quarry'
import {stroke} from './hoe'
import {stepShocks} from './shock'
import {stepSuns} from './sunfall'
import {stepPonds} from './ponds'
import {stepAquatic,takeFish,withinReach} from './aquatic'
import {dive,surfaceAgain} from './dive'
import {stepSunken,chests,openChest} from './sunken'
import {waveAt,stepWaves} from './waves'
import {stepErupt} from './erupt'
import {acts} from './fight'
import {stepAct,stepBlade} from './blade'
import {stepPoise,throwOff} from './poise'
import {releaseWisp,startPalm,stepWisp,WISP} from './wisp'
import {ASCEND,takeOff,blink,skyHit,stepSky as stepAscend,release as releaseSky,setDown,carry as carryHigh} from './ascend'
import {callBack,stepHurl,takeUp,withinHand,keepThrown} from './hurl'
import {feel,bladeWay,facing} from './steer'
import {embers} from './strikefx'
import {stepGait} from './going'
import {covered} from './gait'
export {armory}
const houseOf=(w,b)=>ownerOf(w,b)
export function fresh(){
 return {version:3,time:0,zone:0,actors:citizens(),history:[],lodge:0,placement:null,food:2,stock:2,fuel:8,dirt:{},cuts:{},stumps:{},timber:[[],[],[]],
  night:false,crown:null,magic:false,law:0,alarm:null,travelled:false,
  player:{id:'player',zone:0,x:pass[0],z:pass[1],yaw:PI,pitch:.036,mount:true,hp:100,mana:100,edge:48,axe:64,tool:0,logs:0,stamina:100,flash:0,walk:0}}
}
export class World{
 constructor(save,hook={}){
  this.hook=hook;this.s=save?.version==3?save:fresh()
  // Older version-three saves predate the inn staff. Keep all earlier actor
  // records (including deaths, memories, work and injuries) intact.
  if(save?.version===3)for(const a of citizens())if(!this.s.actors.some(q=>q.id===a.id))this.s.actors.push(a)
  // Before 4.4 the court stood outside, where the castle's front now is.
  if(save?.version===3)for(const a of citizens())if(['mael','isolde','wren'].includes(a.id)){const b=this.s.actors.find(q=>q.id===a.id);if(b&&b.hp>0&&b.z>-72&&b.z<-55&&abs(b.x)<9)for(const k of ['x','y','z','yaw','home'])if(a[k]!==undefined)b[k]=a[k]}
  this.p=this.s.player;if(this.p.tool===5)this.p.tool=this.s.magic?14:0;this.p.eye=v()
  // Before 6.4 Frosthold stood 67 metres nearer to the castle. Whoever and
  // whatever was there moves with it.
  if(save?.version===3&&!this.s.high){const near=q=>q&&q.x<-46&&q.x>-100&&q.z<-84&&q.z>-134,go=q=>{if(near(q)){q.x+=HIGH.x+66;q.z+=HIGH.z+102;if(q.y>30)q.y+=9}};for(const a of [...this.s.actors,this.p])if(!a.zone){go(a);if(a.home!==a)go(a.home)}for(const b of this.s.things?.[0]?.moved||[])if(b[3]<-46&&b[3]>-100&&b[5]<-84&&b[5]>-134&&b[4]>30){b[3]+=HIGH.x+66;b[4]+=9;b[5]+=HIGH.z+102}}
  this.s.high=2
  // 7.4 let a cape slip out of the bag onto the ground. Give it back once.
  if(save&&!this.s.capeBack&&this.s.coat){const c=wearing(this.s);c.cape=1;c.dye.cape=this.s.coat.dye;this.s.coat=null}this.s.capeBack=1
  this.fxList=[];this.events=[];this.bolts=[];this.number=0
  this.s.safe=false;this.focus=null;this.load()
 }
 load(){
  let s=this.s
  this.land=new Terrain(s);if(!s.zone)this.land.places=Object.values(posts).flat().filter(q=>typeof q[0]==='number'&&typeof q[1]==='number').map(q=>[q[0],q[1]]).concat((s.actors||[]).filter(a=>a.home&&!a.zone).map(a=>[a.home.x,a.home.z]));this.wilds=new Wilds(this.land);this.wilds.world=this;this.town=new Buildings(this.land);if(!s.zone){this.land.yards=this.town.rooms.map(o=>({x:o.mid.x,z:o.mid.z,hx:o.hx,hz:o.hz,fx:o.front.x,fz:o.front.z,d:Math.abs(o.front.x)>.5?o.hx:o.hz}));this.land.stones=new Map();this.wilds.collect()}
  this.wilds.grow(this.p.x,this.p.z);this.space=new Space(this);this.timber=new Timber(this,s.timber[s.zone])
  this.hold=this.aim=this.glow=null;this.fires=new Map();this.puffs=[];furnish(this);hangDoors(this);washing(this)
  this.town.w=this
  this.spawnThing=(k,p,q)=>spawn(this,k,p,q);this.breakThing=(b,d)=>shatter(this,b,d);this.buryThing=b=>lose(this,b);this.igniteAt=(x,z,o)=>ignite(this,x,z,o);this.kindleThing=(b,o)=>kindle(this,b,o)
  const houseOf=b=>ownerOf(this,b)
  this.specFor=k=>specOf(k);this.warmThing=k=>prepareParts(k);this.jar=k=>shake(this,k)
  // Lime, soot and splinters: the cloud a falling wall leaves behind.
  this.dusts=(p,r,n,t)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,s=.6+2.2*Math.random();cloud(this,{p:v(p.x+(Math.random()-.5)*r,p.y+(Math.random()-.5)*r*.7,p.z+(Math.random()-.5)*r),v:v(sin(a)*s*r*.7,.2+Math.random(),cos(a)*s*r*.7),born:t+.05*Math.random(),life:1.6+2.6*Math.random(),r0:.3*r,r1:(1+.8*Math.random())*r,heat:0,cool:1,rise:.18,drag:2.2,kind:4,alpha:.5,hold:.2})}}
  this.unhinge=d=>{const b=spawn(this,'plank:0.92,0.07,2.1,'+0x6b4a30,v(d.c.x,d.c.y,d.c.z),new Quaternion().setFromAxisAngle(v(d.room.front.z,0,-d.room.front.x).normalize(),PI/2));b.sleep=false;b.moved=true;b.broke=this.s.time;b.vx=d.room.front.x*1.4;b.vz=d.room.front.z*1.4}
  this.ram=(wall,b,speed)=>{const o=houseOf(wall);if(o&&strikeWall(this,o,b.c.clone(),Math.sqrt(.5*Math.min(b.spec.mass,60)*speed*speed)*.62,b.owner,v(b.vx,0,b.vz)))shake(this,.25)}
  this.gustWall=(p,dir,d)=>{if(d>6.5)return;for(const b of this.space.around(p.x,p.z,.3)){const o=houseOf(b);if(o){strikeWall(this,o,p,66-d*5,'player',dir);return}}}
  // Where nothing grows: streets, squares and yards.
  this.barren=(x,z)=>trodden(x,z)||z>-70&&z<40&&abs(x-roadAt(z))<1.9
  this.scorchWall=(x,z,owner)=>{for(const b of this.space.around(x,z,.8)){const o=houseOf(b);if(o&&this.space.contact(x,z,b.y0+.1,2,.8,b)){torch(this,o,v(x,this.land.floor(x,z)+.6,z),owner);return}}}
  this.wrecked=(p,what)=>{outrage(this,p,what);if(this.outraged===this.s.time){this.s.law++;this.s.alarm={x:p.x,z:p.z,end:this.s.time+30}}}
  this.refurnish=id=>{const all=this.s.things?.[this.s.zone];if(all)all.gone=all.gone.filter(k=>!k.startsWith(id+'.'));const room=this.town.rooms.find(o=>o.id===id);if(room)equipRoom(this,room);this.doorRooms=null}
  for(const o of this.town.objects)if(o.key&&ruinOf(this,o.id)){convert(this,o);mend(this,o)}
  this.beasts=[];this.dens=new Map();this.fauned=false
  this.dropCarcass=(b,up=0)=>{const last=lastPose(this,b);const q=new Quaternion().setFromAxisAngle(UP,b.yaw),k=b.kind;if(k==='trout'||k==='frog')return null;const m=specOf('carcass:'+k).mid,o=spawn(this,'carcass:'+k,v(b.x,b.y+m[1]+up,b.z),q,1,{died:gameHours(this.s),moved:true,cuts:0});o.sleep=false;o.pose=last;return o}
  this.town.refit=()=>equipRoom(this,this.town.rooms.find(o=>o.id==='lodge'))
  this.hasTrade=hasTrade;this.tradeName=tradeName;this.news=text=>news(this,text,0,this.folk?.filter(b=>b.hp>0).slice(0,2)||[])
  if(!s.zone)layEmmet(this);this.folk=s.actors.filter(a=>present(s,a));this.growUp();settle(this);sites(this);if(!this.p.away)placeShards(this)
  for(let a of this.folk){a.y=this.land.floor(a.x,a.z);a.route=[];a.wait=0}
  this.p.zone=s.zone;this.warp(this.p.x,this.p.z,this.p.yaw,this.p.pitch)
  this.fxList=[];this.bolts=[];this.arrows=[]
  this.vale=null
  wakeSky(this);startDay(this)
  if(s.zone!==0){
   // A lightweight second simulation keeps running while the camera is in another region.
   // Actors, damage records and inventory are shared. The absent player has no collision body.
   const valley={...s,zone:0,player:{...fresh().player,x:0,z:33,away:true}}
   for(const key of ['stock','fuel','food','lodge','placement','hoist','law','alarm','crown','keyGiven','innMeal','clock','day','night','weather','news','newsCount','wren','hollow','graves','fields','emmetLaid','debt','hunt','hunts','burials','births','kin','wed','mortalAt','cases','caseNo','lawAt','crimeAt','faith','villages','comers','growAt','pairs','wish','later','wedding','wedDay','annals','heirs','lastAged','built','farms','lots','estates']){
    Object.defineProperty(valley,key,{get:()=>s[key],set:value=>s[key]=value,enumerable:true})
   }
   this.vale=new World(valley)
   valley.safe=true
   this.vale.silent=true
  }
 }
 // Children are as big as their age. Mothers carry the smallest.
 growUp(){
  const s=this.s,arms=new Set();for(const a of s.actors)if(a.born!=null&&a.hp>0&&isBaby(s,a))arms.add(a.bedOf)
  for(const a of s.actors){if(isChild(s,a))a.size=sizeOf(s,a);else if(a.size)a.size=null;if(SMALL['kid'+a.id])a.role=isChild(s,a)?'kid'+a.id:SMALL['kid'+a.id];const has=arms.has(a.id);if(!!a.infant!==has)a.infant=has}
 }
 warp(x,z,yaw=PI,pitch=.058){
  let p=this.p
  if(p.broom){p.view=p.broom.view||0;p.broom=null}this.cast=null;this.pressed=false;this.trail=this.foam=this.lines=this.straws=null
  Object.assign(p,{x,z,yaw,pitch,y:this.land.floor(x,z),vy:0,vx:0,vz:0,air:false,swing:null,bow:null,raised:0,guard:false,guardWeight:0,dodge:null,slide:null,climb:null,drawing:null,wantHit:false,calm:null,shake:null,landed:null,turning:0,surge:0,rush:0,pace:0,motion:0,horseYaw:yaw,horseBack:false,bank:0})
  p.eye.set(x,p.y+(p.mount?2.37:1.613),z);p.slope=this.slope();this.updateLook()
  if(this.loose)stepCountry(this)
  this.wilds.grow(x,z);this.space.rebuild()
 }
 syncTimber(){
  this.s.timber[this.s.zone]=this.timber.export();keep(this)
  if(this.vale)this.s.timber[0]=this.vale.timber.export()
 }
 snapshot(){this.syncTimber();this.s.thrown=keepThrown(this);if(this.flood&&!this.s.zone)this.s.flood=this.flood.save();this.land.dirt.saveAll();const down=this.s.actors.filter(a=>a.tumble).map(a=>[a,a.tumble]);for(const [a] of down)delete a.tumble;const out=JSON.stringify(this.s);for(const [a,q] of down)a.tumble=q;return out}
 changeZone(zone){
  if(this.timber.held)this.timber.release(false)
  release(this);this.syncTimber();this.p.mount=false;if(!this.s.zone)this.p.fromAbove=this.p.view===ABOVE;this.p.view=zone===0&&this.p.fromAbove?ABOVE:0;this.p.stroll=false;this.s.zone=zone
  this.p.x=0;this.p.z=zone==0?-7:1;this.p.yaw=PI;this.p.pitch=.02;this.load()
  this.record(['Back in the Amber Vale.','The bells are silent here.','High above the valley.'][zone]);this.hook.zone?.()
 }
 slope(){
  let p=this.p
  if(this.s.zone||p.z> -28||p.z< -71||Math.abs(p.x)>8)return 0
  let x=sin(p.yaw)*3.43,z=cos(p.yaw)*3.43
  let h=this.land.floor(p.x+x,p.z+z)-this.land.floor(p.x-x,p.z-z)
  return -atan2(h,6.86)*.82
 }
 updateLook(){
  let p=this.p
  this.pitch=clamp(p.pitch+(p.slope||0),-1.26,1.29);this.forward=v(sin(p.yaw)*cos(this.pitch),-sin(this.pitch),cos(p.yaw)*cos(this.pitch))
 }
 event(type,id){
   this.events.push({t:this.s.time,type,id})
   if(this.events.length>180)this.events.shift()
 }
 say(message,seconds=2.36){this.message=message;this.until=this.s.time+seconds;this.hook.note?.(message)}
 record(message){
  this.say(message)
  this.s.history.unshift(message);this.s.history.length=min(36,this.s.history.length)
  this.hook.changed?.()
 }
 fx(type,p,n=0){
   if(this.silent)return
   this.hook.audio?.(type,p)
   if(!n)return
   let kind=({chop:'chip',tap:'hit',zap:'ice',ice:'ice',land:'chip',blood:'blood',heal:'ice',ember:'hit',dig:'dirt',bloom:'seed',parry:'hit',block:'hit'})[type]||'chip'
   if(kind==='hit')return embers(this,p,n)
   for(let i=0;i<n&&this.fxList.length<64;i++){
     let a=Math.random()*TAU,u=Math.random()*2.25
     this.fxList.push({kind,p:point(p),v:v(sin(a)*u,.55+Math.random()*2.9,cos(a)*u),age:0,life:.325+Math.random()*.49,s:.017+.037*Math.random()})
   }
 }
 // Leaves or needles shaken from a tree.
 leaves(p,kind=0,n=8){if(this.silent)return;for(let i=0;i<n&&this.fxList.length<72;i++){const a=Math.random()*TAU,u=.3+Math.random()*1.6;this.fxList.push({kind:'leaf'+(kind>4?3:kind),p:point(p),v:v(sin(a)*u,.4+Math.random()*2,cos(a)*u),age:0,life:.8+Math.random()*1.1,s:.03+.03*Math.random(),light:1})}}
 hitPlayer(power,from=null){
   const p=this.p
   if(this.s.safe||this.s.cheats?.safe||!from?.bolt&&aloft(this))return
   power=defend(this,power,from);if(power>0)power=Math.max(1,Math.round(power*armour(this.s)))
   if(power<=0||p.untouched>this.s.time)return
   shake(this,clamp(power/26,.12,.8))
   p.hp-=power;p.flash=this.s.time+.475;this.fx('ouch',p.eye);this.hook.vibrate?.(45)
   if(p.hp<=0){
    if(this.timber.held)this.timber.release(false)
    p.hp=85;p.mount=false;p.logs=0;this.s.law=0;this.s.alarm=null;const lost=Math.floor((this.s.purse||0)/4);this.s.purse=(this.s.purse||0)-lost
    if(this.s.zone)this.changeZone(0)
    this.warp(-3.49,-4.1,1.16);this.record('Rin brought you back. You lost your timber'+(lost?' and '+lost+' coins':'')+'.')
   }
 }
 damage(a,power,why,fromPlayer,location=null,velocity=null,from=null){
   if(a===this.p){this.hitPlayer(power,from);return}
   if(a.hp<=0)return
   // Nobody in this world can hurt a child. They take fright and run.
   if(isChild(this.s,a)){a.scared=this.s.time+7;return}
   if(a.id==='pale'){power=throughWard(this,a,power,why);if(power==null)return;if(a.hp-power<=0)return kneel(this,a)}
   // Whoever is only a body on borrowed strength has no one to answer for.
   let s=this.s,enemy=hostile(this,a)||!!a.undead
   if(fromPlayer&&s.cheats?.might)power*=5
   a.hp=max(0,a.hp-power);a.flash=s.time+.205;a.markAt=s.time
   const wound=location?point(location):v(a.x,a.y+1.079,a.z)
   const dir=velocity?v(velocity.x,0,velocity.z):v(a.x-this.p.x,0,a.z-this.p.z)
   if(dir.lengthSq()<.001)dir.set(0,0,1)
   dir.normalize()
   markImpact(this,a,wound,power,why,dir)
   // Something sharp that does not kill may still take something.
   const lost=a.hp>0&&(why==='blade'||why==='soldier'||why==='guard'||why==='bandit')?takeLimb(this,a,a.injury.part,power,wound,dir):null
   if(a.hp<=0){beginFall(this,a,dir,power,why);if(a.undead)fellAgain(this,a);else{a.diedAt=gameHours(this.s);a.killer=fromPlayer?'player':null;a.returned=null;dropCoins(this,a);if(a.role==='bandit'&&fromPlayer&&this.s.econ)this.s.econ.outlaws=(this.s.econ.outlaws||0)+1}}
   if(a.hp<=0&&a.role==='wolf'&&!a.laid){a.laid=true;this.dropCarcass?.({...a,kind:'wolf'})}
   // Ascendant brings its own light and its own sound.
   if(why!=='ki')this.fx(a.role==='wraith'?'heal':why==='fire'?'ember':why==='curse'?'cursehit':why==='storm'?'zap':why==='frost'?'ice':'blood',wound,why==='fire'||a.role==='wraith'?16:why==='storm'||why==='frost'?9:0)
   if(why!=='ki'&&why!=='storm'&&why!=='frost'&&why!=='curse'&&!(a.undead?.rot>.85))bleed(this,a,dir,wound)
   if(a.actionLocked||a.carry||a.dish||a.seat>=0)interrupt(this,a)
   if(a.hp>0&&lost&&lost!=='fingers')tumble(this,a,dir,26,.2);else if(a.hp>0&&power>=46&&['blade','timber','blow'].includes(why))tumble(this,a,dir,power*.8,.3)
   if(why=='timber')remember(a,'A rolling trunk struck me.')
   if(fromPlayer&&!enemy){
    remember(a,'You hurt me.');a.scared=s.time+8.5;a.trust=max(-5,a.trust-2)
    let seen=false,saw=[a]
    for(let b of this.folk){
     if(b.hp<=0||b===a||b.abed||hostile(this,b)||dist(b,a)>16)continue
     if(!this.space.line(v(b.x,b.y+1.59,b.z),wound,.033,null,true))continue
     remember(b,'I saw you injure '+a.name+'.');b.trust=max(-5,b.trust-1)
     seen=true;saw.push(b)
     if(b.role!=='healer')b.scared=s.time+5
    }
    if(seen)news(this,a.hp<=0?'killed '+a.name:'attacked '+a.name,a.hp<=0?-3:-1,saw)
    if(seen||watchman(a)){s.law++;s.alarm={x:a.x,z:a.z,end:s.time+38}}
    this.record(a.name+' was injured.'+(seen?' Witnesses called the guard.':''))
   }
   if(a.hp<=0){
    this.record(a.name+' has fallen.');this.event('fallen',a.id)
    if(fromPlayer&&enemy&&(a.role==='wolf'||a.role==='bandit')){
     const gang=a.role==='bandit'&&!s.actors.some(b=>b.role==='bandit'&&b.hp>0)
     if(a.role==='wolf')news(this,'killed the wolf of Alder Rise',1,['edric','tomas'])
     if(gang)news(this,'broke the robbers on Amber Pass',2,['corvin','edric'])
    }
    if(s.placement&&a.role=='mason')s.placement=null
   }else if(enemy&&fromPlayer)this.say(a.name+' · '+a.hp+' health',1.22)
 }
 castAt(a,target){
   let eye=v(a.x,a.y+1.18,a.z)
   this.bolts.push({p:eye,vel:sub(v(target.x,target.y+1,target.z),eye).normalize().multiplyScalar(9),age:0,owner:a.id});this.fx('spell',eye)
 }
 projectiles(dt){
  for(let b of this.bolts){
   let old=b.p.clone()
   if(b.heavy){b.vel.y-=8.5*dt;trailBall(this,b,dt);if(this.number%6===0)foreseeWalls(this,b.p,b.vel,8.5)}
   b.p.addScaledVector(b.vel,dt);b.age+=dt
   if(b.sun&&b.age>2.95){b.age=4;burstBall(this,b);continue}
   if(b.age>3)continue
   let hit=false
   if(b.owner==='player'&&schoolBolt(this,b)){b.age=4;continue}
   const k=strength(this.s,b.frost?'frost':'fire')
   if(b.owner=='player'){
     if(this.dragon&&!b.frost&&hitDragonBolt(this,b))hit=true
     if(!hit)for(const o of this.beasts||[]){const q=species[o.kind]||fowl[o.kind];if(q&&dist(o,b.p)<(q.rx||q.s*.3)+.28&&b.p.y>o.y-.1&&b.p.y<o.y+(q.h||q.s)+.4){if(b.frost)o.slow=this.s.time+7;hurtBeast(this,o,Math.round((b.frost?16:42)*k),b.frost?'frost':'fire',sub(b.p,old).normalize(),'player',b.p);hit=true;break}}
     if(!hit)for(let a of this.folk){
      if(a.hp>0&&(a.fall?!a.fall.under&&a.fall.points.some(q=>hypot(q[0]-b.p.x,q[1]-b.p.y,q[2]-b.p.z)<.36):dist(a,b.p)<.493&&b.p.y>=a.y&&b.p.y<a.y+1.96)){
        if(b.heavy){hit=true;break}
        if(b.frost){a.chill=this.s.time+6;if(hostile(this,a))a.nextStrike=max(a.nextStrike||0,this.s.time+1.2)}this.damage(a,Math.round((b.frost?14:45)*k),b.frost?'frost':'fire',true,b.p,b.vel);hit=true;break
      }
     }
   }else if(dist(b.p,this.p)<.585&&abs(b.p.y-this.p.eye.y+.436)<1.19){hit=true;this.hitPlayer(15,{bolt:1,id:b.owner,x:b.p.x-b.vel.x*.2,z:b.p.z-b.vel.z*.2})}
   if(!hit&&this.loose)for(const o of this.loose.near(b.p.x,b.p.z,.15))if(o.c.distanceTo(b.p)<o.rad*.8+.14&&this.loose.ray(old,sub(b.p,old).normalize(),.6)?.b===o){hit=true;if(!b.frost)kindle(this,o,b.owner);break}
   if(!hit)for(let o of this.space.around(b.p.x,b.p.z,.2)){
     if(o.body)continue
     if(!this.space.contact(b.p.x,b.p.z,b.p.y-.15,.28,.19,o))continue
     if(o.rad&&!o.felled&&!o.stone&&b.owner=='player'&&!b.frost)this.timber.chop(o,this.p,2)
     if(o.id==='works')strikeWorks(this,b.p,b.frost?8:22,{fire:b.frost?0:.55,dir:b.vel.clone().normalize()})
     if(!o.rad&&!b.frost){const q=houseOf(this,o);if(q)torch(this,q,b.p.clone(),b.owner)}
     hit=true;break
   }
   if(hit||b.p.y<this.land.floor(b.p.x,b.p.z)){
     if(b.heavy){b.age=4;burstBall(this,b);continue}
     if(b.brine){this.fx('splash',b.p,0);b.age=4;continue}
     if(b.frost){chill(this,b.p);burstAt(this,b.p,.55,1);b.age=4;continue}
     this.fx('ember',b.p,17);burstAt(this,b.p,b.owner==='player'?.34:.24,b.owner==='player'?0:1);b.age=4
     if(b.owner==='player'){burst(this,b.p,1.5*k**1.4,'player');for(const o of this.loose?.near(b.p.x,b.p.z,1)||[])if(o.c.distanceTo(b.p)<o.rad+.9)blast(this,o,sub(o.c,b.p).normalize(),.34,.5)}
   }
  }
  this.bolts=this.bolts.filter(b=>b.age<3)
 }
 target(tool=this.p.tool){
   let p=this.p,eye=p.eye,forward=this.forward,best=30,candidate=null
   let direction=towards(p.yaw)
   let range=tool===GRASP?13:tool>=2&&!isTool(tool)&&tool!==BOW&&tool!==LASSO?18:p.mount?3.22:2.74
   let consider=(obj,type,pos,radius,limit,yAllowance=0)=>{
     let d=sub(pos,eye),len=dist(pos,p),f=direction.dot(d)
     if(len>limit+radius||f<.012)return
     let h=abs(d.x*direction.z-d.z*direction.x)
     let vertical=max(0,abs(d.y+Math.tan(this.pitch)*f)-yAllowance)
     if(h>radius+.12*f||vertical>radius+.12*f+.393)return
     let score=h*2.7+vertical*.95+len*.48
     if(type=='log')score-=.06;if(type==='limb')score-=.5
     if(score>=best)return
     if(!this.space.line(eye,pos,.012,obj,true)&&type!=='site')return
     best=score;candidate={obj,type,pos,len}
   }
   const dragon=dragonNear(this)
   if(dragon){
     const limit=dragon.hp<=0?3.32:range
     consider(dragon,'dragon',dragon.chest,.824,limit,.415)
     consider(dragon,'dragon',dragon.face,.562,limit,.287)
   }
   if(tool!==GRASP)for(const b of this.beasts||[]){const q=species[b.kind]||fowl[b.kind];if(q)consider(b,'beast',v(b.x,b.y+(q.h?q.h*.72:q.s*.5),b.z),max(.16,(q.rx||q.s*.3)+.12),tool>=2&&tool!==SPADE&&tool!==BOW&&tool!==LASSO?range:min(range,2.4),.25)}
   const own=withinHand(this);if(own&&!this.hold)consider(own,'blade',own.p,.4,2.5,.8)
   const coat=this.s.coat;if(coat&&coat.zone===this.s.zone)consider(coat,'coat',v(coat.x,this.land.floor(coat.x,coat.z)+.15,coat.z),.55,2.9,.2)
  for(let o of this.folk)if(o.hp>0&&!o.fall)consider(o,'npc',v(o.x,o.y+1.054,o.z),.441,range,.746)
   // A spell also reaches somebody who lies tied up farther off. Near by, the ray to the body decides.
   else if(o.hp>0&&range===18&&!o.fall.under&&dist(o,p)>2.75)consider(o,'npc',heartOf(o),.42,range,.2)
   for(let o of this.space.around(p.x,p.z,range+1))if(o.rad&&!o.stone&&!o.felled&&dist(o,p)<range+1)consider(o,'tree',v(o.x,o.y+1.07,o.z),o.rad,range,1.134)
   for(const [q,c] of chests(this))consider(q,'chest',c,.5,2.9,.5)
   if(this.haunts)for(const h of this.haunts.values())for(const s of h)for(const b of s.l)if(withinReach(this,b))consider(b,'fish',v(b.x,b.y,b.z),.26,2.5,.35)
   for(const [q,c,rad] of stoneSpots(this))consider(q,'stonework',c,rad,3,tool===PICK?.2:.9)
   for(const [q,c,rad] of altarSpots(this))consider(q,'altar',c,rad,3.1,.6)
   for(const [q,c,rad] of siteSpots(this))consider(q,'plan',c,rad,3.1,.4)
   for(const [q,c,rad] of sledgeSpots(this))consider(q,'sledge',c,rad,2.9,.5)
   if(!this.timber.held&&!p.mount&&tool<2||tool===SPADE)for(const o of this.space.around(p.x,p.z,3))if(o.felled&&o.rad&&!o.stone&&this.wilds.trees.get(o.id)===o&&dist(o,p)<2.7)consider(o,'stump',v(o.x,o.y+.4*o.size,o.z),o.rad*.9,2.6,.35)
   for(let b of this.timber.bodies)if(b!==this.timber.held&&!b.tree&&dist(p,b.c)<b.len*.5+3.89){
     for(const l of b.limbs||[]){const q=limbPlace(b,l);consider({b,l,id:'limb'},'limb',mix(q.root,q.mid,.7),.24,2.7,.9)}
     let t=closestPart(b,eye.clone().addScaledVector(forward,clamp(dist(p,b.c),.41,2.34)))
     consider(b,'log',t,b.rad+.184,2.88,p.mount?1.98:1.41)
   }
   for(let q of this.town.interactions){
    if(q.room){
     const b=q.room
     if(abs(p.x-b.mid.x)>b.hx-.06||abs(p.z-b.mid.z)>b.hz-.06)continue
    }
    consider(q,'site',point(q),q.rad,q.room?2.51:3.05,q.room?.38:.844)
   }
   // A boulder is only meant when nothing else is, except with the pickaxe in hand.
   if(tool===PICK||!candidate&&(tool<2||isTool(tool)))for(const o of this.space.around(p.x,p.z,range+1.4))if(isRock(o)){const l=max(.01,hypot(o.x-p.x,o.z-p.z)),k=max(0,l-o.rad*.8)/l,h=clamp(eye.y+forward.y*l*k,o.y+.15,o.y+o.h*.9);consider(o,'rock',v(p.x+(o.x-p.x)*k,h,p.z+(o.z-p.z)*k),o.rad*.62,range+.2,tool===PICK?.1:1.2)}
   // Loose things and the fallen are picked by a true ray from the eye. The
   // living come first, and a table's own use comes before dragging it.
   const gate=tool===GRASP?null:doorAimed(this,p.mount?0:2.7);if(gate&&(!candidate||candidate.type==='site'||gate.len<candidate.len-.2))return gate
   const loose=lookAtThings(this,tool===GRASP?13:2.75)
   // A piece of a building counts when nothing nearer is meant.
   const wk=tool===GRASP?null:aimWork(this);if(wk&&(!candidate||['site','tree'].includes(candidate.type)||wk.len<candidate.len-.25)&&(!loose||wk.len<loose.len))return wk
   if(loose&&(!candidate||candidate.type==='log'&&loose.len<candidate.len||candidate.type==='tree'&&loose.len<candidate.len||candidate.type==='npc'&&loose.len<candidate.len-.45||candidate.type==='site'&&(tool===GRASP||loose.type==='corpse'||loose.type==='remains'||loose.obj.spec.mass<14&&loose.len<candidate.len+.35&&sub(candidate.pos,eye).cross(forward).length()>.13)))return loose
   return candidate||(tool===GRASP?null:seatNear(this))
 }
 hit(){
   if(cancel(this))return
   let p=this.p;if(p.seated)return standUp(this)
   // A press late in one blow is kept, and becomes the next.
   if(p.swing&&(p.swing.tool<2&&p.tool<2||p.swing.act&&p.swing.tool===p.tool)&&this.s.time-p.swing.born>p.swing.length*(p.swing.act?.22:.45))p.swing.next=true
   if(p.swing||p.dodge||p.climb)return
   if(swordAway(this)&&p.tool===0){if(!this.timber.held&&!this.hold){callBack(this);return}}
   if(p.broom&&(p.tool<2||p.tool===SPADE))return this.say(this.s.magic?'Choose a spell to cast from the broom.':'Both hands are on the broom.')
   if(p.armed===false&&p.tool===0&&!p.mount&&!this.timber.held&&!this.hold){if(!p.drawing)this.say('Your sword is put away. Tap Sword to draw it.',1.8);return}
   if(p.armed===false&&p.tool<2&&!this.timber.held&&!this.hold){if(!p.mount){sheathe(this,true);p.wantHit=true;return}p.armed=true}
   p.stroll=false
   if(p.view===2)p.view=1
   if(this.setting)return
   if(this.timber.held){this.timber.release(true);this.say('Log tossed.',.94);return}
   if(this.hold){p.toss=this.s.time;release(this,true);return}
   let tool=p.tool
   if(tool===SPADE)return this.startDig()
   if(tool===BOW||tool===LASSO){this.pressed=true;return}
   if(tool===PICK||tool===HOE)return this.toil(tool)
   if(tool>1||bladeWay(this)==null)aimFor(this)
   if(tool===ASCEND)return skyHit(this)
   if(tool===WISP){if(!startPalm(this)&&(p.mount||p.broom))this.say('It needs both feet on the ground.',1.3);return}
   // Without a button to hold, Blast is the quick throw.
   if(tool===BLAST&&heldSpell(this)&&!this.cast){this.pressed=true;return}
   if(tool===GRASP&&loftPress(this)){if(!p.swing)p.swing={born:this.s.time,length:.68,tool,hit:true};return}
   if(tool>=2&&p.mana<costOf(this.s,tool)){this.say('Focus is recovering.');return}
   if(tool<2&&(tool?p.axe<=0:p.edge<=0)){this.say('Tool broken. Repair it with Vale or Orr.');return}
   if(tool<2)startSwing(this,tool);else p.swing={born:this.s.time,length:.68,tool,hit:false}
   this.fx('swish',p.eye)
 }
 // Pickaxe and hoe: one long stroke with both hands, again and again while the button is held.
 toil(tool){
   const p=this.p;if(p.swing||p.air||p.broom||p.swim)return;if(p.mount)return this.say('Not from the saddle.',1.4);if(this.timber.held)return this.say('Put down the log first.',1.4);if(p.tool!==tool)this.equip(tool);p.stroll=false;if(p.view===2)p.view=1
   p.swing={born:this.s.time,length:tool===PICK?1.02:.98,tool,hit:false};this.fx('swish',p.eye)
 }
 impact(tool){
   if(tool===HOE)return stroke(this)
   if(tool===PICK){const t=this.target(tool);if(['rock','stonework','thing'].includes(t?.type)&&(t.type!=='thing'||['rock','fieldstone','block'].includes(t.obj.spec.name)))return pick(this,t);if(t?.type==='altar'){this.halt=.05;shake(this,.2);hurtAltar(this,t.obj,60,t.pos);return}if(t?.type==='npc'||t?.type==='beast'){this.fx('swish',this.p.eye);return}const g=reachOf(this);this.fx('tap',v(g[0],this.land.floor(...g)+.05,g[1]),4);return}
   if(tool===SPADE){this.dig();return}
   if(tool===GRASP){
     const t=lookAtThings(this,13);if(!t)return this.say('Look at something loose to lift it.',1.4)
     this.p.mana-=costOf(this.s,GRASP);return grab(this,t,true)
   }
   if(tool===4||tool===5){
     if(!learned(this.s,tool)||this.p.mana<costOf(this.s,tool))return
     if(tool===4){castGale(this);blowEarth(this,this.p.x,this.p.z,this.p.yaw)}
     return
   }
   let p=this.p,t=this.target(tool);if(this.byBlade&&(t?.type==='npc'||t?.type==='beast'))t=null;const o=t?.obj
   if(tool===STORM){castStorm(this);return}
   if(tool===CURSE){castCurse(this);return}
   if(tool===RAISE){castRaise(this);return}
   if(tool===MATTER){tapMatter(this);return}
   if(tool===8){p.mana-=costOf(this.s,tool);castFrost(this,t&&t.type!=='site'?sub(t.pos,p.eye).normalize():null);return}
   if(tool==2){
    p.mana-=costOf(this.s,tool)
    this.bolts.push({p:p.eye.clone().addScaledVector(this.forward,.53),vel:(t&&t.type!=='site'?sub(t.pos,p.eye).normalize():this.forward.clone()).multiplyScalar(19),age:0,owner:'player'})
    this.fx('spell',p.eye);return
   }
   if(tool==3){
    if(t?.type==='dragon')return mendDragon(this)
    let target=t?.type=='npc'?o:p
    if(target.hp>=100){this.say(target===p?'You are already well.':target.name+' needs no healing.');return}
    p.mana-=costOf(this.s,tool);target.hp=min(100,target.hp+38);this.fx('heal',v(target.x,target.y+1,target.z),16)
    if(target!==p){
      target.injury=null;target.bandagedUntil=0;target.inCare=false
      remember(target,'You tended my wounds.');target.trust=min(5,target.trust+2);target.scared=0
      this.record(target.name+' remembers your help.')
    }else this.say('You feel warmth returning.')
    return
   }
   if(t?.type==='sledge'){this.halt=.03;shake(this,.12);hurtSledge(this,tool?26:12,t.pos);return}
   if(t?.type==='plan')return
   if(t?.type==='stump'){if(tool)p.axe--;this.halt=.03;this.hook.vibrate?.(14);uproot(this,o,axePower(this,tool));return}
   if(t?.type==='work'){if(tool)p.axe--;this.halt=.035;this.hook.vibrate?.(16);chopWork(this,t,tool,1+.5*armsTier(this.s,tool?'axe':'none'));return}
   if(t?.type==='door'){o.held=0;o.quiet=0;o.vel+=(v(p.x,p.y,p.z).applyMatrix4(o.inv).z>o.z?-1:1)*7;this.fx('thump',o.c,5);shake(this,.12);return}
   const wall=(!t||t.type==='site')&&wallAt(this,p.eye,this.forward,tool?2.5:2.2)
   if(wall){if(strikeWall(this,wall.obj,wall.pos,tool?15:6,'player',this.forward))shake(this,.3);else shake(this,.12);this.halt=.04;this.hook.vibrate?.(16);return}
   const swept=strike(this,p.eye,this.forward,tool?26:18,t?.type==='thing'?o:null)
   if(t?.type==='thing'||swept&&(!t||t.type==='site')){this.halt=.03;shake(this,.13);this.hook.vibrate?.(12);outrage(this,p,'broke things that were not yours');return}
   if(t?.type==='remains'){this.fx('tap',t.pos,3);return}
   if(tool===0&&o&&(t.type==='altar'&&o.who||t.type==='corpse'&&o.altar!=null)){const A=t.type==='altar'?o:altarOf(this.s,o),a=this.s.actors.find(a=>a.id===A?.who);if(a?.hp>0&&a.fall){this.halt=.06;sacrifice(this,A);return}}
   if(t?.type==='altar'){this.halt=.04;shake(this,.14);if(tool)p.axe--;else p.edge--;hurtAltar(this,o,tool?26:9,t.pos);return}
   if(t?.type==='corpse'){const f=o.fall;f.rest=false;f.life=0;f.quiet=0;f.shove={x:this.forward.x*2.4,y:.9,z:this.forward.z*2.4,i:t.part};this.halt=.04;shake(this,.15);this.fx('blood',t.pos,0);bleed(this,o,this.forward,t.pos);return}
   if(!t||t.type=='site')return
   if(t.type==='dragon'&&o.hp<=0)return
   if(!this.s.scaleTaken||++this.s.scaleCount%2!==0){
     if(tool==1)p.axe--;else p.edge--
   }
   if(t.type==='dragon')handleDragonHit(this,tool?23:27,t.pos)
   this.hook.vibrate?.(14)
   if(t.type==='beast')hurtBeast(this,o,Math.round((tool?34:this.s.fang?34:27)*bite(this.s,tool)*(moves[this.p.swing?.move]?.power||1)*(o.act==='stunned'?1.8:1)),'blade',this.forward,'player',t.pos)
   if(t.type=='npc'||t.type==='beast'||t.type==='dragon'){this.halt=.058;shake(this,.2)}
   else if(t.type=='tree'){this.halt=.03;shake(this,.13)}
   if(t.type=='npc')land(this,o,tool,t.pos)
   if(t.type=='tree')this.timber.chop(o,p,(tool?.62:.22)*(1+.35*armsTier(this.s,tool?'axe':'none')))
   if(t.type==='limb'){lop(this,o.b,o.l,tool?1:.4);this.halt=.03;shake(this,.12)}
   if(t.type=='log'){
     if(tool||o.len>2.34){this.halt=.03;shake(this,.13);work(this,o,t,tool)}
     else{o.sleep=false;o.still=0;o.vel.addScaledVector(towards(p.yaw),1.73);o.vel.y+=.67;this.fx('thump',o.c,2)}
   }
 }
 sheathe(){if(this.p.broom)return;if(!sheathe(this)&&this.p.tool>1)this.say('Your hands are already free.',1)}
 broom(){callBroom(this)}
 dodge(input){if(this.p.tool===ASCEND&&!this.timber.held&&!this.p.seated)return blink(this,input||{});if(this.timber.held||loftOf(this)){if(this.s.time-(this.turnedAt??-9)>.4)turnPiece(this);return}return this.p.broom?rollBroom(this,input||{}):startDodge(this,isAbove(this)?ownWay(this.p,input||{}):input)}
 startDig(){
   const p=this.p
   if(p.swing||p.air||p.broom)return
   if(this.timber.held)return this.say('Put down the log to use your shovel.')
   if(p.mount)return this.dig()
   if(p.load>0)return startToss(this)
   if(p.tool!==SPADE)this.equip(SPADE)
   p.stroll=false
   if(p.view===2)p.view=1
   p.swing={born:this.s.time,length:1.046,tool:SPADE,hit:false}
   this.fx('swish',p.eye)
 }
 dig(){
   let p=this.p
   if(p.mount){p.mount=false;this.say('Dismounted. Dig again to break ground.');return}
   // The spade goes in where the traveller looks, as far as arms and shaft reach.
   const [x,z]=reachOf(this)
   // A stump comes out with the spade as well.
   for(const o of this.space.around(x,z,.6))if(o.felled&&!o.stone&&this.wilds.trees.get(o.id)===o&&hypot(o.x-x,o.z-z)<.75){uproot(this,o,1.1);return}
   let obstacle=null;for(const u of [.62,1,1.25]){const X=p.x+(x-p.x)*u,Z=p.z+(z-p.z)*u;obstacle??=this.space.around(X,Z,.3).find(b=>(!b.rad||b.stone)&&!b.loose&&this.space.contact(X,Z,this.land.floor(X,Z),1,.22,b))}
   if(obstacle){
    this.say(obstacle.stone?'Solid rock. Turn towards open soil.':'A foundation blocks your spade.');return
   }
   const surface=this.land.floor(x,z)
   const V=spadeful(this,x,z,p.yaw,true);if(!V){this.say('You hit solid rock.');return}
   p.load=(p.load||0)+V
   this.wilds.refresh(x,z,(o,heading)=>{
     if(this.timber.fall(o,p,heading,o.p))this.say('The roots have given way. Stand clear!',2.2)
   })
   this.fx('dig',v(x,surface+.042,z),9)
   // Stones come up with the earth.
   {const n=1+(Math.random()<.5?1:0),P=packOf(this.s);P.stone=(P.stone||0)+n;if(!(this.number-(this.stoneSaid||-999)<120)){this.stoneSaid=this.number;this.say('+'+n+(n>1?' fieldstones':' fieldstone'),1.1)}}
   this.hook.vibrate?.(19);this.event('dug',[x,z])
 }
 pack(){
  let o=this.focus,t=this.timber,b=t.held||(o?.type=='log'?o.obj:null)
  if(!b||b.len>2.34)return this.say('Look at a short log to pack it.')
  if(b.part){const n=round(b.part*4);t.remove(b);const q=this.s.provisions??={};q.billet=(q.billet||0)+n;return this.say('+'+n+(n>1?' billets':' billet'),1.4)}
  t.remove(b);this.p.logs++;this.say('Timber packed · '+this.p.logs)
 }
 // The button held down: everything that could be done here.
 choices(){if(this.p.seated){standUp(this);return true}if(this.layout||this.p.broom||this.setting||this.p.swing)return false;const t=this.focus=this.target();return choose(this,t,true)}
 use(){
  if(this.layout)return commit(this)
  if(this.p.seated)return standUp(this)
  if(loftOf(this))return setDownLog(this)
  if(this.p.broom?.carry)return setDown(this)
  if(this.p.broom)return
  let t=this.focus=this.target(),o=t?.obj
  if(this.setting)return
  if(this.p.pull)return letGo(this)
  if(t?.type==='chest')return openChest(this,o)
  if(t?.type==='blade')return takeUp(this)
  if(t?.type==='fish'&&!this.timber.held&&!this.hold)return takeFish(this,o)
  if(t?.type==='sledge'&&!this.timber.held&&choose(this,t))return
  if(t?.type==='sledge')return useSledge(this,o)
  if(this.timber.held&&t?.type==='log'&&!this.ghost&&canStack(this,o))return takeMore(this,o)
  if(this.timber.held&&t?.type==='log'&&!this.ghost&&o.len<=2.34&&!this.setting&&t.len<2.4&&stackOf(this).length+1>=MOST[kindOfLog(this.timber.held)])return this.say('No more fits on the shoulder.',1.3)
  if(this.timber.held)return this.ghost?build(this,this.ghost):this.timber.lay()
  if(t?.type==='altar'&&this.hold?.a&&offer(this,o))return
  if(this.hold)return this.hold.drag?release(this):putDown(this)
  if(t?.type==='corpse'&&o.altar!=null){const A=altarOf(this.s,o);if(A)t={...t,type:'altar',obj:A}}
  if(t?.type==='altar')return this.hook.interact?.(t)
  if(t?.type==='plan')return useSite(this,o)
  if((t?.type==='rock'||t?.type==='stonework')&&choose(this,t))return
  if((!t||t.type==='site')&&this.loftAim&&loftPress(this))return
  if(!t){this.say('Look towards a person, log or doorway.');return}
  if(t.type==='door')return useDoor(this,o)
  if(t.type==='work')return useWork(this,t)
  if(t.type==='coat')return pickUp(this)
  if(t.type==='beast'){
   const q=species[o.kind]||fowl[o.kind];if(!q.tame){this.hit();return}
   o.bond=(o.bond||0)+1;o.state='alert';o.until=this.s.time+3;o.cried=0;this.fx(q.call||'soft',t.pos,0);this.say(q.tame===2?(o.kind==='dog'?'The dog leans against your leg.':'The cat allows it.'):'You stroke the '+q.name.toLowerCase()+'.',1.6);return
  }
  if(t.type==='thing'&&t.len<=2.75&&['stick','bough'].includes(o.spec.name)&&!this.p.mount)return gather(this,o)
  if(t.type==='corpse'&&o.hp>0){if(t.len>3.1)return;if(o.tied)return this.hook.interact?.({type:'npc',obj:o,pos:t.pos,len:t.len});return tie(this,o)}
  if(!this.p.swing&&['thing','corpse'].includes(t.type)&&t.len<=2.75&&choose(this,t))return
  if(t.type==='thing'||t.type==='corpse'||t.type==='remains'){if(this.p.swing)return;if(t.len>2.75&&this.p.tool!==GRASP)return;return grab(this,t,t.len>2.75)}
  if(t.type=='log'){
    if(this.p.swing)return
    if(o.len>2.34)return this.hit()
    if(this.p.mount)this.ride()
    this.timber.hold(o);return
  }
  if(t.type==='limb'){if(this.p.tool<2)this.p.tool=1;this.hit();return}
  if(t.type==='stump'){if(this.p.tool<2)this.p.tool=1;this.hit();return}
  if(t.type=='tree'){if(this.p.tool<2)this.p.tool=1;this.hit();return}
  if(t.type==='dragon'){
    if(o.state==='hostile'){this.hit();return}
    if(t.len>3.88)return this.say('Walk closer to Rhyl.')
  }
  if(t.type=='npc'&&hostile(this,o)){this.hit();return}
  if(t.len>3.64&&t.type=='npc')return this.say('Walk closer to speak.')
  this.hook.interact?.(t)
 }
 jump(){
  if(this.p.broom)return
  if(this.p.seated)return standUp(this)
  if(this.p.tool===ASCEND&&takeOff(this))return
  if(this.p.swim){this.p.rise=this.s.time+.9;return}
  if(this.timber.held||this.p.swing?.tool===SPADE||this.p.climb)return
  if(this.hold?.heavy&&this.hold.mode==='hand')return
  if(startClimb(this))return
  if(this.p.slide)this.p.slide=null
  if(this.p.air){
    const p=this.p
    if(!p.mount&&this.s.roost?.state==='befriended'&&!p.windJump){
      p.windJump=true;p.vy=5.197
      this.fx('gale',p.eye);this.fx('heal',v(p.x,p.y+.143,p.z),11)
      this.event('windjump',p.id)
    }
    return
  }
  this.p.windJump=false
  this.p.vy=(this.p.mount?5.1:4.6)*(this.s.cheats?.leap?1.8:1);this.p.air=true;this.p.leapt=this.s.time;this.fx('step',this.p.eye)
 }
 equip(index){
   if(!learned(this.s,index))return this.say(index===8&&this.s.magic?'Thane teaches Frost at the Glass School.':'Learn magic at the College of Glass.')
   // The sword's own button puts it away and takes it out again; thrown, it calls it back.
   if(index===0&&swordAway(this))return void callBack(this)
   if(index<2&&index===this.p.tool&&!this.p.mount&&!this.p.broom){if(!this.p.swing&&!this.p.deed&&sheathe(this))this.say(armory[index]+(this.p.armed?' drawn':' put away'),.9);return}
   if(index<2)this.p.blade=index
   if(index<2&&(index!==this.p.tool||this.p.armed===false)&&!this.p.mount&&!this.p.swing)this.p.drawing={born:this.s.time,out:true,tool:index}
   this.p.armed=true;this.p.calm=this.s.time;this.p.tool=index
   if(index>1&&index!==LASSO&&this.p.mount)this.p.mount=false
   this.say(armory[index],.79)
 }
 ride(){
   if(this.s.zone!==0)return this.say('Your horse waits in the vale.')
   if(this.p.broom){leaveBroom(this);return}
   if(this.timber.held)this.timber.release(false)
   if(this.hold){const a=this.hold.a,load=a?.tied&&!this.p.mount;release(this);if(load)this.p.cargo=a.id}
   this.p.swing=null
   this.p.view=this.p.view===ABOVE?ABOVE:this.p.view?1:0;this.p.stroll=false;this.p.mount=!this.p.mount;this.p.horseYaw=this.p.yaw;this.p.bank=0;this.p.walkYaw=this.p.yaw;this.say(this.p.mount?'Riding':'On foot',.9)
 }

 move(dt,input){
  if(this.p.broom){this.viewBack=null;fly(this,dt,input);return}
  if(this.p.seated&&stepSitting(this,dt,input))return
  // Whoever walks in first person gets that view back once on the ground.
  if(this.viewBack&&!this.p.air&&this.s.time>this.viewBack.at){this.p.view=0;this.viewBack=null}
  if(isAbove(this))input=stepAbove(this,dt,input)
  stepDefence(this,dt,input);stepMotion(this,dt,input)
  stepShovel(this,dt,input);if(this.p.tool===SPADE&&input.guard)input={...input,guard:false}
  let p=this.p,x=input.x||0,z=input.z||0,run=input.run&&!(this.p.scrape>.3)&&p.stamina>1,accel=p.air?2.3:p.mount?4.7:run?7.6:11.4
  if(p.stroll){
   if(abs(x)+abs(z)>.035||input.lookX||input.lookY||p.swing||p.air||p.mount||p.x> -28){
    p.stroll=false
    if(p.x> -28){p.view=1;this.say('The woods open onto Bellwick.',3)}
   }else{
    p.yaw=atan2(1,gladePath(p.x+1)-p.z);z=1
   }
  }
  if(p.view===2&&(input.lookX||input.lookY))p.view=1
  if(!isAbove(this)){p.yaw-=dt*(input.lookX||0)*1.81;p.pitch=clamp(p.pitch+dt*(input.lookY||0),-1.04,1.13)}
  p.slope=approach(p.slope||0,this.slope(),6,dt);this.updateLook()
  let speed=p.stroll?.956:this.timber.held?upTo(this,this.timber.lift||{born:-9})<.7?.35:clamp(190/this.timber.held.mass,1.5,2.9):p.mount?run?10.5:6.8:run?(p.armed===false||p.tool>1?6.25:5.65):3.36
  let len=max(1,hypot(x,z));x/=len;z/=len;feel(this,x,z)
  const pool=this.s.zone?null:waterNow(p.x,p.z);if(pool&&this.land.floor(p.x,p.z)<pool.y-.18)speed*=p.swim?(this.s.pearl?.82:p.sunk>.3?.62:.48)*(p.sunk>.3?max(.25,1-abs(this.forward.y)*.7):1):.57
  if(p.swing&&(p.swing.tool===PICK||p.swing.tool===HOE))speed*=.12
  if(p.swing?.tool===SPADE)speed*=p.swing.toss?.6:.15
  // Stances are walked in, not run.
  if(p.deed)speed*=p.deed.act==='call'?.8:.42
  if(p.scrape>.1)speed*=lerp(1,.5,p.scrape)
  if(this.s.cheats?.swift)speed*=1.8
  if(p.guard)speed*=.46
  if(!p.air&&!p.broom)speed*=drag(this,p.x,p.z)
  if(this.hold)speed*=burden(this)
  speed*=shoveDrag(this)
  if(this.rope)speed*=ropeDrag(this)
  if(p.stack?.length)speed*=stackDrag(this);if(p.pull)speed*=pullDrag(this)
  if(p.kneel>this.s.time)speed*=.04
  if(p.stoop||this.setting)speed*=.05
  p.stamina=clamp(p.stamina+(run&&abs(x)+abs(z)>.3?-13:this.s.charm?12:8)*dt,0,100)
  let vx=(z*sin(p.yaw)-x*cos(p.yaw))*speed,vz=(z*cos(p.yaw)+x*sin(p.yaw))*speed
  p.vx=approach(p.vx,vx,accel,dt);p.vz=approach(p.vz,vz,accel,dt)
  // A hard change of direction plants the outside foot before driving away.
  const want=hypot(vx,vz),going=hypot(p.vx,p.vz)
  if(!p.air&&!p.mount&&want>2&&going>3.6&&(vx*p.vx+vz*p.vz)/(want*going)<-.25&&(p.plantUntil||0)<this.s.time){p.plantUntil=this.s.time+.26;p.plant=1;this.fx('step',p.eye)}
  p.plant=approach(p.plant||0,(p.plantUntil||0)>this.s.time?1:0,11,dt)
  if(p.slide){p.vx=p.slide.x*p.slide.speed;p.vz=p.slide.z*p.slide.speed}
  if(p.dodge){
   // The roll drives off the back foot, then settles into a run.
   const q=p.dodge,f=(this.s.time-q.born)/q.length,pace=(covered(q.kind,f+dt/q.length)-covered(q.kind,f))*q.far/dt,on=smooth(.74,1,f),v0=[p.vx,p.vz]
   // On the feet again, the roll runs on into whatever the stick asks for.
   p.vx=lerp(q.x*pace,v0[0],on);p.vz=lerp(q.z*pace,v0[1],on)
  }
  if(p.swing?.act)stepAct(this,p.swing,dt);else if(p.deed)stepAct(this,p.deed,dt);else{const s=p.swing;if(s?.aimed)s.face=turn(s.face,s.goal,dt*12);lunge(p,this)}
  let dx=p.vx*dt,dz=p.vz*dt
  for(let b of this.timber.bodies){
   if(b===this.timber.held||dist(b.c,p)>b.len*.5+1.1)continue
   let q=nearXZ(b,p),gap=dist(q,p),penetration=b.rad+.285-gap
   if(gap>.001&&penetration>0&&p.y<=q.y+b.rad*.79&&p.y>q.y-1.47){
     let nx=(p.x-q.x)/gap,nz=(p.z-q.z)/gap,normal=min(0,dx*nx+dz*nz)
     if(normal<-.0001&&b.len<2.34){b.sleep=false;b.still=0;b.vel.x+=nx*normal*9;b.vel.z+=nz*normal*9}
     dx+=nx*(min(.061,penetration)-normal);dz+=nz*(min(.061,penetration)-normal)
   }
  }
  p.dtNow=dt;stepShoving(this,dt)
  if(this.loose&&!p.mount)[dx,dz]=this.loose.shoulder(p,dx,dz)
  // Whoever lies down, or hangs over the shoulder, does not push the walker aside.
  for(let a of this.folk)if(a.hp>0&&!a.fall&&!a.tumble){
    let d=dist(a,p)
    if(d<.564&&d>.001&&p.y-a.y<1.49){
      let w=min(.06,.564-d)/d
      dx+=(p.x-a.x)*w;dz+=(p.z-a.z)*w
    }
  }
  if(this.dragon&&this.dragon.flight<.6){
    const a=this.dragon,d=dist(a,p)
    if(d<1.071&&p.y<a.y+.542){
      const k=min(.069,1.071-d)/max(.01,d)
      dx+=d<.01?.037:(p.x-a.x)*k;dz+=(p.z-a.z)*k
    }
  }
  if(p.climb){
   const q=climbAt(p.climb,this.s.time);p.x=q.x;p.y=q.y;p.z=q.z;p.eye.set(p.x,approach(p.eye.y,p.y+1.613-.3*sin(PI*q.f),16,dt),p.z)
   p.turning=p.surge=0;p.walkYaw=turn(p.walkYaw??p.yaw,p.yaw,dt*9);p.walkWeight=approach(p.walkWeight||0,0,12,dt);this.focus=null;p.mana=min(100,p.mana+7*dt)
   return
  }
  const x0=p.x,z0=p.z
  let moved=this.space.move(p,dx,dz,p.mount?.363:.252);keepOut(this,p,x0,z0)
  // Out of a pit one climbs: a steep face of earth is not a stair.
  if(!p.air&&!p.swim&&moved>0&&this.land.dirt.chunks.size){const y=this.land.floor(p.x,p.z),up=y-p.y;if(up>.02&&this.land.dirt.dug(p.x,p.z)&&this.land.deck(p.x,p.z)==null){const k=clamp(1.15*(moved/up)*.8,.16,1);if(k<1){p.x=x0+(p.x-x0)*k;p.z=z0+(p.z-z0)*k;moved*=k}}}
  const radius=p.mount?.363:.252,firm=this.space.support(p,radius),heap=this.loose?this.loose.support(p,radius,firm):firm
  // On top of rubble with the head against the wall above a hole: step down through it.
  // Jitter is not progress: a quarter of a metre in half a second is the least.
  const now=this.s.time,k=this.lag;if(p.mount||want<1||!k||hypot(p.x-k.x,p.z-k.z)>.25)this.lag={x:p.x,z:p.z,t:now};else if(now-k.t>.5&&p.y>firm+.12){p.wade=now+1;this.lag={x:p.x,z:p.z,t:now+.6}}
  let floor=this.timber.support(p,radius,p.wade>this.s.time?this.loose.support(p,radius,firm,true):heap)
  const stair=climb(this,p);if(stair!=null)floor=max(floor,stair)
  const laid=standOn(this,p);if(laid!=null)floor=max(floor,laid)
  // Deep water carries a swimmer with head and shoulders clear.
  const surface=pool?pool.y:SEA
  p.swim=!this.s.zone&&!!pool&&floor<surface-1.04&&p.y<surface-.6
  if(p.swim){
   const sunk=p.mount?0:dive(this,input,dt,surface,floor);floor=surface-1.04-sunk+(.05*sin(this.s.time*2.1)+waveAt(this,p.x,p.z))*max(0,1-sunk*.6)
   if(p.mount){p.mount=false;this.say('The horse turns back at the deep water.')}
   if(p.x>shore(p.z)+150){p.x=shore(p.z)+150;p.vx=min(0,p.vx);if((this.until||0)<this.s.time)this.say('The current pulls you back towards land.')}
  }
  else if(p.sunk||p.breath<1)surfaceAgain(p)
  if(p.air||p.y>floor+.21){
    p.vy-=dt*13.47;if(p.vy>0&&headroom(this,p)<1.78)p.vy=0;p.y+=p.vy*dt;p.air=true
    if(p.y<=floor){p.windJump=false;if(p.vy< -5)this.fx('landfoot',p.eye);if(p.vy< -2.4)p.landed={at:this.s.time,power:clamp(-p.vy/9.5,.2,1)};p.air=false;p.vy=0;p.y=floor}
  }else p.y=floor
  let phase=p.walk
  const actual=moved/dt
  if(p.mount){
   const before=p.horseYaw??p.yaw
   const facing=vx*sin(p.yaw)+vz*cos(p.yaw)
   p.horseBack=facing<-.1
   const desired=actual>.14?atan2(p.vx,p.vz)+(p.horseBack?PI:0):p.yaw
   p.horseYaw=turn(before,desired,dt*6.4)
   p.bank=approach(p.bank||0,-angleDiff(before,p.horseYaw)/dt*clamp(actual/7),5.1,dt)
   p.horseStep=(p.horseStep||0)+moved/horseStride(hypot(p.vx,p.vz))
  }
  // Where the body faces, how it steps and how its steel swings: gait.js.
  stepGait(this,dt,{run,actual,moved})
  p.walk+=moved*(p.mount?1.42:3.65)
  if(!p.air&&Math.floor(phase/PI)!==Math.floor(p.walk/PI)){this.fx(p.mount?'hoof':'step',p.eye);tread(this,p.mount?1.3:1)}
  p.motion=approach(p.motion,clamp(moved/(dt*3.7)),7.7,dt)
  if(!p.swing&&!p.deed&&p.body!=null)p.body=null
  if(this.kick)this.kick=this.kick<.03?0:this.kick*.86
  stepPoise(this,dt);p.eye.x=p.x;p.eye.z=p.z
  let y=p.y+(p.mount?2.37:1.613)+p.motion*sin(p.walk*2)*(p.mount?.043:.024)
  p.eye.y=p.air?y:approach(p.eye.y,y,21,dt)
  if(p.swing){
    let f=(this.s.time-p.swing.born)/p.swing.length
    const A=acts[p.swing.act];if(A?.hit){
      stepBlade(this,dt)
      if(p.swing.act==='finish'&&f>=.64&&p.swing.victim)throwOff(this,p.swing)
      // Doors, trees, walls and all that is no living foe is felt as before, if the steel met nobody.
      if(f>=(A.hit[0]+A.hit[1])/2&&!p.swing.hit){p.swing.hit=true;if(!p.swing.struck.size){this.byBlade=true;const s=p.swing;facing(this,s.aimed?s.face:null,()=>this.impact(s.tool));this.byBlade=false}}
    }else if(A){if(f>=A.let&&!p.swing.hit){p.swing.hit=true;p.swing.tool===ASCEND?releaseSky(this,p.swing):releaseWisp(this,p.swing)}}
    else if(f>=.5&&!p.swing.hit){const s=p.swing;s.hit=true;facing(this,s.aimed?s.face:null,()=>this.impact(s.tool))}
    // The next blow of a chain begins as soon as this one has gone through.
    const over=A?.hit?A.hit[1]+.12:A?A.let+.2:1
    if(f>=1||p.swing.next&&A&&f>=over&&!p.swing.victim){const more=p.swing.next&&!p.dodge;p.swing=null;if(more||(p.tool===PICK||p.tool===HOE)&&input?.cast)this.hit()}
  }
  p.mana=min(100,p.mana+((this.s.chimed?14.68:7.34)*(this.s.wear?.outer==='robe'?1.25:1)+beaconFlow(this.s))*dt)
  this.focus=this.target()
  // Outline what a hand or the Grasp spell could take.
  this.glow=this.hold||this.focus?.type!=='thing'?null:this.focus.obj
  stepHold(this,dt)
 }
 step(dt=1/60,input={},watching=false){this.staged=!!watching;
  this.s.time+=dt;this.number++;if(!this.p.away&&!watching)stepCheats(this)
  if(!watching)stepDay(this,dt);stepWind(this,dt);if(!watching&&!this.silent)stepLeaves(this,dt)
  if(this.vale)this.vale.step(dt,null,true)
  this.wilds.grow(this.p.x,this.p.z);this.space.rebuild()
  if(this.s.zone===2)stepSky(this,dt)
  if(!watching){this.move(dt,input);if(!this.p.away){stepBow(this,dt,input||{});stepLasso(this,dt,input||{});stepWorks(this,dt,input||{});stepLoft(this,dt,input||{});stepSledge(this,dt);stepRegrow(this);stepCast(this,dt,input||{});stepHurl(this,dt,input||{});stepWisp(this,dt,input||{});stepAscend(this,dt,input||{})}}
  stepArrows(this,dt);if(!watching){stepStoop(this);stepMoney(this);stepFrail(this);stepAltars(this);stepBags(this);stepEstates(this,dt)}
  if(!watching){stepWorthy(this);stepOffices(this);stepWard(this);stepRite(this,dt);stepClasses(this)}
  if(this.number%2===0)stepCitizens(this,dt*2)
  if(this.p.broom?.carry)carryHigh(this)
  if(!watching){stepAtlas(this);stepFlood(this,dt);stepPonds(this,dt);stepAquatic(this,dt);stepSunken(this);stepWaves(this);stepMatter(this,dt)}if(this.straws)stepStraws(this,dt);if(this.blasts)stepBlasts(this);if(this.erupts)stepErupt(this);if(this.shocks)stepShocks(this);if(this.suns)stepSuns(this);if(!watching&&!this.silent)stepRaise(this);if(this.jolt)this.jolt=this.jolt<.02?0:this.jolt*.88;advanceGale(this);this.timber.step(dt);this.projectiles(dt);stepThings(this,dt);stepFlames(this,dt);if(!this.silent)stepDirt(this,dt);stepDoors(this,dt);if(!this.p.away){stepBlazes(this,dt)}if(this.number%12===0)stepCountry(this);if(this.number%30===0&&!watching){stepHollow(this);stepMortal(this);stepMend(this)}if(!watching&&!this.silent)stepUpkeep(this);if(!this.p.away&&!watching)stepSchool(this,dt);if(this.number%60===30&&!watching&&!this.s.zone){stepKin(this);stepLives(this);stepPopulation(this);stepGrowth(this);this.growUp()}if(!watching){stepWater(this,dt);stepFauna(this,dt)}
  if(this.number%40===0)for(const a of this.folk)if(a.fall?.under&&!a.fall.points.every(q=>this.land.floor(q[0],q[2])>q[1]))a.fall.under=false
  if(!watching){stepLaw(this);stepScenes(this);stepFaith(this);stepWedding(this);stepRope(this)}
  for(let a of this.folk)if(a.fall&&!a.wrapped&&(!a.fall.rest||a.fall.on?.length||a.fall.shove))stepFall(this,a,dt)
  if(this.springs||this.gore)stepGore(this,dt);if(this.number%30===0)washStains(this,.5);if(!watching){stepMaim(this,dt);stepBreaking(this,dt);stepStonework(this)}
  for(let i=this.fxList.length-1;i>=0;i--){
    let e=this.fxList[i];e.age+=dt
    if(e.age>=e.life){this.fxList.splice(i,1);continue}
    const priorY=e.p.y
    e.v.y-=dt*(e.kind=='ice'?2:9.81);e.p.addScaledVector(e.v,dt)
    if(e.kind==='water'&&e.v.y<0){const q=waterNow(e.p.x,e.p.z);if(q&&e.p.y<q.y){this.ripples?.drop(e.p.x,e.p.z,.018,.13);this.fxList.splice(i,1);continue}}
    const contact=e.kind==='blood'?spatter(this,e,priorY):e.p.y<this.land.floor(e.p.x,e.p.z)
    if(contact)this.fxList.splice(i,1)
  }
 }
}
