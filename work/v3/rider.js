import {drawCarried} from './ascend'
import {figureOf} from './wayfarer'
import {stooping} from './craft'
import {burdenOf} from './carry'
import {tyingOf,whirlOf,flingOf} from './lasso'
import {clod} from './dirt'
import {bowMesh,nockOf,arrowsLeft,handPath,reloading} from './bow'
import {gear} from './gear'
import {armsTier} from './shops'
import {coilMesh} from './lasso'
let coilOnce;const coilMesh1=()=>coilOnce??=coilMesh()
import {BOW,SPADE,LASSO,PICK,HOE} from './equipment'
import {lerp,v,UP,Z,X,at,align,xf,mul,add,sub,scale,mix,rng,clamp,smooth,sin,cos,PI,TAU,tint,max,min,abs,Matrix4,Quaternion} from './core'
import {Mesh,MAT as M,ring} from './mesh'
import {prop} from './props'
import {drawHand,POSE,blendPose,palm,grasped,graspedRight} from './hands'
import {drawArms} from './eyearms'
import {eyeHands} from './eyehands'
const iron=0x677582,sheen=0x9dabba,brass=0xeaab50,hide=0x563420,dark=0x29191a,leather=0x914323
function horse(){
 let m=new Mesh(),hair=0x211d24,coat=0x37272a,rand=rng(89)
 // Curved neck in rider coordinates. The bridle and mane wrap the volume.
 m.loft([[-.876,.315,.364,0,.616],[-.546,.254,.34,0,.407],[-.264,.206,.254,0,.26],[-.107,.159,.222,0,.124],[.034,.14,.143,0,.012]],coat,20,M.wood)
 m.oval(v(0,.004,-.053),.157,.187,.207,coat,16,8,M.wood)
 m.oval(v(0,-.121,-.233),.132,.15,.223,coat,14,7,M.wood)
 for(let j of [-1,1]){
   m.local(at(v(.097*j,.094,-.043),0,-.16,-j*.244),()=>{
     m.loft([[-.016,.033,.048],[.076,.048,.052],[.152,.032,.035],[.233,.003,.007]],tint(coat,.81),10,M.wood)
     m.tri(v(-.034,.061,.044),v(.034,.061,.044),v(.002,.208,.019),hair,M.wood)
     m.line([v(.035*j,.05,.036),v(.033*j,.105,.042),v(.002*j,.223,.01)],[.01,.007,.001],0x9c6439,M.wood,5)
   })
   m.line([v(.153*j,.044,-.072),v(.166*j,.009,-.004),v(.157*j,-.079,-.11),v(.129*j,-.175,-.25)],.018,dark,M.wood)
   m.oval(v(.163*j,-.041,.008),.023,.033,.021,brass,9,5,M.metal)
   m.oval(v(.168*j,-.041,.023),.014,.023,.011,dark,9,5,M.wood)
   m.line([v(.136*j,.069,-.008),v(.129*j,.111,.071),v(.073*j,.136,.116),v(0,.134,.119)],.017,hide,M.wood,7)
   m.line([v(.15*j,-.1,.14),v(.158*j,-.099,.236),v(.124*j,-.1,.301),v(.039*j,-.095,.361),v(0,-.092,.372)],.013,brass,M.metal,7)
 }
 for(let i=0;i<28;i++){
   let t=i/27,y=.115-.742*t,z=.099+.746*t
   let w=.093+t*.12
   for(let side of [-1,1]){
    let c=tint(hair,.74+rand()*.43)
    let A=v((rand()-.5)*.028,y+.043,z-.041),B=v(side*w*.58,y+.029,z+.05)
    let C=v(side*w*(1+rand()*.28),y-.152,z+.124),D=v(0,y-.026,z+.102)
    let primary=v(side*.64,.59,.48).normalize()
    // Broad locks overlap down the neck. Each strand has its own swept highlights.
    const crest=add(A,v(.013*side,.024,.048))
    const knee=add(B,v(.011*side,.026,.028))
    m.face(A,knee,C,D,c,M.wood,primary)
    for(let k=0;k<7;k++){
      let t0=rand()*.73,w0=rand()*.009+.0031
      let H=add(mix(crest,knee,t0),v(0,.011,.011))
      let N=add(mix(D,C,.41+rand()*.56),v(.007*side,-rand()*.076,.041))
      let F=mix(H,N,.41)
      F.z+=.034+rand()*.015;F.y+=.037;F.x+=side*.012
      const norm=v(side*.47,.765,.41).normalize()
      let col=tint(rand()<.19?0x736150:0x35292a,.58+rand()*.49)
      let u=add(F,v(side*w0,.004,.003)),L=add(F,v(-side*w0*.26,-.002,0))
      m.tri(H,u,L,col,M.wood,norm)
      m.tri(u,L,N,tint(col,.77),M.wood,primary)
    }
   }
 }
 for(let j=0;j<2;j++){
   let last
   for(let i=0;i<=18;i++){
     let a=-1.5+i/18*3
     let p=v((.17+j*.074)*sin(a),.114-j*.327-.055*(1-cos(a)),.058+j*.35+(.163+j*.099)*cos(a))
     if(last){
      m.rod(last,p,.011,.011,hide,5,M.wood)
      let center=mix(last,p,.5)
      m.oval(center,.013,.009,.013,i%2?brass:0xb07c39,5,3,M.metal)
     }
     last=p
   }
 }
 return m.pack()
}
const saddle=horse(),cord=new Mesh().rod(v(),UP,.011,.011,dark,5,M.wood).pack()
export function firstPerson(w,r){
 if(w.p.swim)return
 if(w.p.broom?.sky&&w.p.broom.carry)drawCarried(w,r,figureOf(w).root)
 let p=w.p,t=w.s.time,sw=p.swing,f=sw?clamp((t-sw.born)/sw.length):0,bob=p.walk
 let camera=r.cam.matrixWorld,F=Math.tan(r.cam.fov*PI/360)/.614
 const draw=(mesh,matrix)=>r.draw(mesh,mul(camera,matrix),null,3,0,false,1.23,true)
 // Both arms belong to one body, so they are gathered first and drawn together.
 const frames=[null,null],poses=[POSE.grip,POSE.grip]
 function limb(side,frame,pose){frames[side>0?0:1]=frame;poses[side>0?0:1]=pose}
 try{holdings()}finally{drawArms(w,r,frames,poses,F)}
 function holdings(){
 function wrist(side,hand,orientation){limb(side,side<0?grasped(orientation):graspedRight(orientation),POSE.grip)}
 if(p.mount&&!w.timber.held){
   let loc=v(.023*sin(bob)*p.motion,-.535*F+.026*sin(2*bob-.29)*p.motion+.006*sin(t*2)-p.pitch*.202,-1.329)
   let frame=at(loc,.033*sin(bob)*p.motion,cos(bob*2)*p.motion*.039+.009*sin(t*.67),.018*sin(bob)*p.motion)
   draw(saddle,frame)
   for(let side of [-1,1]){
    let root=xf(frame,v(side*.167,-.041,.018)),hand=v(side*min(.302,.346*r.cam.aspect)*F,-.436*F+.012*cos(bob*2-1)*p.motion,-.778)
    let last=root
    for(let j=1;j<=5;j++){
      const u=j/5,curve=Math.sin(u*PI)
      const knot=add(mix(root,hand,u),v(.012*side*curve,-curve*(.052+.007*cos(bob*2-u)*p.motion),0))
      draw(cord,align(last,knot));last=knot
    }
    if(side<0||!sw)wrist(side,hand,at(hand,.726*side,-.663,.41*side))
   }
   if(!sw)return
 }
 const stoop=stooping(w)
 if(stoop>.02){const u=clamp((t-p.stoop.born)/p.stoop.len),tear=p.stoop.kind==='bough'?sin(clamp((u-.3)/.3)*PI)*.1:0;for(const s of [-1,1])limb(s,palm(v(s*(.09+tear)*F,(-.5+.26*stoop)*F,-.52),v(-s*.25,-.35,-.9),v(-s*.5,-.8,.2)),POSE.hold);return}
 // Both hands at the knots of somebody who lies there.
 const T=tyingOf(w);if(T&&T.k>.03){const inv=camera.clone().invert();for(const s of [-1,1]){const h=xf(inv,T.hands[s>0?0:1]);h.z=clamp(h.z,-.95,-.3);h.x=clamp(h.x,-.45,.45);h.y=clamp(h.y,-.5*F,.2);limb(s,palm(add(mix(v(s*.3*F,-.62*F,-.35),h,T.k),v(s*.02,.02,.06)),v(-s*.35,-.45,-.82),v(-s*.75,-.6,.15)),POSE.hold)}return}
 const load=burdenOf(w)
 if(load&&load.u>=.68){
   // One hand lies over what is on the shoulder.
   const inv=camera.clone().invert(),K=smooth(.68,1,load.u);let q
   if(load.kind==='log'){const b=w.timber.held,x=b.axis.clone();if(x.dot(w.forward)<0)x.negate();q=xf(inv,b.c.clone().addScaledVector(x,.5).add(v(0,b.rad*.95,0)))}
   else if(load.kind==='body')q=xf(inv,v(...w.hold.a.fall.points[10]).add(v(0,.13,0)))
   else return
   q.z=clamp(q.z,-.75,-.4);q.x=clamp(q.x,.12,.42);limb(1,palm(add(mix(v(.3,-.5,-.4),q,K),v(.07,.0,.09)),v(-.55,-.12,-.83),v(-.25,-.95,.1)),POSE.hold);return
 }
 if(w.timber.held){
   const b=w.timber.held,inv=camera.clone().invert()
   for(let side of [-1,1]){
     let pt=b.c.clone().addScaledVector(b.axis,.285*side)
     let local=xf(inv,pt);local.y-=b.rad*.73;local.z+=b.rad*.25
     let hand=mix(v(side*.194,-.29,-.492),local,.68)
     if(hand.z<-.26)wrist(side,hand,at(hand,side*.274,-.61,.12*side))
   }
   return
 }
 function aimBow(){
  // The bow comes up in the left hand, a little aslant; the right draws the string to the cheek.
  const re=reloading(p,t),since=t-(p.shotAt??-9),K=p.bow?.draw||0,D=smooth(0,1,K)*.35+K*.65,u=smooth(0,1,p.raised||0),full=p.bow?.full||0,sway=.0035*sin(t*1.7)+.002*sin(t*2.9)+.0014*full*sin(t*23),jump=since<.5?Math.exp(-since*9)*(p.shotDraw??1):0
  const k=since<.3?.1*Math.exp(-since*15)*abs(sin(since*88)):D*.53
  const grip=mix(v(-.33*F,(-.52+.014*sin(bob*2)*p.motion)*F,-.6),v((-.135+sway)*F,(-.1+.012*sin(bob*2)*p.motion-sway*.6-.02*jump)*F,-.84+.03*D-.05*jump),u),m=at(grip,PI+lerp(.55,.13,u),lerp(-.4,-.05,u)-.1*jump,lerp(.75,.36,u)),ahead=v(0,0,1).transformDirection(m),nock=xf(m,nockOf(k))
  const q=handPath(re,nock,xf(m,nockOf((p.shotDraw??1)*.53)),v(.5*F,-.3*F,-.12),v(.42*F,-.2*F,-.26),v(.24*F,-.24*F,-.44),ahead,v(-.45,.6,-.5)),grasp=add(q.hand,v(.055,-.045,.07)),low=v(.36*F,-.62*F,-.3)
  draw(bowMesh(k,armsTier(w.s,'bow')),m);if(q.arrow&&arrowsLeft(w.s)>0&&u>.12)draw(gear('arrow'),new Matrix4().makeTranslation(-.012,.05,0).multiply(q.arrow));wrist(-1,xf(m,v(0,-.02,0)),m)
  if(u>.04)limb(1,palm(mix(low,grasp,re==null?smooth(.05,.7,u):1),v(-.5,.3,-.81),v(-.62,-.7,.15)),POSE.grip)
 }
 const h=w.hold
 if(h&&h.mode==='hand'){
   // Both hands on the thing itself, wherever it has swung to.
   const c=h.b?h.b.c:v(...h.a.fall.points[h.part]),inv=camera.clone().invert(),q=xf(inv,c),half=h.b?clamp(h.b.rad*.62,.05,.3):.09,lift=.012*sin(bob*2)*p.motion
   for(const side of [-1,1]){
    const g=mix(v(side*(half+.05),-.3,-.5),v(q.x+side*half,q.y-.03,q.z+.06),.62);g.z=clamp(g.z,-.86,-.36);g.y=clamp(g.y,-.46*F,.1)+lift
    limb(side,palm(add(g,v(side*.015,-.02,.1)),v(-side*.2,.22,-.95),v(-side,.12,-.1)),POSE.hold)
   }
   return
 }
 let tool=sw?.tool??p.tool;if(tool===BOW){aimBow();return}
 if(tool===LASSO){
  // The coil in the left hand, the right one turning the loop or holding the rope.
  const u=p.raised||0,k=whirlOf(w),o=flingOf(w),pull=w.rope?.haul?.05*sin(t*7):0,R=v((.27+.03*u*sin(k))*F,(-.27+.31*u+.012*sin(bob*2)*p.motion)*F,-.6+.05*u*cos(k)+pull).lerp(v(.13*F,.02*F,-.86),o),L=v(-.2*F,(-.3+.012*sin(bob*2)*p.motion)*F,-.5-pull)
  limb(1,palm(R,v(-.15,.35,-.9),v(-1,.1,-.1)),POSE.hold);limb(-1,palm(L,v(.2,.3,-.93),v(1,.1,-.1)),POSE.hold);draw(coilMesh1(),at(add(L,v(.015,-.1,-.03)),.5,.1,.1,.8));return
 }
 const narrow=1-smooth(.49,1.28,r.cam.aspect)
 let prep=smooth(0,.26,f)*(1-smooth(.26,.56,f)),strike=smooth(.26,.58,f)*(1-smooth(.63,1,f))
 if(tool===SPADE){
   const wind=smooth(.009,.243,f),drive=smooth(.237,.5,f),lift=smooth(.534,.781,f),rest=smooth(.782,1,f)
   const raised=wind*(1-drive),plant=drive*(1-lift)
   const base=v((.227+.061*raised-.201*lift)*F,(-.219+.198*raised-.034*plant-.068*lift)*F,-.468-.154*plant-.085*lift)
   if(p.tool!==SPADE&&!sw?.toss)base.y-=.6*(1-smooth(0,.143,f)+rest)
   const reach=v(-.26-.136*lift,-.221+.526*raised-.425*plant,-.923)
   // In the hands: carried upright, level with earth on it, low when it shoves.
   const S=p.scrape||0,T=sw?.toss?f:0,L=!sw&&p.load>0||sw?.toss?1:0,go=smooth(.25,.5,T)*(1-smooth(.7,1,T)),back=smooth(0,.25,T)*(1-smooth(.25,.45,T)),sway=.012*sin(bob*2)*p.motion
   if(!sw||sw.toss){base.set(.24*F,(-.31+sway)*F,-.42);reach.set(-.42,.5,-.62);base.lerp(v(.2*F,(-.27+sway)*F,-.36),L);reach.lerp(v(-.2,-.03,-.95),L);base.lerp(v(.27*F,-.33*F,-.26),back);reach.lerp(v(-.4,-.3,-.8),back);base.lerp(v(.13*F,-.13*F,-.6),go);reach.lerp(v(-.1,.36,-.92),go);base.lerp(v(.2*F,-.3*F,-.3),S);reach.lerp(v(-.13,-.72,-.72),S)}
   reach.normalize()
   const grip=align(base,add(base,reach),UP,0)
   draw(prop('spade'),grip);if(p.load>0&&(!sw||(sw.toss?f<.42:f>.52)))draw(clod(),mul(grip,at(v(0,1.3,.07),0,0,0,v(.15,.17,.1).multiplyScalar(.7+.5*min(1,p.load/.05)))))
   const rear=xf(grip,v(0,.038,0)),fore=xf(grip,v(0,.47-.069*plant,0))
   wrist(1,rear,at(rear,-.07,-.51,-.22))
   wrist(-1,fore,at(fore,.288,-.716,-.393))
   return
 }
 // Pickaxe: over the shoulder, down with the whole weight, a moment of rest in the stone.
 // Hoe: lifted a little, let fall ahead, and drawn back through the roots.
 if(tool===PICK||tool===HOE){
   const P=tool===PICK,g=sw&&sw.tool===tool?f:0,up=P?smooth(0,.34,g)*(1-smooth(.38,.5,g)):smooth(0,.26,g)*(1-smooth(.3,.46,g)),down=P?smooth(.38,.5,g)*(1-smooth(.66,.96,g)):smooth(.32,.47,g)*(1-smooth(.84,1,g)),pull=P?0:smooth(.5,.8,g)*(1-smooth(.86,1,g)),jar=P?.018*sin(g*160)*smooth(.49,.5,g)*(1-smooth(.5,.6,g)):0,sway=.012*sin(bob*2)*p.motion
   const base=v(.25*F,(-.33+sway)*F,-.42),reach=v(-.4,.62,-.62)
   if(P){base.lerp(v(.3*F,-.16*F,-.4),up);reach.lerp(v(.06,.96,.2),up);base.lerp(v(.1*F,(-.3+jar)*F,-.42),down);reach.lerp(v(-.1,-.24,-.96),down)}
   else{base.lerp(v(.27*F,-.27*F,-.4),up);reach.lerp(v(-.2,.4,-.88),up);base.lerp(v(.15*F,-.24*F,-.42+.26*pull),down);reach.lerp(v(-.1,-.6+.05*pull,-.8),down)}
   reach.normalize();const grip=align(base,add(base,reach),UP,0);draw(prop(P?'pickaxe':'hoe'),grip)
   // The upper hand slides towards the lower one as the pick comes down.
   const rear=xf(grip,v(0,.02,0)),fore=xf(grip,v(0,(P?.52-.2*down:.5-.06*down)*(1-.62*up),0));wrist(1,rear,at(rear,-.07,-.51,-.22))
   // Over the shoulder the left arm would fill the whole view, so it stays below the picture.
   if(P&&up>.02)fore.lerp(v(-.2*F,-.95*F,-.3),smooth(.02,.45,up));if(up<.6||!P)wrist(-1,fore,at(fore,.288,-.716,-.393));return
 }
 eyeHands(w,r,limb,draw,F,narrow)
 }
}
