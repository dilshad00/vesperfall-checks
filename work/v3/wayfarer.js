import {drapeCape,forgetCape,swingRings} from './cloth'
import {wearing,wearRole,capeCut} from './wardrobe'
import {SPADE,PICK,HOE} from './equipment'
import {reloading} from './bow'
import {burdenOf} from './carry'
import {tyingOf,whirlOf,flingOf} from './lasso'
import {stooping} from './craft'
import {swordMesh,armsTier,swordAway} from './shops'
import {STORMBLADE} from './swords'
import {drawBrand} from './brand'
import {skyAct,flexOf,drawAura,glideOf,drawCarried} from './ascend'
import {cycle} from './moves'
import {broomCamera,drawBroom} from './broom'
import {landing,rolling,drawn,climbAt,SLIDE} from './combat'
import {mountPose,drawMount} from './mount'
import {v,add,sub,mix,scale,xf,at,mul,align,PI,TAU,UP,X,Z,cos,sin,smooth,tint,clamp,dist,max,min,abs,atan2,approach,angleDiff,turn,lerp} from './core'
import {Mesh,MAT as M} from './mesh'
import {animatedPose,pose} from './motion'
import {acts,spinning} from './fight'
import {buildBody,bodyAt,skinFor,looks} from './body'
import {glade,gladePath} from './layout'
import {prop} from './props'
import {blaze} from './flames'
import {aboveCamera,ABOVE} from './above'
import {palmsOf} from './shoving'
import {sittingPose} from './sitting'

export function saddleSurface(m,x,z,floor){
 // Let the hem drape over the quarters before it clears the tail.
 const dx=x-m.seat.x,dz=z-m.seat.z
 const back=-dx*sin(m.yaw)-dz*cos(m.yaw)
 const side=dx*cos(m.yaw)-dz*sin(m.yaw)
 // The rear of the horse rises above the saddle on a steep descent.
 // Include the raised leather rim, rounded back and downhill pitch.
 const slope=back*Math.tan(m.pitch)+side*Math.tan(m.roll)
 const rim=.074-.157*smooth(.313,.493,back)
 const rump=.52*smooth(.739,1.126,back)
 return max(floor,m.seat.y+slope+rim-rump-.264*abs(side))
}

export function drawTraveller(w,r,traveller){
 const {p,s}=w
 if(p.unseen>s.time)return
 const ground=(x,z)=>{
   const floor=w.land.floor(x,z)
   if(traveller.mounted){
     return saddleSurface(traveller.mounted,x,z,floor)
   }
   if(traveller.y==null||traveller.air||traveller.y<floor+.086)return floor
   const foot={x,y:traveller.y,z}
   return w.timber.support(foot,.119,w.space.support(foot,.119))
 }
 let a=w.walker??={seed:6,role:'wayfarer',duration:1,start:0,hp:100}
 Object.assign(a,{heldBody:null,mounted:null,broom:null,wield:null,draw:0,raised:0,reload:null,burden:null,stoop:0,load:0,scrape:0,aim:0,start:0,duration:1,fight:null,moment:0,started:0,unarmed:false,going:0,ready:0,heft:null,turning:0,surge:0,landed:0,guard:0,roll:0,slide:0,swim:false,stepLength:0,climb:null,plant:0,rush:0,vy:0,drawn:1,touch:null,sky:null,fists:false},traveller)
 a.y=traveller.y??ground(a.x,a.z)
 a.stride=traveller.stride||0;a.gait=traveller.gait??1
 a.action=traveller.action||'walk'
 a.air=!!traveller.air
 a.run=clamp((traveller.speed-1.52)/3.11)
 a.blade=swordMesh(armsTier(s,'sword'));a.bowTier=armsTier(s,'bow')
 const worn=wearing(s),dress=wearRole(s);a.robe=worn.outer==='robe';a.plate=worn.outer==='plate';if(a.capeDye!==worn.dye.cape){a.capeDye=worn.dye.cape;forgetCape(a)}
 let posed=animatedPose(a,s.time,ground)
 if(a.mounted)drawMount(r,a.mounted,posed)
 if(a.broom)drawBroom(r,posed.frame,a.broom,s.time)
 w.castHand=posed.hands[0]?.clone()||null
 if(a.action==='weave'&&(a.wield===2||a.wield===9)&&!w.cast&&w.castHand){const q=w.castHand;for(let k=0;k<2;k++)blaze(r,v(q.x+.03*k,q.y-.02,q.z),.2-.05*k,.32-.07*k,k*2,false)}
 // Seen from inside, the head and the mantle would only be in the way.
 const inside=!!a.broom?.hide
 if(inside)for(const k of [2,15,21,22,23,26,27])posed.bones[k]=mul(posed.bones[1],at(v(0,.5,-.12),0,0,0,.001))
 if(a.robe||a.plate)swingRings(a,posed.bones,s.time,{x:.3,z:.1})
 r.draw(bodyAt(dress,a.mounted||r.p.detail<.7?1:2,posed.hold),skinFor(a,posed.bones,looks[a.role].build),a,2.21,1,buildBody(dress,0),1.2)
 if(!worn.cape)forgetCape(a)
 if(worn.cape&&!inside&&!a.swim){const k=s.zone===1?0:.3+5*(w.air?.storm||0)+1.6*(w.air?.rain||0);r.draw(drapeCape(a,posed.bones,ground,s.time,v(k,.1*k,.45*k),capeCut(worn.dye.cape),r.p.detail>=.7,a.robe?4:a.plate?2:0,a.plate?.034:0,w.space,a.broom?posed.frame:null),undefined,v(a.x,a.y+1,a.z),2.2,.71,true,1.2)}
 for(let item of posed.items)r.draw(item.mesh,item.matrix,a,2.4)
 if(p.broom?.carry)drawCarried(w,r,posed.root)
 if(p.tool===20)drawAura(w,r,posed.bones,posed.hands,posed.feet,a)
 if(armsTier(s,'sword')===STORMBLADE){const q=posed.items.find(i=>i.mesh===a.blade);if(q?.fist)drawBrand(w,r,q.matrix)}
}
export function lowCamera(w,x,z,aspect,offset=0,subject=null){
 let h=w.land.floor(x,z),narrow=aspect<.84
 let distance=narrow?6.36:8.22
 let lead=offset*distance
 const eye=v(x+lead,max(h+.67,w.land.floor(x+lead,z+distance)+.61),z+distance)
 const aim=v(x+lead,h+(narrow?2.715:3.406),z)
 return {eye,target:aim,fov:narrow?57:58,subject,focusDistance:distance}
}
export function titleCamera(w,aspect,time){
 // A continuous section of the walk is reserved for the moving title.
 const x=glade.x+.956*(time%38),z=gladePath(x),y=w.land.floor(x,z)
 const stride=(x-glade.x)/cycle(.956)
 const subject={x,y,z,yaw:PI/2,stride,stepLength:cycle(.956),gait:1,speed:.956}
 return lowCamera(w,x,z,aspect,aspect>1?-min(.37,.222*aspect):0,subject)
}
// How the traveller's body stands and what it does at this moment, whoever looks at it.
export function bodySubject(w){
 const p=w.p
 const speed=Math.hypot(p.vx||0,p.vz||0)
 const held=w.timber.held,sw=p.swing,carried=held||w.hold?.shoulder
 const act=fighting(w),subject={x:p.x,y:p.y,z:p.z,yaw:act?act.yaw:sw&&sw.tool<2?sw.face??p.yaw:carried||sw&&[SPADE,PICK,HOE].includes(sw.tool)?p.yaw:p.walkYaw??p.yaw,going:p.going||0,ready:p.ready||0,heft:p.heft||null,gait:p.walkWeight||0,stride:p.stride||0,stepLength:p.stepLength,speed,air:p.air,swim:!!p.swim,prone:p.prone||0,nose:p.nose||0}
 Object.assign(subject,{turning:p.turning||0,surge:p.surge||0,landed:landing(p,w.s.time),guard:p.guardWeight||0,
   roll:p.dodge?.kind==='roll'?rolling(p,w.s.time):0,rollAhead:p.dodge?.ahead||0,rollSide:p.dodge?.side||0})
 const now=w.s.time;if(!act)subject.touch=palmsOf(w)
 Object.assign(subject,{vy:p.vy,rush:p.rush||0,plant:p.plant||0,drawn:p.climb?drawn(p,now)*(1-smooth(0,.12,now-p.climb.born)):drawn(p,now),slide:p.slide?smooth(0,.16,now-p.slide.born)*(1-.6*smooth(SLIDE*.72,SLIDE,now-p.slide.born)):0,
   climb:p.climb?{f:climbAt(p.climb,now).f,edge:p.climb.to.y}:null})
 if(!act&&(p.climb||p.tying))subject.yaw=p.yaw
 if(p.slide)subject.yaw=atan2(p.slide.x,p.slide.z)
 Object.assign(subject,{heldBody:held,burden:burdenOf(w),stoop:stooping(w),tying:tyingOf(w),pull:!!p.pull,dragging:w.hold?.drag&&w.hold.goal?(w.hold.a?.fall?v(...w.hold.a.fall.points[w.hold.part]):w.hold.goal.clone()):null,whirl:whirlOf(w),fling:flingOf(w),load:p.load||0,scrape:p.scrape||0,wield:w.hold?.drag?null:sw?.tool??p.tool,draw:p.bow?.draw||0,raised:p.raised||0,reload:reloading(p,now),lastDraw:p.shotDraw??1,aim:w.pitch,move:sw?.move,start:sw?.born??0,duration:sw?.length??1,
   action:sw?(sw.tool===SPADE?sw.toss?'toss':'dig':sw.tool===PICK?'pick':sw.tool===HOE?'hoe':sw.tool>1?'weave':'swing'):held?'hold':'walk'})
 const cs=w.cast;if(cs&&(cs.on||cs.tool===9||cs.tool===18)&&!sw)Object.assign(subject,{wield:cs.tool,action:'weave',duration:1,start:now-(cs.on?.5:.27+.05*cs.charge)})
 if(sw&&[SPADE,PICK,HOE].includes(sw.tool)){
   const x=p.x+sin(p.yaw)*1.731,z=p.z+cos(p.yaw)*1.731
   subject.soilY=sw.soilY??(sw.soilY=w.land.floor(x,z)-p.y)
 }
 const sits=sittingPose(w);if(sits)Object.assign(subject,sits,{y:p.y,yaw:p.walkYaw,wield:0,drawn:0,ready:0,heft:null,touch:null,speed:0})
 if(p.mount){
   const rig=mountPose(p,w.s.time,(x,z)=>w.land.floor(x,z))
   Object.assign(subject,{mounted:rig,x:rig.seat.x,y:rig.seat.y-.946,z:rig.seat.z,
    yaw:rig.yaw,gait:0,air:false,speed,action:sw?(sw.tool>1?'weave':'swing'):'ride'})
 }
 // Blows, stances, throws and the pale hand: see fight.js.
 if(act)Object.assign(subject,{fight:act.name,moment:act.moment,started:act.born})
 if(swordAway(w)&&(p.tool===0)&&!sw)subject.unarmed=true;if(swordAway(w)&&act)subject.unarmed=act.name!=='hurl'||act.moment>=.355
 if(p.tool===20){subject.unarmed=true;subject.fists=!!act&&!acts[act.name]?.open;if(!act&&!sw&&!p.broom)Object.assign(subject,{wield:null,drawn:0,ready:0,heft:null})}
 if(p.broom?.sky)Object.assign(subject,{sky:{pitch:p.broom.pitch,roll:p.broom.roll+p.broom.spin,flex:flexOf(w)},gait:0,air:false,ready:0,heft:null,speed:0,touch:null,guard:0})
 return subject
}
const fighting=w=>{const p=w.p;if(p.broom?.sky){const s=p.swing?.act?p.swing:p.deed,b=p.broom,yaw=b.yaw;if(s?.act){const u=(w.s.time-s.born)/s.length;return {name:s.act,moment:acts[s.act].hold?u%1:clamp(u),born:s.born,yaw}}const [name,moment]=skyAct(w);return {name,moment,born:0,yaw}}if(p.dodge?.act&&!p.mount)return {name:p.dodge.act,moment:rolling(p,w.s.time),born:p.dodge.born,yaw:p.walkYaw??p.yaw};const s=p.swing?.act?p.swing:p.deed;if(!s||p.mount||p.broom||p.swim||p.climb||p.slide)return null;const u=(w.s.time-s.born)/s.length,m=acts[s.act].hold?u%1:clamp(u);return {name:s.act,moment:m,born:s.born,yaw:(s.face??p.yaw)+spinning(s.act,m)}}
const blank={seed:6,role:'wayfarer',duration:1,start:0,hp:100,heldBody:null,mounted:null,broom:null,wield:null,draw:0,raised:0,reload:null,burden:null,stoop:0,load:0,scrape:0,aim:0,turning:0,surge:0,landed:0,guard:0,roll:0,slide:0,swim:false,stepLength:0,climb:null,plant:0,rush:0,vy:0,drawn:1,touch:null,sky:null,fists:false,fight:null,moment:0,started:0,unarmed:false,going:0,ready:0,heft:null}
// Hands and blade as they are now, for everything that needs their true place.
export function figureOf(w){if(w.figureAt===w.number&&w.figure)return w.figure;const ground=(x,z)=>w.land.floor(x,z),q=bodySubject(w),a=Object.assign(w.figureBody??={},blank,q);a.y=q.y??ground(a.x,a.z);a.run=clamp((q.speed-1.52)/3.11);a.air=!!q.air;w.figureAt=w.number;return w.figure=pose(a,w.s.time,ground)}
export const steelOf=w=>figureOf(w).steel
export const handsOf=w=>figureOf(w).hands
export function travellerCamera(w,aspect){
 const p=w.p
 if(p.broom)return broomCamera(w,aspect)
 if(!p.view||w.s.zone)return null
 const subject=bodySubject(w),busy=w.timber.held||w.hold?.shoulder||p.swing||p.deed
 if(p.view===2&&!busy)return lowCamera(w,p.x,p.z,aspect,0,subject)
 if(p.view===ABOVE)return aboveCamera(w,aspect,subject)
 const origin=v(p.x,p.y+(p.mount?1.976:1.39),p.z)
 const ray=v(sin(p.yaw)*cos(w.pitch),-sin(w.pitch),cos(p.yaw)*cos(w.pitch))
 // While a spell is held the view swings wide, so that it can be seen.
 const casting=w.cast||w.curses?.length?1:0;p.aside=approach(p.aside||0,casting,.09,1)
 const shift=p.mount?.271:.737+.5*p.aside
 const offset=v(-cos(p.yaw)*shift,p.mount?.972:.286,sin(p.yaw)*shift)
 // Aiming, the view comes close over the shoulder.
 p.closer=approach(p.closer||0,p.deed?.act==='aim'?1:0,.11,1)
 const proposed=origin.clone().addScaledVector(ray,p.mount?-5.169:-3.19+.95*p.closer).add(offset)
 let eye=origin.clone()
 // Stop the boom in front of terrain and walls. Very tight corners fall back to first person.
 for(let j=1;j<=20;j++){
   let next=mix(origin,proposed,j/20)
   if(next.y<w.land.floor(next.x,next.z)+.25)break
   if(w.space.around(next.x,next.z,.179).some(o=>w.space.contact(next.x,next.z,next.y-.17,.34,.179,o)))break
   eye=next
 }
 if(eye.distanceTo(origin)<(p.mount?1.89:.7))return null
 let target=add(p.eye,scale(ray,p.mount?4.68:2.43)),fov=(aspect<.8?72:p.mount?57.5:58)-7*p.closer
 // A long throw is followed with the eye until it has struck.
 const h=w.hurled,far=h&&h.far>17&&h.phase!=='back'&&Math.hypot(p.vx,p.vz)<1.2&&!p.swing?.near?h.phase==='fly'?smooth(.22,.6,w.s.time-h.born):1-smooth(.35,.75,w.s.time-(h.rest??=w.s.time)):0
 if(far>.001){const d=h.p.distanceTo(eye);target=mix(target,add(eye,scale(sub(h.p,eye).normalize(),2.43)),far);fov=lerp(fov,clamp(1050/max(9,d),30,fov),far)}
 const g=glideOf(w);if(g){eye=add(eye,g);target=add(target,g)}
 return {eye,target,fov,subject,follow:true}
}
