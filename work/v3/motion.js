import {swingRings} from './cloth'
import {clod} from './dirt'
import {laid} from './homelife'
import {spellModel,sparkModel} from './equipment'
// Fire and the curse are drawn as light round the hand, not as a thing in it.
const hot=k=>k===2||k===9||k===7||k>=10
import {Quaternion,Matrix4,v,X,UP,Z,at,add,sub,scale,mix,clamp,lerp,sin,cos,abs,PI,TAU,max,min,sqrt,xf,align,mul,dist,ease,smooth,atan2,point,tint} from './core'
import {bodyKeys,shielded} from './duel'
import {kinds} from './things'
import {painted,steel} from './arms'
import {coilMesh} from './lasso'
import {bodyFor,ownCut,ownCast} from './moves'
import {Mesh} from './mesh'
import {bareRole,buildBody,drawLiving,bodyAt,skinFor,looks,UPPER,FORE,THIGH,CALF,SHOULDER} from './body'
import {logTransform,logMesh,prop} from './props'
import {tasks,labour} from './work'
import {sheathing,hanging,phases} from './sheath'
import {archer,bowMesh} from './bow'
import {gear} from './gear'
import {lame,gone,useless,crutch,drawMaim,withoutFingers} from './maim'
import {flexed,stage,acts} from './fight'
import {hold,tucked} from './gait'
import {FIST} from './swords'
const stagePad={},rivals=['slash','back','over']
// Those who fight against him strike with the same whole body. Their blow lands at the moment peak,
// so its curve is stretched to fit: long to read before it, quick after.
function rival(a,time,peak){
 if(a.action!=='strike'||a.quadruped||!['guard','soldier','bandit'].includes(a.role)||a.disarmed||a.mounted||a.maim)return null
 const f=clamp((time-(a.start||0))/(a.duration||1)),n=rivals[Math.floor((a.start||0)*7+(a.seed||0))%3],[h0,h1]=acts[n].hit,mid=(h0+h1)/2,wind=h0*.8,u=f<peak-.12?wind*smooth(0,peak-.14,f):f<peak?wind+(mid-wind)*(f-peak+.12)/.12:mid+(1-mid)*((f-peak)/(1-peak))**.9
 return stage(n,u,stagePad)
}

export const contact={fell:.53,buck:.53,hammer:.47,strike:.49,stir:.5,serve:.76,eat:.66,take:.98,drop:.98,mend:.65}
export const actionPhase=(a,t)=>clamp((t-a.start)/(a.duration||1))
export function joint(start,end,L1,L2,hint){
 const axis=sub(end,start),d=clamp(axis.length(),abs(L1-L2)+.001,L1+L2-.0001)
 axis.normalize()
 let bend=hint.clone().addScaledVector(axis,-hint.dot(axis))
 if(bend.lengthSq()<.000001)bend=v().crossVectors(axis,X)
 let s=.5*(d+(L1*L1-L2*L2)/d)
 return start.clone().addScaledVector(axis,s).addScaledVector(bend.normalize(),sqrt(max(0,L1*L1-s*s)))
}
// An arm turned from how it hangs into where it points, without twisting about its own length, and the
// forearm carried on from there: so the sleeve bends at the elbow and never wrings.
const swingQ=new Quaternion(),swingM=new Matrix4()
export function limbs(side,S,E,W,L1,L2){
 const d0=v(side*.47,-.88,.05).normalize(),d1=sub(E,S).normalize(),d2=sub(W,E).normalize(),hint=Z.clone();hint.applyMatrix4(swingM.makeRotationFromQuaternion(swingQ.setFromUnitVectors(d0,d1)));const a=align(S,E,hint,L1);hint.applyMatrix4(swingM.makeRotationFromQuaternion(swingQ.setFromUnitVectors(d1,d2)));return [a,align(E,W,hint,L2)]
}
function arc(t,peak,hold=.055){
 let up=smooth(0,peak-.24,t),hit=smooth(peak-.24,peak,t),recover=smooth(peak+hold,1,t)
 return [up,hit,recover]
}
// Fraction of the gait spent on a planted foot controls stride length.
// In stance the heel retreats by the same distance the body has advanced.
function stride(u,run,length){
 u-=Math.floor(u)
 const stance=lerp(.582,.362,run),span=min(.467,length*stance*.5)
 if(u<stance){
   const f=u/stance,roll=.272*smooth(.67,1,f)-.169*(1-smooth(0,.194,f))
   return [span-f*2*span,roll>0?.125*roll:-roll*.034,roll]
 }
 const f=(u-stance)/(1-stance),rise=sin(PI*f)
 return [lerp(-span,span,ease(f))-.103*run*rise,lerp(.034,.006,f)+rise*(.116+run*.219)*(1.23-.48*f),lerp(.272,-.169,ease(f))+.524*run*rise]
}
function clip(a,b,cap){
 let d=a.distanceTo(b)
 return d<=cap?b:mix(a,b,cap/d)
}
function lineOfTool(origin,point,axis=Z){
 return align(origin,point,axis,0)
}
const invY=v(0,-1,0)
const qA=new Quaternion(),qB=new Quaternion()
export function pose(a,time,ground=()=>0){
 if(a.robe===undefined)a.robe=!!(looks[a.role]?.female||['king','sage','wraith','mage','priest'].includes(a.role))
 let action=a.action||'idle',f=actionPhase(a,time),breath=sin(time*2.67+(a.seed||0))
 let items=[],bones=[],root=a.prone>.02?mul(at(v(a.x,a.y+1.05,a.z),a.yaw,a.prone*(1.3+(a.nose||0)),a.prone*.12*Math.sin(time*1.7)),at(v(0,-1.05,0))):at(v(a.x,a.y,a.z),a.yaw,0,0,a.size||1)
 // Held by somebody: the place is the other's arms, however he flies.
 if(a.cradle)root=a.cradle.clone()
 if(a.sky)root=mul(at(v(a.x,a.y+.95,a.z),a.yaw,a.sky.pitch,a.sky.roll),at(v(0,-.95,0)))
 if(a.broom)root=mul(at(v(a.x,a.y+.9,a.z),a.yaw,a.broom.pitch,a.broom.roll),at(v(0,-.9,0)))
 if(a.roll>0){
   // The clip turns the body over. Only the way it goes has to be right.
   root=at(v(a.x,a.y,a.z),a.yaw+(a.role==='wayfarer'?0:atan2(a.rollSide||0,a.rollAhead??1)),0,0,a.size||1)
 }
 let world=m=>mul(root,m),inverse=root.clone().invert()
 let local=p=>xf(inverse,point(p))
 let goal=a.focus?local(a.focus):v(0,1,.95)
 let step=a.stride||0,weight=a.gait||0
 let walk=sin(TAU*step),sway=cos(TAU*step),swingArm=sin(TAU*(step+.194)),hipYaw=-weight*swingArm*.121
 let crouch=0,lean=.034,twist=-hipYaw*.83,roll=weight*.053*sway,lateral=.041*sway*weight,forward=0
 let height=.946-.037*weight*(.5+.5*cos(TAU*(step*2-.031)))+.006*breath
 const run=a.run||0
 const length=a.stepLength||1.087
 if(weight){
   const push=sin(TAU*(step*2-.284))
   height+=weight*(.01+.036*push*run-.041*run)
   lateral=.043*weight*cos(TAU*(step-.185))*(1-.37*run)
   lean+=weight*(.053+run*.161)
   twist+=weight*swingArm*.107*run
 }
 if(a.role==='wayfarer'){
   const swing=sin(TAU*(step+.172)),rise=sin(TAU*(step*2-.301))
   height+=weight*(.003+rise*.013)
   hipYaw=-swing*.112*weight
   twist=swing*(.111+.127*run)*weight
   roll=.051*weight*cos(TAU*(step+.077))
   lean=.037+.074*weight+.182*run
   lateral=.043*cos(TAU*(step+.03))*weight
 }
 let headYaw=sin(time*.69+(a.seed||0)*4)*.19,headPitch=-.015+.027*breath
 let seat=action=='eat'||action=='sit'||action==='waiting'||action==='rest'||action==='study'?1:action=='seating'?ease(f):action=='stand'?1-ease(f):0
 let carry=a.carry||null,tool=null,tip=null,bowl=null,food=false,log=null,toolBase
 let stow=null,carried=false,grip=[null,null],footWidth=.136,stagger=.073
 let s=looks[a.role]||looks.mason,turnBias=0
 let care=a.inCare&&!a.actionLocked
 const wound=a.injury,part=wound?.part||'right arm'
 const hurt=wound&&a.hp<89
 const dressed=(a.bandagedUntil||0)>time
 const injuryAge=wound?time-wound.at:10
 const flinch=wound&&a.hp>0?sin(PI*clamp(injuryAge/.368))*wound.force:0
 const woundSide=part.startsWith('right')?-1:1
 let free=null
 function item(name,m){items.push({mesh:typeof name=='string'?name==='sword'||name==='axe'?steel(name):prop(name):name,matrix:world(m)})}
 if(a.look){
  let u=local(a.look)
  headYaw=clamp(atan2(u.x,u.z),-.88,.88)
  headPitch=clamp(atan2(1.64-u.y,max(.2,Math.hypot(u.x,u.z))),-.42,.49)
 }
 if(action==='brace'&&a.gust){
   const amount=sin(PI*clamp((time-a.gust.born)/.546))*a.gust.strength
   const relative=cos(a.yaw)*a.gust.z+sin(a.yaw)*a.gust.x
   const side=cos(a.yaw)*a.gust.x-sin(a.yaw)*a.gust.z
   crouch=.094+.124*amount;lean=.077+.382*relative*amount
   roll=-side*amount*.272;headPitch=-.153*relative*amount
   grip[0]=v(-.387,1.053+.278*amount,.311)
   grip[1]=v(.369,1.134+.188*amount,.276)
   stagger=.124+.163*amount
 }else if(action==='cover'){
  const guard=.63+.37*sin(time*3+a.seed)
  crouch=.219+.107*guard;lean=.468;headPitch=-.357
  grip[0]=v(-.252,1.283+.05*guard,.413)
  grip[1]=v(.213,1.249+.066*guard,.416)
  roll=.083*sin(2.51*time)
 }else if(care){
  lean=.137+.038*breath;headPitch=.341;headYaw=-.16;roll=.033*sin(time*2)
  grip[0]=v(.156,1.117,.323)
  grip[1]=v(-.112,1.015,.269)
  if(a.role==='guard')item('sword',at(v(-.247,.965,-.071),0,-2.556,-.058))
 }else if(action=='mend'){
  let reach=smooth(.03,.26,f)*(1-smooth(.81,.97,f)),angle=f*TAU*2.21
  let z=clamp(goal.z-.391,.326,.592)
  grip[0]=mix(v(-.197,1.197,.213),v(-.086+.059*sin(angle),1.172+.074*cos(angle),z+.018*cos(angle)),reach)
  grip[1]=mix(v(.208,1.085,.208),v(.066,1.057+.017*cos(angle),z+.036),reach)
  if(goal.y<.96){
   crouch=.39*reach;lean+=.29*reach
   for(let q of grip)q.y-=(1.1-goal.y)*reach
  }else for(let q of grip)q.y+=(goal.y-1.11)*reach*.84
  item('roll',at(add(grip[0],v(.067,-.013,.04)),0,.24*sin(angle),.474*cos(angle)))
  lean=.094+.227*reach;headPitch=.241;headYaw=-.044*cos(angle)
 }else if(action=='fell'||action=='buck'||action=='hammer'||action=='strike'){
  let hammer=action=='hammer',attack=action=='strike',buck=action=='buck'
  let peak=contact[action],[rise,hit,back]=arc(f,peak)
  let prep=rise*(1-hit),follow=hit*(1-back),main=rise*(1-back)
  footWidth=.201;stagger=.208
  let L=hammer?.395:attack?1.1:.68,edge=hammer?.109:attack?0:.168
  let axeAngle=buck?2.42:hammer?1.39:attack?1.54:.56
  let chop=action==='fell',azimuth=chop?-.96:0,bank=chop?-1.81:0
  let angle=lerp(lerp(lerp(.86,hammer?-.35:-.92,rise),axeAngle,hit),.86,back)
  let around=lerp(-.12,azimuth,follow),theta=lerp(.18,bank,follow)
  let ready=hammer?v(-.287,1.096,.33):v(-.13,1.071,.468)
  let wind=hammer?v(-.255,1.528,.35):v(-.301,1.715,.385)
  let off=hammer?.076:.135
  let final=at(v(),azimuth,axeAngle,bank)
  let contactPoint=sub(goal,xf(final,v(0,L-off,edge)))
  let loc=mix(mix(mix(ready,wind,rise),contactPoint,hit),ready,back)
  if(chop){loc.x-=.096*4*follow*(1-follow);loc.z-=.13*4*follow*(1-follow)}
  let rot=at(v(),around,angle,theta)
  toolBase=sub(loc,xf(rot,v(0,off,0)))
  tool=rot.setPosition(toolBase)
  grip[0]=loc
  if(!(hammer||attack))grip[1]=xf(tool,v(0,lerp(.352,.294,hit)+rise*(1-hit)*.084-back*.014,0))
  else grip[1]=mix(v(.27,.92,.12),v(.34,1.21,.227),main)
  tip=xf(tool,v(0,L,edge))
  if(!attack||a.role==='wolf')item(hammer?'hammer':'axe',tool)
  const recoil=smooth(peak,peak+.058,f)*(1-smooth(peak+.061,peak+.23,f))
  lean=.075-.137*prep+follow*(buck?.76:hammer?.18:.373)-.059*recoil
  turnBias=.33*(1-follow)-.26*follow+.163*prep-.108*recoil
  twist=turnBias*.78;roll=-.108*prep+.075*follow+.031*recoil
  lateral+=-.074*prep+.071*follow
  hipYaw+=turnBias*.396
  crouch=follow*(buck?.327:hammer?.034:.077)+.081*prep+.032*recoil
  if(buck){lean-=follow*clamp(goal.y-.35)*.46;crouch-=follow*clamp(goal.y-.44)*.315}
  if(hammer)clampHammer()
  function clampHammer(){let d=max(0,1.12-goal.y);crouch+=follow*d*.67;lean+=follow*d*.37}
  forward=follow*(buck?.094:.041)
  headPitch=clamp((1.57-goal.y)*.42,-.16,.72)-lean*.73;headYaw=-twist*.68
 }else if(action==='hoist'){
   // One hand grips the straight section while the other returns to the top.
   const phase=f*3
   for(let i=0;i<2;i++){
     let u=(phase+.5*i)%1,pull=smooth(0,.56,u)-smooth(.57,.985,u)
     let release=smooth(.53,.69,u)*(1-smooth(.88,.99,u))
     grip[i]=v((i?1:-1)*(.019+.141*release),1.756-.752*pull,goal.z-.026-.109*release)
   }
   const tension=.5-.5*cos(TAU*phase*2)
   crouch=.09*tension;lean=.086-.151*tension;forward=.037
   headYaw=.077*sin(f*TAU);headPitch=-.38+.114*tension;twist=sin(TAU*phase)*.108
   footWidth=.181;stagger=.199
 }else if(action=='take'||action=='haul'||action=='drop'||carry){
  let load=carry||a.load||{len:1.66,rad:.124},lift=action=='take',down=action=='drop'
  let weightOnFloor=lift?1-smooth(.24,.86,f):down?smooth(.05,.69,f):0
  let reach=lift?smooth(0,.22,f):down?1-smooth(.76,1,f):1
  let work=weightOnFloor*reach,unit=load.len*.5
  let dir=load.axis&&a.focus?sub(local(add(point(a.focus),point(load.axis))),goal).normalize():X
  if(dir.x<0)dir=scale(dir,-1)
  let p=v(-.045*walk*weight,1.14-.037*abs(walk)*weight+.018*breath,.377+.019*weight*sway)
  let center=mix(p,goal,weightOnFloor)
  let axis=mix(X,dir,weightOnFloor).normalize()
  axis.y+=.041*sway*weight*(1-weightOnFloor);axis.z+=.052*walk*weight*(1-weightOnFloor);axis.normalize()
  let left=center.clone().addScaledVector(axis,-unit),right=center.clone().addScaledVector(axis,unit)
  let rad=load.rad
  item(logMesh(),logTransform(left,right,rad))
  log={a:xf(root,left),b:xf(root,right),rad,len:load.len}
  for(let j=0;j<2;j++){
    let grasp=center.clone().addScaledVector(axis,(j?1:-1)*min(.294,unit*.70))
    grasp.y-=rad*(.83-1.074*work);grasp.z-=rad*.22
    grip[j]=mix(v(j?.28:-.28,1.01,.18),grasp,reach)
  }
  let low=clamp(1.18-goal.y,0,1.02)
  let brace=lift?smooth(.174,.41,f)*(1-smooth(.446,.723,f)):0
  crouch=low*.48*work+.067*brace+.034*weight;lean=-.055+low*1.08*work+.059*brace
  roll+=.039*weight*sway
  footWidth=.202;forward=clamp(.085+(goal.z-.76)*.93,.05,.322)*work
  headPitch=.11+.08*work;headYaw*=.28;twist*=.36
 }else if(action==='collect'||action==='lay'){
  // Fingers close before the bowl leaves the counter. Release it with a short
  // pause on the tabletop, then bring the hands back without dragging it.
  const pickup=action==='collect'
  const stretch=pickup?1-smooth(.254,.931,f):smooth(.035,.629,f)
  const grasp=pickup?smooth(.0,.241,f):1-smooth(.696,.979,f)
  const weight=stretch*grasp
  const tray=v(.07,1.073,.397)
  const center=mix(tray,goal,stretch)
  center.y+=sin(stretch*PI)*.084
  item('stew',at(center))
  for(let i=0;i<2;i++){
    const side=i?1:-1
    const closed=add(center,v(side*.106,.027,-.021))
    grip[i]=mix(v(side*.262,.953,.146),closed,grasp)
  }
  lean=.043+weight*(pickup?.159:.487)
  forward+=weight*(pickup?.026:.107);crouch+=weight*(pickup?.038:.192)
  headPitch=.143+.16*weight;twist*=1-weight
  stagger=.147;footWidth=.169
 }else if(action==='waiting'){
  for(let i=0;i<2;i++)grip[i]=v(i?.156:-.156,.708+.012*breath,.196)
  lean=.068+.019*breath
 }else if(action==='warm'){
  for(let i=0;i<2;i++)grip[i]=v(i?.181:-.181,1.024+.041*sin(time*1.419+i),.547)
  lean=.207;headPitch=.195
 }else if(action=='service'||action=='portion'){
  let u=action=='portion'?smooth(.08,.718,f):0
  let center=mix(v(.07+.019*sway*weight,1.073-.021*weight*abs(walk),.397),goal,u)
  item('stew',at(center))
  for(let i=0;i<2;i++)grip[i]=add(center,v(i?.104:-.102,.027,-.021))
  lean=.037+.56*u;forward=.08*u;headPitch=.232
 }else if(action=='stir'||action=='serve'){
  let u=TAU*f,pass=action=='serve'?smooth(.32,.76,f)*(1-smooth(.79,1,f)):0
  let lift=action=='serve'?smooth(.01,.35,f)*(1-smooth(.79,1,f)):0
  let hand=v(-.143+.076*cos(u),1.28+.037*sin(u*2)+lift*.157,.451+.078*sin(u))
  let end=add(goal,v(.156*cos(u),-.078+.035*sin(u),.15*sin(u)))
  end.y+=.29*lift;end=mix(end,v(.273,1.283,.471),pass)
  let dir=sub(end,hand).normalize()
  hand=end.clone().addScaledVector(dir,-.529)
  toolBase=hand.clone().addScaledVector(dir,-.103)
  tool=lineOfTool(toolBase,end,X)
  tip=xf(tool,v(0,.63,0));item('ladle',tool)
  grip[0]=hand
  if(action=='serve'||action=='service'){
    bowl=v(.264,1.058,.432)
    item(action=='service'||f>.63?'stew':'bowl',at(bowl))
    grip[1]=add(bowl,v(.073,-.016,-.032))
  }else grip[1]=v(.234,1.056,.104)
  lean=.24+.058*sin(u);twist=.09*cos(u);headPitch=.363;headYaw=.09*sin(u)
 }else if(action=='eat'||action=='sit'){
  let spoon=smooth(.375,.638,f)*(1-smooth(.748,.97,f))
  lean=.16+.059*cos(f*TAU)+.067*spoon
  headPitch=.224-.148*spoon+.033*sin(f*TAU*3);headYaw=.036*sin(TAU*f)
 }else if(action==='rest'){
  // Hands on the knees, a slow look about.
  const s=sin(time*.5+(a.seed||0)*2);grip[0]=v(-.15,.68,.4);grip[1]=v(.15,.68+.01*s,.39);lean=.09+.03*s;if(!a.look){headPitch=.1+.06*s;headYaw=.3*sin(time*.23+(a.seed||0))}
 }else if(action==='study'){
  const d=.01*sin(time*1.9+(a.seed||0));grip[0]=v(-.128,.86+d,.4);grip[1]=v(.128,.86+d,.4);item('book',at(v(0,.885+d,.42),0,-.62));lean=.12;headPitch=.46;headYaw=.04*sin(time*.7)
 }else if(action=='read'||action=='cast'){
  let read=action=='read',up=smooth(0,.4,f)*(1-smooth(.76,1,f))
  for(let j=0;j<2;j++)grip[j]=v((j?1:-1)*(read?.128:.24),read?1.235:1.07+up*.316,read?.41:.34+up*.235)
  if(read){
    const drift=.014*sin(time*2.43+a.seed)
    for(let q of grip)q.y+=drift
    item('book',at(v(0,1.26+drift,.428),0,-.45+.018*breath))
  }
  headPitch=read?.39:.13;headYaw=0;lean=.13
 }else if(action==='fish'){
   // A slow lift of the rod now and then, with the float riding the swell.
   const wait=time*.23+(a.seed||0),lift=smooth(.9,.96,wait%1)*(1-smooth(.97,1,wait%1)),bob=.012*sin(time*1.7)
   grip[0]=v(-.11,1.02+.11*lift+bob,.34);grip[1]=v(.13,.95+.05*lift+bob,.23)
   const dir=v(.08,.5+.42*lift,.87).normalize(),butt=sub(grip[0],scale(dir,.08))
   tool=lineOfTool(butt,add(butt,dir),X);item('rod',tool)
   const end=xf(tool,v(0,2.55,0)),drop=max(.4,end.y+a.y+.68+.05*sin(time*1.3))
   item('line',at(end,0,.02*sin(time*.9),.02*cos(time*.7),v(1,drop,1)))
   lean=.05-.11*lift;crouch=.05;stagger=.17;footWidth=.17;headPitch=.24-.2*lift;headYaw=.1*sin(time*.3)
 }else if(tasks[action]&&!tasks[action].clip){
   const q=tasks[action],K=labour(action,time,a.seed||0,a.style||0,weight,step);if(K.r)grip[0]=K.r;if(K.l)grip[1]=K.l
   lean=K.lean;roll+=K.roll;headPitch=K.head-.3*K.lean
   if(!a.look||K.turned)headYaw=K.look
   if(q.walk){twist*=.35}else{twist=K.twist;hipYaw=K.hip;crouch+=K.crouch+(q.low||0);lateral=K.lat;forward=K.fwd;footWidth=q.stand[0];stagger=q.stand[1]}
   for(const [m,o] of K.items)item(m,o)
 }else if(action==='sweep'){
   const s=sin(time*2.6+(a.seed||0)),c=cos(time*2.6+(a.seed||0))
   grip[0]=v(-.05+.12*s,1.17,.3);grip[1]=v(.05+.2*s,.86+.03*c,.44)
   const dir=sub(grip[1],grip[0]).normalize();tool=lineOfTool(sub(grip[0],scale(dir,.1)),add(grip[0],dir),X);item('broom',tool)
   lean=.2+.03*c;twist=.24*s;hipYaw=.1*s;lateral+=.03*s;headPitch=.32;stagger=.12+.05*s;footWidth=.17
 }else if(action==='crate'){
   const y=1.02+.02*abs(sway)*weight
   item('case',at(v(.01*sway*weight,y,.42),0,.04*sin(TAU*step*2)*weight))
   for(let i=0;i<2;i++)grip[i]=v(i?.25:-.25,y-.08,.39)
   lean=-.07;headPitch=.05;twist*=.3
 }else if(action==='kneel'){
   const s=sin(time*1.9+(a.seed||0));crouch=.5;lean=.4;headPitch=.36;stagger=.3;footWidth=.17
   grip[0]=v(-.14+.05*s,.62,.47);grip[1]=v(.15,.6+.03*s,.44)
 }else if(action==='pray'){
   // Palms together before the breast, head bowed.
   crouch=.5;lean=.12;headPitch=.42+.03*breath;stagger=.3;footWidth=.17;grip[0]=v(-.022,.86+.006*breath,.33);grip[1]=v(.022,.86+.006*breath,.33)
 }else if(action==='mourn'){
   // Head bowed, one hand folded over the other.
   lean=.07;headPitch=.46+.03*breath;headYaw=.05*sin(time*.4+(a.seed||0));grip[0]=v(-.035,.98,.255);grip[1]=v(.045,.965,.27);roll=.014*sin(time*.7+(a.seed||0))
 }else if(action==='bear'){
   // One end of a stretcher.
   grip[0]=v(-.3,.8,.06);grip[1]=v(.3,.8,.06);lean=.09;twist*=.25
 }else if(action==='delve'){
   const u=(time*.44+(a.seed||0)*.3)%1,down=smooth(.08,.27,u)*(1-smooth(.34,.52,u)),toss=smooth(.46,.64,u)*(1-smooth(.76,.96,u))
   grip[0]=v(-.13-.05*toss,1.14-.26*down+.16*toss,.27+.06*down);grip[1]=v(.13+.14*toss,.8-.3*down+.36*toss,.52+.1*down)
   const dir=sub(grip[1],grip[0]).normalize();tool=align(sub(grip[0],scale(dir,.05)),add(grip[0],dir),X,0);item('spade',tool)
   lean=.24+.26*down-.06*toss;crouch=.08+.17*down;twist=.12-.42*toss;headPitch=.3;stagger=.22;footWidth=.18
 }else if(action==='practise'){
   // Gather a spark between the hands, then throw it. School.js draws the spark.
   const u=(time*.36+(a.seed||0)*.31)%1,wind=smooth(.06,.4,u)*(1-smooth(.47,.55,u)),out=smooth(.47,.55,u)*(1-smooth(.68,.9,u))
   grip[0]=v(-.2+.1*wind,1.02+.33*wind+.36*out,.24+.1*wind+.42*out);grip[1]=v(.22-.12*wind,1+.26*wind+.05*out,.22+.12*wind);lean=.03-.07*wind+.14*out;twist=.3*wind-.34*out;stagger=.16;footWidth=.17;headPitch=.02
 }else if(action==='plank'){
   // A long board on the right shoulder, steadied with one hand.
   item(board(),at(v(-.2,1.505+.012*abs(sway)*weight,.12),0,-.05,0));grip[0]=v(-.21,1.44,.42);lean=.03;roll=.03;headYaw=.12
 }else if(action==='toast'){
   const u=(time*.16+(a.seed||0)*.37)%1,up=smooth(.3,.42,u)*(1-smooth(.56,.68,u))
   grip[0]=mix(v(-.19,1.05,.31),v(-.05,1.46,.2),up);item('mug',at(add(grip[0],v(.03,.02,.03)),0,-.75*up))
   headPitch=-.18*up+.05;lean=.03-.05*up;headYaw=.3*sin(time*.41+(a.seed||0))
 }else if(!a.lost&&!a.disarmed&&(a.role=='guard'||a.role==='soldier'||a.role==='bandit')||!a.lost&&(a.role=='forester'||a.role=='mason')){
  let held=a.role=='guard'||a.role==='soldier'||a.role==='bandit'?'sword':a.role=='mason'?'hammer':'axe'
  let hand=grip[0]=v(-.296,.959-.028*abs(walk)*weight,.209-.229*swingArm*weight)
  const g=shielded(a)?0:a.block||0
  if(g>.01)grip[0]=hand=mix(hand,v(-.187,1.262,.461),g)
  tool=at(hand,lerp(-.42,.12,g),lerp(held=='sword'?1.67:2.52+.25*walk*weight,.17,g),lerp(.22,-1.04,g))
  item(held,mul(tool,at(v(0,held=='sword'?0:-.299,0))))
 }else if(!a.lost&&(a.role=='sage'||a.role=='king')){
   let hand=grip[0]=v(-.382,1.1+.085*abs(walk)*weight,.253-.184*swingArm*weight)
   item('staff',at(hand,.03,.07))
 }
 if(action==='unearth'){
   // Out of the grave. a.sink is how deep the feet still are, so the ground lies
   // at height S before the body. First one hand breaks through, then the other;
   // they claw the earth away, press on the edge, and lift the rest after them.
   const S=-(a.sink||0),u=f
   crouch=0;height=.946;hipYaw=0;lateral=0;roll=.03*sin(time*7)*(1-smooth(.75,.95,u))
   lean=.05+.2*smooth(.5,.62,u)+.42*smooth(.64,.76,u)-.6*smooth(.86,.99,u);twist=.16*sin(u*58)*smooth(.28,.34,u)*(1-smooth(.54,.6,u))
   headPitch=-.55*smooth(.44,.54,u)*(1-smooth(.6,.74,u))+.3*smooth(.62,.8,u)*(1-smooth(.88,1,u));headYaw=.42*sin(time*8)*smooth(.5,.55,u)*(1-smooth(.62,.7,u))+.3*sin(time*1.4)*smooth(.92,1,u)
   for(let j=0;j<2;j++){
    const side=j?1:-1,up=j?smooth(.185,.25,u):smooth(.09,.135,u),claw=smooth(.27,.33,u)*(1-smooth(.545,.6,u)),press=smooth(.55,.62,u),done=smooth(.85,.97,u)
    // A stroke: over the top, down into the soil, outwards.
    const c=(u*27+j*.5)%1,pull=smooth(.35,.95,c),over=sin(PI*clamp(c/.4)),reach=v(side*(.13+.02*sin(time*13+j)),lerp(S-.6,S+.56+.035*sin(time*17+j*2),up),.12+.06*sin(time*9+j))
    const dig=v(side*lerp(.07,.4,pull),S+.13+.2*(1-smooth(.3,.6,u))+.27*over-.07*pull,lerp(.44,.2,pull)),lay=v(side*.4,S+.09,.3-.24*smooth(.72,.86,u)),rest=v(side*.3,.93,.06)
    grip[j]=mix(mix(mix(reach,dig,claw),lay,press),rest,done)
   }
 }
 if(action==='ascend'){
   // Held up by the light: arms drift outwards, the head falls back, the feet hang.
   const br=sin(time*1.1);height=.946;lean=-.16+.03*br;crouch=0;hipYaw=0;lateral=0;twist=.05*sin(time*.7);roll=.03*sin(time*.9);headPitch=-.38+.05*br;headYaw=.08*sin(time*.6)
   grip[0]=v(-.47,.98+.05*br,.06+.03*sin(time*.8));grip[1]=v(.47,.98+.05*sin(time*1.1+.6),.05+.03*sin(time*.9+1))
 }
 if(action==='embrace'){
   // Arms round the other, and a slow rocking from foot to foot.
   grip[0]=v(-.13,1.3+.012*breath,.44);grip[1]=v(.13,1.2+.012*breath,.46);lean=.1;roll=.03*sin(time*1.1);headYaw=.3;headPitch=.12
 }else if(a.undead?.kind==='restless'&&(action==='walk'||action==='idle')){
   // Reaching for whatever is warm.
   const s=(a.seed||0)*2.3;grip[0]=v(-.2,1.22+.05*sin(time*1.3+s),.52);grip[1]=v(.24,1.02+.08*sin(time*1.7+s+1),.46);lean+=.17;roll+=.07*sin(TAU*step);twist+=.12*sin(time*.9+s);headYaw=.24*sin(time*.6+s);headPitch=.16
 }
 if(a.role==='wayfarer'){
   const swing=sin(TAU*(step+.19))
   for(let j=0;j<2;j++){
    let side=j?1:-1
    grip[j]=v(side*(.267+.036*weight),height-.019+.077*weight*abs(swing)+.213*run,.069+side*(.238+.19*run)*swing*weight)
    if(a.air)grip[j]=v(side*.536,height+.182+.06*side,.267+side*.11)
   }
   headPitch=-lean*.56+.028*breath
   headYaw=sin(time*.704)*.121-twist*.89
   if(a.air){lean=.24;headPitch=-.129}
   if(!a.mounted&&!a.broom){
    const pace=min(1,.32+run)*weight
    roll-=clamp((a.turning||0)*.047,-.19,.19)*pace
    lean+=.135*(a.surge||0)*weight+.21*(a.landed||0)
    crouch+=.205*(a.landed||0)
    headPitch-=.13*(a.landed||0)+.06*(a.surge||0)
    // A sprint leans from the ankles, with fast elbows and a level head.
    const rush=(a.rush||0)*weight*(1-(a.slide||0))
    lean+=.13*rush;headPitch-=.1*rush;height-=.022*rush
    for(let j=0;j<2;j++){const side=j?1:-1,q=side*sin(TAU*(step+.19));grip[j].y+=.09*rush+.06*rush*max(0,-q);grip[j].z+=.07*rush;grip[j].x*=1-.17*rush}
    if(a.plant>.01){crouch+=.15*a.plant;lean-=.27*a.plant;roll+=.12*a.plant*Math.sign(a.turning||1);footWidth+=.09*a.plant}
    if(a.air){
     // Reach on the way up, gather at the top, and look for the ground.
     const rise=clamp((a.vy||0)/4.2,-1,1),up=max(0,rise),down=max(0,-rise)
     lean=.13+.2*(1-abs(rise))-.05*up+.09*down;crouch+=.05*(1-abs(rise));headPitch=-.1*up+.23*down
     for(let j=0;j<2;j++){const side=j?1:-1;grip[j]=v(side*(.3+.2*down+.06*up),height+.03+.36*up+.17*down,.2+.16*up-side*.12*(1-down))}
    }
    if(a.roll>0){
     const tuck=sin(PI*clamp(a.roll*1.12))
     crouch+=.31*tuck;lean+=.92*tuck;headPitch+=.62*tuck
     for(let j=0;j<2;j++){const side=j?1:-1;grip[j]=mix(grip[j],v(side*.2,height-.34,.36),tuck)}
    }
    if(a.slide>.01){
     const q=a.slide;crouch+=.47*q;lean+=(-.5-lean)*q;roll+=.13*q;headPitch+=.4*q;twist-=.2*q
     grip[0]=mix(grip[0],v(-.44,.62,.12),q);grip[1]=mix(grip[1],v(.52,.17,-.36),q)
    }
    if(a.climb){
     const f=a.climb.f,hold=smooth(0,.16,f)*(1-smooth(.72,.94,f)),edge=a.climb.edge-a.y
     lean+=.36*smooth(.24,.6,f)*(1-smooth(.76,1,f));crouch+=.24*smooth(.45,.68,f)*(1-smooth(.78,1,f));headPitch-=.3*(1-smooth(.3,.6,f))
     for(let j=0;j<2;j++){const side=j?1:-1;grip[j]=mix(grip[j],v(side*.23,clamp(edge+.03,.35,1.95),.36),hold)}
    }
    if(a.guard>.01){crouch+=.066*a.guard;footWidth+=.047*a.guard;stagger+=.09*a.guard;twist+=.21*a.guard}
   }
   if(a.broom){
     // Astride the shaft: upright and easy at a hover, folded flat at speed.
     const b=a.broom,L=clamp(b.lean,0,1.1),hop=1-smooth(.1,.62,b.age),flap=.012*sin(time*21)*L
     height=.946+.012*sin(time*1.9)*(1-L);lean=lerp(.13,1.04,L)-.2*hop;hipYaw=0;crouch=0
     twist=clamp(b.turn*.07,-.16,.16);roll=clamp(-b.turn*.05,-.12,.12)+flap*.4
     headPitch=-lean*.86+.03*breath*(1-L);headYaw=clamp(b.turn*.16,-.42,.42)
     // From the rider's own eyes the shaft is held higher and the grip is wider,
     // or nothing of it would show at the bottom of the picture.
     const E=b.eyes||0,raise=E*lerp(.35,.11,L),wide=.09*E,z=.4+.25*L+E*lerp(.2,.24,L),on=smooth(.12,.5,b.age),grab=(x,q)=>v(x,.885+raise+(.085+.05*E)*q+.05*smooth(.35,1.05,q),q)
     grip=[mix(v(-.42,1.18,.2),grab(-.022-.01*E,z+.13+wide),on),mix(v(.46,1.24,.1),grab(.022+.01*E,z-.4*wide),on)]
     if(action==='weave'){
       const cast=smooth(.017,.477,f)*(1-smooth(.552,.957,f))
       grip[0]=mix(grip[0],v(-.34-.02*E,1.16+.18*(1-L)+.07*E,.72+.32*E),cast);twist+=.2*cast
       if(!hot(a.wield))item(spellModel[a.wield],at(add(grip[0],v(0,.13-.04*E,.05)),time*2.43,0,0,lerp(.124,.05,E)))
     }
   }
   if(a.mounted){
     const rig=a.mounted,effort=rig.weight,canter=rig.canter
     height=.946+.015*effort*sin(rig.phase*2+.182)
     lean=.103+.095*effort+.107*canter+rig.pitch*.41
     roll=.637*rig.roll;hipYaw=0;twist=rig.glance*.24
     headYaw=rig.glance*.61;headPitch=-lean*.734+.021*breath
     const y=1.168-.029*effort*cos(rig.phase*2)
     grip=[v(-.161,y,.494),v(.161,y,.482)]
     if(action==='swing'){
       // Keep the left hand on the reins during a mounted cut. Let the
       // rider turn from the waist without moving the seat or stirrups.
       const up=smooth(.003,.282,f),strike=smooth(.261,.538,f),reset=smooth(.598,.983,f)
       const axe=a.wield===1,aim=clamp(a.aim||0,-.57,.774)
       const raise=v(-.394,1.72,.134),down=v(-.456,1.234-aim*.346,.526)
       let hand=mix(mix(mix(grip[0],raise,up),down,strike),grip[0],reset)
       twist+=(.349*up-.517*strike)*(1-reset)
       roll-=(.046*up-.173*strike)*(1-reset)
       const rot=at(v(),-.381-.478*strike,-.672+strike*(2.106+aim),.541-.442*strike)
       tool=rot.setPosition(sub(hand,xf(rot,v(0,axe?.12:0,0))))
       grip[0]=hand
       tip=xf(tool,v(0,axe?.684:1.127,axe?.167:0))
       item(axe?'axe':a.blade||'sword',tool)
     }else if(action==='weave'){
       const cast=smooth(.017,.477,f)*(1-smooth(.552,.957,f))
       grip[0]=mix(grip[0],v(-.326,1.529,.618),cast)
       if(!hot(a.wield))item(spellModel[a.wield],at(add(grip[0],v(0,.136,.04)),time*2.43,0,0,.124))
     }
   }else if(action==='dig'){
     // Bend the knees before driving the blade into the soil. The forward
     // hand slides down the haft, then braces to prise the soil loose.
     const prep=smooth(.009,.243,f),drive=smooth(.237,.5,f),lever=smooth(.534,.781,f),reset=smooth(.782,1,f)
     const work=drive*(1-reset),down=drive*(1-lever)
     let end=v(0,clamp(a.soilY||0,-.24,.284),1.731)
     const contactDir=sub(end,v(-.153,.927,.472)).normalize()
     let handle=end.clone().addScaledVector(contactDir,-1.46)
     const rest=v(-.207,1.143,.163),raise=v(-.218,1.393,.187),pry=v(-.306,1.227,.246)
     const base=mix(mix(mix(mix(rest,raise,prep),handle,drive),pry,lever),rest,reset)
     const hang=v(.489,-.302,.813).normalize()
     const dir=mix(mix(mix(mix(hang,v(.386,.109,.918),prep),contactDir,drive),v(.404,-.199,.893),lever),hang,reset).normalize()
     tip=base.clone().addScaledVector(dir,1.46)
     tool=align(base,tip,UP,0);item('spade',tool);if(a.load>0&&f>.52)item(clod(),mul(tool,at(v(0,1.3,.07),0,0,0,.13)))
     grip[0]=xf(tool,v(0,.038,0));grip[1]=xf(tool,v(0,.361+.073*prep-.027*down-.063*reset,0))
     lean+=.562*down+.147*work-.072*prep*(1-drive)
     crouch+=.279*down+.082*work+.052*prep*(1-drive)
     forward+=.136*down;headPitch=.419-.36*lean
     twist+=.211*prep*(1-drive)-.123*down-.28*lever*(1-reset)
     hipYaw+=.71*twist;footWidth=.18;stagger=.166
   }else if(a.burden){
     // Something heavy on the right shoulder: an arm over it, the trunk leaning against the weight.
     const {u,kind}=a.burden,K=smooth(.68,1,u),low=1-smooth(.36,.7,u),down=smooth(0,.3,u)*low+(u<.36?0:0),q=a.burden.hands?.map(local)
     crouch=.5*down+.05*(1-K);lean=.86*down+.06+.07*K*weight;roll=.055*K;forward=.05*down;headPitch=.16-.2*down;headYaw=.14*K;footWidth=.15;stagger=.1*(1-weight)
     if(kind==='beast'){grip[0]=v(-.3,1.47,.17);grip[1]=v(.3,1.47,.17);roll=0;headYaw=0;lean+=.08}
     else if(kind==='log'){const c=local(a.heldBody.c),x=sub(local(add(a.heldBody.c,a.heldBody.axis)),c).normalize();if(x.z<0)x.negate();const f=c.clone().addScaledVector(x,.24);f.x-=a.heldBody.rad*.62;f.y+=a.heldBody.rad*.62;grip[0]=f;grip[1]=K<.8?mix(v(.1,1.12,.42),v(.2,1.0,.2),K):null}
     else{grip[0]=v(-.12,1.3,.38);grip[1]=K<.8?v(.16,1.16,.4):null}
     if(low>.02&&q){const g=kind==='log'?q.map(p=>add(p,v(0,-a.heldBody.rad*.4,-a.heldBody.rad*.9))):[add(q[0],v(-.16,.02,-.04)),add(q[1],v(.05,.0,-.04))];for(const j of [0,1]){const t=g[j];t.x=clamp(t.x,-.45,.45);t.y=clamp(t.y,.2,1.3);t.z=clamp(t.z,.2,.86);grip[j]=grip[j]?mix(grip[j],t,low):t}}
   }else if(a.heldBody){
     const log=a.heldBody,center=local(log.c)
     let axis=sub(local(add(log.c,log.axis)),center).normalize()
     if(axis.x<0)axis.negate()
     let low=clamp(1.14-center.y)
     crouch=low*.53+.056;lean=.142+low*.772
     forward=.04+low*.084;headPitch=.197-lean*.466
     for(let j=0;j<2;j++){
       const gripPoint=center.clone().addScaledVector(axis,(j?1:-1)*min(.274,.357*log.len))
       gripPoint.y-=log.rad*.809;gripPoint.z-=log.rad*.238
       grip[j]=gripPoint
     }
   }else if(a.wield===16||a.wield===17){
     // Both hands on a long haft. The pickaxe goes over the head and into the stone, the
     // hoe falls ahead and is drawn back to the feet. At rest they lie across the body.
     const P=a.wield===16,u=action==='pick'||action==='hoe'?f:0,up=P?smooth(0,.34,u)*(1-smooth(.38,.5,u)):smooth(0,.26,u)*(1-smooth(.3,.46,u)),down=P?smooth(.38,.5,u)*(1-smooth(.68,.96,u)):smooth(.32,.47,u)*(1-smooth(.84,1,u)),pull=P?0:smooth(.5,.8,u)*(1-smooth(.86,1,u)),bob=.012*sin(TAU*step*2)*weight,low=clamp(a.soilY||0,-.25,.3)
     let base=v(-.23,.95+bob,.2),dir=v(.5,.68,.32)
     if(P){base.lerp(v(-.1,1.5,.12),up);dir.lerp(v(.06,.62,-.78),up);base.lerp(v(-.08,.98,.5),down);dir.lerp(v(.06,-.5,.86),down)}
     else{base.lerp(v(-.2,1.12,.2),up);dir.lerp(v(.2,.12,.97),up);base.lerp(v(-.16,1.06-.05*pull,.3-.26*pull),down);const end=v(.02,low+.02,1.3-.36*pull);dir.lerp(sub(end,v(-.16,1.06-.05*pull,.3-.26*pull)).normalize(),down)}
     dir.normalize();const tool=align(base,add(base,dir),UP,0);item(P?'pickaxe':'hoe',tool);tip=xf(tool,v(0,P?.88:1.35,0))
     grip[0]=xf(tool,v(0,.03,0));grip[1]=xf(tool,v(0,P?.55-.2*down:.58-.06*down,0))
     lean+=P?.5*down-.12*up:.3*down-.02*up+.06*pull;crouch+=P?.2*down:.1*down;forward+=.06*down;headPitch=.2+.2*down-.3*lean;footWidth=.17;stagger=.12*(1-weight)+.1*down;twist+=P?0:.1*down
   }else if(a.wield===12||action==='toss'){
     // Carried across the body, blade up by the left shoulder. Lowered, it
     // shoves the earth ahead; loaded, it is held level; then it swings and lets go.
     const S=a.scrape||0,L=a.load>0||action==='toss'?1:0,u=action==='toss'?f:0,wind=smooth(0,.3,u)*(1-smooth(.3,.5,u)),go=smooth(.28,.55,u)*(1-smooth(.66,1,u)),bob=.012*sin(TAU*step*2)*weight
     let base=v(-.23,.93+bob,.2),dir=v(.46,.7,.34)
     base=mix(base,v(-.26,1.02+bob,.12),L);dir.lerp(v(.24,-.02,.97),L)
     base.lerp(v(-.34,.9,.02),wind);dir.lerp(v(.62,-.24,.74),wind);base.lerp(v(-.1,1.2,.42),go);dir.lerp(v(-.12,.42,.9),go)
     if(S>.01){const end=v(.04,clamp(ground(a.x+sin(a.yaw)*1.12,a.z+cos(a.yaw)*1.12)-a.y,-.25,.3)+.03,1.16),h=v(-.2,1.02,-.08);base.lerp(h,S);dir.lerp(sub(end,h),S);lean+=.2*S;crouch+=.07*S}
     dir.normalize();const tool=align(base,add(base,dir),UP,0);item('spade',tool);tip=xf(tool,v(0,1.46,0))
     grip[0]=xf(tool,v(0,.06,0));grip[1]=xf(tool,v(0,.56-.1*L,0));lean+=.05*L+.16*go-.05*wind;twist+=-.22*wind+.2*go;footWidth=.16;stagger=.1*(1-weight)
     if(a.load>0&&(action!=='toss'||u<.42))item(clod(),mul(tool,at(v(0,1.3,.07),0,0,0,v(.15,.17,.1).multiplyScalar(.7+.5*min(1,a.load/.05)))))
   }else if(a.wield!=null&&a.wield!==13){
     const out=a.drawn??1,free=grip[0]
     const axe=a.wield===1,spell=a.wield>1,phase=action==='swing'||action==='weave'?f:0
     const aim=clamp(a.aim||0,-.561,.861)
     const load=smooth(0,.273,phase),hit=smooth(.268,.517,phase)
     const arc=smooth(.495,.684,phase),reset=smooth(.673,1,phase)
     const prep=load*(1-hit),cut=hit*(1-reset),finish=arc*(1-reset)
     const intent=load*(1-reset)
     // Hips initiate the turn. The grip leads, then the blade follows through
     // beyond contact before the wrist recovers to its walking guard.
     hipYaw+=.274*prep-.201*cut
     lean+=-.158*prep+.241*cut+.174*aim*cut
     crouch+=.079*prep+(.092+.104*max(aim,0))*cut
     roll+=-.109*prep+.086*cut
     const spin=bodyKeys[a.move]&&phase?bodyKeys[a.move].turn:1
     twist+=(.493*prep-.475*cut-.178*finish)*spin
     headPitch+=aim*.58-lean*.36;headYaw-=.69*twist
     lateral+=-.06*prep+.059*cut
     forward+=.117*cut;footWidth+=.05*intent;stagger+=.096*intent
     let rest=v(-.303,.976+.063*weight*abs(swingArm),.242-.163*weight*swingArm)
     if(spell){
       const hand=mix(mix(mix(v(-.349,1.151,.302),v(-.381,1.456,.105),load),v(-.143,1.332-aim*.384,.711),hit),v(-.349,1.151,.302),reset)
       grip[0]=hand
       grip[1]=mix(grip[1],v(.261,1.179,.348),intent)
       if(!ownCast(a)){
       const energy=sparkModel[a.wield]
       if(!hot(a.wield))item(spellModel[a.wield],at(add(hand,v(0,.124,.067)),time*2.43,0,0,.106+.053*prep+.015*sin(time*6)))
       for(let j=0;j<5;j++){
         let u=j*TAU/5+time*4.3
         item(energy,at(add(hand,v(.104*cos(u),.121+.094*sin(u),.084+.052*sin(2*u))),0,0,0,.013))
       }
       }
     }else{
       const K=phase?bodyKeys[a.move]:null
       const wind=K?v(...K.wind):axe?v(-.293,1.824,.358):v(-.508,1.636,.217)
       const drive=K?v(K.drive[0],K.drive[1]-.372*aim,K.drive[2]):v(-.076,1.283-.372*aim,axe?.677:.699)
       const across=K?v(...K.across):axe?v(.098,.879,.537):v(.323,.994,.442)
       const g=a.guard||0
       const hand=mix(mix(mix(mix(mix(rest,wind,load),drive,hit),across,arc),rest,reset),v(-.187,1.262,.461),g)
       let key=(idle,raise,peak,end)=>lerp(lerp(lerp(lerp(idle,raise,load),peak,hit),end,arc),idle,reset)
       let rot=K?at(v(),key(-.382,K.rot[0][0],K.rot[1][0],K.rot[2][0]),key(axe?2.44:2.11,K.rot[0][1],K.rot[1][1]+aim,K.rot[2][1]),key(.108,K.rot[0][2],K.rot[1][2],K.rot[2][2])):at(v(),lerp(key(-.382,-.741,.084,axe?.231:.84),.12,g),lerp(key(axe?2.44:2.11,axe?-1.26:-.727,(axe?1.104:1.301)+aim,axe?1.973:2.014),.17,g),lerp(key(.108,axe?.275:.72,0,-.334),-1.04,g))
       let off=axe?.125:.002,L=axe?.68:1.127
       tool=rot.setPosition(sub(hand,xf(rot,v(0,off,0))))
       if(out<.999){
         // Drawn or put away: see sheath.js. It needs the hips, so it is placed further down.
         stow={u:out,axe,ready:tool,off};grip[0]=null;grip[1]=null
       }else grip[0]=hand
       if(out>.95&&!stow){if(axe)grip[1]=mix(grip[1],xf(tool,v(0,.258+.181*prep,0)),intent)
       else grip[1]=mix(grip[1],v(.406,1.229,.203),intent)}
       carried=!phase&&!a.climb&&!a.heldBody&&!a.burden&&!a.swim
       if(!ownCut(a)&&!stow&&!a.fight&&!a.unarmed&&!carried)item(axe?'axe':a.blade||'sword',tool)
     }
   }
 }
 if(shielded(a)&&!a.carry&&!a.dish&&seat<.5&&a.id&&action!=='drill'){
  // The shield hangs at the left side and comes up between the two of them.
  const g=a.block||0,q=mix(v(.33,1.02,.17),v(.1,1.3,.44),g);grip[1]=q
  item(heater(),at(add(q,v(.02+.03*(1-g),-.35,.075*g+.02)),lerp(1.12,-.08,g),-.06*g,0))
  crouch+=.07*g;lean+=.08*g;twist-=.2*g
 }
 if(flinch>0){
  const across=cos(a.yaw)*wound.dx-sin(a.yaw)*wound.dz
  const back=sin(a.yaw)*wound.dx+cos(a.yaw)*wound.dz
  roll-=.217*across*flinch;lean+=.273*back*flinch
  headPitch+=.221*back*flinch;headYaw+=.181*flinch*woundSide
  crouch+=flinch*.096
 }
 if(hurt&&part.endsWith('leg')){
  const limp=.5+.5*sin(step*TAU)*woundSide
  roll+=woundSide*.108*limp*weight
  crouch+=weight*limp*.07
  lean+=.113*weight
 }
 if(hurt&&part.endsWith('arm')&&!a.actionLocked&&!care&&!a.carry){
  grip[woundSide<0?0:1]=v(-woundSide*.088,1.08,.247)
  lean+=.073;headPitch+=.117
 }
 // On a crutch, or on a wooden leg.
 const legs=lame(a);if(legs&&!a.mounted){const s=useless(a,'RL')||gone(a,'RL')&&!useless(a,'LL')?-1:1,q=(.5+.5*sin(step*TAU)*s)*weight,k=legs===2?1:.42;roll+=s*.12*k*q;crouch+=.05*k*q+(legs===2?.03:0);lean+=(legs===2?.09:.03);if(legs===2&&!(seat>.02)){const j=useless(a,'RA')?1:0,c=j?1:-1,sw=.16*weight*sin(step*TAU);grip[j]=v(c*.3,.83,.12+sw);item(crutch(),at(v(c*.31,0,.12+sw),0,-sw*.4,c*.05))}}
 // A blow of the traveller: hips, back, feet and hands all come from fight.js.
 const F=a.fight&&!a.mounted&&!a.broom&&!a.swim&&!a.climb&&!(a.roll>0)?stage(a.fight,a.moment??0,stagePad):rival(a,time,contact.strike)
 if(F&&a.sky?.flex&&a.fight)flexed(F,a.sky.flex)
 const B=F?{m:F.m,low:1,up:1,fight:1}:legs===2||legs&&weight>.3||seat>.02||hurt&&part.endsWith('leg')&&weight>.3||a.burden&&a.burden.u<.92||a.stoop>.04||a.tying||a.role==='wayfarer'&&groundWork.has(action)?null:bodyFor(a,time,a.speed??(run*2.9+1.4)*weight,contact.strike,flinch,part==='head'),M=B?.m,sunk=a.role==='wayfarer'&&!(a.guard>.01)||action==='kneel'||action==='pray'||action==='practise'?0:crouch,low=B?B.low:0,upper=B?B.up*(1-(B.cut?.3:.25)*clamp(abs(flinch))):0
 if(a.maim){if(useless(a,'RA'))grip[0]=null;if(useless(a,'LA'))grip[1]=null}
 if(B?.cast)grip[0]=grip[1]=null
 if(B?.cut){grip[0]=null;if(!shielded(a))grip[1]=null}
 // The traveller's free hands swing with the clip. A drawn blade stays put.
 if(B&&!F&&a.role==='wayfarer'&&B.up&&a.wield!==12&&a.wield!==13&&!(a.wield>15)&&!a.heldBody&&!a.burden&&!(a.guard>.01)){grip[1]=null;if(a.wield==null||a.wield<2&&a.drawn<.05||a.roll>0||a.swim)grip[0]=null}
 if(F){grip[0]=F.hand;if(!shielded(a)||a.role==='wayfarer')grip[1]=F.off;if(!F.open&&!a.unarmed)stow=null}
 if(a.stoop>.04){const q=a.stoop;crouch+=.5*q;lean+=.62*q;headPitch-=.1*q;grip[0]=mix(v(-.3,.85,.1),v(-.1,.24,.58),q);grip[1]=mix(v(.3,.85,.1),v(.14,.34,.5),q);footWidth=.17;stagger=.2}
 // On one knee beside somebody, both hands at the knots.
 if(a.thin>.2&&!a.mounted){const q=min(1,a.thin);lean+=.15*q;headPitch+=.1*q;crouch+=.035*q}
 if(a.tying){const {k,hands:h}=a.tying,q=h.map(local);crouch+=.5*k;lean+=.5*k;headPitch+=.16*k;stagger=lerp(stagger,.3,k);footWidth=lerp(footWidth,.17,k);for(let j=0;j<2;j++){const e=q[j];e.x=clamp(e.x,-.42,.42);e.y=clamp(e.y,.12,1.1);e.z=clamp(e.z,.2,.8);grip[j]=mix(v(j?.27:-.27,.95,.15),e,k)}}
 // Leaning into a rope that runs back over the shoulder.
 if(a.pull&&!a.mounted){grip[0]=v(-.2,1.27,.12);grip[1]=v(-.03,1.13,.24);lean+=.1+.17*weight;headPitch-=.1*weight}
 // One hand holds what is dragged behind.
 if(a.dragging&&!a.mounted){const q=local(a.dragging);q.x=clamp(q.x,-.5,.1);q.y=clamp(q.y,.55,.95);q.z=clamp(q.z,-.42,.5);grip[0]=q;lean+=.1+.12*weight;crouch+=.03}
 if(B&&a.burden&&a.role==='wayfarer'&&a.burden.kind!=='beast'&&a.burden.u>.93)grip[1]=null
 // The lasso: the coil in the left hand, the right one over the head while it swings.
 if(a.wield===15&&a.role==='wayfarer'&&!a.mounted&&!a.broom&&!a.swim&&!a.air&&!(a.roll>0)&&!a.climb&&!a.burden&&!a.tying){const u=a.raised||0,k=a.whirl||0,o=a.fling||0;grip[0]=mix(mix(v(-.27,1.02,.24),v(-.25+.1*sin(k),1.88,.08+.1*cos(k)),smooth(.1,1,u)),v(-.12,1.5,.68),o);lean+=.14*o;twist+=.3*o-.12*u;grip[1]=v(.24,1.02,.22);item(coilMesh2(),at(v(.27,.9,.24),.3,.1,.1))}
 // Hands tied behind the back.
 if(a.bound&&!a.fall){grip[0]=v(-.055,.955,-.215);grip[1]=v(.055,.925,-.2);item(ropeBand(),at(v(0,.955,-.2),0,.2));if(!a.look)headPitch+=.22}
 let habit=B&&upper>.9&&!grip[0]&&!grip[1]&&!a.infant&&!a.air&&!(a.roll>0)&&!a.swim&&a.role!=='wayfarer'?gesture(a,action,time,weight):null
 if(habit){headPitch+=habit.pitch*habit.w}
 const bowed=a.wield===13&&!a.mounted&&!a.broom&&!a.swim&&!(a.roll>0)&&!a.climb&&!a.fall&&!tasks[action]?archer(a.raised||0,a.draw||0,clamp(a.aim||0,-1.1,1.1),.01*sin(TAU*step*2)*weight,a.reload??null,a.lastDraw??1):null,raise=bowed?smooth(0,1,a.raised||0):0
 if(bowed){habit={ws:[raise,1],w:1,pitch:0,pole:bowed.pole,0:add(bowed.right,v(-.01,0,-.025)),1:bowed.left};if(B&&a.role==='wayfarer')grip[0]=grip[1]=null;if(!B){grip[1]=habit[1];if(raise>.3)grip[0]=habit[0]}}
 let seated=seat>.5
 height-=crouch+seat*.388;forward-=seat*.108
 let hip=v(lateral,height,forward)
 let pelvis=at(hip,hipYaw,0,roll*.46)
 let torso=at(hip,twist,lean,roll)
 let neck=xf(torso,v(0,.586,.029))
 let head=mul(torso,at(v(0,.586,.029),headYaw,headPitch,-roll*.47))
 if(B){
  // The animator's body, with our own reactions on top: crouching behind a
  // shield, turning the head to whoever is being looked at.
  const tooled=B.up?0:1,h=v(lerp(lateral,M[0]+lateral*tooled,low),lerp(height,tooled?min(height,M[1]):M[1]-sunk,low),lerp(forward,M[2]+forward*tooled,low)),turned=(own,k,w)=>{qA.setFromRotationMatrix(own);qB.set(M[k],M[k+1],M[k+2],M[k+3]);return new Matrix4().makeRotationFromQuaternion(qA.slerp(qB,w))}
  hip=h;pelvis=turned(pelvis,3,low).setPosition(h);torso=turned(torso,7,upper).setPosition(h)
  // The body banks into a turn, leans into a start and back out of a stop.
  if(weight>.02&&!a.mounted&&!a.air&&!(a.roll>0)&&!a.swim){const go=weight*min(1,(a.speed??1.4)/2.6),bank=clamp(-(a.turning||0)*.05,-.2,.2)*go,push=.13*(a.surge||0)*weight;torso.multiply(at(v(),clamp((a.turning||0)*.035,-.12,.12)*go,push,bank));pelvis.multiply(at(v(),0,push*.3,bank*.5))}
  if(raise){const q=bowed.k;pelvis.multiply(at(v(),-.4*raise));torso.multiply(at(v(),-(.86+.36*q)*raise,.03*raise,-.03*q))}
  if(stow){const q=phases(stow.u),k=q.reach*(1-q.free);torso.multiply(at(v(),(stow.axe?-.22:.3)*k,.09*k,0))}
  neck=xf(torso,v(0,.586,.029));const gaze=a.look?.8:0
  head=turned(head,11,upper*(1-gaze)).setPosition(neck);const e=torso.elements;lean=atan2(e[6],e[5]);if(raise)head.multiply(at(v(),(.8+.32*bowed.k)*raise,-.06*raise,.07*bowed.k))
 }
 // Palms on what stands in the way (shoving.js): the shoulder goes with the hand that pushes.
 const U=a.touch&&!F&&!bowed&&!a.mounted?a.touch:null,toward=U?[0,1].map(j=>U.grip?local(U.at[j]):xf(inverse,U.at[j].clone().addScaledVector(U.to[j],-.085)).add(v(0,-.06,0))):null
 if(U){const k=max(U.k[0],U.k[1]);torso.multiply(at(v(),U.twist,U.lean,0));neck=xf(torso,v(0,.586,.029));head.setPosition(neck);if(k>.02)head.multiply(at(v(),-U.twist*.7,-U.lean*.55,0))}
 let shut=0
 // Steel that is carried lies in the fist, wherever the arm goes (gait.js).
 let W=null;if(carried&&M&&!F){a.now=time;W=hold(a,M,xf(torso,v(-.215*s.build,SHOULDER,-.002)));if(a.roll>0){const q=tucked(a.roll,torso);W.hand.lerp(q.hand,q.k);W.blade.lerp(q.dir,q.k).normalize()}
  // The point never drags through the ground.
  const low=W.hand.y+W.blade.y*(a.wield===1?.7:1.1)-.07;if(low<0&&!(a.slide>.5)){W.hand.y=max(W.hand.y,.13);const l=Math.hypot(W.blade.x,W.blade.z)||1,y=max(-.98,(.07-W.hand.y)/(a.wield===1?.7:1.1)),k=sqrt(1-y*y)/l;W.blade.set(W.blade.x*k,y,W.blade.z*k)}
  if(stow)stow.ready=fist(W.hand,W.blade,v(-.1,-.9,.12),a.wield===1);else grip[0]=W.hand
  const r=(a.ready||0)*(1-W.jog)*(1-.45*weight),on=a.guard>.01?a.guard:r;if(on>.01&&!stow&&!(a.roll>0))free={at:a.guard>.01?v(.12,1.2,.4):v(.3,1.06,.26),k:on}}
 if(bowed){item(bowMesh(a.reload!=null&&a.reload<.25?.09*Math.abs(sin(a.reload*66))*(1-a.reload*4):a.draw||0,a.bowTier||0),bowed.m);if(bowed.arrow&&(a.draw>0||raise>.5&&a.nocked!==false))item(gear('arrow'),bowed.arrow);shut=2+(raise>.3?1:0)}
 if(a.wield===13)item(gear('quiver'),mul(torso,at(v(-.11,.3,-.175),0,.1,.4)))
 if(stow){
  const {u,axe,ready,off}=stow
  if(axe){
   // The axe rides on the back and comes over the right shoulder.
   const q=phases(u),home=mul(torso,at(v(-.21,.36,-.2),.15,-2.85,.5)),over=mul(torso,at(v(-.4,.78,.0),.1,-1.5,.3)),m=u<.6?boneBlend(home,over,smooth(.2,.6,u)):boneBlend(over,ready,smooth(.6,1,u));item('axe',m)
   habit={ws:[q.reach,0],w:q.reach,pitch:0,0:xf(m,v(0,off,0)),natural:1}
  }else{
   const d=sheathing(u,pelvis,ready);item(a.blade||'sword',d.sword);item('scabbard',d.scabbard);habit={ws:[d.q.reach,smooth(0,.2,u)*(1-smooth(.68,.96,u))],w:1,pitch:0,0:d.right,1:d.left}
  }
  shut=(habit.ws[0]>.75?1:0)+(habit.ws[1]>.75?2:0)
  if(!B){if(habit.ws[0]>.02)grip[0]=mix(v(-.28,.95,.1),habit[0],habit.ws[0]);if(habit.ws[1]>.02)grip[1]=mix(v(.3,.95,.1),habit[1],habit.ws[1])}
 }
 if(a.role==='wayfarer'&&!a.mounted&&!a.broom&&(!stow||stow.axe))item('scabbard',hanging(pelvis))
 let mouth=xf(head,v(0,.053,.111))
 if(action=='eat'||action=='sit'){
  bowl=a.seat===4?v(.101,.775,.414):v(.101,.856,.39)
  let eat=action=='eat',up=eat?smooth(.14,.625,f)*(1-smooth(.72,.99,f)):0
  let x=sin(f*TAU)
  let bowlPos=add(bowl,v(-.02,.077+.04*x,-.01))
  let endpoint=mix(bowlPos,add(mouth,v(0,.006,.021)),up)
  endpoint.z+=.09*sin(up*PI)
  let dir=mix(v(.6,-.71,.26),v(.725,.204,-.65),up).normalize()
  let base=endpoint.clone().addScaledVector(dir,-.22)
  tool=lineOfTool(base,endpoint,UP);item('spoon',tool);tip=endpoint
  grip[0]=base.clone().addScaledVector(dir,.039)
  grip[1]=add(bowl,v(.115,.031,-.043))
  food=eat&&((a.bites||1)>1||f<.713)
  item(food?'stew':'bowl',at(bowl))
  if(food&&up>.06&&f<.639)item('spoonful',at(add(endpoint,v(0,.004,0))))
 }

 if(a.infant&&!grip[1]){
   // A baby asleep in the crook of the left arm.
   grip[1]=v(-.03,1.12,.3);if(!grip[0])grip[0]=v(-.13,1.03+.012*breath,.31);item(swaddled(),at(v(-.015,1.165+.008*breath,.285),.12,.62,.2))
 }
 // A child's head is large for its body.
 const small=a.size&&a.size<1?1+.13*smooth(1,.92,a.size)+.3*(1-a.size):1
 bones[0]=world(pelvis);bones[1]=world(torso);bones[2]=world(small>1?mul(head,at(v(),0,0,0,small)):head)
 // Eyelids and jaw have their own transforms. Opening the mouth is timed to the spoon.
 let blinkPhase=(time+(a.seed||0)*.629)%(3.52+(a.seed||0)*.078)
 let blink=smooth(.0,.086,blinkPhase)*smooth(.186,.101,blinkPhase)
 let chewing=action==='eat'&&f>.7?.29*(.5+.5*sin(7*TAU*f)):0
 let bite=action==='eat'?smooth(.51,.621,f)*smooth(.764,.679,f):0
 const fear=(a.scared||0)>time?1:0
 const effort=flinch+.548*(action==='fell'||action==='hammer'||action==='buck'||action==='strike'?sin(PI*f):0)
 let jaw=clamp(bite+chewing+flinch*.73+fear*(.37+.12*breath)+run*.26)
 blink=max(blink,clamp(flinch*.86))
 let around=(y,f)=>mul(bones[2],at(v(0,y*(1-f),0),0,0,0,v(1,f,1)))
 bones[21]=mul(around(.126,1-blink*.937),at(v(.0023*headYaw,.0016*clamp(-headPitch,-1,1),0)))
 bones[22]=around(.055,.089+.89*jaw)
 bones[23]=mul(bones[2],at(v(0,-jaw*.013,.001*jaw)))
 // Raise the inner brows in alarm. Squint during hard blows and relax while seated.
 for(let j=0;j<2;j++){
  const side=j?1:-1,brow=v(side*.035,.147,.088)
  const tilt=side*(.209*effort-.139*fear+.031*sin(time*1.17+j*1.43))
  const delta=.008*fear-.004*effort+.0015*breath+.002*seat+.002*blink
  const pivot=add(brow,v(0,delta,.0002))
  bones[26+j]=mul(bones[2],mul(at(pivot,0,0,tilt),at(scale(brow,-1))))
 }
 const mark=dressed?'dressing':'wound'
 if(hurt||dressed){
   if(part==='head')item(mark,mul(head,at(v(0,.182,-.006),0,-.06,.097,v(1.77,.64,1.79))))
   if(part==='chest')item(mark,mul(torso,at(v(0,.34,.012),0,0,-.346,v(s.build*3.57,.74,2.28))))
 }
 let hands=[],feet=[],errors=[],sword0=null
 for(let j=0;j<2;j++){
  let side=j===0?-1:1
  let A=j?6:3,L=j?12:9
  let base=xf(pelvis,v(.097*side,0,0))
  let [zf,yl,pitch]=stride(step+j*.5,run,length)
  let z=lerp(stagger*side,zf,weight)+seat*(.416-stagger*side)
  if(a.role==='wayfarer'){yl*=.913;pitch*=.958}
  if(a.air){
   const rise=clamp((a.vy||0)/4.2,-1,1),tuck=1-abs(rise)
   z=side*(.26+.1*tuck)*(1-.5*max(0,-rise))+.06*max(0,-rise);yl=.1+.24*tuck+.13*side*(1-max(0,-rise));pitch=lerp(-.12,.5,max(0,rise))
  }
  if(a.slide>.01){z=lerp(z,side>0?.86:.16,a.slide);yl=lerp(yl,side>0?.02:-.02,a.slide);pitch=lerp(pitch,side>0?-.55:.5,a.slide)}
  if(a.roll>0){const q=sin(PI*clamp(a.roll*1.12));z=lerp(z,.26+.06*side,q);yl=lerp(yl,.33,q);pitch=lerp(pitch,.4,q)}
  if(a.climb){const f=a.climb.f,q=smooth(.2,.55,f)*(1-smooth(.8,1,f));z=lerp(z,.2+.12*side,q);yl=lerp(yl,.24+.17*side,q)}
  const Q=j?49:39
  let foot=v(side*(footWidth-.054*weight+.081*seat),.11+(a.air||a.roll>0||a.slide>.01||a.climb?1:weight)*yl,z)
  if(low)foot.lerp(v(M[Q],M[Q+1],M[Q+2]),low)
  let p=xf(root,foot)
  if(a.mounted){
    foot.set(side*.409,.287+.022*side*sin(a.mounted.phase)*a.mounted.weight,.117)
    pitch=-.064
  }else if(action==='unearth'){
    // The right knee finds the edge first, the other leg is dragged after it.
    const S=-(a.sink||0),k=side<0?smooth(.7,.79,f):smooth(.82,.91,f),plant=v(side*.16,S+.085,side<0?.34:.22),stand=smooth(.9,.98,f)
    foot.set(side*.1,.1,-.05);foot.lerp(plant,k);foot.y+=.2*sin(PI*k)*(1-stand);foot.lerp(v(side*.13,.1,side*-.05),stand);pitch=0
  }else if(action==='ascend'){
    foot.set(side*.1,.13+.03*side+.012*sin(time*1.3+side),-.13+.05*side);pitch=0
  }else if(a.broom){
    // Legs hang with the feet crossed, and stream back when the wind takes them.
    const L=clamp(a.broom.lean,0,1.05),q=.018*sin(time*5.3+side)*(1-L)+.012*sin(time*17+side*2)*L
    foot.set(side*lerp(.13,.085,L),lerp(.2+.05*side,.63+.035*side,L)+q,lerp(.03-.1*side,-.62-.05*side,L)+q)
    pitch=0
  }else if(!a.air&&!(a.roll>0)&&!a.climb&&!a.swim)foot.y+=clamp(ground(p.x,p.z)-a.y,-.16,.15)
  let knee=joint(base,foot,THIGH,CALF,a.mounted?v(side*.622,-.083,1):a.broom?v(side*.3,-.35,1):low?v(M[Q+7]+side*crouch*.4,M[Q+8],M[Q+9]):v(side*(.17+crouch*.48),.05,1))
  bones[L]=world(align(base,knee,Z,THIGH))
  bones[L+1]=world(align(knee,foot,Z,CALF))
  bones[L+2]=world(low&&!a.mounted?mul(new Matrix4().makeRotationFromQuaternion(qB.set(M[Q+3],M[Q+4],M[Q+5],M[Q+6])),at(v(),.13*side)).setPosition(foot):at(foot,.13*side,a.broom?lerp(.42,1.25,clamp(a.broom.lean)):action==='ascend'?.85:pitch*weight))
  feet[j]=xf(root,foot)
  if((hurt||dressed)&&part.endsWith('leg')&&side===woundSide){
   const lower=align(mix(knee,foot,.36),foot,UP,0)
   item(mark,mul(lower,at(v(),0,0,0,v(1.55,.97,1.56))))
  }
  let shoulder=xf(torso,v(side*.215*s.build,SHOULDER,-.002))
  let target=grip[j]||v(side*(.281+.035*weight),height-.008-.07*(1-weight)*(1-seat)+weight*.082*abs(swingArm)+seat*.178+.251*run,.092-.03*(1-weight)+side*(.279+.126*run)*weight*swingArm+seat*.23)
  if(!grip[j]&&crouch>.1&&!B)target.y+=.13
  const N=j?27:15,loose=!grip[j]&&upper>0
  if(loose){
   const to=v(shoulder.x+M[N]*UPPER+M[N+3]*FORE,shoulder.y+M[N+1]*UPPER+M[N+4]*FORE,shoulder.z+M[N+2]*UPPER+M[N+5]*FORE)
   // Hands stay outside a wide skirt.
   if(a.robe)to.x=side*lerp(side*to.x,max(side*to.x,.25+.12*max(0,1.02-to.y)),smooth(1.24,.86,to.y))
   target.lerp(to,upper);if(j&&free)target.lerp(free.at,free.k);const hw=habit?.[j]?habit.ws?.[j]??habit.w:0;if(hw)target.lerp(habit[j],hw)
  }
  const reaching=U&&!(j===0&&grip[0])?U.k[j]:0;if(reaching>.003){const to=toward[j];if(U.grip)target.lerp(to,reaching);else{to.x=side*max(side*to.x,-.02);to.z=max(to.z,shoulder.z+max(.06,sqrt(max(0,.115-(to.y-shoulder.y)**2-(to.x-shoulder.x)**2))));target.lerp(to,reaching)}} // never inside the shoulder, never across the body
  // Clavicle protraction and elbow pole keep tool contacts stable.
  if(tool&&(action==='fell'||action==='buck'||a.wield===1)&&shoulder.distanceTo(target)>.724){
   // Slide the support hand along the haft during the high backswing.
   const heel=xf(tool,v()),axis=sub(xf(tool,UP),heel).normalize()
   const grasp=clamp(sub(shoulder,heel).dot(axis),j?.244:.052,j?.546:.207)
   const better=heel.clone().addScaledVector(axis,grasp)
   if(better.distanceTo(shoulder)<target.distanceTo(shoulder))target=mix(target,better,smooth(.724,.765,shoulder.distanceTo(target)))
  }
  let reach=shoulder.distanceTo(target)
  if(reach>.602)shoulder.addScaledVector(sub(target,shoulder).normalize(),min(.142,(reach-.602)*.858))
  const collar=xf(torso,v(side*.116*s.build,SHOULDER-.004,.0))
  bones[24+j]=world(align(collar,shoulder,Z,.102))
  let hand=clip(shoulder,target,UPPER+FORE+.052)
  let pole=grip[j]?v(side*.64,-.74,-.79):v(side*.36,-.74,-.95)
  // The elbow of an arm that hangs points back, and stays there.
  if(W&&!j&&!stow)pole.lerp(v(-.42,-.12,-1),W.own??0)
  if(loose)pole.lerp(v(M[N]*UPPER-(hand.x-shoulder.x)*.5,M[N+1]*UPPER-(hand.y-shoulder.y)*.5,M[N+2]*UPPER-(hand.z-shoulder.z)*.5).multiplyScalar(6),upper)
  if(habit?.pole&&(habit.ws?.[j]??1)>.02)pole.lerp(habit.pole[j].clone().multiplyScalar(2),habit.ws?.[j]??1)
  // Pushing, the elbow hangs out and down, with the strength of the back behind it.
  // It is led there as a place, not as a direction, so it can never swing round the arm.
  if(reaching>.003){const was=loose?v(M[N],M[N+1],M[N+2]).multiplyScalar(UPPER):sub(joint(shoulder,hand,UPPER,FORE,pole),shoulder);pole=was.lerp(sub(joint(shoulder,hand,UPPER,FORE,v(side*.62,-.8,-.2)),shoulder),reaching)}
  let elbow=joint(shoulder,hand,UPPER,FORE,pole),lower=null
  if(a.role==='wayfarer'){const [u,f]=limbs(side,shoulder,elbow,hand,UPPER,FORE);bones[A]=world(u);bones[A+1]=world(f);lower=f}
  else{bones[A]=world(align(shoulder,elbow,Z,UPPER));bones[A+1]=world(align(elbow,hand,Z,FORE))}
  const natural=()=>align(hand,add(hand,sub(hand,elbow)),v(-side,0,.5),0)
  const hv=habit?.[j]?habit.ws?.[j]??habit.w:0;bones[A+2]=world(loose&&hv>.02?boneBlend(align(hand,add(hand,v(M[N+6],M[N+7],M[N+8])),v(M[N+9],M[N+10],M[N+11]),0),habit.palm?align(hand,add(hand,habit.point||UP),habit.palm,0):natural(),hv):loose?align(hand,add(hand,v(M[N+6],M[N+7],M[N+8])),v(M[N+9],M[N+10],M[N+11]),0):align(hand,add(hand,sub(hand,elbow)),v(-side,0,.5),0))
  if(reaching>.02){
   // The palm is laid on by bending the wrist back, never farther than a wrist goes, and the way there is
   // measured from the forearm: the hand comes along with the arm instead of turning by itself.
   const fore=sub(hand,elbow).normalize(),flat=U.grip?fistHand(hand,U.grip.clone().transformDirection(inverse),fore):pressed(hand,fore,v(-side*.12,1,.1)),was=mul(inverse,bones[A+2]),own=lower||align(elbow,hand,Z,FORE),back=new Matrix4().extractRotation(own).setPosition(hand),there=back.clone().invert()
   const h=mul(back,boneBlend(mul(there,was),mul(there,flat),reaching));bones[A+2]=world(h);if(lower)bones[A+1]=world(rolled(lower,h,side,reaching))
  }
  if((hurt||dressed)&&part.endsWith('arm')&&side===woundSide){
    let wrap=mix(elbow,hand,.46)
    item(mark,mul(align(wrap,hand,UP,0),at(v(),0,0,0,1.114)))
  }
  if(B?.cast&&!j){
   const q=add(hand,v(M[24],M[25],M[26]).multiplyScalar(.13));if(!hot(a.wield))item(spellModel[a.wield],at(q,time*2.43,0,0,.13))
   if(!hot(a.wield))for(let k=0;k<5;k++){const u=k*TAU/5+time*4.3;item(sparkModel[a.wield],at(add(q,v(.11*cos(u),.1*sin(u),.05*sin(2*u))),0,0,0,.013))}
  }
  if(W&&!j&&!stow&&!a.unarmed){
   const fore=sub(hand,elbow).normalize();eased(W.blade,fore,hand.y,a.wield===1?.7:1.1)
   const m=fist(hand,W.blade,fore,a.wield===1),h=fistHand(hand,W.blade,fore);bones[A+2]=world(h);if(lower)bones[A+1]=world(rolled(lower,h,side,1));item(a.wield===1?'axe':a.blade||'sword',m);items.at(-1).fist=true;tip=xf(m,v(0,a.wield===1?.72:1.127,0));sword0=m
  }
  if(F&&!j&&!F.open&&!F.reach){
   // The fist closes round the hilt: fingers across it, the palm behind it.
   const along=F.blade,fore=sub(hand,elbow).normalize(),d=fore.addScaledVector(along,-fore.dot(along)).normalize(),palm=along.clone().cross(d)
   bones[A+2]=world(align(hand,add(hand,d),palm,0))
   if(!a.unarmed){const m=mul(align(hand,add(hand,along),palm,0),at(v(0,a.wield===1?-.135:-FIST,0)));item(a.wield===1?'axe':a.blade||'sword',m);items.at(-1).fist=true;tip=xf(m,v(0,a.wield===1?.72:1.127,0));sword0=m}
  }
  if(F&&(F.open||F.reach&&!j)){
   // Open palms push: fingers up, or the hand lies back like a bowl.
   const fore=sub(hand,elbow).normalize(),up=v(0,1,.12).addScaledVector(fore,-v(0,1,.12).dot(fore)).normalize()
   // Both hands make one cup at the hip, and then one mouth: heel to heel, fingers up and fingers down.
   if(F.cup){const [to,palm]=F.cup==='cradle'?[v(j?-.3:.3,.28,.9),v(j?-.25:.25,.95,-.3)]:F.cup==='rest'?j?[v(-.75,-.1,.5),v(-.1,-.9,-.35)]:[v(-.3,.2,.9),v(-.2,-.95,.1)]:F.cup==='push'?[v(j?-.16:.16,j?-.93:.95,.3),v(j?.05:-.05,j?-.1:.05,1)]:j?[v(-.5,.25,-.55),v(-.25,-.9,-.3)]:[v(.25,-.12,.9),v(.3,.92,.1)];bones[A+2]=world(align(hand,add(hand,to.normalize()),palm.normalize(),0))}
   else bones[A+2]=world(align(hand,add(hand,up.lerp(fore,.35)),fore,0))
  }
  if((B?.cut||B?.armed&&loose)&&!j){
   // The fist's own axis, found from its two stored directions.
   const x=v(M[21],M[22],M[23]).multiplyScalar(-1).normalize(),w=v(M[24],M[25],M[26]).multiplyScalar(1.118),z=w.clone().multiplyScalar(.5).sub(x.clone().cross(w)).normalize(),palm=v(M[24],M[25],M[26])
   const blade=align(hand,add(hand,z),palm,0)
   item(a.blade||'sword',mul(blade,at(v(0,-.135,0))));tip=xf(blade,v(0,.95,0))
  }
  hands[j]=xf(root,hand);errors.push(hand.distanceTo(target))
 }
 bones[15]=world(mul(torso,at(v(0,.577,-.097),0,-lean*(1-.62*smooth(.45,1,lean))+.076+.084*weight+.035*breath)))
 let cloth=[[.169*s.build,.103,.139,.103,0,.139],[.219,-.047,.184,.036,.088,.267],[.269,-.333,.239,-.016,.219,.389],[.301,-.555,.268,-.182,.409,.191],[.33,-.79,.296,-.421,.458,.223]]
 for(let i=0;i<5;i++){
   let [x,h,z,sh,sz,depth]=cloth[i]
   let origin=add(hip,v(0,lerp(h,sh,seat),sz*seat+.044*weight*sin(step*TAU)*i*.25))
   let ring=at(origin,hipYaw*.68-weight*.136*i*sway,-seat*[0,.215,.235,.28,.06][i],roll*.42,v(x,1,lerp(z,depth,seat)+weight*.025*i))
   bones[16+i]=world(ring)
 }
 return {root,frame:a.broom?world(at(v(0,.885+(a.broom.eyes||0)*lerp(.35,.11,clamp(a.broom.lean)),.12*(a.broom.eyes||0)),0,-.085-.05*(a.broom.eyes||0))):null,bones,items,log,hands,feet,head:xf(root,xf(head,v(0,.137,0))),tip:tip?xf(root,tip):null,steel:sword0?mul(root,sword0):null,mouth:xf(root,mouth),hold:action==='bear'?3:action==='practise'||action==='mourn'||action==='kneel'||a.infant&&action==='idle'?0:stow||bowed?shut:a.fists?3:U?.grip?(U.k[0]>.5?1:0)+(U.k[1]>.5?2:0):items.length||log||a.mounted||a.broom||a.climb?(grip[0]?1:0)+(grip[1]?2:0):0,bowl:bowl?xf(root,bowl):null,errors}
}
// The fist round a hilt: fingers across it, the palm behind it. The forearm says how the hand is turned.
// The hilt lies aslant across the palm, as in a handshake, so the wrist has less to do (SLANT).
const SLANT=.35
function fistHand(hand,along,fore){const d=fore.clone().addScaledVector(along,-fore.dot(along));if(d.lengthSq()<.02)d.add(v(0,-.2,.12).addScaledVector(along,.2*along.y-.12*along.z));d.normalize();const palm=along.clone().cross(d),s=clamp(Math.asin(clamp(fore.dot(along),-1,1)),-SLANT,SLANT);return align(hand,add(hand,d.multiplyScalar(cos(s)).addScaledVector(along,sin(s))),palm,0)}
// A wrist goes only so far to the side. Between forearm and blade there are at least 48 and at most 112
// degrees; what is beyond that the blade gives way, and never into the ground.
const NEAR=cos(48*PI/180),FAR=cos(112*PI/180)
function eased(blade,fore,y,long){
 const c=blade.dot(fore),k=clamp(c,FAR,NEAR);if(k===c)return blade
 const d=blade.clone().addScaledVector(fore,-c);if(d.lengthSq()<1e-4)d.set(0,0,1).addScaledVector(fore,-fore.z);blade.copy(d.normalize().multiplyScalar(sqrt(1-k*k)).addScaledVector(fore,k))
 const low=max(-.98,(.07-y)/long);if(blade.y<low&&low<.9){const l=Math.hypot(blade.x,blade.z)||1,s=sqrt(1-low*low)/l;blade.set(blade.x*s,low,blade.z*s)}return blade
}
// A palm laid against something: the hand bent back from the forearm, fingers upwards.
const BACK=1.1
function pressed(hand,fore,up){
 const side=up.clone().addScaledVector(fore,-up.dot(fore)).normalize(),want=Math.acos(clamp(up.clone().normalize().dot(fore),-1,1)),b=min(want,BACK),y=fore.clone().multiplyScalar(cos(b)).addScaledVector(side,sin(b)),z=fore.clone().multiplyScalar(sin(b)).addScaledVector(side,-cos(b))
 return align(hand,add(hand,y),z,0)
}
// The forearm turns along with the hand: half of it, as the two bones in it do. At rest the palm looks
// at the thigh (REST, as the body was modelled).
const REST=Math.atan2(1,.5)
function rolled(fore,hand,side,k){
 const y=v(),z=v(),x=v(),H=v(),P=v();fore.extractBasis(x,y,z);y.normalize();H.setFromMatrixColumn(hand,1).normalize();P.setFromMatrixColumn(hand,2).normalize()
 const ax=H.clone().cross(y),s=ax.length();if(s>1e-4)P.applyAxisAngle(ax.multiplyScalar(1/s),atan2(s,H.dot(y)))
 P.addScaledVector(y,-P.dot(y)).normalize();z.addScaledVector(y,-z.dot(y)).normalize();let t=atan2(z.clone().cross(P).dot(y),z.dot(P))-side*REST;t=atan2(sin(t),cos(t))
 return mul(fore,at(v(),.5*k*t*(1-smooth(1.9,2.95,abs(t)))))
}
function fist(hand,along,fore,axe=false){const d=fore.clone().addScaledVector(along,-fore.dot(along)).normalize();return mul(align(hand,add(hand,along),along.clone().cross(d),0),at(v(0,axe?-.135:-FIST,0)))}
const animation=new WeakMap()
const pa=v(),pb=v(),sa=v(),sb=v()
function boneBlend(from,to,f){
 from.decompose(pa,qA,sa);to.decompose(pb,qB,sb)
 return new Matrix4().compose(pa.lerp(pb,f),qA.slerp(qB,f),sa.lerp(sb,f))
}
// Small habits of people with nothing in their hands, and the wave of a hand.
const groundWork=new Set(['kneelAt','carve','bind','twist','lay','turn','show'])
function gesture(a,action,time,weight){
 const g=time-(a.wave??-99);if(g>=0&&g<2.1&&(action==='idle'||action==='walk')){const w=smooth(0,.38,g)*(1-smooth(1.55,2.1,g)),s=sin(g*11)*smooth(.3,.5,g);return {w,pitch:-.05,0:v(-.4-.09*s,1.62-.02*abs(s),.24),palm:v(0,0,1),point:v(-.34*s,1,0)}}
 if(action!=='idle'||weight>.05||(a.talking||0)>.05||a.alarm!=null&&time-a.alarm<4)return null
 const seed=a.seed||0,len=9+seed%4*1.3,x=time/len+seed*.61,n=Math.floor(x),t=(x-n)*len,k=Math.floor(abs(sin(n*12.99+seed*7.3))*43758)%8
 if(k===0&&t<2.8){const w=smooth(0,.55,t)*(1-smooth(2.2,2.8,t));return {w,pitch:.12,0:v(-.13+.016*sin(t*13),1.735,.02)}} // scratches the head
 if(k===1&&t<3){const w=smooth(0,.6,t)*(1-smooth(2.3,3,t)),s=smooth(.7,1.5,t);return {w,pitch:-.06,0:v(-.17+.13*s,1.665-.02*s,.2)}} // wipes the brow
 if(k===2&&t<4){const w=smooth(0,.6,t)*(1-smooth(3.2,4,t));return {w,pitch:-.08,0:v(-.085,1.69,.235),palm:v(0,-1,.15),point:v(1,.05,.12)}} // shades the eyes
 if(k===3&&t<6.5){const w=smooth(0,.7,t)*(1-smooth(5.7,6.5,t));return {w,pitch:0,0:v(-.235,1.02,.03),1:v(.235,1.02,.03)}} // hands on the hips
 if(k===4&&t<3.4){const w=smooth(0,.5,t)*(1-smooth(2.8,3.4,t)),s=.022*sin(t*10);return {w,pitch:.12,0:v(-.03,1.13+s,.31),1:v(.03,1.13-s,.325)}} // rubs the hands
 if(k===5&&t<2.6){const w=smooth(0,.5,t)*(1-smooth(2,2.6,t));return {w,pitch:-.1,0:v(-.035,1.545,.17)}} // hides a yawn
 return null
}
// ---- from one action to the next. The old pose is kept in the body's own space
// and fades out while the person walks on. Arms and head turn in their joints,
// so nothing comes apart on the way.
const joints=[[24,1],[25,1],[2,1],[3,1],[4,3],[5,4],[6,1],[7,6],[8,7],[21,2],[22,2],[23,2],[26,2],[27,2]],rooted=[0,1,9,10,11,12,13,14,15,16,17,18,19,20]
const swift={take:.14,drop:.14,hammer:.16,strike:.17,swing:.11,weave:.12,dig:.2,pick:.16,hoe:.16,toss:.16,brace:.12,cover:.24,fell:.26}
const stateOf=a=>(a.fight?a.fight+(a.started||0):a.action||'idle')+(a.air?'^':'')+(a.climb?'c':'')+(a.swim?'~':'')+(a.mounted?'m':'')+(a.broom?'b':'')+(a.roll>0?'o':'')+(a.burden?a.burden.u<.92?'l':'h':'')+(a.stoop>.04?'d':'')+(a.wield??'')
// The gap between two poses, taken once at the moment of change and then closed.
const gapOf=(from,to)=>{from.decompose(pa,qA,sa);to.decompose(pb,qB,sb);const q=qA.clone().multiply(qB.clone().invert());if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);return {p:pa.clone().sub(pb),q}}
const none=new Quaternion(),half=new Quaternion()
const closeGap=(m,g,k)=>{m.decompose(pb,qB,sb);half.copy(none).slerp(g.q,k);return new Matrix4().compose(pb.addScaledVector(g.p,k),half.multiply(qB),sb)}
export function animatedPose(a,t,ground,given=null){
 const cur=given||pose(a,t,ground),key=stateOf(a);let s=animation.get(a)
 if(!s||s.t>t||t-s.t>.284||Math.hypot(s.last.root.elements[12]-cur.root.elements[12],s.last.root.elements[14]-cur.root.elements[14])>1.2){animation.set(a,{t,key,last:cur,begin:t,from:null});return cur}
 if(s.key===key&&!s.from){s.last=cur;s.t=t;return cur}
 const inv=cur.root.clone().invert(),B=cur.bones,own=[];for(const i of rooted)own[i]=mul(inv,B[i]);for(const [i,p] of joints)own[i]=mul(B[p].clone().invert(),B[i])
 if(s.key!==key){
  const old=s.last.root.clone().invert(),L=s.last.bones,gap=[];for(const i of rooted)gap[i]=gapOf(mul(old,L[i]),own[i]);for(const [i,p] of joints)gap[i]=gapOf(mul(L[p].clone().invert(),L[i]),own[i])
  s.key=key;s.from={gap,items:cur.items.map(q=>{const o=s.last.items.find(o=>o.mesh===q.mesh);return {mesh:q.mesh,gap:o?gapOf(mul(old,o.matrix),mul(inv,q.matrix)):null}})};s.begin=s.t;s.dur=a.sky?.17:a.fight?.1:swift[a.action]||(a.air||a.roll>0?.13:tasks[a.action]?.42:.32)
 }
 const k=1-smooth(0,s.dur,t-s.begin)
 if(k>0){
  // What is held in the fist stays there: it follows the hand through the change, not a way of its own.
  const held=cur.items.filter(q=>q.fist),grip=held.length?B[5].clone().invert():null,rel=held.map(q=>mul(grip,q.matrix))
  const G=s.from.gap;for(const i of rooted)B[i]=mul(cur.root,closeGap(own[i],G[i],k));for(const [i,p] of joints)B[i]=mul(B[p],closeGap(own[i],G[i],k))
  held.forEach((q,i)=>q.matrix=mul(B[5],rel[i]))
  for(const q of cur.items){if(q.fist)continue;const o=s.from.items.find(o=>o.mesh===q.mesh);q.matrix=o?.gap?mul(cur.root,closeGap(mul(inv,q.matrix),o.gap,k)):mul(q.matrix,at(v(),0,0,0,smooth(.25,.8,1-k)+.001))}
 }else s.from=null
 s.last=cur;s.t=t;return cur
}
let shieldMesh,boardMesh,babyMesh,bandMesh,coilOne
const coilMesh2=()=>coilOne??=coilMesh()
function ropeBand(){if(!bandMesh){bandMesh=new Mesh();for(let i=0;i<4;i++)bandMesh.loft([[-.03+i*.02,.075,.05],[-.013+i*.02,.075,.05]],[0xb89a66,0xa8885a][i%2],10,0,false);bandMesh.pack()}return bandMesh}
function swaddled(){
 // Lies along x with its head in the elbow, face up and a little forward.
 if(!babyMesh){const m=babyMesh=new Mesh(),wool=0xe6d6b4
  m.local(at(v(),0,0,-Math.PI/2),()=>{m.loft([[-.2,.02,.02],[-.17,.05,.045],[-.08,.072,.062],[.03,.078,.066],[.1,.062,.056],[.125,.045,.045]],wool,12,0);for(const y of [-.12,-.04,.04])m.loft([[y-.008,.078-.05*(y<-.1?.3:0),.067],[y+.008,.08-.05*(y<-.1?.3:0),.069]],0xb5583a,12,0,false)})
  m.oval(v(.17,.012,0),.066,.063,.064,0xd9c49a,11,7,0);m.oval(v(.168,.036,.02),.05,.045,.05,0xeab48e,11,7,7)
  for(const e of [-1,1]){m.oval(v(.178,.077,.022+e*.018),.0025,.004,.009,0x4a2f22,6,4,7);m.oval(v(.155,.07,.022+e*.028),.011,.007,.011,0xe59a7e,6,4,7)}m.oval(v(.16,.084,.022),.007,.006,.006,0xe2a07e,6,4,7);m.oval(v(.146,.077,.022),.003,.003,.01,0xb8604e,6,4,7);m.pack()}
 return babyMesh}
function board(){if(!boardMesh){boardMesh=new Mesh();boardMesh.box(v(0,.03,0),.2,.045,2.5,0xc79a62,1);boardMesh.box(v(.02,.075,.05),.18,.04,2.4,0xb58550,1);boardMesh.pack()}return boardMesh}
function heater(){if(!shieldMesh){shieldMesh=new Mesh();kinds.shield().draw(shieldMesh);shieldMesh.pack();shieldMesh.fine=painted('shield')}return shieldMesh}
export function drawPerson(r,a,t,ground){
 if(a.abed&&a.lie){
  // Asleep: the body stands in thought and is laid down as a whole.
  const c=v(a.lie.x,a.lie.y+.2,a.lie.z),d=max(1,c.distanceTo(r.cam.position)-(r.stand||0));if(d>26||!r.visible(c,1.5))return
  const T=laid(a),p=pose({...a,x:0,y:0,z:0,yaw:0,action:'idle',actionLocked:false,look:null,gait:0,run:0,speed:0,abed:null,lie:null,infant:false,still:1},(a.seed||0)*3+.02*sin(t*1.4),()=>0),B=p.bones.map(m=>mul(T,m))
  drawLiving(r,a,skinFor(a,B,(looks[a.role]||looks.mason).build),c,r.p.detail<.7?0:d<7?1:0,0,1.4,buildBody(a.abed==='sky'?a.role:bareRole(a),0),1);return
 }
 let center=v(a.x,a.y+1,a.z),d=max(1,center.distanceTo(r.cam.position)-(r.stand||0))
 if(d>(r.p.detail<.6?38:57)||!r.visible(center,2.5)&&(!r.map||!r.visible(center,2.5,r.shadowView.planes)))return
 let posed=d<14?animatedPose(a,t,ground):pose(a,t,ground)
 if(d<11&&!a.abed&&!a.fall)swingRings(a,posed.bones,t,r.enclosed?{x:0,z:0}:{x:.4+4*(r.air?.storm||0),z:.2+2*(r.air?.storm||0)})
 const fine=r.p.detail
 const shape=(looks[a.role]||looks.mason).build;let mesh=bodyAt(bareRole(a),fine<.7?(d<5?1:0):d<3.9*fine?2:d<9.6*fine?1:0,posed.hold);if(a.maim&&d<14){mesh=withoutFingers(a,mesh,shape);drawMaim(r,a,posed.bones,center,a.maim.now)}
 if(a.garb==='rags'||a.dirt>.03)drawLiving(r,a,skinFor(a,posed.bones,(looks[a.role]||looks.mason).build),center,fine<.7?(d<5?1:0):d<9.6*fine?1:0,posed.hold,1.53,buildBody(bareRole(a),0),a.flash>t?1.71:1)
 else r.draw(mesh,skinFor(a,posed.bones,(looks[a.role]||looks.mason).build),center,1.53,1,buildBody(bareRole(a),0),a.flash>t?1.71:a.hp<48?.86:1,false,a.dirt>.03?[0,1,2,1,a.dirt]:0)
 for(let item of posed.items)r.draw(item.mesh,item.matrix,center,2.13)
 return posed
}
