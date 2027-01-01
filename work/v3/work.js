import {v,at,add,sub,scale,align,xf,mul,mix,sin,cos,PI,TAU,smooth,clamp,min,max,floor,UP,X,Z} from './core'
import {gear} from './gear'
import {prop} from './props'
// Every trade has movements of its own. A task is a loop of key poses: where
// the hands are, how the trunk turns and bends. Between them everything runs on
// one smooth curve; a key marked hit is struck with speed and stops dead. The
// trunk leads and the hands follow, as in a real body.
//   t       seconds for one round
//   keys    [when, {r, l, lean, twist, hip, crouch, roll, lat, fwd, head, look, a}]
//           a is one free number for the tool, r and l the hands
//   tools   (K, u, item, T) puts the tools into the hands
//   beat    [when, sound, sparks, point] what is heard and seen
//   stand   [distance of the feet, one before the other]
//   at      what stands at the place of work, see gear.js
const E=e=>e
const over=(r,a,b=0,c=0,off=.09)=>{const m=at(v(),b,a,c);return m.setPosition(sub(r,xf(m,v(0,off,0))))}
let polish=null;const raftPole=()=>polish??=(()=>{const m=new Mesh();m.rod(v(0,-.35,0),v(0,2.9,0),.032,.026,0x8a6a44,7,M.wood);return m.pack()})()
export const tasks={
 smith:{t:2.72,at:'anvil',stand:[.17,.16],keys:[
  [0,{r:[-.34,1.5,.13],l:[.21,1.0,.33],a:-.62,lean:.06,twist:-.2,hip:-.07,head:.36,crouch:.02}],
  [.1,{r:[-.12,.945,.36],l:[.21,1.0,.33],a:1.5,lean:.25,twist:.1,hip:.05,head:.36,crouch:.07,hit:1}],
  [.15,{r:[-.14,1.01,.35],l:[.21,1.0,.33],a:1.2,lean:.21,twist:.06,head:.36,crouch:.05}],
  [.29,{r:[-.35,1.52,.12],l:[.205,1.01,.33],a:-.66,lean:.05,twist:-.21,hip:-.07,head:.36,crouch:.02}],
  [.39,{r:[-.11,.945,.37],l:[.21,1.0,.33],a:1.5,lean:.26,twist:.11,hip:.05,head:.36,crouch:.07,hit:1}],
  [.44,{r:[-.13,1.02,.36],l:[.21,1.0,.33],a:1.18,lean:.21,twist:.06,head:.36,crouch:.05}],
  [.58,{r:[-.33,1.46,.14],l:[.2,1.02,.33],a:-.5,lean:.07,twist:-.18,hip:-.06,head:.36,crouch:.02}],
  [.68,{r:[-.13,.945,.35],l:[.21,1.0,.33],a:1.5,lean:.25,twist:.1,hip:.05,head:.36,crouch:.07,hit:1}],
  [.76,{r:[-.2,1.08,.3],l:[.2,1.06,.3],a:.9,lean:.14,twist:.02,head:.42,crouch:.03}],
  [.88,{r:[-.27,1.2,.24],l:[.17,1.13,.31],a:.35,lean:.09,twist:-.06,head:.4,crouch:.02}]],
  tools(K,u,item){item(prop('hammer'),over(K.r,K.a,.18));const turn=smooth(.72,.84,u)*(1-smooth(.92,1,u))*PI,d=v(-.5,-.42,.6).normalize(),m=align(add(K.l,scale(d,-.06)),add(K.l,d),UP,0);const q=mul(m,at(v(),turn));item(gear('tongs'),q);item(gear('hotbar'),q)},
  beat:[[.1,'anvil',7],[.39,'anvil',7],[.68,'anvil',7]],spot:[.0,.82,.62]},
 plane:{t:1.85,at:'trestle',stand:[.15,.27],keys:[
  [0,{r:[-.1,1.0,.24],l:[-.0,1.03,.4],lean:.24,twist:-.16,fwd:-.05,head:.42}],
  [.42,{r:[.14,1.0,.42],l:[.22,1.03,.58],lean:.46,twist:.14,fwd:.07,crouch:.06,head:.34,hip:.06}],
  [.56,{r:[.13,1.05,.42],l:[.21,1.08,.57],lean:.4,twist:.1,fwd:.05,crouch:.04,head:.34}]],
  tools(K,u,item){const d=sub(K.l,K.r);d.y=0;const yaw=Math.atan2(d.x,d.z);item(gear('plane'),at(add(mix(K.r,K.l,.4),v(0,-.115,0)),yaw))},beat:[[.16,'scrape',0]]},
 split:{t:2.5,at:'block',stand:[.22,.05],keys:[
  [0,{r:[-.12,.95,.3],l:[.1,.82,.24],a:.95,lean:.1,head:.36}],
  [.2,{r:[-.12,1.35,.26],l:[.04,1.12,.24],a:.2,lean:.02,head:.3,twist:-.08}],
  [.38,{r:[-.04,1.86,.02],l:[.03,1.78,.08],a:-1.25,lean:-.16,head:.24,twist:-.06}],
  [.5,{r:[-.02,.8,.5],l:[.03,.86,.36],a:1.62,lean:.62,crouch:.22,head:.05,fwd:-.05,hit:1}],
  [.64,{r:[-.02,.82,.48],l:[.03,.87,.35],a:1.55,lean:.58,crouch:.2,head:.05,fwd:-.05}],
  [.84,{r:[-.13,.98,.31],l:[.09,.84,.25],a:.98,lean:.14,crouch:.03,head:.36}]],
  tools(K,u,item){const butt=K.l,d=sub(K.r,K.l).normalize(),w=smooth(.02,.2,u)*(1-smooth(.62,.8,u)),dir=v(0,cos(K.a),sin(K.a)).lerp(d,.0).normalize(),base=add(K.l,scale(dir,-.07)),m=align(base,add(base,dir),X,0);item(prop('axe'),mul(m,at(v(),-PI/2)));K.r.copy(xf(m,v(0,.28+.24*smooth(.14,.36,u)*(1-smooth(.4,.5,u)),0)))
   // The billet stands on the block, then lies in two halves.
   if(u<.5)item(billet(),at(v(0,.446,.72)));else{const f=clamp((u-.5)/.14);for(const s of [-1,1])item(halfLog(),at(v(s*(.02+.3*f),.446+.18*sin(PI*min(1,f*1.1))-.42*f*f,.72),0,0,-s*1.45*f,1+(s<0?0:.0)))}},
  beat:[[.5,'split',6]],spot:[0,.6,.72]},
 knead:{t:1.7,at:'board',stand:[.16,.14],keys:[
  [0,{r:[-.1,1.02,.3],l:[.1,1.02,.3],lean:.16,head:.44,twist:-.05}],
  [.3,{r:[-.07,.965,.5],l:[.09,.975,.48],lean:.42,crouch:.03,fwd:.03,head:.26,twist:.02}],
  [.5,{r:[-.09,1.06,.42],l:[.1,1.0,.36],lean:.26,head:.38,twist:.09}],
  [.72,{r:[-.12,.97,.36],l:[.07,.965,.5],lean:.38,crouch:.03,fwd:.02,head:.28,twist:-.04}]],
  tools(K,u,item){const s=.5-.5*cos(TAU*(u*2+.12));item(gear('dough'),at(v(0,.885,.47),.7*sin(TAU*u),0,0,v(1+.24*s,1-.34*s,1+.16*s)))},beat:[[.3,'soft',0]]},
 potstir:{t:2.9,stand:[.14,.12],keys:[
  [0,{r:[-.06,1.24,.5],l:[.3,.99,.02],lean:.2,head:.42,twist:.03}],
  [.25,{r:[-.18,1.2,.42],l:[.3,.99,.02],lean:.17,head:.42,twist:-.07}],
  [.5,{r:[-.12,1.22,.32],l:[.3,1.0,.02],lean:.14,head:.42,twist:-.04}],
  [.75,{r:[0,1.25,.4],l:[.3,.99,.02],lean:.18,head:.42,twist:.06}]],
  tools(K,u,item){const e=v(-.05+.07*cos(u*TAU),.62,.6+.07*sin(u*TAU)),d=sub(e,K.r).normalize();item(prop('ladle'),align(add(K.r,scale(d,-.1)),add(K.r,d),X,0))},beat:[[.2,'simmer',0]]},
 scrub:{t:1.15,at:'tub',stand:[.18,.12],keys:[
  [0,{r:[-.13,.8,.42],l:[.1,.79,.56],lean:.5,crouch:.05,head:.22,twist:-.05}],
  [.5,{r:[-.08,.78,.56],l:[.13,.8,.42],lean:.54,crouch:.06,head:.2,twist:.06}]],
  tools(K,u,item){item(gear('linen'),align(K.r,K.l,UP,0).multiply(at(v(0,.13,0),0,0,PI/2)))},beat:[[.1,'stepwater',0]]},
 // On one knee, the weight on the left hand, the cloth in long strokes over the ground; now and then it is dipped in the pail.
 mop:{t:4.2,stand:[.17,.34],low:.42,keys:[
  [0,{r:[-.2,.1,.5],l:[.2,.09,.44],lean:.98,head:-.1,twist:-.08}],[.1,{r:[.02,.1,.7],l:[.2,.09,.44],lean:1.06,head:-.08,twist:.1}],
  [.2,{r:[-.2,.1,.52],l:[.2,.09,.44],lean:.98,head:-.1,twist:-.08}],[.3,{r:[.0,.1,.72],l:[.2,.09,.44],lean:1.06,head:-.08,twist:.1}],
  [.4,{r:[-.22,.1,.5],l:[.2,.09,.44],lean:.98,head:-.1,twist:-.08}],[.5,{r:[-.02,.1,.68],l:[.2,.09,.44],lean:1.04,head:-.08,twist:.08}],
  [.64,{r:[-.42,.42,.4],l:[.2,.12,.42],lean:.8,head:.0,twist:-.3}],[.72,{r:[-.43,.24,.42],l:[.2,.12,.42],lean:.86,head:.02,twist:-.32}],
  [.84,{r:[-.4,.46,.4],l:[-.3,.42,.44],lean:.74,head:.02,twist:-.26}]],
  tools(K,u,item){item(gear('pail'),at(v(-.43,.4,.42)));item(gear('rag'),at(add(K.r,v(0,-.035,.03)),u*2))},beat:[[.7,'stepwater',0],[.12,'soft',0]],spot:[-.3,.15,.5]},
 wipe:{t:1.6,at:'board',stand:[.15,.12],keys:[
  [0,{r:[-.2,.93,.4],l:[.27,.93,.32],lean:.26,head:.4,twist:.06}],[.25,{r:[-.06,.93,.54],l:[.27,.93,.32],lean:.34,head:.34,twist:.14}],
  [.5,{r:[.05,.93,.44],l:[.27,.93,.32],lean:.3,head:.36,twist:.1}],[.75,{r:[-.1,.93,.34],l:[.27,.93,.32],lean:.24,head:.42,twist:0}]],
  tools(K,u,item){item(gear('rag'),at(add(K.r,v(0,-.035,.03)),u*TAU))}},
 scatter:{t:2.3,stand:[.15,.13],keys:[
  [0,{r:[.06,1.13,.33],l:[.18,1.03,.28],lean:.12,head:.34,twist:.1}],
  [.2,{r:[.03,1.08,.33],l:[.18,1.03,.28],lean:.15,head:.38,twist:.13}],
  [.38,{r:[-.26,1.2,.3],l:[.19,1.04,.27],lean:.09,head:.24,twist:-.06}],
  [.52,{r:[-.44,1.05,.55],l:[.2,1.04,.26],lean:.15,head:.26,twist:-.2}],
  [.74,{r:[-.3,1.04,.36],l:[.19,1.03,.27],lean:.1,head:.3,twist:-.05}]],
  tools(K,u,item){item(gear('basin'),at(add(K.l,v(-.09,-.05,.05)),0,.06));if(u>.42&&u<.78){const f=(u-.42)/.36;for(let i=0;i<9;i++){const s=(i*37%11)/11-.5;item(grain(),at(v(-.42-.5*f*(.7+s*.6),1.08+.42*f-1.6*f*f+.1*s,.55+.75*f*(1+.4*s)),i))}}},beat:[[.44,'soft',0]]},
 scythe:{t:2.3,stand:[.27,.1],keys:[
  [0,{r:[-.3,1.0,.2],l:[.02,1.13,.34],a:-.95,lean:.24,twist:-.42,hip:-.18,lat:-.05,crouch:.08,head:.3}],
  [.4,{r:[.1,.93,.4],l:[.36,1.06,.16],a:.85,lean:.3,twist:.36,hip:.14,lat:.05,crouch:.11,head:.28}],
  [.55,{r:[.1,1.0,.38],l:[.35,1.12,.15],a:.92,lean:.24,twist:.34,hip:.12,lat:.05,crouch:.08,head:.28}]],
  tools(K,u,item){const c=v(sin(K.a)*1.0,.07+.1*smooth(.48,.62,u)*(1-smooth(.86,1,u)),cos(K.a)*1.02),d=sub(c,K.r).normalize(),m=align(add(K.r,scale(d,-.02)),add(K.r,d),UP,0);item(gear('scythe'),mul(m,at(v(),PI*.5+.25)));K.l.copy(xf(m,v(0,-.3,0)));K.r.copy(xf(m,v(0,.12,0)))},beat:[[.14,'swish',0]]},
 fork:{t:2.7,at:'heap',stand:[.2,.2],keys:[
  [0,{r:[-.2,1.06,.14],l:[.12,.84,.46],a:0,lean:.16,head:.34}],
  [.2,{r:[-.2,.98,.24],l:[.08,.64,.62],a:-.2,lean:.42,crouch:.12,head:.24,twist:.08,fwd:.03}],
  [.32,{r:[-.22,.86,.18],l:[.1,.72,.62],a:.1,lean:.38,crouch:.13,head:.2}],
  [.52,{r:[-.12,1.02,.26],l:[.24,1.32,.44],a:.8,lean:.02,crouch:.02,twist:.36,hip:.12,head:-.05}],
  [.62,{r:[-.1,1.14,.28],l:[.28,1.42,.4],a:.9,lean:-.03,twist:.44,hip:.14,head:-.1}],
  [.82,{r:[-.18,1.08,.18],l:[.15,.95,.44],a:.2,lean:.1,twist:.1,head:.24}]],
  tools(K,u,item){const d=sub(K.l,K.r).normalize(),m=align(add(K.r,scale(d,-.05)),add(K.r,d),UP,0);item(gear('fork'),m);if(u>.24&&u<.6)item(gear('hayload'),m);else if(u<.75&&u>=.6){const f=(u-.6)/.15,p=xf(m,v(0,1.4,0));item(gear('hayload'),mul(at(add(p,v(.25*f,.1*f-.9*f*f,.1*f)),f*2,f),at(v(0,-1.4,0))))}},beat:[[.2,'soft',0]]},
 scrape:{t:1.5,at:'frame',stand:[.18,.18],keys:[
  [0,{r:[-.2,1.44,.44],l:[.2,1.44,.44],lean:.06,head:.02,twist:-.03}],
  [.55,{r:[-.19,.94,.46],l:[.19,.94,.46],lean:.3,crouch:.1,head:.12,twist:.03}],
  [.72,{r:[-.19,1.06,.38],l:[.19,1.06,.38],lean:.18,crouch:.05,head:.1}]],
  tools(K,u,item){item(gear('scraper'),align(K.r,K.l,UP,0).multiply(at(v(0,K.r.distanceTo(K.l)/2,0),0,0,-PI/2)))},beat:[[.1,'scrape',0]]},
 sew:{t:1.95,stand:[.13,.06],keys:[
  [0,{r:[.0,1.16,.36],l:[.09,1.14,.33],lean:.1,head:.46}],
  [.24,{r:[.03,1.12,.31],l:[.09,1.14,.33],lean:.12,head:.48}],
  [.6,{r:[-.25,1.3,.4],l:[.08,1.15,.33],lean:.08,head:.38,twist:-.05}],
  [.78,{r:[-.16,1.24,.42],l:[.085,1.145,.33],lean:.09,head:.44}]],
  tools(K,u,item,T){item(gear(T?'mesh':'shirt'),at(add(K.l,v(-.05,.0,.05)),.1));item(gear('needle'),at(add(K.r,v(.03,0,.03)),0,.5,-1.2))}},
 whittle:{t:1.05,stand:[.14,.08],keys:[
  [0,{r:[-.02,1.1,.3],l:[.13,1.1,.29],lean:.09,head:.46}],[.42,{r:[-.13,1.07,.45],l:[.12,1.11,.28],lean:.12,head:.44}],[.6,{r:[-.12,1.13,.42],l:[.12,1.11,.28],lean:.1,head:.45}]],
  tools(K,u,item){const d=v(-.86,-.12,.5).normalize();item(prop('spoon'),align(add(K.l,scale(d,-.05)),add(K.l,d),UP,0));item(gear('knife'),align(K.r,add(K.r,v(.75,.1,.4)),Z,0))}},
 // On the raft and off the roofs. The pole goes down, is leaned on and walked back along.
 pole:{t:3,stand:[.2,.22],keys:[
  [0,{r:[-.08,1.62,.36],l:[.04,1.12,.42],lean:.04,head:.2}],
  [.22,{r:[-.1,1.5,.44],l:[.02,.98,.5],lean:.16,head:.26,fwd:.04}],
  [.5,{r:[-.14,1.14,.34],l:[-.02,.66,.4],lean:.42,crouch:.14,twist:-.1,head:.12,fwd:.06}],
  [.68,{r:[-.18,1.08,.12],l:[-.06,.62,.2],lean:.34,crouch:.13,twist:-.22,head:.1}],
  [.86,{r:[-.12,1.42,.24],l:[0,.94,.3],lean:.1,twist:-.06,head:.2}]],
  tools(K,u,item){const d=sub(K.r,K.l).normalize(),b=add(K.l,scale(d,-1.75));item(raftPole(),align(b,add(b,d),UP,0))},beat:[[.3,'stepwater',0]]},
 // Down on one knee at the edge, an arm held out, then the pull.
 reach:{t:2.1,stand:[.2,.3],keys:[
  [0,{r:[-.12,.66,.74],l:[.24,.62,.3],crouch:.46,lean:.52,head:.1}],
  [.4,{r:[-.08,.58,.84],l:[.25,.6,.3],crouch:.48,lean:.6,head:.06,fwd:.05}],
  [.7,{r:[-.16,.84,.5],l:[.2,.76,.38],crouch:.4,lean:.24,head:.2,twist:-.14}]],tools(){}},
 // Hand over hand, up or down an edge.
 clamber:{t:1.05,stand:[.13,.12],keys:[
  [0,{r:[-.17,1.62,.33],l:[.17,1.22,.34],lean:.12,crouch:.1,twist:.1,roll:.05,head:-.22}],
  [.5,{r:[-.17,1.22,.34],l:[.17,1.62,.33],lean:.12,crouch:.18,twist:-.1,roll:-.05,head:-.22}]],tools(){}},
 // Down a steep roof: low, leaning back, a hand on the tiles behind.
 roofdown:{t:1.3,stand:[.17,.24],keys:[
  [0,{r:[-.4,.5,-.16],l:[.36,.86,.2],crouch:.38,lean:-.12,head:.4,roll:-.06}],
  [.5,{r:[-.36,.62,.02],l:[.4,.56,-.12],crouch:.42,lean:-.06,head:.42,roll:.06}]],tools(){}},
 huddle:{t:4.6,stand:[.1,.16],keys:[
  [0,{r:[-.05,.5,.4],l:[.08,.46,.42],crouch:.5,lean:.42,head:.3}],
  [.5,{r:[-.04,.52,.39],l:[.09,.48,.41],crouch:.5,lean:.38,head:.18,look:.35}]],tools(){}},
 lookout:{t:6.4,stand:[.2,.12],keys:[
  [0,{r:[-.13,1.63,.17],l:[.27,.94,.1],lean:.03,look:-.4,head:-.02}],
  [.45,{r:[-.13,1.63,.17],l:[.27,.94,.1],lean:.05,look:.45,head:0,twist:.1}],
  [.7,{r:[-.3,1.0,.16],l:[.28,.94,.08],lean:.02,look:.1,head:.08}]],tools(){}},
 // On the ground, at a mat: carving a stave, winding cord, twisting bast, laying a fire, turning a roast.
 kneelAt:{t:3,stand:[.2,.3],keys:[[0,{r:[-.17,.52,.36],l:[.17,.52,.38],crouch:.5,lean:.22,head:.34}],[.5,{r:[-.16,.54,.37],l:[.17,.53,.38],crouch:.5,lean:.2,head:.3}]],tools(){}},
 carve:{t:1.05,stand:[.2,.3],keys:[[0,{r:[.0,.72,.38],l:[.17,.7,.34],crouch:.5,lean:.26,head:.42}],[.45,{r:[-.2,.62,.58],l:[.16,.71,.33],crouch:.5,lean:.33,head:.38,twist:-.06}],[.62,{r:[-.16,.74,.52],l:[.16,.71,.33],crouch:.5,lean:.28,head:.4}]],
  tools(K,u,item){const d=v(-.82,-.3,.62).normalize();item(gear('stave'),align(add(K.l,scale(d,-.24)),add(K.l,d),UP,0));item(gear('knife'),align(K.r,add(K.r,v(.75,.1,.4)),Z,0));if(u<.5)item(gear('curl'),at(add(K.r,v(.04,.05*sin(PI*u*2),.03)),u*9))}},
 bind:{t:.95,stand:[.2,.3],keys:[[0,{r:[-.12,.74,.5],l:[.17,.68,.36],crouch:.5,lean:.27,head:.44}],[.25,{r:[-.05,.64,.56],l:[.17,.68,.36],crouch:.5,lean:.28,head:.44}],[.5,{r:[.03,.62,.42],l:[.17,.68,.36],crouch:.5,lean:.27,head:.45}],[.75,{r:[-.05,.78,.36],l:[.17,.68,.36],crouch:.5,lean:.26,head:.44}]],
  tools(K,u,item){const d=v(-.86,-.02,.5).normalize(),b=add(K.l,scale(d,-.24));item(gear('stave'),align(b,add(b,d),UP,0));const c=add(K.l,scale(d,.22));item(gear('cord'),align(c,K.r,X).scale(v(1,c.distanceTo(K.r),1)))}},
 twist:{t:1.6,stand:[.2,.3],keys:[[0,{r:[-.16,.74,.42],l:[.15,.72,.42],crouch:.5,lean:.24,head:.44}],[.5,{r:[-.13,.66,.46],l:[.17,.8,.4],crouch:.5,lean:.27,head:.44,twist:.05}]],
  tools(K,u,item){item(gear('cord'),align(K.r,K.l,X).scale(v(2.2,K.r.distanceTo(K.l),2.2)));item(gear('strand'),at(add(K.l,v(.01,-.02,.02)),u*TAU));item(gear('strand'),at(add(K.r,v(-.01,-.02,.02)),-u*TAU))}},
 lay:{t:1.5,stand:[.2,.3],keys:[[0,{r:[-.2,.5,.3],l:[.2,.5,.34],crouch:.5,lean:.3,head:.4}],[.4,{r:[-.05,.36,.66],l:[.1,.38,.6],crouch:.52,lean:.52,head:.24}],[.6,{r:[-.05,.4,.62],l:[.1,.4,.58],crouch:.52,lean:.46,head:.28}]],tools(K,u,item){if(u<.5)item(gear('stave'),align(K.r,K.l,X))}},
 turn:{t:2.4,stand:[.2,.3],keys:[[0,{r:[-.17,.66,.52],l:[.1,.64,.42],crouch:.5,lean:.24,head:.36}],[.5,{r:[-.13,.72,.55],l:[.12,.68,.42],crouch:.5,lean:.27,head:.36}]],tools(K,u,item){const d=sub(K.r,K.l).normalize(),b=K.l.clone();item(gear('stave'),mul(align(b,add(b,d),UP,0),at(v(),u*TAU)))}},
 show:{t:2,stand:[.2,.3],keys:[[0,{r:[-.13,1.0,.42],l:[.13,1.0,.42],crouch:.42,lean:.06,head:.05}],[.5,{r:[-.13,1.03,.42],l:[.13,1.03,.42],crouch:.42,lean:.05,head:.02}]],tools(){}},
 write:{t:2.6,at:'desk',stand:[.13,.08],keys:[
  [0,{r:[.05,1.15,.42],l:[.17,1.1,.42],lean:.2,head:.44}],[.18,{r:[.02,1.14,.42],l:[.17,1.1,.42],lean:.2,head:.45}],[.36,{r:[-.03,1.15,.42],l:[.17,1.1,.42],lean:.2,head:.44}],[.56,{r:[-.1,1.145,.42],l:[.17,1.1,.42],lean:.2,head:.43}],
  [.72,{r:[-.33,1.17,.46],l:[.17,1.1,.42],lean:.17,head:.36,look:-.3}],[.86,{r:[-.12,1.24,.4],l:[.17,1.1,.42],lean:.17,head:.4}]],
  tools(K,u,item){const j=.006*sin(u*150)*(u<.6?1:0);K.r.x+=j;K.r.z-=j;item(gear('quill'),at(add(K.r,v(.025,-.01,.02)),.3,-.45,.35))}},
 cleave:{t:1.7,at:'chopping',stand:[.18,.13],keys:[
  [0,{r:[-.24,1.42,.26],l:[.2,.99,.42],a:-.15,lean:.12,head:.42,twist:-.12}],
  [.2,{r:[-.1,.99,.46],l:[.2,.99,.42],a:1.5,lean:.27,head:.36,twist:.05,crouch:.03,hit:1}],
  [.32,{r:[-.11,1.02,.45],l:[.2,.99,.42],a:1.42,lean:.25,head:.36,twist:.04}],
  [.5,{r:[-.24,1.38,.27],l:[.22,.99,.42],a:-.05,lean:.13,head:.42,twist:-.11}],
  [.68,{r:[-.07,.99,.46],l:[.22,.99,.42],a:1.5,lean:.27,head:.36,twist:.06,crouch:.03,hit:1}],
  [.8,{r:[-.09,1.02,.44],l:[.21,.99,.42],a:1.3,lean:.23,head:.38,twist:.03}]],
  tools(K,u,item){item(gear('cleaver'),over(K.r,K.a,.06,0,0))},beat:[[.2,'chop',0],[.68,'chop',0]]},
 // Kneeling beside a carcass, one hand holds the hide, the other cuts.
 skin:{t:1.6,low:.5,stand:[.17,.3],keys:[
  [0,{r:[-.16,.5,.44],l:[.16,.6,.5],lean:.5,head:.34,twist:-.04}],[.35,{r:[.05,.44,.56],l:[.2,.66,.46],lean:.56,head:.3,twist:.08}],[.6,{r:[-.05,.5,.5],l:[.22,.7,.4],lean:.5,head:.32,twist:.05}],[.8,{r:[-.17,.53,.42],l:[.17,.61,.48],lean:.47,head:.34,twist:-.03}]],
  tools(K,u,item){item(gear('knife'),align(K.r,add(K.r,v(.55,-.45,.5)),UP,0))},beat:[[.12,'soft',0]]},
 juggle:{t:1.08,stand:[.17,.05],keys:[
  [0,{r:[-.22,1.12,.34],l:[.22,1.02,.36],lean:-.03,head:-.2}],[.25,{r:[-.16,1.02,.37],l:[.27,1.08,.33],lean:-.03,head:-.22}],[.5,{r:[-.22,1.02,.36],l:[.22,1.12,.34],lean:-.03,head:-.2}],[.75,{r:[-.27,1.08,.33],l:[.16,1.02,.37],lean:-.03,head:-.22}]],
  tools(K,u,item,T,time){for(let i=0;i<5;i++){const c=(time/1.08+i*.4)%2,h=c<1?c:c-1,s=c<1?1:-1,f=clamp((h-.12)/.88),x=s*lerpN(-.16,.27,f),y=1.1+(h<.12?0:3.6*f*(1-f));item(gear('ball'),at(v(x,y,.38),time*3+i))}}},
 lute:{t:1.9,stand:[.15,.12],keys:[
  [0,{r:[-.1,1.08,.27],l:[.38,1.3,.24],lean:.04,head:.2,look:.3,roll:.02}],[.25,{r:[-.09,1.02,.28],l:[.39,1.3,.24],lean:.05,head:.22,look:.3}],[.5,{r:[-.1,1.09,.27],l:[.33,1.26,.25],lean:.03,head:.16,look:.24,roll:-.02}],[.75,{r:[-.09,1.02,.28],l:[.35,1.28,.24],lean:.05,head:.2,look:.3}]],
  tools(K,u,item){const n=v(.4,1.34,.2),b=v(-.05,1.1,.2),m=align(b,n,Z,0);item(gear('lute'),mul(m,at(v(0,.06,0))))}},
 scry:{t:5.6,stand:[.15,.1],keys:[
  [0,{r:[-.2,1.28,.42],l:[.2,1.2,.42],lean:.06,head:.22}],[.25,{r:[-.13,1.38,.46],l:[.13,1.12,.4],lean:.08,head:.18,twist:.06}],[.5,{r:[-.2,1.2,.42],l:[.2,1.28,.42],lean:.06,head:.22}],[.75,{r:[-.13,1.12,.4],l:[.13,1.38,.46],lean:.08,head:.18,twist:-.06}]],
  tools(K,u,item,T,time){item(gear('orb'),at(v(0,1.27+.02*sin(time*1.6),.52),time*.7,0,0,.9+.08*sin(time*3.1)))}},
 // On watch with a spear: weight from one foot to the other, now and then a look round.
 sentry:{t:9,stand:[.17,.04],keys:[
  [0,{r:[-.34,1.18,.2],l:[.27,.9,.08],lean:0,lat:-.02,look:.2}],[.3,{r:[-.34,1.18,.2],l:[.27,.9,.08],lean:.01,lat:-.02,look:-.45}],[.45,{r:[-.35,1.19,.2],l:[.28,.9,.08],lean:0,lat:.025,look:-.4,roll:.015}],[.75,{r:[-.35,1.19,.2],l:[.28,.9,.07],lean:.01,lat:.025,look:.5,roll:.015}]],
  tools(K,u,item){item(gear('spear'),at(v(K.r.x-.01,1.04,K.r.z+.02),0,.02,.03))}},
 drill:{t:2.5,stand:[.2,.34],keys:[
  [0,{r:[-.24,1.0,-.02],l:[.03,1.14,.42],lean:.05,twist:-.38,hip:-.2,crouch:.08,head:.02,look:.34}],
  [.24,{r:[-.28,1.02,-.16],l:[.0,1.14,.33],lean:-.02,twist:-.5,hip:-.24,crouch:.1,fwd:-.07,head:.02,look:.44}],
  [.36,{r:[-.12,1.12,.36],l:[.02,1.22,.76],lean:.24,twist:-.08,hip:-.02,crouch:.16,fwd:.16,head:-.06,look:.06,hit:1}],
  [.48,{r:[-.13,1.11,.33],l:[.02,1.21,.73],lean:.22,twist:-.1,hip:-.03,crouch:.15,fwd:.14,head:-.06,look:.08}],
  [.68,{r:[-.25,1.02,-.03],l:[.05,1.2,.42],lean:.04,twist:-.38,hip:-.2,crouch:.09,head:.02,look:.34}],
  [.82,{r:[-.26,1.1,.04],l:[.12,1.4,.4],lean:.03,twist:-.3,hip:-.17,crouch:.08,head:.02,look:.28}]],
  tools(K,u,item){const d=sub(K.l,K.r).normalize();item(gear('spear'),align(add(K.r,scale(d,.42)),add(K.r,scale(d,1.42)),UP,0))},beat:[[.33,'swish',0]]},
 // Skinning on the table, and a carcass across both shoulders.
 flay:{t:1.9,at:'chopping',stand:[.18,.14],keys:[
  [0,{r:[-.18,1.06,.42],l:[.2,1.05,.42],lean:.22,head:.4,twist:-.05}],[.3,{r:[.06,1.0,.52],l:[.24,1.12,.38],lean:.32,head:.36,twist:.08}],[.55,{r:[-.02,1.05,.46],l:[.28,1.2,.32],lean:.24,head:.38,twist:.12}],[.8,{r:[-.2,1.08,.4],l:[.2,1.06,.42],lean:.2,head:.4,twist:-.04}]],
  tools(K,u,item){item(gear('knife'),align(K.r,add(K.r,v(.5,-.3,.6)),UP,0))},beat:[[.1,'soft',0]]},
 yoke:{t:1,walk:1,keys:[[0,{r:[-.29,1.46,.2],l:[.29,1.46,.2],lean:.17,head:.06}]],tools(){}},
 // A sack over the shoulder, two pails, a tray: carried while walking.
 shoulder:{t:1,walk:1,keys:[[0,{r:[-.19,1.52,.17],l:[.13,1.2,.27],lean:.2,roll:.04,head:.1}]],tools(K,u,item){item(gear('load'),at(v(-.17,1.63,-.04),.25,.12,0))}},
 pails:{t:1,walk:1,keys:[[0,{r:[-.33,.84,.07],l:[.33,.84,.07],lean:.07}]],tools(K,u,item,T,time,g){for(const s of [-1,1])item(gear('pail'),at(add(s<0?K.r:K.l,v(0,-.0,0)),.2*s,.09*g*sin(TAU*u*2+s),.04))}},
 gather:{t:2.4,walk:1,keys:[[0,{l:[.27,1.0,.16],lean:.05}]],tools(K,u,item){item(gear('satchel'),at(add(K.l,v(.02,-.02,.0)),.3))}},
 // From the artist's library: down on one knee among the plants.
 weed:{t:2.5,clip:'harvest'},sow:{t:2.77,clip:'plant'},
 errand:{t:1,walk:1,keys:[[0,{r:[-.17,1.17,.34],lean:.05}]],tools(K,u,item){item(gear('letter'),at(add(K.r,v(.03,.03,.06)),.2,-.7))}},
 
}
const lerpN=(a,b,f)=>a+(b-a)*f
const wood=new Map()
import {Mesh,MAT as M} from './mesh'
const once=(k,f)=>()=>{let m=wood.get(k);if(!m){m=new Mesh();f(m);wood.set(k,m.pack())}return m}
const billet=once('billet',m=>{m.rod(v(),v(0,.32,0),.085,.08,0x6d4a2e,10,M.wood);m.rod(v(0,.32,0),v(0,.324,0),.078,.078,0xd2a86a,10,M.wood)})
const halfLog=once('half',m=>{const n=7;for(let i=0;i<n;i++){const a=PI*i/n,b=PI*(i+1)/n,p=(t,y)=>v(sin(t)*.083,y,cos(t)*.083);m.face(p(a,0),p(b,0),p(b,.32),p(a,.32),0x6d4a2e,M.wood);m.tri(v(0,.32,0),p(a,.32),p(b,.32),0xd2a86a,M.wood,UP)}m.face(v(0,0,.083),v(0,0,-.083),v(0,.32,-.083),v(0,.32,.083),0xe0b878,M.wood,v(-1,0,0))})
const grain=once('grain',m=>m.oval(v(),.008,.007,.008,0xe6c876,5,4,M.wood))
// ---- one smooth curve through all keys
const fields=['lean','twist','hip','crouch','roll','lat','fwd','head','look','a'],hands=['r','l']
for(const q of Object.values(tasks)){
 if(q.clip)continue
 const K=q.keys,n=K.length;q.track=K.map(([t,k],i)=>{const o={t,hit:k.hit,x:fields.map(f=>k[f]||0)};for(const h of hands){const p=k[h];o.x.push(...(p||[0,0,0]))}return o});q.has=hands.map(h=>!!K[0][1][h]);q.turned=K.some(([,k])=>k.look)
 for(let i=0;i<n;i++){const a=q.track[(i-1+n)%n],b=q.track[i],c=q.track[(i+1)%n],ta=i?a.t:a.t-1,tc=i<n-1?c.t:c.t+1
  b.out=b.x.map((x,k)=>b.hit?(a.x[k]-x)*.3/max(.05,tc-b.t):(c.x[k]-a.x[k])/(tc-ta||1)*(n>1?1:0));b.in=b.x.map((x,k)=>b.hit?(x-a.x[k])*1.9/(b.t-ta||1):b.out[k])}
}
const buffer=new Float64Array(16)
function curve(q,u,out=buffer){
 u-=floor(u);const T=q.track,n=T.length;if(n<2){for(let k=0;k<16;k++)out[k]=T[0].x[k];return out}
 let i=n-1;while(i>0&&T[i].t>u)i--;const a=T[i],b=T[(i+1)%n],end=i<n-1?b.t:b.t+1,d=end-a.t,f=(u-a.t)/d,f2=f*f,f3=f2*f,h0=2*f3-3*f2+1,h1=f3-2*f2+f,h2=3*f2-2*f3,h3=f3-f2
 for(let k=0;k<16;k++)out[k]=h0*a.x[k]+h1*d*a.out[k]+h2*b.x[k]+h3*d*b.in[k]
 return out
}
// Two people at the same work are never in step, and nobody is a machine:
// each round is a little longer or shorter than the last.
export const tempo=a=>1+.05*sin((a.seed||0)*2.3)
export const roundOf=(q,time,seed=0)=>{const x=time/(q.t*(1+.05*sin(seed*2.3)))+seed*.37;return x+.05*sin(x*1.7+seed)}
export function labour(name,time,seed=0,style=0,gait=0,step=0){
 const q=tasks[name],u0=q.walk?step:roundOf(q,time,seed),u=u0-floor(u0),lead=.035
 const c=curve(q,u),K={};for(let j=0;j<2;j++)K[hands[j]]=q.has[j]?v(c[10+j*3],c[11+j*3],c[12+j*3]):null;K.a=c[9];K.crouchHand=c[3]
 const b=curve(q,u+lead);for(let k=0;k<9;k++)K[fields[k]]=b[k];K.u=u;K.items=[];K.task=q;K.turned=q.turned
 if(!q.walk){const br=.006*sin(time*2.1+seed);if(K.r)K.r.y+=br;if(K.l)K.l.y+=br;K.lean+=.01*sin(time*2.1+seed)}
 q.tools(K,u,(mesh,m)=>K.items.push([mesh,m]),style,time,gait);return K
}
// What is heard and seen of it: called every step for people near the traveller.
export function beats(w,a){
 const q=tasks[a.action];if(!q?.beat||q.walk&&!a.walked)return
 const x=roundOf(q,w.s.time,a.seed||0),u=x-floor(x),old=a.beatAt;a.beatAt=u;if(old==null||Math.abs(u-old)>.4&&u>old)return
 for(const [when,sound,n] of q.beat)if(old<when&&u>=when||u<old&&(when>old||when<=u)){const s=q.spot||[0,1,.5],c=cos(a.yaw),k=sin(a.yaw);w.fx(sound,v(a.x+s[0]*c+s[2]*k,a.y+s[1],a.z-s[0]*k+s[2]*c),n)}
}
