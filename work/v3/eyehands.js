import {orb} from './ascend'
import {v,at,mul,align,xf,add,mix,sub,Matrix4,Quaternion,clamp,lerp,smooth,sin,cos,abs,max,PI,TAU} from './core'
import {drawn,rolling} from './combat'
import {eyeDraw} from './sheath'
import {steel} from './arms'
import {swordMesh,armsTier,swordAway,enchanted} from './shops'
import {eyeBrand} from './brand'
import {flameCard} from './flames'
import {spellModel,sparkModel} from './equipment'
import {prop} from './props'
import {acts} from './fight'
import {palmsOf} from './shoving'
import {REST,cutAt,gestureAt,gestures,gestureOf,palmKeys,weigh,heldTool,flow,fistOf,leftFist,POSE,palm,mixPose} from './eyearms'
// Sword, axe and magic from the traveller's own eyes. What the hands do is told by eyearms.js; here it
// is chosen, put together with weight and breath, and handed on. The light of a spell sits in the palm
// that makes it, and w.eyePalm tells the rest of the game where in the world that palm is.
const low=v(-.33,-.52,-.3),sway=(q,k=1)=>at(v(q.x*k,q.y*k,q.z*k),q.k.x*-.55*k,q.tip*k,q.roll*k)
const free={f:[.3,.46,.34],t:[.08,.16,.12],fan:.05}
export function eyeHands(w,r,limb,draw,F,narrow){
 const p=w.p,t=w.s.time,s=p.swing,f=s?clamp((t-s.born)/s.length):0,deed=p.deed,tool=s?.tool??p.tool,q=weigh(w),spell=tool>1,wide=x=>x*(1-.2*narrow)*F
 const put=(a)=>v(wide(a.x),a.y*F,a.z),axe=(spell?p.blade:tool)===1,away=swordAway(w)&&(p.tool===0||p.tool>1),bare=tool===19
 let show={kind:'none',key:'none',tool:null,R:null,L:null,pr:POSE.grip,pl:free},glow=null
 // ------------------------------------------------------------- what the hands do
 if(tool===20){
  // Ascendant: what each hand shows follows what the body outside does (fight.js, skyAct).
  const b=p.broom?.sky?p.broom:null,act=s?.act?.startsWith('sky')?s.act:deed?.act?.startsWith('sky')?deed.act:null,race=b&&b.boost>.45&&!act,fly=b&&b.lean>.45&&!act,name=side=>{
   if(act==='skyR'||act==='skyL')return act===(side>0?'skyR':'skyL')?'strike':'drawn';if(act==='skyp1'||act==='skyp2'||act==='skyburst')return (act!=='skyp2')===(side>0)?'skyfist':'skyback';if(act==='skykick')return 'skyup';if(act==='skycharge')return 'skycup';if(act==='skybeam')return 'skybeam';if(act==='skyease')return 'strike'
   return b?.carry?'skycarry':b?.strike||race?'skyrace':fly?'skyfly':'strike'}
  const live=s?.act?f:act==='skyease'?.6+.4*clamp((t-deed.born)/deed.length):0,X=b?.flex||{side:0,arch:0},u0=act==='skyR'||act==='skyL'?.2+.8*live:live
  show={...show,kind:'bare',key:(act||'')+(s?s.born:'')+name(1)+name(-1),quick:act?.08:.2};const w0=w.p.ghost&&t-w.p.ghost<.3?1-(t-w.p.ghost)/.3:0
  for(const side of [1,-1]){const g=gestureAt(palmKeys(name(side),side),u0),pos=put(g.pos),hum=act==='skybeam'?.006:act==='skycharge'?.003+.004*clamp((t-deed.born)/.5):b?.0025*clamp(b.speed/30):0
   pos.x+=-.05*X.side+hum*sin(t*57+side);pos.y+=.028*X.side*side-.035*X.arch+hum*sin(t*71+side*2)+(b&&!act?.008*sin(t*1.9+side):0)-.2*w0;pos.z+=.03*X.arch+.12*w0
   const m=mul(at(v(),0,0,-.16*X.side),new Matrix4().makeRotationFromQuaternion(g.turn).setPosition(pos));if(side>0){show.R=m;show.pr=g.pose}else{show.L=m;show.pl=g.pose}}
  w.heroHands={at:t,act,u:act==='skycharge'?clamp((t-deed.born)/.5):0}
 }else if(bare){
  const act=s?.act==='grab'?null:s?.act,u=act?f:0,keys=side=>act==='palms'?palmKeys('both',side):act==='loose'?palmKeys('loose',side):act===(side>0?'palmR':'palmL')?palmKeys('strike',side):act?palmKeys('drawn',side):deed?.act==='gather'?palmKeys('gather',side):palmKeys('strike',side)
  show={...show,kind:'bare',key:act?act+s.born:deed?.act==='gather'?'gather':'wait',quick:.12};for(const side of [1,-1]){const g=gestureAt(keys(side),u),pos=put(g.pos);if(deed?.act==='gather'){const c=deed.charge||0;pos.x+=side*.05*c*F;pos.y+=.0025*sin(t*47+side)*c}const m=new Matrix4().makeRotationFromQuaternion(g.turn).setPosition(pos);if(side>0){show.R=m;show.pr=g.pose}else{show.L=m;show.pl=g.pose}}
 }else{
  // ---- the right hand: steel, or open while the sword is on its way
  const ask=deed?.act==='call'?smooth(0,.3,t-deed.born):0,open=away||p.armed===false&&!p.drawing
  let hand=v(...REST.h),blade=v(...REST.b).normalize(),left=null,two=0
  if(!spell){
   const name=s?.act&&s.act!=='hop'?s.act:s?.move||(deed?.act==='aim'?'aim':null),u=s?f:deed?.act==='aim'?((t-deed.born)/acts.aim.len)%1:0
   if(name){const c=cutAt(name,u);hand=c.hand;blade=c.blade;left=c.left;two=c.two}
   show.kind=open?'open':axe?'axe':'sword';show.key=name?name+(s?s.born:'aim'):'rest';show.quick=name?.09:.2
  }else{
   // While the left hand casts, the steel waits lower and farther out.
   hand.add(v(.06,-.085,.03));blade.set(.36,.8,-.42).normalize();show.kind=open?'open':axe?'axe':'sword';show.key='low'
   if(p.armed===false||h(w)?.mode==='mind'&&h(w).heavy)show.kind='left'
  }
  const calm=s||deed?0:1
  if(calm){
   // Running, the point goes out and forward and both arms work.
   const R=q.run;hand.lerp(v(.33,-.33,-.4),R);blade.lerp(v(.56,.52,-.64),R).normalize()
   const g=p.guardWeight||0;if(g>.004&&!spell){const jolt=p.shake?p.shake.power*clamp(1-(t-p.shake.born)/.2):0;hand.lerp(v(.16,-.15+.03*jolt,-.44+.05*jolt),g);blade.lerp(v(-.8,.58,-.14),g).normalize();left=mix(low,v(-.17,-.17,-.42),g)}
   if(p.slide){hand.add(v(.05,-.06,.05));blade.lerp(v(.8,.3,-.5),.8).normalize()}
   if(R>.02&&!left)left=mix(low,v(-.27,-.33-.05*cos((p.stride||0)*TAU*2),-.4-.09*sin((p.stride||0)*TAU)),R)
  }
  if(p.dodge){
   // Tucked in and out of the way, then up again; the other hand meets the ground.
   const u=rolling(p,t),k=smooth(0,.2,u)*(1-smooth(.62,1,u)),side=p.dodge.act==='dashR'?1:p.dodge.act==='dashL'?-1:0;hand.lerp(p.dodge.kind==='hop'?v(.2,-.2,-.42):v(.36,-.3-.05*k,-.34),k);blade.lerp(p.dodge.kind==='hop'?v(-.16,.62,-.77):side>0?v(-.62,.44,-.64):v(.93,.12,-.34),k).normalize()
   left=mix(low,p.dodge.kind==='roll'?v(-.12,-.2-.1*smooth(.2,.5,u),-.46):v(-.3,-.24,-.42),k)
  }
  if(show.kind==='sword'||show.kind==='axe'){
   let m=heldTool(put(hand),blade),out=drawn(p,t)
   if(out<1){if(axe){const o=1-out;m=mul(at(v(.1*o,-.5*o+.12*sin(PI*out),.1*o),0,-.4*o,.6*o),m)}else m=eyeDraw(out,xf(m,v()),m,F)}
   m=mul(sway(q,s||deed?.35:1),m);show.tool=m;if(left&&!spell)show.L=two>.5?null:palm(put(left),v(.2,.5,-.84),v(.5,.2,-.84));if(two>.02&&!axe||two>.02)show.two=two
   if(two>.02&&left)show.L=palm(put(left.lerp(v(hand.x-.05,hand.y-.12,hand.z+.04),two)),v(.2,.6,-.77),v(.6,.1,-.8))
  }else if(show.kind==='open'){
   // The sword is away: the hand that threw it waits, open.
   if(!spell&&away||s?.act==='hurl'){const c=s?.act==='hurl'?cutAt('hurl',f).hand:v(.29,-.32+.05*ask,-.47);show.R=mul(sway(q,.8),palm(put(c),v(-.2,.42,-.88),v(-.72,.6,.1)));show.pr=s?.act==='hurl'&&f<.6?POSE.open:free
    // The hand that threw it asks for it.
    if(ask>.02){show.R=mixFrame(show.R,mul(sway(q,.5),palm(put(v(.14,-.09,-.66)),v(-.1,.93,-.35),v(-.1,-.25,-.96))),ask);show.pr=mixPose(free,POSE.open,ask)}}
  }
  // Until it has left the hand the sword is in it.
  if(s?.act==='hurl'&&!w.hurled&&f<.5){const c=cutAt('hurl',f);show.kind='sword';show.key='hurl'+s.born;show.tool=heldTool(put(c.hand),c.blade);show.L=palm(put(c.left),v(.2,.5,-.84),v(.4,.2,-.88))}
  // ---- the left hand and its magic
  if(spell){
   const hold=h(w),c0=w.cast,name=gestureOf[tool]||'fling',on=hold?.mode==='mind'||c0?.on,charge=c0?.charge||0,loading=c0&&!c0.on&&(tool===9||tool===18)
   // Held spells stay at the moment of release; what is charged stays in the gathering.
   let u=s?f:on?.52:loading?lerp(.12,.36,smooth(0,.35,t-c0.born)):0
   const g=gestureAt(gestures[name],u),pos=put(g.pos),shiver=on?1:loading?charge:0;pos.add(v(.0022*sin(t*53)*shiver,.0026*sin(t*61+1)*shiver-(on?.07:0),.02*(on?sin(t*2.3)*.4:0)))
   const m=mul(sway(q,s?.4:.8),new Matrix4().makeRotationFromQuaternion(g.turn).setPosition(pos));show.L=m;show.pl=g.pose;show.key='low';show.lkey=name+(s?s.born:on?'on':loading?'load':'rest');glow={tool,u,on,loading,charge,cast:!!s}
  }
 }
 // ------------------------------------------------------------- and how they come there
 const out=flow(w,show)
 // The casting hand has transitions of its own, so the steel is not disturbed by them.
 if(glow&&out.L){const e=p.eyeCast??={key:show.lkey,t};if(t-e.t>.4){e.key=show.lkey;e.from=null}if(e.key!==show.lkey){e.from=e.last;e.fp=e.lp;e.born=t;e.key=show.lkey}e.t=t;if(e.from){const k=smooth(0,glow.cast?.07:.2,t-e.born);if(k<1){out.L=mixFrame(e.from,out.L,k);out.pl=mixPose(e.fp,out.pl,k)}else e.from=null}e.last=out.L;e.lp=out.pl}
 // What stands in the way is pushed: the palm goes where it really touches (shoving.js).
 const P=s||deed?null:palmsOf(w);let pressed=0
 if(P){const eye=r.cam.matrixWorld.clone().invert();for(const j of [0,1]){
  const k=P.k[j],side=j?-1:1;if(k<.01||!j&&out.tool)continue
  const n=P.to[j].clone().transformDirection(eye),pos=xf(eye,P.at[j].clone().addScaledVector(P.to[j],-.085).add(v(0,-.06,0))),far=pos.length();if(far>.76)pos.multiplyScalar(.76/far)
  // Low things are pushed below the picture's edge; the hand stays where one can just see it.
  pos.set(clamp(pos.x,side>0?-.02:-.34,side>0?.34:.02),clamp(pos.y,-.255-.06*smooth(.55,.9,w.p.eye.y-P.at[j].y)+.012*sin((p.stride||0)*TAU*2),.14),Math.min(pos.z,-.47))
  const up=v(-side*.12,1,-.1);up.addScaledVector(n,-up.dot(n)).normalize();const frame=palm(pos,up,n),rest=palm(v(side*.33,-.56,-.3),v(-side*.2,.5,-.84),v(-side*.5,.2,-.84))
  if(j){out.L=mixFrame(out.L||rest,frame,k);out.pl=mixPose(out.pl||free,POSE.open,k);pressed=k}else{out.R=mixFrame(out.R||rest,frame,k);out.pr=mixPose(out.pr||free,POSE.open,k)}
 }}
 if(out.tool){limb(1,fistOf(out.tool),POSE.grip);draw(out.kind==='axe'?steel('axe'):swordMesh(armsTier(w.s,'sword')),mul(out.tool,at(v(0,axe?-.187:0,0))));if(out.kind!=='axe'&&enchanted(w))eyeBrand(w,draw,out.tool);if(out.two>.02&&out.L)out.L=mixFrame(out.L,leftFist(mul(out.tool,at(v(0,-.115,0)))),smooth(0,1,out.two))}
 else if(out.R)limb(1,out.R,out.pr)
 if(out.L)limb(-1,out.L,out.two>.5?POSE.grip:out.pl)
 if(tool===20&&out.L&&out.R)heroLight(w,r,out)
 w.eyePalm=out.L&&spell?{at:t,p:xf(mul(r.cam.matrixWorld,out.L),v(.1,-.05,0))}:null
 if(glow&&out.L&&pressed<.4)light(w,draw,out.L,glow,t)
}
const h=w=>w.hold
const mixFrame=(a,b,k)=>{if(k>=1)return b;const m=new Matrix4(),pa=v(),pb=v(),A=a.clone(),B=b.clone(),q=qOf(A),z=qOf(B);pa.setFromMatrixPosition(a);pb.setFromMatrixPosition(b);return m.makeRotationFromQuaternion(q.slerp(z,k)).setPosition(pa.lerp(pb,k))}
const qOf=m=>new Quaternion().setFromRotationMatrix(m)

// ------------------------------------------------------------- the light in the palm
// ready: a small breathing light · gathering (to .42): it is drawn in from all sides and grows ·
// release (.5): it leaves the hand · after that only a glow that fades, and slowly the next one.
function light(w,draw,frame,g,t){
 const {tool,u}=g,cast=g.cast,gather=cast?smooth(.08,.42,u):g.loading?.35+.65*g.charge:0,gone=cast?smooth(.47,.54,u)*(1-smooth(.82,1,u)):0,centre=xf(frame,v(.1,-.055-.02*gather,.005)),size=(1+.75*gather)*(1-gone),kick=cast?smooth(.46,.52,u)*(1-smooth(.56,.78,u)):0
 // Motes that come together in the palm while power is gathered.
 const mote=tool===2||tool===9||tool===18?'hit':tool===10?'seed':tool===3?'lumen':sparkModel[tool]||'air'
 if(gather>.02&&gone<.5&&!g.on)for(let i=0;i<9;i++){const a=i*2.4+t*2.2,z=((i*.37+t*1.9)%1),R=.23*(1-z)*(.4+.6*gather);draw(prop(mote),at(add(centre,v(R*cos(a),R*sin(a)*.8,R*.5*sin(a*1.7))),0,0,0,.0045*(.4+z)*(.3+gather)))}
 if(tool===4||tool===6||tool===14){
  // A broken ring of light, drawn tight, then snapped wide.
  const k=max(g.on?.94:0,gather*(1-gone*.2),kick),R=(.1-.035*gather+.012*sin(t*3)+.24*kick);if(k>.03)for(let i=0;i<14;i++){const a=i*TAU/14+t*(g.on?1.6:2.6+4*gather);if(i%3!==2)draw(prop('streak'),align(xf(frame,v(.095+cos(a)*R,-.03,sin(a)*R)),xf(frame,v(.095+cos(a+.24)*R,-.03,sin(a+.24)*R))))}
  if(kick>.02&&tool===4)for(let i=0;i<10;i++){const a=i*TAU/10+1,z=.2+kick*(.5+.3*(i%3));draw(prop('streak'),align(add(centre,v(.15*cos(a),.12*sin(a),-z)),add(centre,v(.17*cos(a),.135*sin(a),-z-.2*kick))))}
 }else if(tool===2||tool===9||tool===18){
  if(!w.cast||tool===2&&!g.on){const s=(.095+.01*sin(t*9))*size*(tool===2?1:1.3);if(s>.015)for(const [x,q] of [[0,1],[.022,.7],[-.02,.62]])draw(flameCard,at(add(centre,v(x*size,-.025,x*.3)),0,0,0,v(s*q,s*1.55*q,21+x*40)))}
 }else if(tool===7){
  // Arcs crawl between the fingertips, longer and wilder the more there is.
  const tick=Math.floor(t*24),q=(i,n)=>((Math.sin(tick*12.9+i*78.2+n*37.7)*43758.5%1)+1)%1-.5,n=g.on?7:Math.round(3+4*gather),W=1+1.2*gather
  if(gone<.8)for(let i=0;i<n;i++){let a=xf(frame,v(.06+.03*q(i,1),-.045,.05*q(i,2)));const end=xf(frame,v(.17+.04*W*q(i,3),-.05-.05*gather,(i-(n-1)/2)*.03*W));for(let j=1;j<=5;j++){const b=add(mix(a,end,1/(6-j)),j<5?v(q(i,j*3)*.026*W,q(i,j*3+1)*.026*W,q(i,j*3+2)*.026*W):v());draw(prop('bolt'),mul(align(a,b),at(v(),0,0,0,v(.36,1,.36))));a=b}}
 }else if(tool<12){
  const s=.05*size;if(s>.004){draw(prop(spellModel[tool]),at(add(centre,v(0,.03,0)),t*(2.16+5*gather),0,0,s));for(let i=0;i<7;i++){const a=t*3+i*.91;draw(prop(sparkModel[tool]),at(add(centre,v(.06*sin(a)*size,.03+.06*cos(a)*size,.035*sin(a*3))),0,0,0,.005*size))}}
 }
}
// Light in his own hands, seen from within: small flames round both, the ball between them, the mouth of the beam.
function heroLight(w,r,out){
 const t=w.s.time,q=w.heroHands||{},M=r.cam.matrixWorld,P=[out.R,out.L].map((m,i)=>xf(mul(M,m),v(i?.1:-.1,-.05,0))),hot=q.act?1.3:.7,n=r.cam.matrixWorld.elements,U=v(n[4],n[5],n[6])
 P.forEach((h,i)=>{r.puff(h.x,h.y,h.z,.16,0,7,0,0,.55*hot,9);for(let j=0;j<4;j++){const c=Math.floor(t*15)*7+j*13+i*31,x=((c*37%100)/100-.5)*.07,l=.04+.06*((c*53%100)/100);r.ribbon([0,.5,1].map((s,m)=>({x:h.x+n[0]*x+U.x*l*s,y:h.y+n[1]*x+U.y*l*s,z:h.z+n[2]*x+U.z*l*s,w:.007*[.4,1,.05][m],a:.6*hot*(1-.5*s)})),15)}})
 if(q.act==='skycharge')orb(r,P[0].clone().lerp(P[1],.5),.03+.1*q.u,q.u,t)
}
