import {drawTumble} from './impact'
import {drawLiving,skinFor,looks} from './body'
import {drawCoat} from './wardrobe'
import {drawWashing} from './washline'
import {drawSkylands} from './skylands'
import {lightWay,dayTone,drawRain} from './days'
import {cameraFeel} from './combat'
import {drawThings} from './things'
import {drawFlames,fireLight,blaze} from './flames'
import {drawHold} from './grasp'
import {drawWater} from './water'
import {drawDoors} from './doors'
import {drawFauna} from './fauna'
import {drawStorm} from './storm'
import {drawTraces} from './broom'
import {drawBlasts} from './blast'
import {drawRisen,drawRaises} from './raise'
import {drawMagic,drawBall,ballSize} from './magic'
import {drawCourt} from './castle'
import {drawSails} from './homes'
import {drawMortal} from './mortal'
import {drawReckoning} from './reckoning'
import {drawMending} from './mending'
import {wing} from './castle'
import {drawBedding} from './homelife'
import {isUp} from './upstairs'
import {rooms} from './rooms'
import {drawSchool} from './school'
import {drawSnow} from './highland'
import {FALLS,HIGH,HIGHFIRE,HOLLOW,snowAt} from './places'
import {drawDeep,nearestTorch} from './deep'
import {drawDragon} from './dragon'
import {SPADE} from './equipment'
import {drawWind} from './arcana'
import {drawTraveller,travellerCamera} from './wayfarer'
import {drawFall,drawMarks,livingPose} from './impact'
import {fault} from './citizens'
import {drawMatter} from './matter'
import {drawDrops} from './drops'
import {drawDrains} from './drains'
import {drawDeluge} from './deluge'
import {drawBags} from './money'
import {drawEstates} from './estates'
import {drawLaw} from './law'
import {drawLasso,tyingOf} from './lasso'
import {drawWorks} from './works'
import {drawAltars} from './altar'
import {drawLoft} from './loft'
import {drawHaul} from './haul'
import {drawRegrow} from './regrow'
import {duskOf,drawWindowLight} from './windowlight'
import {drawGrowth} from './growth'
import {drawWork} from './woodcraft'
import {drawCamps,stooping} from './craft'
import {drawArrows} from './bow'
import {drawStations} from './stations'
import {v,at,align,Z,mul,add,sub,point,scale,sin,cos,PI,TAU,min,max,rng,tint,clamp,mix,smooth,xf} from './core'
import {Mesh,MAT as M} from './mesh'
import {prop,logMesh,logTransform} from './props'
import {drawPerson} from './motion'
import {critter,critterPose} from './critters'
import {firstPerson} from './rider'
import {portraits} from './canopy'
import {firePit,brazier} from './layout'
import {campfires} from './country'
import {openRoom,drawMark} from './above'
import {drawHarbour} from './harbor'
import {drawMaim,drawLimbs} from './maim'
import {drawGore} from './gore'
import {drawPatches} from './decay'
import {drawStonework} from './quarry'
import {onScreen} from './shock'
import {drawSun,drawSuns,sunSize,sunView} from './sunfall'
import {lows} from './places'
import {drawAquatic} from './aquatic'
import {deepView,drawDeepWater} from './dive'
import {drawSeabed} from './seabed'
import {drawSunken} from './sunken'
import {drawStrikes} from './strikefx'
import {drawHurled} from './hurl'
import {drawSky} from './ascend'
import {drawOffices} from './offices'
import {drawRite} from './rite'
import {drawWard} from './ward'
import {drawClasses} from './classes'
import {drawWisps} from './wisp'
import {windOf} from './wind'
import {mistOf} from './mist'
import {drawLeaves} from './leaffall'

function caves(){
 const m=new Mesh(),rand=rng(876)
 m.use(M.rock)
 for(let i=-9;i<=2;i++){
  let z=i*5
  for(let j=-2;j<=2;j++){
   const x=j*5
   m.oval(v(x,11+rand()*2,z),5,2+rand()*2,5,tint(0x423950,.7+rand()*.58),7,4)
   let p=v(x+rand()*2,9,z+rand())
   m.rod(p,add(p,v(.53,-5*rand(),.53)),1.24,.03,0x352d44,6)
  }
  for(let s of [-1,1]){
   m.oval(v(s*14,5,z),4+rand()*3,12,6,0x362c42,7,6)
   for(let j=0;j<7;j++){
    let rad=.12+rand()*.48,base=v(s*(6.8+rand()*3),0,z+rand()*3)
    let p=add(base,v(s*(rand()-.74),rand()*3.1,.1))
    let kind=j%3?M.ghost:M.glow
    let col=tint(j%2?0x9259c6:0x6596ca,.42+rand()*.68)
    m.rod(base,p,rad,rad*.73,col,6,kind)
    m.rod(p,add(p,v(.014,.228+rand()*.77,.087)),rad*.73,.006,col,6,kind)
   }
  }
 }
 return m.pack()
}
let cave
export function drawWorld(w,r,view=null,night=w.s.night?1:0){
 const zone=w.s.zone,t=w.s.time,p=w.p;r.space=w.space
 if(!view)view=travellerCamera(w,r.cam.aspect)
 let fov=view?.fov??(r.cam.aspect<.94?74:62)
 let eye=view?.eye||p.eye
 let target=view?.target||add(eye,w.forward)
 if(!view&&p.swing?.tool===SPADE){
   const f=clamp((t-p.swing.born)/p.swing.length)
   const plant=smooth(.209,.503,f)*(1-smooth(.584,.932,f))
   eye=add(eye,v(0,-.208*plant,0));target=add(target,v(0,-.528*plant,0))
 }
 const stoop=!view||view.rider?stooping(w):0;if(stoop&&!view){eye=add(eye,v(0,-.5*stoop,0));target=add(target,v(0,-1.05*stoop,0))}
 const tying=!view&&tyingOf(w);if(tying){const k=tying.k;eye=add(eye,v(0,-.58*k,0));target=target.clone().lerp(tying.at,.75*k)}
 if(!view||view.rider||view.follow){
   const felt=cameraFeel(w,eye,target);eye=felt.eye;target=felt.target
   fov+=6.5*(p.rush||0)
   if(p.bow)fov-=11*smooth(.25,1,p.bow.draw)*(p.raised||0)
 }
 r.walker=view?.subject||p;r.roll=view?.roll||0;r.sitters??=portraits;r.sunWay=zone===0?lightWay(w.s):null;r.flying=!!p.broom;r.loft=zone?0:smooth(9,42,eye.y-w.land.floor(eye.x,eye.z));r.rush=Math.max(view?.rush||0,(w.jolt||0)*1.3,(w.kick||0)*.75)
 // From above, light and rooms belong to the traveller, not to the camera.
 const top=view?.above,seat=top?p.eye:eye,room=top?openRoom(w):null
 r.open=room;r.stand=top?top.stand:0;r.pin=top?view.target.clone():null;r.cut=null
 if(top){const c=sub(eye,view.target),tall=room&&w.town.tallRoom(room),high=room&&p.y>room.floor+2.6;r.cut={at:[p.x,p.y+.9,p.z,room?2.6:2.15],nook:room?[room.mid.x,room.mid.z,room.hx,room.hz]:[0,0,0,0],side:room?[room.floor+(high?p.y-room.floor-.02:0),Math.abs(c.x)>Math.abs(c.z)*.35?Math.sign(c.x):0,Math.abs(c.z)>Math.abs(c.x)*.35?Math.sign(c.z):0,tall?3.4:high?2:2.25]:[0,0,0,0]}}
 r.groundAt=(x,z)=>w.land.ground(x,z);r.dusk=zone?0:duskOf(w.s);r.shocks=w.shocks?.length?w.shocks.slice(-2):null;r.rings=!zone&&w.rings?.length?w.rings.slice(-2):null;r.pressed=r.shocks?()=>onScreen(w,r):null;r.gust=w.s.waves?.find(o=>o.zone===zone&&t-o.born<.974)
 r.room=room||w.town.nearest(seat)
 // Upstairs has a lamp of its own.
 if(r.room?.type==='court'){const q=wing(r.room,seat);r.room.light=q}
 else if(r.room&&rooms[r.room.type].light){const o=r.room,q=rooms[o.type].light(seat.y-o.floor);o.light={lamp:xf(o.mat,v(...q.lamp)),lampK:q.k,calm:true,fire:xf(o.mat,v(...q.fire))}}
 if(r.room&&seat.y>r.room.floor+3.4&&isUp(w,p))r.room={...r.room,hx:r.room.hx+(r.room.front.x?.5:0),hz:r.room.hz+(r.room.front.z?.5:0),lamp:v(r.room.mid.x,r.room.floor+5.3,r.room.mid.z),lampK:3.6}
 r.wind=windOf(w);r.haze=mistOf(w);r.air=zone===0&&w.air||{storm:0,wet:0,flash:0,fog:0,rain:0};r.tone=zone===1?[1,1,1]:dayTone(w.s)
 // Only houses and trees count here, not every crate that comes to rest somewhere.
 {const stage=(w.town.revision||0)-(w.town.small||0)+'/'+w.wilds.revision;if(r.farAt&&r.townStage!==stage){r.townStage=stage;r.farAt.stale=true}}
 r.focusDistance=view?.focusDistance||0
 const glare=fireLight(w,seat),fires=zone?[]:campfires(w).filter(q=>Math.hypot(q.x-seat.x,q.z-seat.z)<40),camp=zone?null:fires.length?v(fires[0].x,fires[0].y+.9,fires[0].z):seat.z<-90&&seat.x<-95?v(HIGHFIRE.x,HIGH.y+1,HIGHFIRE.z):seat.x<-34&&seat.z>5?v(HOLLOW.x,HOLLOW.y+.9,HOLLOW.z):seat.x>90?add(brazier,v(0,1.3,0)):w.s.fuel?firePit:null
 const near=!glare?0:glare.heat/(1+glare.p.distanceToSquared(seat)*.02)-(camp?1/(1+camp.distanceToSquared(seat)*.02):0)
 // A lit camp fire fills its clearing once it is dark. Indoors the hearth does.
 const outdoors=!(r.room&&Math.abs(seat.x-r.room.mid.x)<r.room.hx&&Math.abs(seat.z-r.room.mid.z)<r.room.hz)
 r.heat=near>0?glare.heat:camp&&outdoors?1.02+(camp.y>40?7:5)*night:1
 r.begin(eye,target,fov,t+(view?.live||0),zone===1?.97:night,zone,near>0?glare.p:zone===1?nearestTorch(eye):camp)
 r.enclosed=top?null:w.town.enclosed(r)
 if(r.room&&Math.abs(eye.x-r.room.mid.x)<r.room.hx&&Math.abs(eye.z-r.room.mid.z)<r.room.hz)r.grove*=r.enclosed?0:.4
 if(zone===1){r.draw(cave??=caves(),undefined,null,0,1.6,false);if(!r.enclosed)drawDeep(r,t)}
 if(!r.enclosed&&zone===2)drawSkylands(r,t)
 if(!r.enclosed)w.wilds.draw(r)
 if(!r.enclosed&&!zone)drawHarbour(w,r,t)
 // Behind closed walls the country is left out, but never the water that stands in the room.
 r.deep=()=>deepView(w,r);if(!r.enclosed){drawSeabed(w,r);drawSunken(w,r);drawWater(w,r)}if(!zone)w.flood?.draw(r);drawLimbs(w,r);drawDrops(w,r);drawGore(w,r);r.waves=zone?null:w.ripples
 w.town.draw(r,t);drawDoors(w,r);drawSails(w,r);drawFauna(w,r);drawAquatic(w,r);drawStorm(w,r);drawCourt(w,r);drawMortal(w,r);drawCoat(w,r);drawWashing(w,r);drawReckoning(w,r);drawMending(w,r);r.falling=!r.enclosed&&!zone&&!(lows.beck>.12)?FALLS:null;r.lows=zone?null:lows;drawSchool(w,r);drawThings(w,r);drawFlames(w,r);drawHold(w,r)
 w.timber.draw(r)
 if(w.dragon&&!r.enclosed){
    const a=w.dragon
    drawDragon(r,a,t,p,(x,z)=>w.land.floor(x,z))
    if(a.state==='hostile'&&a.cry>.09)r.draw(prop('lumen'),at(a.mouth,t*4,0,0,.234*a.cry),a.mouth,.47,1,false)
    if(a.state==='slain'&&!w.s.scaleTaken){
      const p=add(a.chest,v(-.642,.413,.031))
      r.draw(prop('seed'),at(p,t*1.84,.362,.311,.128),p,.21,1,false)
    }
 }
 if(r.gust)drawWind(w,r);if(!zone&&!r.enclosed)drawLeaves(w,r)
 if(w.trail||w.straws)drawTraces(w,r)
 drawHurled(w,r);drawWisps(w,r);drawSky(w,r);drawOffices(w,r);drawRite(w,r);drawWard(w,r);drawClasses(w,r)
 if(w.flashes?.length||w.edgeTrail?.length)drawStrikes(w,r)
 if(w.blasts||w.clouds)drawBlasts(w,r)
 if(w.suns||w.cast?.tool===18)drawSuns(w,r);drawDeepWater(w,r);r.nuke=w.suns?.length||w.surges?.length?()=>sunView(w,r):null
 drawMagic(w,r);drawRaises(w,r);drawMatter(w,r)
 // Under a closed sky the whole country goes dark and cold, except in a flash.
 if(!zone&&r.air.storm>.01){const s=r.air.storm*(1-.75*Math.min(1,r.air.flash));r.tone=r.tone.map((c,i)=>c*(1-s*[.27,.21,.16][i]))}
 // The flash dazzles: all else goes warm and dark for a moment.
 if(w.glare){const g=Math.min(1,w.glare);r.tone=r.tone.map((c,i)=>c*(1+[.1,-.1,-.24][i]*g))}
 if(!r.enclosed&&!room&&zone===0&&w.land.deck(eye.x,eye.z)==null){const cold=snowAt(eye.x,eye.z);if(cold<.5)drawRain(r,r.air);else drawSnow(r,cold*(.55+.45*(w.air?.storm||0)))}
 drawMarks(w,r);drawPatches(w,r);drawMark(w,r)
 let q=w.s.placement
 if(q){
   const offs=v(0,0,q.len*.5)
   r.draw(logMesh(),logTransform(sub(q.pos,offs),add(q.pos,offs),q.rad),point(q.pos),1.34)
 }
 const ground=(x,z)=>w.land.floor(x,z)
 drawBedding(w,r);drawStations(w,r);drawDrains(w,r);drawDeluge(w,r);drawArrows(w,r);drawWork(w,r);drawCamps(w,r);drawBags(w,r);drawEstates(w,r);drawLaw(w,r);drawGrowth(w,r)
 drawWorks(w,r);drawStonework(w,r);drawAltars(w,r);drawLoft(w,r);drawHaul(w,r);drawRegrow(w,r);drawLasso(w,r);drawWindowLight(w,r)
 const figure=a=>{if(view?.host===a){view.stand(r);return}if(a.hp>0&&a.fall){const p=a.fall.points[0],c=v(...p);if(r.visible(c,2.2)){const B=livingPose(a.fall);if(a.maim)drawMaim(r,a,B,c,a.maim.now);drawLiving(r,a,skinFor(a,B,(looks[a.role]||looks.mason).build),c,Math.hypot(c.x-r.cam.position.x,c.z-r.cam.position.z)<9*r.p.detail?1:0,0,2,true,1)}return}if(a.hp>0){
   // Behind closed doors nobody needs to be drawn.
   if(a.within&&!zone){const o=w.town.rooms.find(o=>o.id===a.within);if(o&&!o.breached&&!o.fallen&&o.shown!==r.frame&&r.open!==o&&r.enclosed!==o&&Math.abs(a.x-o.mid.x)<o.hx&&Math.abs(a.z-o.mid.z)<o.hz)return}
   if(a.role==='wolf'){const run=Math.min(1,(a.speed||0)/3.4);r.draw(critter('wolf',1),critterPose('wolf',{...a,run,strike:a.action==='strike'?Math.sin(PI*clamp((t-a.start)/(a.duration||1))):0},t,ground),v(a.x,a.y+.5,a.z),2,1,true,a.flash>t?1.7:1)}
   else if(a.tumble)drawTumble(r,a,t,ground,(r,a,skin,c)=>drawLiving(r,a,skin,c,Math.hypot(c.x-r.cam.position.x,c.z-r.cam.position.z)<9*r.p.detail?1:0,0,2,true,a.flash>t?1.7:1))
   else if(a===w.p.broom?.carry){}
   else if(!drawRisen(w,r,a,t,ground))drawPerson(r,a,t,ground)
 }else if(a.fall)drawFall(r,a,w)}
 for(const a of w.folk)if(w.forgiving)try{figure(a)}catch(e){fault(w,a,e)}else figure(a)
 for(let e of w.fxList){
   const size=e.s*(1-(e.age/e.life)**3)
   if(e.kind==='blood'){
    const dart=align(e.p,add(e.p,e.v),Z,0)
    dart.scale(v(size*.73,size*min(2.85,1+e.v.length()*.417),size*.66))
    r.draw(prop('blood'),dart,e.p,.2,1,false,1.32)
   }else r.draw(prop(e.kind==='dirt'?'soil':e.kind),at(e.p,e.age*12,e.age*8,0,v(size,size*1.45,size*.68)),e.p,.13,1,false,e.kind==='dirt'?.42:1)
 }
 for(let b of w.bolts){
   if(b.sun){drawSun(r,b.p,sunSize(b.charge||0),t,b.charge||0);continue}
   if(b.heavy){drawBall(r,b.p,ballSize(b),t,b.seed||1,b.charge||0,b.vel);continue}
   if(b.owner==='player'&&!b.frost){
    const back=b.vel.clone().normalize();for(let i=0;i<3;i++){const q=b.p.clone().addScaledVector(back,-.2*i);blaze(r,v(q.x,q.y-(b.heavy?.34:.2)+.03*i,q.z),(.5-.11*i)*(b.heavy?1.9:1),(.5-.1*i)*(b.heavy?1.8:1),i,true)}
    r.draw(prop('hit'),at(b.p,t*9,0,0,.07),b.p,.3,1,false);continue
   }
   let orb=prop(b.owner==='player'&&!b.frost?'hit':'ice')
   for(let i=0;i<7;i++){
    let pos=b.p.clone().addScaledVector(b.vel,-i*.009)
    if(!i)r.draw(prop(b.owner==='player'&&!b.frost?'cinder':'lumen'),at(pos,t*3.34,t*1.22,0,.173),pos,.32,1,false)
    else r.draw(orb,at(pos,0,0,0,.087-i*.011),pos,.3,1,false)
   }
 }
 if(view?.subject)(view.draw||drawTraveller)(w,r,view.subject)
 else if((!view||view.rider)&&!p.posing)firstPerson(w,r)
 r.end()
}
export const chapters=[
 {title:'Felling',id:'orr',start:0,end:9.89,frame:3.87},
 {title:'Splitting',id:'orr',start:13.46,end:17.68,frame:15.16},
 {title:'Hauling',id:'orr',start:17.23,end:26.31,frame:21.21},
 {title:'Building',id:'vale',start:13.31,end:24.75,frame:19.66},
 {title:'Cooking',id:'iva',start:3.65,end:11.81,frame:5.8},
 {title:'Eating',id:'una',start:.28,end:8.94,frame:4.95},
 {title:'Lodge',id:'vale',start:0,end:202,frame:125,pace:12},
 {title:'Healing',id:'edric',start:0,end:8.31,frame:5.46},
 {title:'Supper',id:'sera',start:.87,end:18.5,frame:8.2}
]
export function prepareScene(w,index){
 if(index===7&&!w.accident){
   w.accident=true
   let a=w.folk.find(a=>a.id==='edric')
   let b=w.timber.spawnLoad(v(a.x+1.65,a.y+.843,a.z+.22),{len:1.51,rad:.142,axis:v(0,0,1)},'accident')
   b.age=.6;b.vel.x=-7.36
 }
}
export function camera(w,chapter,aspect,orbit=0,lift=0,zoom=1){
 let {id,start,end}=chapters[chapter]
 let a=w.folk.find(a=>a.id===id),f=clamp((w.s.time-start)/(end-start)),t=w.s.time
 let target,offset,fov=47
 if(chapter===0){
   let fall=smooth(6.63,9.23,t)
   target=v(-4.75,1.071+fall*1.33,11.91+fall*2.19)
   offset=v(3.23+fall*4.32,.23+.45*fall,.98-1.3*f-.74*fall)
   fov=47+4*fall
 }else if(chapter===1){
   target=v(-3.51,.741+a.y,17.38);offset=v(.59+f*.65,1.01,3.06)
 }else if(chapter===2){
   target=v(a.x,a.y+.983,a.z-.14);offset=v(2.39,.494,-2.47+f*1.65)
 }else if(chapter===3){
   let hoist=smooth(20.82,23.42,t)
   target=v(-4.688-hoist*1.57,1.038+hoist*.54,a.z-1.14*hoist)
   offset=v(.987+hoist*4.755,.519+hoist*1.21,2.81+hoist*1.52)
 }else if(chapter===4){
   target=v(a.x-.259,1.19,a.z)
   offset=v(-1.518+f*.69,.48,2.056)
 }else if(chapter===6){
   target=v(-6.15,1.868,3.88)
   offset=v(7.74+f*.64,2.082,4.86-f*2.78)
   fov=46
   if(aspect<.96)offset.multiplyScalar(1.373)
 }else if(chapter===7){
   let healer=w.folk.find(a=>a.id==='rin')
   let h=smooth(.77,2.429,t)*.5
   target=mix(v(a.x,1.14,a.z),v(healer.x,1.14,healer.z),h)
   offset=v(2.81-f*.22,.486,-1.14+f*.37)
   if(aspect<.96)offset.multiplyScalar(1.18)
 }else if(chapter===8){
   // A single take from the cask end of the room follows the bowl down to
   // Bram's place setting, then moves in as he lifts the spoon.
   const carry=smooth(2.86,6.17,t),bite=smooth(6.76,10.71,t)
   target=mix(v(8.446,1.187,2.887),v(7.825,1.134,.802),carry)
   const eye=mix(v(10.318,1.646,1.88),v(9.716,1.743,-.511),carry)
   eye.x-=bite*.151;eye.z+=bite*.29;eye.y-=bite*.306
   offset=sub(eye,target)
   fov=(aspect<.98?68:55)-9*bite
 }else{
   target=v(3.521,1.07,7.48)
   offset=v(.973+f*.33,.28,-1.583)
 }
 if(aspect<.962)fov+=clamp((1-aspect)*28,0,18)
 let rot=orbit+.047*sin(f*PI)
 let travel=v(offset.x*cos(rot)+offset.z*sin(rot),offset.y+lift,offset.z*cos(rot)-offset.x*sin(rot)).multiplyScalar(zoom)
 let eye=add(target,travel);eye.y=max(eye.y,w.land.floor(eye.x,eye.z)+.21)
 return {eye,target,fov}
}
