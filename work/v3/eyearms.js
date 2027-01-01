import {v,at,mul,align,xf,sub,add,mix,Matrix4,Quaternion,clamp,lerp,smooth,approach,angleDiff,sin,cos,abs,min,max,hypot,exp,PI,TAU,Z} from './core'
import {joint,limbs} from './motion'
import {bodyAt,skinFor,looks,UPPER,FORE} from './body'
import {wearing,wearRole} from './wardrobe'
import {drawHand,POSE,blendPose,palm,graspedRight,grasped} from './hands'
// The traveller's arms as the traveller sees them. They are the arms of the body that everybody else
// sees: the same sleeves, bracers and dyes, hung from two shoulders just out of sight, with elbow and
// wrist found from where the hands are. The hands themselves have all their fingers (hands.js).
// Nothing here strikes anybody: blows are felt by the body in the world (blade.js), and these
// pictures run on the same clock.
//   space: the eye looks along -z, x to the right, y up. Metres.
export const REST={h:[.27,-.265,-.47],b:[.17,.86,-.48]}
const row=(t,h,b,l=null)=>({t,h,b,l}),R0=t=>row(t,REST.h,REST.b)
// Hand, blade and (if it is wanted) the left hand at the moments of a blow. The moments are those of
// fight.js, so what is seen here is what happens there.
export const cuts={
 // From the right shoulder down across to the left.
 slash:[R0(0),row(.13,[.33,-.12,-.42],[.44,.86,-.02]),row(.25,[.37,.03,-.35],[.66,.6,.45],[-.2,-.24,-.46]),row(.35,[.24,.02,-.53],[.66,.42,-.62],[-.24,-.27,-.42]),row(.43,[.0,-.06,-.62],[-.22,.12,-.97],[-.32,-.34,-.34]),row(.53,[-.24,-.18,-.52],[-.92,-.22,-.32]),row(.66,[-.28,-.25,-.46],[-.93,-.32,.02]),row(.82,[-.02,-.29,-.46],[-.42,.62,-.62]),R0(1)],
 // And back again, level, from the left.
 back:[row(0,[-.1,-.24,-.46],[-.6,.5,-.6]),row(.12,[-.2,-.14,-.42],[-.86,.42,-.1]),row(.23,[-.22,-.06,-.38],[-.8,.4,.44]),row(.33,[-.12,-.05,-.54],[-.8,.2,-.55],[-.3,-.3,-.4]),row(.41,[.1,-.05,-.63],[.12,.06,-.99],[-.34,-.32,-.36]),row(.52,[.35,-.09,-.5],[.93,-.04,-.36],[-.36,-.36,-.34]),row(.66,[.4,-.15,-.42],[.95,.1,.24]),row(.82,[.33,-.23,-.45],[.55,.78,-.28]),R0(1)],
 // Low on the right, once round with the hips, and up through the middle.
 rise:[row(0,[.3,-.26,-.45],[.3,.6,-.6]),row(.18,[.38,-.32,-.36],[.8,-.3,.1]),row(.36,[.36,-.37,-.36],[.62,-.72,.12],[-.22,-.26,-.44]),row(.46,[.24,-.3,-.52],[.34,-.72,-.6],[-.28,-.28,-.4]),row(.55,[.08,-.08,-.63],[-.04,.08,-1]),row(.65,[.03,.13,-.52],[-.3,.94,-.14],[-.34,-.36,-.34]),row(.8,[.12,.06,-.46],[-.12,.98,.12]),R0(1)],
 // Both hands, over the head and down.
 over:[row(0,[.22,-.2,-.46],[.1,.92,-.36]),row(.16,[.13,.06,-.42],[.05,.98,.2],1),row(.31,[.08,.25,-.34],[.04,.36,.93],1),row(.41,[.05,.17,-.5],[.02,.93,-.36],1),row(.47,[.03,.02,-.62],[.0,.35,-.94],1),row(.54,[.02,-.2,-.6],[-.01,-.3,-.95],1),row(.7,[.02,-.31,-.52],[-.02,-.42,-.9],1),row(.86,[.15,-.3,-.47],[.05,.4,-.9]),R0(1)],
 // The point first, with the whole length of the arm.
 thrust:[row(0,[.29,-.22,-.42],[.1,.5,-.86]),row(.19,[.31,-.13,-.25],[.02,.1,-1],[-.12,-.17,-.52]),row(.3,[.2,-.12,-.54],[-.05,.05,-1],[-.24,-.24,-.42]),row(.39,[.09,-.11,-.74],[-.07,.04,-1],[-.34,-.33,-.34]),row(.6,[.1,-.125,-.71],[-.07,.05,-1]),row(.8,[.22,-.22,-.5],[.04,.6,-.8]),R0(1)],
 finish:[row(0,[.29,-.22,-.42],[.1,.5,-.86]),row(.17,[.31,-.1,-.25],[.02,.05,-1],[-.12,-.14,-.52]),row(.27,[.08,-.09,-.73],[-.06,.04,-1],[-.1,-.1,-.6]),row(.5,[.08,-.08,-.7],[-.06,.08,-1],[-.1,-.08,-.6]),row(.6,[.12,-.1,-.62],[-.05,.1,-1],[-.2,-.2,-.44]),row(.68,[.3,-.16,-.34],[.1,.2,-.97]),row(.82,[.36,-.26,-.44],[.7,.3,-.62]),R0(1)],
 // The guard drives into the one ahead.
 bash:[row(0,[.1,-.12,-.46],[-.62,.78,-.1]),row(.2,[.14,-.1,-.34],[-.6,.8,.05],[-.16,-.14,-.36]),row(.45,[.0,-.05,-.68],[-.82,.56,-.1],[-.12,-.06,-.64]),row(.62,[.02,-.08,-.6],[-.8,.6,-.08],[-.14,-.1,-.56]),R0(1)],
 aim:[row(0,[.35,.1,-.34],[.24,.46,.86],[-.16,-.12,-.56]),row(.5,[.355,.106,-.335],[.25,.44,.86],[-.16,-.115,-.565]),row(1,[.35,.1,-.34],[.24,.46,.86],[-.16,-.12,-.56])],
 hurl:[row(0,[.35,.1,-.34],[.24,.46,.86],[-.16,-.12,-.56]),row(.2,[.31,.25,-.28],[.1,.3,.95],[-.2,-.16,-.5]),row(.36,[.06,.1,-.68],[-.02,.56,-.83],[-.32,-.3,-.36]),row(.5,[-.14,-.2,-.56],[-.4,-.5,-.75]),row(.75,[-.1,-.38,-.44],[-.3,-.3,-.9]),row(1,[.24,-.4,-.42],[.1,.4,-.9])],
 // It strikes the palm and throws the arm back.
 grab:[row(0,[.13,-.06,-.64],[-.1,.97,-.2]),row(.07,[.26,.0,-.36],[.3,.93,.2]),row(.2,[.37,.0,-.24],[.6,.72,.35],[-.24,-.24,-.44]),row(.42,[.37,-.17,-.33],[.66,.7,-.2],[-.3,-.32,-.4]),row(.7,[.31,-.26,-.44],[.34,.8,-.5]),R0(1)]
}
// ------------------------------------------------------------- casting
// Every kind of magic has a gesture of its own: ready, gathering, the gesture, release at .5, letting
// go, and back. p: where the wrist is; f: where the fingers point; n: where the palm looks; q: fingers.
const claw={f:[.42,.95,.7],t:[.25,.5,.4],fan:.13},point={f:[.05,.08,.05],t:[.5,.6,.5],fan:.0,two:1},fist={f:[1.1,1.3,.8],t:[.5,.7,.5],fan:0},soft={f:[.16,.24,.16],t:[.02,.08,.06],fan:.07}
const G=(t,p,f,n,q)=>({t,p,f,n,q})
const flameRest=[[-.24,-.285,-.48],[.36,.36,-.86],[.1,.93,.34],POSE.cup],forceRest=[[-.25,-.29,-.47],[.2,.7,-.68],[.5,.1,-.86],POSE.rest]
export const gestures={
 // A flame is carried in the palm, drawn back to the shoulder and thrown open.
 fling:[G(0,...flameRest),G(.16,[-.27,-.22,-.42],[.3,.62,-.72],[.42,.72,.55],POSE.hold),G(.34,[-.33,-.03,-.3],[.12,.93,.34],[.3,-.1,-.95],claw),G(.44,[-.2,-.01,-.52],[.1,.93,-.35],[.1,-.3,-.95],claw),G(.52,[-.07,-.07,-.67],[.12,.72,-.68],[.02,-.62,-.78],POSE.open),G(.68,[-.05,-.14,-.63],[.3,.2,-.93],[.0,-.92,-.38],POSE.open),G(.84,[-.17,-.25,-.53],[.36,.25,-.9],[.1,-.2,.9],soft),G(1,...flameRest)],
 // A ball of fire grows over the open palm, at the end of the arm; then the arm throws it.
 bear:[G(0,...flameRest),G(.12,[-.19,-.24,-.54],[.2,.3,-.93],[.05,.95,.3],POSE.cup),G(.36,[-.155,-.225,-.64],[.16,.42,-.89],[.03,.9,.43],POSE.open),G(.42,[-.2,-.14,-.44],[.1,.85,-.5],[.1,.3,-.95],claw),G(.52,[-.07,-.09,-.7],[.1,.8,-.58],[.02,-.5,-.86],POSE.open),G(.7,[-.06,-.15,-.64],[.25,.2,-.94],[.0,-.92,-.38],POSE.open),G(1,...flameRest)],
 // The heel of the hand, from the hip, with the weight of the shoulder behind it.
 push:[G(0,...forceRest),G(.18,[-.27,-.25,-.36],[.1,.9,-.4],[.3,.3,-.9],soft),G(.36,[-.29,-.2,-.24],[-.1,.98,.1],[.1,.05,-1],claw),G(.5,[-.08,-.1,-.7],[.05,.98,-.18],[.03,-.08,-1],POSE.open),G(.64,[-.08,-.11,-.68],[.08,.97,-.2],[.03,-.08,-1],POSE.open),G(.82,[-.2,-.22,-.54],[.2,.8,-.56],[.3,.05,-.95],soft),G(1,...forceRest)],
 // Reaching out, closing round it, and drawing it in.
 seize:[G(0,...forceRest),G(.2,[-.22,-.2,-.5],[.25,.5,-.83],[.3,-.5,-.8],soft),G(.38,[-.12,-.11,-.68],[.2,.42,-.88],[.15,-.85,-.5],POSE.open),G(.5,[-.1,-.09,-.71],[.2,.62,-.76],[.12,-.7,-.7],claw),G(.62,[-.14,-.12,-.6],[.22,.84,-.5],[.2,-.4,-.9],fist),G(.82,[-.21,-.23,-.5],[.2,.75,-.63],[.4,-.1,-.9],soft),G(1,...forceRest)],
 // Two fingers call it from above and bring it down.
 strike:[G(0,...flameRest),G(.18,[-.25,-.12,-.44],[.1,.93,-.35],[.5,.1,-.86],soft),G(.38,[-.21,.05,-.4],[.05,.99,.12],[.35,.05,-.93],point),G(.45,[-.16,.06,-.52],[.1,.86,-.5],[.2,-.4,-.9],point),G(.52,[-.08,-.08,-.69],[.13,.12,-.98],[.05,-.98,-.12],point),G(.66,[-.08,-.1,-.67],[.14,.1,-.98],[.05,-.98,-.12],POSE.open),G(.84,[-.2,-.24,-.52],[.34,.3,-.88],[.2,.2,.9],soft),G(1,...flameRest)],
 // Across the body and out, flat like a blade of ice.
 sweep:[G(0,...flameRest),G(.2,[-.08,-.2,-.42],[.7,.4,-.6],[.1,.9,.42],POSE.hold),G(.36,[.04,-.11,-.38],[.86,.45,.1],[-.1,-.5,.85],soft),G(.45,[-.04,-.09,-.6],[.5,.24,-.83],[-.1,-.96,-.2],soft),G(.53,[-.2,-.1,-.67],[-.12,.16,-.98],[-.2,-.96,-.16],POSE.open),G(.68,[-.34,-.15,-.55],[-.6,.2,-.76],[-.2,-.95,-.1],POSE.open),G(.86,[-.28,-.25,-.49],[.1,.32,-.94],[.1,.3,.9],soft),G(1,...flameRest)],
 // Light for somebody else: rises on the open palm and is offered.
 offer:[G(0,...flameRest),G(.2,[-.15,-.29,-.4],[.78,.12,-.6],[-.1,.95,.3],POSE.cup),G(.4,[-.1,-.14,-.44],[.6,.5,-.62],[-.2,.6,.77],POSE.cup),G(.52,[-.08,-.1,-.63],[.18,.25,-.95],[.02,.96,.24],POSE.open),G(.7,[-.08,-.11,-.62],[.2,.22,-.95],[.02,.96,.22],POSE.open),G(.86,[-.18,-.22,-.52],[.34,.32,-.88],[.08,.93,.33],soft),G(1,...flameRest)],
 // The green curse: a claw that turns over and closes.
 curse:[G(0,...forceRest),G(.18,[-.28,-.17,-.42],[.1,.8,-.58],[.5,.2,-.84],claw),G(.36,[-.3,-.05,-.36],[.0,.99,.05],[.6,.2,-.78],claw),G(.5,[-.07,-.07,-.7],[.22,.3,-.93],[-.1,-.94,-.3],POSE.open),G(.6,[-.09,-.08,-.66],[.24,.4,-.88],[-.5,-.75,-.4],claw),G(.76,[-.15,-.15,-.56],[.25,.62,-.74],[-.6,-.4,-.68],fist),G(1,...forceRest)],
 // Something heavy is lifted out of the ground.
 lift:[G(0,...forceRest),G(.2,[-.2,-.33,-.5],[.3,-.1,-.95],[.05,.99,-.1],soft),G(.36,[-.16,-.31,-.6],[.24,-.06,-.97],[.03,.99,-.08],claw),G(.52,[-.15,-.1,-.62],[.2,.45,-.87],[.02,.89,.46],claw),G(.7,[-.16,-.03,-.58],[.18,.62,-.76],[.02,.77,.64],claw),G(.86,[-.22,-.2,-.5],[.2,.6,-.77],[.3,.4,.5],soft),G(1,...forceRest)]
}
// What the other hand does with it: nothing, or it helps. Metres away from its rest.
export const gestureOf={2:'fling',3:'offer',4:'push',6:'seize',7:'strike',8:'sweep',9:'bear',10:'curse',11:'lift',14:'seize',18:'bear'}
// The pale hand: palms.
const wait=s=>[[s*.225,-.295,-.49],[-s*.4,.3,-.87],[-s*.1,.93,.34],POSE.cup],pushed=s=>G(.42,[s*.05,-.1,-.72],[-s*.06,.98,-.16],[-s*.05,-.08,-1],POSE.open)
export const palms={
 strike:s=>[G(0,...wait(s)),G(.12,[s*.27,-.21,-.36],[-s*.1,.9,-.42],[-s*.4,.25,-.87],soft),G(.24,[s*.29,-.16,-.25],[s*.05,.98,.15],[-s*.16,.0,-.98],claw),pushed(s),G(.6,[s*.06,-.105,-.69],[-s*.06,.98,-.18],[-s*.05,-.08,-1],POSE.open),G(.8,[s*.17,-.23,-.55],[-s*.26,.72,-.64],[-s*.2,.3,-.6],soft),G(1,...wait(s))],
 // While one goes out the other is drawn to the hip.
 drawn:s=>[G(0,...wait(s)),G(.26,[s*.2,-.24,-.46],[-s*.3,.6,-.74],[-s*.5,.4,-.6],soft),G(.45,[s*.3,-.31,-.33],[-s*.2,.4,-.9],[-s*.3,.9,.3],fist),G(.7,[s*.28,-.31,-.38],[-s*.3,.35,-.89],[-s*.2,.92,.3],POSE.hold),G(1,...wait(s))],
 both:s=>[G(0,...wait(s)),G(.24,[s*.2,-.3,-.25],[-s*.1,.7,-.7],[-s*.4,.4,-.8],claw),G(.42,[s*.1,-.1,-.7],[-s*.1,.97,-.16],[-s*.1,-.08,-1],POSE.open),G(.68,[s*.11,-.11,-.67],[-s*.1,.97,-.2],[-s*.1,-.08,-1],POSE.open),G(1,...wait(s))],
 gather:s=>[G(0,[s*.15,-.24,-.47],[-s*.2,.35,-.9],[-s*.97,.1,-.1],claw),G(1,[s*.15,-.24,-.47],[-s*.2,.35,-.9],[-s*.97,.1,-.1],claw)],
 loose:s=>[G(0,[s*.15,-.24,-.47],[-s*.2,.35,-.9],[-s*.97,.1,-.1],claw),G(.12,[s*.14,-.24,-.34],[-s*.2,.6,-.75],[-s*.9,.1,-.4],claw),G(.28,[s*.1,-.12,-.72],[-s*.08,.96,-.25],[-s*.1,-.1,-.99],POSE.open),G(.6,[s*.11,-.13,-.68],[-s*.1,.95,-.28],[-s*.1,-.1,-.99],POSE.open),G(1,...wait(s))],
 // ---- Ascendant from within.
 skyfly:s=>[G(0,[s*.25,-.215,-.56],[-s*.1,.16,-1],[-s*.25,-.95,-.1],soft),G(1,[s*.25,-.215,-.56],[-s*.1,.16,-1],[-s*.25,-.95,-.1],soft)],
 skyrace:s=>s>0?[G(0,[.085,-.085,-.8],[-.02,.06,-1],[-.1,-1,0],fist),G(1,[.085,-.085,-.8],[-.02,.06,-1],[-.1,-1,0],fist)]:[G(0,[-.34,-.4,-.36],[.1,.1,-1],[.6,-.7,0],fist),G(1,[-.34,-.4,-.36],[.1,.1,-1],[.6,-.7,0],fist)],
 skyfist:s=>[G(0,[s*.26,-.2,-.3],[-s*.1,.2,-.95],[-s*.5,-.8,0],fist),G(.34,[s*.03,-.075,-.78],[-s*.05,.02,-1],[-s*.1,-1,0],fist),G(.6,[s*.06,-.1,-.7],[-s*.05,.04,-1],[-s*.1,-1,0],fist),G(1,...wait(s))],
 skyback:s=>[G(0,...wait(s)),G(.34,[s*.3,-.25,-.32],[-s*.15,.3,-.95],[-s*.6,-.7,0],fist),G(1,...wait(s))],
 skyup:s=>s>0?[G(0,[.3,-.42,-.3],[-.1,.5,-.8],[-.3,.8,.4],fist),G(.42,[.05,.16,-.62],[-.05,.95,-.3],[-.1,.3,.95],fist),G(1,...wait(s))]:[G(0,...wait(s)),G(.42,[-.3,-.3,-.36],[.1,.3,-.9],[.6,-.7,0],fist),G(1,...wait(s))],
 // Drawn together low at the right; then both palms, heel to heel, straight into the picture.
 skycup:s=>s>0?[G(0,[.35,-.315,-.4],[-.35,.1,-.9],[-.35,.9,.1],claw),G(1,[.35,-.315,-.4],[-.35,.1,-.9],[-.35,.9,.1],claw)]:[G(0,[.15,-.155,-.45],[.75,.05,-.6],[.15,-.95,-.05],claw),G(1,[.15,-.155,-.45],[.75,.05,-.6],[.15,-.95,-.05],claw)],
 skybeam:s=>s>0?[G(0,[.045,-.13,-.66],[.3,.93,-.2],[0,-.05,-1],POSE.open),G(1,[.045,-.13,-.66],[.3,.93,-.2],[0,-.05,-1],POSE.open)]:[G(0,[-.045,-.225,-.645],[-.35,-.9,-.25],[0,.1,-1],POSE.open),G(1,[-.045,-.225,-.645],[-.35,-.9,-.25],[0,.1,-1],POSE.open)],
 skycarry:s=>[G(0,[s*.24,-.33,-.5],[-s*.72,.12,-.66],[-s*.1,.97,.1],POSE.cup),G(1,[s*.24,-.33,-.5],[-s*.72,.12,-.66],[-s*.1,.97,.1],POSE.cup)]
}
// ------------------------------------------------------------- between the moments
// The same curves as in fight.js: from here to there without a stop and without going past.
const slopes=(T,Y)=>{const n=T.length,d=[],m=new Array(n).fill(0);for(let i=0;i<n-1;i++)d.push((Y[i+1]-Y[i])/(T[i+1]-T[i]));for(let i=1;i<n-1;i++){if(d[i-1]*d[i]<=0)continue;const a=T[i]-T[i-1],b=T[i+1]-T[i],p=2*b+a,q=b+2*a;m[i]=(p+q)/(p/d[i-1]+q/d[i])}return m}
const made=new WeakMap()
function curve(keys,rows){let c=made.get(keys);if(!c){const T=keys.map(k=>k.t),Y=rows();made.set(keys,c={T,Y:Y[0].map((_,j)=>Y.map(r=>r[j]))});c.m=c.Y.map(y=>slopes(T,y))}return c}
function read(c,u){const {T}=c;u=clamp(u);let i=0;while(i<T.length-2&&u>T[i+1])i++;const h=T[i+1]-T[i],s=clamp((u-T[i])/h),a=s*s,b=a*s;return c.Y.map((Y,j)=>(2*b-3*a+1)*Y[i]+(b-2*a+s)*h*c.m[j][i]+(3*a-2*b)*Y[i+1]+(b-a)*h*c.m[j][i+1])}
const q0=new Quaternion()
export function cutAt(name,u){
 const K=cuts[name]||cuts.slash,low=[-.33,-.52,-.3],c=curve(K,()=>K.map(k=>[...k.h,...v(...k.b).normalize().toArray(),...(Array.isArray(k.l)?k.l:low),k.l===1?1:0])),y=read(c,u)
 return {hand:v(y[0],y[1],y[2]),blade:v(y[3],y[4],y[5]).normalize(),left:v(y[6],y[7],y[8]),two:clamp(y[9])}
}
const flat=q=>[...q.f,...q.t,q.fan,q.two||0],full=y=>({f:y.slice(0,3),t:y.slice(3,6),fan:y[6],two:y[7]})
export function gestureAt(K,u){
 const c=curve(K,()=>{let last=null;return K.map(k=>{const q=new Quaternion().setFromRotationMatrix(palm(v(),v(...k.f),v(...k.n)));if(last&&last.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);last=q;return [...k.p,q.x,q.y,q.z,q.w,...flat(k.q)]})}),y=read(c,u)
 return {pos:v(y[0],y[1],y[2]),turn:new Quaternion(y[3],y[4],y[5],y[6]).normalize(),pose:full(y.slice(7))}
}
const palmsMade={};export const palmKeys=(name,s)=>palmsMade[name+s]??=palms[name](s)
// ------------------------------------------------------------- weight
// What the hands hold lags behind the eye when it turns, sinks when the feet land and rolls from step
// to step. All of it is small; none of it moves while one stands still, except breath.
export function weigh(w){
 const p=w.p,t=w.s.time,k=p.eyeWeight??={t,yaw:p.yaw,pitch:p.pitch,x:0,y:0,vx:0,vy:0,go:0,run:0,side:0,fall:0},dt=clamp(t-k.t,0,.05);k.t=t
 if(dt>0){
  const turnBy=clamp(angleDiff(k.yaw,p.yaw)/dt,-7,7),tip=clamp((p.pitch-k.pitch)/dt,-5,5);k.yaw=p.yaw;k.pitch=p.pitch
  // A soft spring, a little under critical, so that the steel swings after and settles.
  const go=(q,s,to)=>{const n=Math.ceil(dt/.012),h=dt/n;for(let i=0;i<n;i++){k[s]+=((to-k[q])*130-k[s]*17)*h;k[q]+=k[s]*h}};go('x','vx',turnBy*.0125);go('y','vy',tip*.011)
  const S=hypot(p.vx,p.vz),flying=p.air||p.swim;k.go=approach(k.go,flying?0:clamp(S/2.6),8,dt);k.run=approach(k.run,!flying&&S>4.3&&!p.swing&&!p.deed&&!p.guard?1:0,6.5,dt)
  k.side=approach(k.side,clamp((p.vx*-cos(p.yaw)+p.vz*sin(p.yaw))/5,-1,1),6,dt);k.fall=approach(k.fall,p.air?clamp(-p.vy/9,-.6,1):0,p.air?7:11,dt)
 }
 const a=(p.stride||0)*TAU,W=k.go*(1-.25*k.run),R=k.run
 // Once from side to side for two steps, twice down.
 return {k,run:R,go:k.go,x:k.x+(.011+.016*R)*sin(a)*W-.012*k.side,y:-k.y+(.007+.013*R)*cos(2*a+.5)*W+.0045*sin(t*1.7)-.05*k.fall,z:(.006+.022*R)*sin(a+.6)*W,roll:(.03+.05*R)*sin(a)*W-k.x*1.6-.07*k.side,tip:k.y*1.4+(.02+.035*R)*cos(2*a)*W+.008*sin(t*1.7-.6)+.1*k.fall}
}
// ------------------------------------------------------------- drawing
const turnOver=new Matrix4().makeRotationY(PI),person={hp:100},gone=v(0,-.75,-.75)
const own=p=>v(-p.x,p.y,-p.z)
// frames: [right, left] hand frames in the space of the eye, or null. Draws sleeves and hands.
export function drawArms(w,r,frames,poses,F=1,light=1.2){
 const camera=r.cam.matrixWorld,t=w.s.time,dress=wearRole(w.s),build=looks[dress].build,none=at(gone,0,0,0,.001),bones=Array.from({length:28},()=>none),gloved=wearing(w.s).gloves!==0;let any=false
 for(const j of [0,1]){
  const frame=frames[j];if(!frame)continue;any=true
  const side=j?1:-1,A=j?6:3,W=own(xf(frame,v())),S=v(side*.205,-.235*F,-.05),L=S.distanceTo(W)
  // Far reaches bring the shoulder along.
  if(L>.58)S.addScaledVector(sub(W,S).normalize(),L-.58);const E=joint(S,W,UPPER,FORE,v(side*.55,-.8,-.2)),collar=v(side*.11,-.23*F,-.09)
  bones[24+j]=align(collar,S,Z,.102);[bones[A],bones[A+1]]=limbs(side,S,E,W,UPPER,FORE)
  // The hand of the body is hidden inside the glove.
  bones[A+2]=mul(align(W,add(W,sub(W,E)),v(-side,0,.5),0),at(v(0,-.012,0),0,0,0,.02))
  drawHand(r,camera,j?-1:1,frame,poses[j],t,own(E),light*.93,gloved?null:looks[dress].skin)
 }
 if(!any)return
 const top=mul(camera,turnOver);r.draw(bodyAt(dress,2,0),skinFor(person,bones,build).map(m=>mul(top,m)),null,3,0,false,light,true)
}
// A tool from the place of the fist and the way it points. The forearm comes from behind and below.
export function heldTool(hand,dir,edge=v(.05,-.42,.9)){const y=dir.clone().normalize(),z=edge.clone().addScaledVector(y,-edge.dot(y)).normalize();return new Matrix4().makeBasis(v().crossVectors(y,z),y,z).setPosition(hand)}
const pa=v(),pb=v(),qa=new Quaternion(),qb=new Quaternion(),one=v(1,1,1),sc=v()
export function between(a,b,k){if(k<=0)return a;if(k>=1)return b;a.decompose(pa,qa,sc);b.decompose(pb,qb,sc);return new Matrix4().compose(pa.lerp(pb,k),qa.slerp(qb,k),one)}
// From one thing to the next. What was in the hands sinks out of sight, what comes rises into it; from
// one deed to the next of the same hands everything flows over in a moment. show={key,kind,tool,R,L,pr,pl}
export function flow(w,show){
 const p=w.p,t=w.s.time,s=p.eyeFlow??={key:show.key,kind:show.kind,t,from:null},fresh=t-s.t>.4||t<s.t
 if(fresh){s.key=show.key;s.kind=show.kind;s.from=null;s.swap=null}
 else if(s.kind!==show.kind){s.swap={old:s.last,born:t};s.kind=show.kind;s.key=show.key;s.from=null}
 else if(s.key!==show.key){s.from=s.last;s.born=t;s.dur=show.quick??.13;s.key=show.key}
 s.t=t;let out=show
 if(s.swap){const u=(t-s.swap.born)/.42;if(u>=1)s.swap=null;else{const o=u<.42?s.swap.old:show,d=u<.42?smooth(0,.42,u):1-smooth(.42,1,u),sink=m=>m&&mul(at(v(.03*d,-.42*d,.1*d),0,-.5*d,-.25*d),m);out={...o,tool:sink(o.tool),R:sink(o.R),L:o===show||o.L?sink(o.L):null}}}
 else if(s.from){const k=smooth(0,s.dur,t-s.born),a=s.from;if(k>=1)s.from=null;else{const m=(x,y)=>x&&y?between(x,y,k):y;out={...show,tool:m(a.tool,show.tool),R:m(a.R,show.R),L:m(a.L,show.L),pr:a.pr&&show.pr?mixPose(a.pr,show.pr,k):show.pr,pl:a.pl&&show.pl?mixPose(a.pl,show.pl,k):show.pl}}}
 s.last=out;return out
}
export const mixPose=(a,b,k)=>({...blendPose(a,b,k),two:lerp(a.two||0,b.two||0,k)})
export const fistOf=tool=>graspedRight(tool),leftFist=tool=>grasped(tool)
export {POSE,palm}
