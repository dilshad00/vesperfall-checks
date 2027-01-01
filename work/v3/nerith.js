import {v,at,add,sub,mix,sin,cos,abs,min,max,hypot,atan2,clamp,lerp,smooth,approach,angleDiff,turn,rng,tint,TAU,PI,UP,Matrix4} from './core'
import {Mesh,MAT as M} from './mesh'
import {SEA,docks} from './layout'
import {shake} from './combat'
import {splash} from './water'
import {remember} from './citizens'
// Nerith, the old serpent of Saltmere. It comes to the pier head after dark.
// Its head is a beast like any other, so blades and spells find it. The neck
// is a chain of 26 bones that hangs between the head and the sea.
export const HP=620
const N=26,GAP=.52,deck=docks[2],mid=(deck.x0+deck.x1)/2,Y=deck.y
// Places where it can rise: two seaward, three around the corners.
export const pools=[[deck.x1+4.3,4],[deck.x1+4,-3.2],[deck.x1+4,11.2],[deck.x0-3.6,-2.6],[deck.x0-3.6,10.6]]
export const nerithOf=w=>w.beasts?.find(b=>b.kind==='nerith')
export const onHead=p=>p.x>deck.x0-1&&p.x<deck.x1+1&&p.z>deck.z0-1&&p.z<deck.z1+1&&p.y>0
const start=(b,act,t,time)=>{b.act=act;b.from=b.head.clone();b.actAt=t;b.actTill=t+time;b.done=false}
export function callNerith(w){
 const p=w.p,s=w.s
 if(s.nerith!=='sworn'||s.zone||nerithOf(w))return
 if(!s.night||!onHead(p)||s.safe){w.quiet=0;return}
 w.quiet=(w.quiet||0)+16/60;if(w.quiet>1&&!w.hushed){w.hushed=true;w.say('The water under the pier has gone quiet.',3)}
 if(w.quiet<4)return
 w.quiet=0;w.hushed=false
 const [x,z]=pools[0],b={id:'nerith',kind:'nerith',size:1,hp:HP,seed:3,x,z,y:SEA-4,yaw:-PI/2,home:{x,z,r:1},speed:0,stride:0,gait:0,at:0,head:v(x,SEA-4,z),look:v(-1,0,0),jaw:0,rounds:0}
 start(b,'rise',s.time,2.6);w.beasts.push(b);w.event('nerith',b.id)
}
const foam=(w,x,z,k)=>splash(w,{x,z},k,SEA)
export function nerithMind(w,b,dt){
 const p=w.p,t=w.s.time,u=clamp((t-b.actAt)/max(.01,b.actTill-b.actAt)),angry=b.hp<HP*.5,foe=!w.s.safe&&!p.stroll&&p.hp>0,far=hypot(p.x-mid,p.z-4)>22
 const [bx,bz]=pools[b.at],face=atan2(p.x-bx,p.z-bz),slow=b.slow>t?.55:1
 b.home.x=bx;b.home.z=bz;b.state='alert';b.fear=0
 const f=v(sin(b.yaw),0,cos(b.yaw)),rest=add(v(bx,SEA+4.35+.32*sin(t*.9),bz),f.clone().multiplyScalar(1.5)).add(v(cos(b.yaw)*.6*sin(t*.62),0,-sin(b.yaw)*.6*sin(t*.62)))
 const toMe=()=>sub(v(p.x,p.y+1.2,p.z),b.head).normalize();let look=toMe(),jaw=.08+.05*sin(t*1.4),glow=.25
 if(b.act!=='held'&&b.act!=='strike')b.yaw=turn(b.yaw,face,dt*2.4*slow)
 if(b.act==='rise'){
  b.head.lerpVectors(v(bx,SEA-4,bz),rest,smooth(0,.8,u));jaw=smooth(.55,.7,u)*(1-smooth(.9,1,u));glow=jaw
  if(w.number%7===0&&u<.7)foam(w,bx+sin(t*9)*.9,bz+cos(t*7)*.9,1.3)
  if(!b.done&&u>.6){b.done=true;w.fx('roar',b.head.clone(),0);shake(w,.6)}
  if(u>=1){start(b,'sway',t,.8);b.next=t+(angry?.5:1.1)}
 }else if(b.act==='sway'){
  b.head.lerp(rest,1-Math.exp(-3.2*dt))
  if(far||!foe||!w.s.night)b.bored=(b.bored||0)+dt;else b.bored=0
  if(b.bored>5)start(b,'leave',t,2)
  else if(foe&&!far&&t>(b.next||0)){
   if(b.rounds>=(angry?2:4)){b.rounds=0;start(b,'dive',t,1.5)}
   else{b.rounds++;const r=Math.random(),d=hypot(p.x-bx,p.z-bz);if(!p.swim&&onHead(p)&&r<.3)start(b,'sweep',t,angry?1.9:2.3),b.dir=p.z>4?-1:1;else if(r<.52||d>11.5)start(b,'spit',t,angry?1.5:1.9),b.shots=0;else start(b,'strike',t,(angry?1.25:1.6)/slow)}
  }
 }else if(b.act==='strike'){
  // It draws back with its mouth open, then comes down where you stood.
  if(u<.62){b.yaw=turn(b.yaw,face,dt*3);b.aim=v(p.x,p.y,p.z);const back=smooth(0,.5,u);b.head.lerp(add(rest,v(-f.x*1.5*back,1*back,-f.z*1.5*back)),1-Math.exp(-6*dt));jaw=back;glow=.3+.7*back;b.from=b.head.clone()}
  else{
   const reach=sub(b.aim,v(bx,b.aim.y,bz));if(reach.length()>9)reach.setLength(9)
   const goal=v(bx+reach.x,0,bz+reach.z),wood=goal.x>deck.x0&&goal.x<deck.x1&&goal.z>deck.z0&&goal.z<deck.z1||w.land.deck(goal.x,goal.z)!=null;goal.y=(wood?Y:SEA)+.56
   const k=smooth(.62,.86,u);b.head.lerpVectors(b.from,goal,k);b.head.y+=sin(k*PI)*.5;look=sub(goal,b.from).normalize();jaw=1-smooth(.8,.88,u)
   if(!b.done&&k>.93){b.done=true;w.fx('thump',b.head.clone(),0);shake(w,.7*clamp(1.3-hypot(p.x-goal.x,p.z-goal.z)/12))
    if(wood)w.fx('crack',b.head.clone(),0);else foam(w,goal.x,goal.z,2.4)
    if(foe&&hypot(p.x-goal.x,p.z-goal.z)<1.35&&abs(p.y-b.head.y)<2){w.hitPlayer(34,{id:b.id,x:bx,z:bz,crush:true});p.vx+=f.x*7;p.vz+=f.z*7}
    b.wood=wood}
   if(u>=1){start(b,'held',t,b.wood?(angry?2.3:3.1)/slow:.4);if(b.wood&&!b.told){b.told=true;w.say('Its teeth are stuck in the planks. Now!',2.2)}}
  }
 }else if(b.act==='held'){
  // Teeth in the planks. This is when a sword reaches it.
  b.head.copy(b.from).add(v(.05*sin(t*23),.04+.05*abs(sin(t*11)),.05*sin(t*19)));look=v(f.x,-.45,f.z).normalize();jaw=.25+.15*sin(t*13);glow=.12
  if(u>=1){start(b,'sway',t,.8);b.next=t+(angry?.7:1.3)}
 }else if(b.act==='sweep'){
  // The chin goes down at one end of the pier head and comes along the boards.
  const a=v(mid,Y+.7,4-b.dir*8.2),z=v(mid,Y+.7,4+b.dir*8.2),k=smooth(.5,.93,u)
  if(u<.5)b.head.lerp(a,1-Math.exp(-5*dt));else b.head.lerpVectors(a,z,k)
  look=v(0,-.05,b.dir);jaw=.55;glow=.7
  if(u>.5&&w.number%5===0)w.fx('dust',b.head.clone(),1)
  if(!b.done&&u>.5&&abs(p.z-b.head.z)<.95&&abs(p.x-b.head.x)<2.1&&p.y<Y+.45&&foe){b.done=true;w.hitPlayer(24,{id:b.id,x:b.head.x,z:b.head.z-b.dir,crush:true});p.vz+=b.dir*8;p.vx-=2}
  if(u>=1){start(b,'sway',t,.8);b.next=t+(angry?.7:1.4)}
 }else if(b.act==='spit'){
  b.head.lerp(rest,1-Math.exp(-4*dt));jaw=.4+.6*abs(sin(u*PI*3));glow=1
  const n=floor3(u,angry?4:3);if(n>b.shots&&foe){b.shots=n;const m=add(b.head,b.look.clone().multiplyScalar(.95));w.bolts.push({p:m,vel:sub(v(p.x+(p.vx||0)*.35,p.eye.y-.44,p.z+(p.vz||0)*.35),m).normalize().multiplyScalar(11.5),age:0,owner:b.id,frost:true,brine:true});w.fx('spell',m)}
  if(u>=1){start(b,'sway',t,.8);b.next=t+(angry?.6:1.2)}
 }else if(b.act==='dive'||b.act==='leave'){
  b.head.lerpVectors(b.from,v(bx,SEA-4.5,bz),smooth(0,.85,u));look=v(f.x*.5,-1,f.z*.5).normalize()
  if(!b.done&&b.head.y<SEA+.4){b.done=true;foam(w,b.head.x,b.head.z,2.6);w.fx('land',b.head.clone(),0)}
  if(u>=1){if(b.act==='leave'){w.beasts=w.beasts.filter(o=>o!==b);w.say('Nerith sinks away. It will come again when the pier is dark.',3);return}
   let n=b.at;while(n===b.at)n=Math.random()*pools.length|0;b.at=n;b.yaw=atan2(p.x-pools[n][0],p.z-pools[n][1]);start(b,'rise',t,angry?1.6:2.1)}
 }else if(b.act==='dying'){
  // It rears once more, falls across the water and goes down for good.
  const top=add(rest,v(0,1.6,0)),fall=v(bx-f.x*3,SEA-.2,bz-f.z*3+3)
  if(u<.35)b.head.lerp(top,1-Math.exp(-5*dt));else{if(!b.half){b.half=b.head.clone()}const k=smooth(.35,.62,u);b.head.lerpVectors(b.half,fall,k);b.head.y-=smooth(.66,1,u)*5}
  look=v(f.x*(1-2*u),.9-2*u,f.z*(1-2*u)).normalize();jaw=1-u*.7;glow=(1-smooth(.4,.7,u))*(.5+.5*sin(t*30))
  if(!b.done&&u>.6){b.done=true;for(let i=0;i<5;i++)foam(w,fall.x+sin(i*2)*1.4,fall.z+cos(i*2)*1.4,2.8);w.fx('land',fall,0);shake(w,.8)}
  if(u>=1){w.beasts=w.beasts.filter(o=>o!==b);return}
 }
 b.look.lerp(look,1-Math.exp(-7*dt)).normalize();b.jaw=approach(b.jaw,jaw,12,dt);b.glow=approach(b.glow||0,glow,6,dt)
 // Where blades and bolts look for it.
 b.x=b.head.x+b.look.x*.3;b.z=b.head.z+b.look.z*.3;b.y=b.head.y-.72
 if(b.head.y>SEA&&w.number%40===0)foam(w,bx+.5*sin(t*3),bz+.5*cos(t*2),.55)
}
const floor3=(u,n)=>{let k=0;for(let i=0;i<n;i++)if(u>(i+.7)/(n+.6))k=i+1;return k}
export function hurtNerith(w,b){
 if(b.hp>0||b.act==='dying')return
 const s=w.s;b.hp=0;s.nerith='slain';start(b,'dying',s.time,3.6);w.fx('roar',b.head.clone(),0)
 w.record('Nerith, the old serpent of Saltmere, is gone. The nets will come up full again.')
 for(const id of ['odessa','marrow']){const a=s.actors.find(a=>a.id===id);if(a){remember(a,'You killed Nerith on the pier head.');a.trust=min(5,a.trust+3)}}
 w.say('Nerith is dead. A pale light drifts against the pier. Tell Odessa.',4.5);w.event('slain','nerith')
}
// ---------------------------------------------------------------- the body
const ink=0x10232f,deep=0x17404c,teal=0x2a6f74,belly=0xcfc9a4,fin=0x7a3d5c,rib=0xd9a06a,light=0x8ff7d8,bone=0xf0e6c8
const girth=i=>{const u=i/(N-1);return 1.32*(.27+.36*smooth(1,.25,u)+.05*sin(i*.9)*.3-.1*smooth(.25,0,u))}
let body
function mesh(){
 if(body)return body
 const m=new Mesh(),S=16,r=rng(88)
 // One tube. Ring i belongs to bone i, and neighbours share their rings.
 const ring=[]
 for(let i=0;i<N;i++){m.bone(i);const R=girth(i),row=[];for(let j=0;j<=S;j++){const a=j/S*TAU,x=sin(a),y=cos(a),under=smooth(-.45,-.8,y),stripe=(i%3===0?.72:1)*(1-.12*r()),c=under>.5?tint(belly,i%2?.6:1):tint(y>.55?ink:y>0?deep:teal,stripe);row.push(m.vertex(v(x*R*.9,y*R,0),v(x,y,0),c,M.cloth,.75+.25*smooth(-1,.4,y)))}ring.push(row)}
 for(let i=1;i<N;i++)for(let j=0;j<S;j++){const a=ring[i-1][j],b=ring[i-1][j+1],c=ring[i][j+1],d=ring[i][j];m.i.push(a,d,c,a,c,b)}
 // A tall crest with ribs, and lights along both flanks.
 for(let i=2;i<N-1;i++){
  const R=girth(i),h=(.32+.5*sin(PI*clamp((i-2)/(N-3))))*(i%2?1:.82);m.bone(i)
  m.line([v(0,R*.9,0),v(0,R+h*.6,-.12),v(0,R+h,-.34)],[.035,.022,.004],rib,M.wood,5)
  const lo=m.vertex(v(0,R*.92,0),v(1,.2,0),tint(fin,.7),M.cloth,.8),hi=m.vertex(v(0,R+h*.93,-.3),v(1,.4,0),fin,M.cloth,1)
  if(i<N-2){const R2=girth(i+1),h2=(.32+.5*sin(PI*clamp((i-1)/(N-3))))*((i+1)%2?1:.82);m.bone(i+1);const l2=m.vertex(v(0,R2*.92,0),v(1,.2,0),tint(fin,.7),M.cloth,.8),h3=m.vertex(v(0,R2+h2*.93,-.3),v(1,.4,0),fin,M.cloth,1);m.i.push(lo,l2,h3,lo,h3,hi,lo,h3,l2,lo,hi,h3)}
  m.bone(i);if(i%2)for(const s of [-1,1])m.oval(v(s*R*.87,R*.12,0),.03,.07,.1,light,7,4,M.glow)
  if(i%4===1)for(const s of [-1,1])m.oval(v(s*R*.8,-R*.35,.05),.03,.13,.17,tint(teal,.8),7,4,M.cloth)
 }
 // The head: a long, flat skull with a heavy brow, rows of teeth and side fins.
 m.bone(N);const lie=at(v(),0,PI/2)
 m.local(lie,()=>m.loft([[-.34,.25,.27,0,0,deep],[-.1,.36,.33,0,-.03,deep],[.16,.4,.31,0,-.06,ink],[.42,.33,.23,0,-.05,deep],[.75,.25,.155,0,0,teal],[1.05,.2,.12,0,.02,deep],[1.24,.13,.08,0,.04,ink]],deep,16,M.cloth))
 m.oval(v(0,-.12,.62),.21,.05,.52,0x5b2436,10,5,M.cloth)
 for(const s of [-1,1]){const P=(x,y,z)=>v(s*x,y,z)
  m.line([P(.1,.13,1.02),P(.23,.24,.55),P(.31,.32,.18),P(.27,.42,-.32),P(.22,.62,-.72)],[.02,.06,.085,.06,.006],rib,M.wood,8)
  m.line([P(.3,.16,.05),P(.42,.2,-.3),P(.47,.32,-.62)],[.06,.045,.005],rib,M.wood,7)
  m.local(at(P(.285,.13,.3),1.02*s,.1),()=>{m.oval(v(),.13,.1,.05,ink,11,6,M.cloth);m.oval(v(0,0,.028),.092,.068,.036,light,12,6,M.glow);m.oval(v(0,0,.06),.017,.058,.01,0x07131a,7,4,M.wood)})
  for(let j=0;j<9;j++){const z=.42+j*.092,x=.285-.0145*j,L=.1+.1*(j%3===1)+(j===7?.13:0);m.rod(P(x*.86,-.1,z),P(x*.92,-.1-L,z+.03),.021,.002,bone,6,M.wood)}
  // Fan fins that open with the jaw's anger.
  const root=P(.33,-.02,-.12),tips=[P(.62,.52,-.62),P(.86,.3,-.72),P(.95,.02,-.74),P(.84,-.26,-.66)]
  for(const q of tips)m.line([root,mix(root,q,.55),q],[.03,.018,.003],rib,M.wood,5)
  for(let j=0;j<3;j++){const a=tips[j],b=mix(tips[j],tips[j+1],.5).lerp(root,.14),c=tips[j+1];m.tri(root,a,b,tint(fin,1.1),M.cloth,v(0,.2,1)).tri(root,b,c,fin,M.cloth,v(0,.2,1)).tri(root,b,a,tint(fin,.8),M.cloth,v(0,.2,-1)).tri(root,c,b,tint(fin,.74),M.cloth,v(0,.2,-1))}
  m.oval(P(.09,.115,1.12),.028,.022,.04,0x050b10,7,4,M.wood)
 }
 // A soft lamp on a stalk, as fish of the deep carry.
 m.line([v(0,.2,.3),v(0,.62,.42),v(0,.86,.82),v(0,.76,1.12)],[.035,.024,.016,.012],deep,M.cloth,7);m.oval(v(0,.7,1.16),.075,.09,.075,light,10,7,M.glow)
 m.bone(N+1)
 m.local(lie,()=>m.loft([[-.08,.2,.08],[.1,.29,.13],[.4,.26,.115],[.75,.2,.085],[1.02,.15,.06],[1.14,.08,.035]],belly,13,M.cloth))
 m.oval(v(0,.075,.5),.17,.035,.46,0x7c3348,9,5,M.cloth);m.oval(v(0,.1,.45),.07,.045,.36,0xb2566a,8,5,M.cloth)
 for(const s of [-1,1])for(let j=0;j<8;j++){const z=.36+j*.095,x=.235-.015*j;m.rod(v(s*x*.86,.05,z),v(s*x*.9,.17+(j===6?.1:0),z+.02),.02,.002,bone,6,M.wood)}
 return body=m.pack()
}
const basis=(z,y,p)=>{const x=y.clone().cross(z).normalize(),q=z.clone().cross(x).normalize();return new Matrix4().makeBasis(x,q,z).setPosition(p)}
export function nerithRig(b,t){
 const [bx,bz]=pools[b.at],H=b.head,f=v(sin(b.yaw),0,cos(b.yaw)),back=b.look,neck=add(H,back.clone().multiplyScalar(-.4)),base=v(bx,SEA-3.2,bz)
 // From the sea straight up, over, and into the back of the skull.
 const d=neck.distanceTo(base),low0=H.y<SEA+2.4&&d>5,rise=max(1.8,min(low0?4.4:6.4,d*.9)),low=low0,lift=low?1.6:0
 const pts=[],A=v(bx,base.y+rise*1.15+lift,bz),B=add(neck,back.clone().multiplyScalar(-(1.1+.18*d))).add(v(0,low?1.9:.25,0))
 for(let i=0;i<=60;i++){const u=i/60,q=1-u,p=base.clone().multiplyScalar(q*q*q).addScaledVector(A,3*q*q*u).addScaledVector(B,3*q*u*u).addScaledVector(neck,u*u*u),w=sin(PI*u);p.x+=cos(b.yaw)*w*.42*sin(t*1.5-u*5);p.z-=sin(b.yaw)*w*.42*sin(t*1.5-u*5);pts.push(p)}
 // Walk back from the skull in equal steps, then straight down into the dark.
 const chain=[neck.clone()];let k=59,from=neck.clone()
 while(chain.length<N){let need=GAP;while(k>=0){const s=from.distanceTo(pts[k]);if(s<need){need-=s;from=pts[k--].clone()}else break}
  from=k>=0?from.clone().lerp(pts[k],need/max(1e-6,from.distanceTo(pts[k]))):from.clone().add(v(0,-need,0));chain.push(from.clone())}
 chain.reverse()
 const frames=[];let y=f.clone().negate()
 for(let i=0;i<N;i++){const z=sub(chain[min(N-1,i+1)],chain[max(0,i-1)]).normalize();y=y.clone().addScaledVector(z,-y.dot(z)).normalize();frames.push(basis(z,y,chain[i]))}
 const up=v(0,1,0).lerp(y,.35).normalize();if(abs(up.dot(back))>.96)up.copy(y)
 const skull=basis(back,up,H).multiply(at(v(),0,0,0,1.38));frames.push(skull);frames.push(skull.clone().multiply(at(v(0,-.15,-.02),0,.08+.72*b.jaw)))
 return {frames,chain,skull}
}
let hump
const arch=()=>{if(hump)return hump;const m=new Mesh(),n=15;let last=null;for(let i=0;i<=n;i++){const a=i/n*PI,p=v(0,sin(a)*1.05-.35,-cos(a)*1.7),z=v(0,cos(a)*1.05,sin(a)*1.7).normalize(),y=v(1,0,0).cross(z).normalize().negate(),R=.5,row=[];for(let j=0;j<=12;j++){const g=j/12*TAU,q=add(p,add(v(sin(g)*R*.9,0,0),y.clone().multiplyScalar(cos(g)*R)));row.push(m.vertex(q,sub(q,p).normalize(),cos(g)>.5?ink:cos(g)>-.3?tint(deep,i%3?1:.72):teal,M.cloth,1))}if(last)for(let j=0;j<12;j++)m.i.push(last[j],row[j],row[j+1],last[j],row[j+1],last[j+1]);last=row;if(i>1&&i<n-1)m.line([add(p,y.clone().multiplyScalar(R*.9)),add(p,y.clone().multiplyScalar(R+.42)).add(v(0,0,-.16))],[.04,.004],rib,M.wood,5)}return hump=m.pack()}
export function drawNerith(w,r,b){
 const t=w.s.time,c=mix(b.head,v(pools[b.at][0],SEA+1,pools[b.at][1]),.5);if(!r.visible(c,7))return
 const rig=nerithRig(b,t);r.draw(mesh(),rig.frames,c,7,.55,true,b.flash>t?1.7:1.08+.25*(b.glow||0))
 // Coils that roll through the surface behind it.
 const [bx,bz]=pools[b.at],s=bx>mid?1:-1,sink=b.act==='dying'?-2:b.head.y<SEA?-1.6:0
 for(let i=0;i<2;i++){const u=t*.42+i*2.1,p=v(bx+s*(2.6+i*2.4),SEA-.75+.55*sin(u)+sink,bz+(i?-2.1:1.8)+.5*sin(u*.7));r.draw(arch(),at(p,s*.5+i*.9,0,0),p,2.4,1,true,1.05)}
}
