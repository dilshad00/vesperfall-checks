import {v,at,add,xf,mul,align,scale,rng,tint,sin,cos,clamp,smooth,TAU,lerp,max} from './core'
import {Mesh,MAT as M} from './mesh'
let wolf,stillWolf
const fur=0x625b55,dark=0x322e31,silver=0x918376,pale=0xd3b897
function pelt(down=false){
 const m=new Mesh(),r=rng(305)
 m.oval(v(0,.026,0),.198,.222,.471,fur,10,8)
 m.oval(v(0,.13,.176),.216,.206,.349,dark,10,7)
 m.oval(v(0,.071,-.284),.191,.212,.217,fur,10,7)
 m.oval(v(0,-.064,.237),.168,.187,.216,silver,10,7)
 m.rod(v(0,.096,.285),v(0,.333,.475),.24,.146,fur,10)
 for(let i=0;i<45;i++){
  let a=r()*TAU,z=.247+.155*r(),l=sin(a)*.19
  m.rod(v(l,.126+cos(a)*.2,z),v(l*1.33,.097+cos(a)*.223,z-.18-r()*.087),.079,.002,tint(i%3?fur:dark,.92+r()*.22),5)
 }
 m.bone(1)
 m.oval(v(),.158,.152,.192,fur,10,8)
 m.rod(v(0,-.012,.078),v(0,-.057,.284),.111,.07,silver,9)
 m.oval(v(0,-.047,.269),.069,.046,.058,0x211c21,8,6)
 for(let s of [-1,1]){
  m.oval(v(s*.118,-.044,.034),.083,.104,.123,silver,8,5)
  m.rod(v(s*.129,-.019,.003),v(s*.218,-.094,-.08),.071,.001,pale,6)
  m.rod(v(s*.115,.083,-.01),v(s*.163,.259,-.064),.077,.004,dark,7)
  m.tri(v(s*.163,.23,-.03),v(s*.063,.116,.048),v(s*.182,.092,.036),0xa0664b)
  m.oval(v(s*.094,.024,.142),.042,.034,.024,dark,8,5)
  if(!down)m.oval(v(s*.097,.023,.154),.028,.016,.017,0xff9629,8,4,M.glow)
  m.rod(v(s*.06,-.099,.233),v(s*.055,-.156,.226),.014,.001,0xeee6d8)
 }
 m.bone(2).oval(v(0,-.016,.108),.078,.053,.144,dark,9,5)
 m.oval(v(0,.022,.122),.066,.019,.109,0x8d3137,8,5)
 m.bone(3).rod(v(),v(0,-.158,-.298),.058,.088,fur,8)
 m.rod(v(0,-.158,-.298),v(0,-.257,-.509),.09,.02,dark,8)
 for(let i=0;i<4;i++){
  m.bone(4+i*3).rod(v(),v(0,-.324,.006),.107,.045,fur,8)
  m.oval(v(0,-.023,0),.099,.154,.126,fur,8,6)
  m.bone(5+i*3).rod(v(),v(0,-.311,0),.049,.039,silver,8)
  m.bone(6+i*3).oval(v(0,.032,.031),.058,.057,.087,fur,8,5)
  for(let j=-1;j<=1;j++)m.oval(v(j*.029,.024,.097),.019,.026,.034,dark,6,4)
 }
 return m.pack()
}
// Keep the quadruped skeleton distinct from humanoid joint constraints.
// Use the recorded impact direction and the terrain under the chest and paws.
export function wolfPose(a,t,ground){
 const wound=a.injury,dead=a.hp<=0,dt=t-(wound?.at??t)
 const fall=dead?smooth(0,.667,dt):0
 const rebound=wound&&!dead?Math.sin(Math.PI*clamp(dt/.381))*.103:0
 const clock=dead?wound?.at||0:t,angle=a.yaw
 const sign=wound&&wound.dx*cos(angle)-wound.dz*sin(angle)<0?-1:1
 const run=(a.gait||0)*(1-fall),phase=a.stride*TAU
 const attack=a.action==='strike'&&!dead?clamp((t-a.start)/a.duration):0
 const snap=smooth(.16,.48,attack)*smooth(.89,.48,attack)
 const roll=-sign*(fall*1.527+rebound)
 const slide=fall*.318*sign
 const base=at(v(a.x,a.y,a.z),angle),world=m=>mul(base,m)
 const floor=(x,z)=>{const p=xf(base,v(x,0,z));return ground(p.x,p.z)-a.y}
 let y=.643+.043*run*cos(phase*2)+.009*sin(4*clock)+.13*snap-rebound*.73
 y=lerp(y,.218+floor(slide,0),fall)+.047*fall*Math.sin(Math.PI*clamp((dt-.456)/.36))
 const incline=clamp(floor(slide,-.34)-floor(slide,.34),-.29,.29)*fall
 const body=at(v(slide,y,.216*snap),0,incline-.12*snap-.052*run*cos(phase),roll)
 const head=mul(body,at(v(0,.29+.017*sin(clock*4)-.06*snap,.534),.042*cos(clock*2)+sign*fall*.28,.064+.04*sin(clock*3)+snap*.16+rebound))
 const bones=[world(body),world(head),world(mul(head,at(v(0,-.083,.03),0,.073+snap*.52))),
  world(mul(body,at(v(0,.097,-.411),.25*sin(clock*4),.232*sin(clock*3))))]
 for(let i=0;i<4;i++){
   let side=i%2?1:-1,front=i>=2?1:-1
   let stride=phase+(side===front?Math.PI:0),h=xf(body,v(side*.118,-.01,front*.288))
   let x=lerp(side*.129,slide-sign*(.38+.088*side),fall)
   let z=lerp(front*.319+run*.262*sin(stride)+.236*snap,front*.442+.099*side,fall)
   const lift=run*.112*max(0,cos(stride))+(front>0?.23*snap:0)
   const foot=v(x,floor(x,z)+.006+lift+fall*.059,z)
   const knee=h.clone().lerp(foot,.497)
   knee.z-=front*(.09+.5*lift+.085*fall);knee.y+=.062*fall
   bones.push(world(align(knee,h,undefined,.324).setPosition(h)),world(align(foot,knee,undefined,.311).setPosition(knee)),world(at(foot,0,0,roll)))
 }
 return bones
}
export function drawWolf(r,a,t,ground){
 const mid=v(a.x,a.y+.53,a.z),down=a.hp<=0
 if(!r.visible(mid,1.89)&&(!r.map||!r.visible(mid,1.89,r.shadowView.planes)))return
 const mesh=down?(stillWolf??=pelt(true)):(wolf??=pelt())
 r.draw(mesh,wolfPose(a,t,ground),mid,1.89,1,true,a.flash>t?1.9:down?.76:1)
}
