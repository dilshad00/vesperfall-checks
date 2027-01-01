import {Mesh,MAT as M,ring} from './mesh.js'
import {scabbardOf} from './swords.js'
import {fineScabbard} from './steelwork.js'
import {lerp,UP,at,v,sin,cos,TAU,rng,tint,mix,sub,add,scale,align,PI} from './core.js'
const tint2=(c,k)=>tint(c,k)
const iron=0x62717b,edge=0xd4e1e4,gold=0xd2a34e,ash=0x99532a,hide=0x562e21,wrap=0x382226
const cache=new Map()
export function prop(name){
 if(cache.has(name))return cache.get(name)
 let m=new Mesh()
 switch(name){
 case 'soil':{
  m.oval(v(0,.08,0),.79,.52,.711,0x5c3d27,5,3,M.rock)
  m.oval(v(.32,-.19,.23),.391,.433,.42,0x83623e,4,3,M.rock)
  break
 }
 case 'scabbard':{const q=fineScabbard(scabbardOf);cache.set(name,q);return q}
 case 'oldscabbard':{
  // Mouth at the origin, chape along +Y, like the blade it holds.
  m.loft([[-.012,.06,.031],[.03,.059,.03],[.5,.052,.027],[.9,.043,.024],[1.03,.032,.02],[1.1,.012,.01]],0x3a2019,12,M.wood)
  for(const [y,q] of [[-.014,.064],[.15,.061],[.36,.058],[.96,.044]])m.loft([[y,q,q*.53],[y+.036,q,q*.53]],gold,10,M.metal)
  m.oval(v(0,1.1,0),.016,.024,.014,gold,7,5,M.metal);m.rod(v(.036,.15,0),v(.075,.02,.03),.009,.009,hide,5,M.wood);m.rod(v(.036,.33,0),v(.09,.06,.05),.009,.009,hide,5,M.wood);break
 }
 case 'rod':{
  // The butt is at the origin. The line hangs from the tip.
  m.rod(v(0,-.25,0),v(0,.5,0),.019,.016,ash,8,M.wood);m.rod(v(0,.5,0),v(0,2.55,0),.014,.005,0xb08a4a,7,M.wood)
  m.rod(v(0,.0,0),v(0,.16,0),.023,.023,hide,8,M.wood);m.oval(v(0,.3,.03),.035,.035,.02,iron,8,5,M.metal);break
 }
 case 'line':m.rod(v(),v(0,-1,0),.0035,.0035,0xe8e4d8,3,M.cloth);m.oval(v(0,-1,0),.035,.05,.035,0xd0452f,7,5,M.wood);break
 case 'broom':{
  m.rod(v(),v(0,1.18,0),.017,.02,ash,8,M.wood);for(let i=0;i<14;i++){const a=i*2.4;m.rod(v(.018*sin(a),1.12,.018*cos(a)),v(.09*sin(a),1.5+.02*(i%3),.05*cos(a)),.016,.006,i%3?0xb98f45:0x8f6a30,4,M.wood)}
  ring(m,v(),.034,.034,1.12,1.17,hide,9);break
 }
 case 'case':{
  m.box(v(),.5,.32,.38,0x9a7a52,M.wood);for(const y of [-.11,.11])m.box(v(0,y,0),.53,.05,.41,0x6b4a30,M.wood);for(let i=0;i<5;i++)m.oval(v(-.17+i*.085,.18,.02*(i%2)),.035,.03,.15,i%2?0x9db4bb:0xb8c6c8,6,4,M.metal);break
 }
 case 'mug':m.loft([[0,.035],[.09,.04],[.1,.038]],0x8a5a30,8,M.wood);m.rod(v(0,.095,0),v(0,.1,0),.033,.033,0xe8d9b0,8,M.cloth);break
 case 'pickaxe':{
  // Haft along +Y from the rear grip. The two tines curve along Z.
  m.loft([[-.06,.02,.024],[.02,.018,.022],[.5,.017,.02],[.86,.021,.026],[.95,.022,.028]],ash,11,M.wood);m.loft([[-.075,.024,.028],[-.05,.025,.029]],hide,11,M.cloth)
  m.box(v(0,.88,0),.062,.09,.085,iron,M.metal);for(const s of [-1,1]){let l=v(0,.885,s*.03);for(let i=1;i<=7;i++){const u=i/7,p=v(0,.885-.115*u*u,s*(.03+.34*u)),w=.03*(1-u)+.004;m.beam(l,p,s>0?w*2:w*1.7+.02*u,.034*(1-.7*u)+.004,i===7?edge:tint2(iron,.9+.1*(i%2)),M.metal,v(0,1,0));l=p}}
  for(const j of [.1,.17,.24])ring(m,v(),.0225,.0235,j,j+.03,hide,9,M.cloth);break
 }
 case 'hoe':{
  m.loft([[-.02,.02],[.05,.017],[1.2,.0165],[1.34,.019]],ash,10,M.wood);for(const j of [.12,.19,.26])ring(m,v(),.02,.02,j,j+.03,hide,9,M.cloth)
  m.loft([[1.27,.026],[1.38,.024]],iron,10,M.metal);m.line([v(0,1.35,0),v(0,1.37,-.05),v(0,1.36,-.1)],[.014,.013,.012],iron,M.metal,7)
  // The blade stands across the haft and looks back at whoever pulls it.
  const a=v(-.1,1.375,-.09),b=v(.1,1.375,-.09),c=v(.115,1.335,-.25),d=v(-.115,1.335,-.25);for(const [q,o] of [[0,1],[.012,-1]]){const k=v(0,q,0);m.face(...[a,b,c,d].map(p=>add(p,k)),0x8b98a0,M.metal,v(0,o<0?1:-1,.2).normalize())}m.beam(d,c,.014,.02,edge,M.metal,v(0,1,0));break
 }
 case 'spade':{
  // The haft is local +Y. The cutting lip is 1.46 m from the top grip.
  m.rod(v(0,.104,0),v(0,1.27,0),.022,.027,ash,11,M.wood)
  m.rod(v(-.102,.038,0),v(.102,.038,0),.022,.022,hide,10,M.wood)
  for(let i of [-1,1])m.line([v(i*.089,.039,0),v(i*.064,.126,0),v(0,.192,0)],[.019,.016,.021],iron,M.metal,7)
  for(let j of [.187,.473,.543,1.032])ring(m,v(),.025,.025,j,j+.018,j>.92?iron:gold,9,M.metal)
  m.rod(v(0,1.012,0),v(0,1.371,0),.034,.019,iron,10,M.metal)
  for(let side of [-1,1]){
    const a=v(0,1.138,-.03),b=v(.136*side,1.136,.001),c=v(.127*side,1.383,.029)
    const d=v(.076*side,1.433,.021),lip=v(0,1.46,.024),mid=v(0,1.392,.003)
    m.face(a,b,c,mid,side===1?0x6c7a83:0x556571,M.metal)
    m.face(mid,c,d,lip,edge,M.metal)
    m.rod(a,b,.01,.014,iron,6,M.metal)
    m.line([b,c,d,lip],[.007,.007,.005,.003],edge,M.metal,5)
  }
  break
 }
 case 'axe':
 case 'hammer':{
  let axe=name=='axe',H=axe?.75:.418
  // Handle begins at the heel, cutting edge points along local +Z.
  m.rod(v(),v(0,H+.009,0),axe?.028:.022,axe?.021:.017,ash,9,M.wood)
  m.rod(v(0,.02,0),v(0,.187,0),axe?.03:.025,axe?.028:.022,hide,9,M.wood)
  for(let y of [.015,.164,H-.104])ring(m,v(),.031,.032,y,y+.022,y<.09?gold:wrap,8,M.wood)
  if(axe){
    // The eye of the axe, a short poll behind it, and a blade that sweeps down into a beard.
    m.loft([[.662,.034,.036],[.668,.041,.045],[.766,.041,.045],[.772,.034,.036]],iron,12,M.metal);m.box(v(0,.717,-.052),.054,.078,.05,iron,M.metal)
    for(let side of [-1,1]){
      const row=u=>[v(side*.036,lerp(.67,.764,u),.012),v(side*.019,lerp(.642,.77,u),.07),v(side*.009,lerp(.567,.788,u),.136+.016*sin(PI*u)),v(0,lerp(.548,.8,u),.15+.026*sin(PI*u))]
      for(let i=0;i<8;i++){const p=row(i/8),q=row((i+1)/8);for(let k=0;k<3;k++)m.face(p[k],q[k],q[k+1],p[k+1],k===2?edge:iron,M.metal,v(side,0,[.28,.2,.42][k]).normalize())}
      m.oval(v(side*.04,.718,-.012),.009,.018,.016,gold,7,4,M.metal)
    }
    for(const [h,o,up] of [[[.764,.77,.788,.8],[.136,.15],1],[[.67,.642,.567,.548],[.136,.15],-1]]){const z=[.012,.07,...o],w=[.036,.019,.009,0];for(let k=0;k<3;k++)m.face(v(-w[k],h[k],z[k]),v(w[k],h[k],z[k]),v(w[k+1],h[k+1],z[k+1]),v(-w[k+1],h[k+1],z[k+1]),iron,M.metal,v(0,up,up>0?-.15:.5).normalize())}
  }else{
    m.box(v(0,.395,0),.083,.075,.198,iron,M.metal)
    m.box(v(0,.395,.095),.09,.084,.027,edge,M.metal)
    m.box(v(0,.395,-.083),.09,.085,.03,0x47505c,M.metal)
  }
  break
 }
 case 'sword':{
   m.rod(v(0,-.181,0),v(0,.135,0),.023,.019,hide,10,M.wood)
   for(let i=0;i<10;i++)ring(m,v(),.025,.026,-.16+.025*i,-.152+.025*i,i%4?wrap:gold,9)
   m.oval(v(0,-.183,0),.046,.055,.042,iron,9,5,M.metal)
   m.oval(v(0,-.184,.037),.015,.017,.008,gold,7,4,M.metal)
   for(let side of [-1,1]){
    m.line([v(),v(.05*side,.004,0),v(.1*side,.01,0),v(.142*side,.021,0)].map(p=>add(p,v(0,.126,0))),[.03,.02,.0165,.016],iron,M.metal,10)
    m.oval(v(.15*side,.15,0),.021,.023,.02,edge,10,7,M.metal)
    for(let face of [-1,1]){
     let A=v(.047*side,.139,0),B=v(.03*side,1.028,0),C=v(0,1.191,0),D=v(.021*side,1.025,.011*face),E=v(.035*side,.143,.016*face)
     m.face(A,B,D,E,face*side>0?edge:0xe7dfc6,M.metal,v(side,.16,face).normalize())
     m.tri(B,C,D,edge,M.metal,v(.67*side,.3,face).normalize())
     m.face(E,D,C,v(0,.14,.022*face),face*side>0?0x718292:0xbcc7ce,M.metal,v(.22*side,.08,face).normalize())
    }
   }
   m.oval(v(0,.131,0),.057,.046,.037,gold,10,6,M.metal)
   m.oval(v(0,.13,.032),.031,.032,.02,0x12565c,9,5,M.metal)
   break
 }
 case 'bowl':
 case 'stew':{
   m.loft([[0,.054],[.016,.078],[.081,.124],[.096,.124]],0x93522c,15,M.wood,false)
   ring(m,v(),.125,.125,.077,.087,0xe5b263,15,M.wood)
   m.rod(v(0,.078,0),v(0,.095,0),.12,.12,name=='stew'?0xc05a16:0x643823,15,0)
   if(name=='stew')for(let j=0;j<6;j++)m.oval(v(.06*cos(j),.098,.058*sin(j)),.019,.012,.018,[0x849133,0xe8b747,0x9b421c][j%3],5,3)
   break
 }
 case 'spoon':
 case 'ladle':{
   let l=name=='ladle'?.63:.22,w=l*.12
   m.rod(v(),v(0,l,0),w*.35,w*.31,ash,7,M.wood)
   m.oval(v(0,l,0),w,l*.16,w*.46,0xbc7c40,8,5,M.wood)
   m.oval(v(0,l,w*.42),w*.81,l*.12,w*.23,0xb9541a,7,4)
   break
 }
 case 'spoonful':{
   m.oval(v(0,.003,0),.031,.008,.022,0xc46819,6,3)
   for(let i=0;i<3;i++)m.oval(v(.015*sin(i*3),.009,.012*cos(i*3)),.008,.006,.007,[0x719131,0xac4617,0xeaaa41][i],5,3)
   break
 }
 case 'potatoes':{
   for(let i=0;i<18;i++)m.oval(v(.183*sin(i)*cos(i*.75),.349,.18*cos(i)),.025,.016,.03,[0x619936,0xa04614,0xeeae41][i%3],6,4)
   break
 }
 case 'pot':{
   m.loft([[.036,.155],[.082,.256],[.191,.296],[.31,.269],[.366,.235],[.392,.261]],0x333239,16,M.metal,false)
   ring(m,v(),.265,.265,.363,.39,iron,16)
   m.rod(v(0,.331,0),v(0,.35,0),.247,.247,0xbd5818,18,M.cloth)
   
   for(let i of [-1,1]){
    m.line([v(i*.235,.225,0),v(.34*i,.24,0),v(.34*i,.307,0),v(.246*i,.324,0)],.022,iron,M.metal,6)
    for(let j of [-1,1])m.rod(v(i*.144,0,j*.13),v(i*.15,.116,j*.14),.022,.031,iron,6,M.metal)
   }
   break
 }
 case 'bread':{
   m.oval(v(0,.054,0),.141,.071,.092,0xbd712d,10,6,M.wood)
   for(let i of [-1,0,1])m.oval(v(.062*i,.112-i*i*.013,0),.011,.012,.054,0xf3b958,7,4)
   break
 }
 case 'jug':{
   m.loft([[0,.054],[.05,.094],[.14,.097],[.19,.062],[.215,.046],[.23,.056]],0x865033,11,M.wood)
   ring(m,v(),.097,.098,.084,.114,0xdfb275,11)
   m.line([v(.062,.18,0),v(.152,.19,0),v(.15,.106,0),v(.08,.084,0)],.014,0x79422c,M.wood,7)
   break
 }
 case 'flame':{
   for(let i=0;i<11;i++){
    let a=i*2.4,x=.172*cos(a)*i/11,z=.17*sin(a)*i/11,l=.66-i*.036
    m.loft([[0,.07,.07,x,z],[l*.32,.081,.073,x*.82,z*.7],[l*.71,.044,.047,x+.03,z+.01],[l,.002,.002,x-.037,z+.028]],i%2?0xff9b17:0xffdb58,5,M.fire,false)
   }break
 }
 case 'vapor':
    for(let i=0;i<21;i++){
      let a=i*2.38,r=.038+.017*(i%5)
      m.bone(i).oval(v(.12*sin(a),0,.129*cos(a)),r,.104,r,0xf8f0e2,6,5,M.vapor)
    }
    m.vapor=true
    break
 case 'smoke':m.oval(v(),1,.7,1,0xbcb0a4,6,4);break
 case 'chip':m.box(v(),1,1,1,0xf1ad52,M.wood);break
 case 'stain':{
  const r=rng(2291)
  m.oval(v(),.96,.009,.725,0x680c18,12,3)
  for(let j=0;j<14;j++){
   let a=r()*TAU,span=.58+r()*1.14,size=.038+r()**3*.29
   m.oval(v(sin(a)*span,.002,cos(a)*span*.71),size,.009,size*.68,0x891319,6,3)
  }
  break
 }
 case 'wound':
  m.oval(v(),.061,.021,.063,0x811528,12,4)
  m.oval(v(0,.021,.056),.014,.046,.01,0x9b2323,7,4);break
 case 'blood':m.oval(v(),1,1,1,0xb31518,6,3,M.skin);break
 case 'cut':{
  m.oval(v(0,-.011,0),1.04,.544,1.04,0x851117,10,6,M.skin)
  for(let j=0;j<9;j++){
   const a=j*TAU/9
   m.oval(v(.637*sin(a),.287,.637*cos(a)),.288,.262+.177*sin(j*4.23),.311,j%2?0x930f17:0xae2023,6,3,M.skin)
  }
  m.rod(v(0,.383,0),v(-.059,.664,.08),.24,.21,0xdead8b,7,M.skin)
  break
 }
 case 'spiral':{
   for(let j=0;j<3;j++){
     const line=[],r=[]
     for(let i=0;i<=13;i++){
       const f=i/13,a=j*2.094+f*4.19,rad=.39+.376*sin(PI*f)
       line.push(v(sin(a)*rad,f*1.33-.509,cos(a)*rad));r.push(.018+.068*sin(PI*f))
     }
     m.line(line,r,j===1?0xf1fcff:0x67caff,M.glow,4)
   }
   m.oval(v(),.173,.221,.173,0xa4edff,7,4,M.flare)
   break
 }
 case 'seedling':{
   for(let j=0;j<6;j++){
     const a=TAU*j/6
     m.local(at(v(),a,.823),()=>m.loft([[-.06,.068,.054],[.354,.221,.122],[.618,.173,.091],[.89,.002,.002]],j%2?0x84ffa4:0xc9ed53,6,M.glow))
   }
   m.oval(v(0,.436,0),.226,.29,.226,0xffd56a,7,5,M.flare)
   m.rod(v(0,-.441,0),v(0,.228,0),.047,.065,0x69ba3f,5,M.glow)
   break
 }
 case 'windline':{
   // A feathered crescent. Interior opacity is highest on its leading edge.
   for(let i=0;i<=36;i++){
     let f=i/36,x=2*f-1,s=sin(PI*f)
     let width=.079*s*(.84+.16*sin(x*4.21))
     const p=v(x,.092*sin(x*5.22+.43)+.132*x,-.55*x*x)
     let h=m.vertex(add(p,v(0,-width,-width*.77)),v(0,1,0),0x66afb5,M.breeze,0)
     m.vertex(p,v(0,1,0),0xbdfcfa,M.breeze,.497*s)
     m.vertex(add(p,v(0,width*.33,width*.34)),v(0,1,0),0xd3faff,M.breeze,0)
     if(i)for(let k=h;k<h+2;k++)m.i.push(k-3,k-2,k,k-2,k,k+1)
   }
   m.vapor=true;break
 }
 case 'water':m.oval(v(),1,1,1,0xcfe9ee,5,3,M.glow);break
 case 'steam':{for(let i=0;i<5;i++){const a=i*2.4,j=m.count,c=v(.3*sin(a),.1*i,.3*cos(a));m.vertex(c,UP,0xe6f2f4,M.breeze,.17);for(let k=0;k<=7;k++){m.vertex(add(c,v(.55*sin(k*TAU/7),.42*cos(k*TAU/7),.2*sin(k+i))),UP,0xdcebee,M.breeze,0);if(k)m.i.push(j,j+k,j+k+1)}}m.vapor=true;break}
 case 'windleaf':{
   let a=v(-1,-.34,-.13),b=v(-.212,.22,0),c=v(.873,.32,.107)
   let lo=v(-.092,-.161,-.46),hi=v(-.126,-.089,.327)
   m.tri(a,lo,b,0xbfae4c,M.petal).tri(b,lo,c,0x96c855,M.petal)
   m.tri(a,b,hi,0xe7ba4c,M.petal).tri(b,c,hi,0xeae685,M.petal)
   m.rod(a,b,.042,.026,0xf6e089,3,M.wood,false)
   break
 }
 case 'grasp':{
   for(let j=0;j<18;j++){const a=j*TAU/18;if(j%3)m.beam(v(sin(a)*.8,cos(a)*.8,0),v(sin(a+.24)*.8,cos(a+.24)*.8,0),.05,.05,0xe8f8ff,M.glow)}
   m.oval(v(),.16,.16,.16,0xb9ecff,7,5,M.flare);break
 }
 case 'streak':m.rod(v(),v(0,1,0),.0032,.0022,0xf0fbff,5,M.glow);break
 case 'bolt':m.rod(v(),v(0,1,0),.0035,.0035,0xe6f4ff,4,M.flare);break
 case 'air':m.oval(v(),1,1,1,0xc1ecff,5,3,M.glow);break
 case 'seed':m.oval(v(),.697,1,.54,0xbfff74,5,3,M.glow);break
 case 'cinder':
 case 'lumen':{
   let hot=name==='cinder',r=rng(732)
   m.oval(v(),.406,.598,.406,hot?0xfff6ae:0xe6ffff,8,4,M.flare)
   for(let j=0;j<12;j++){
    const t=j*2.3999,radius=.322+r()*.345,s=.131+r()*.249,h=.81+.647*r()
    const x=sin(t)*radius,z=cos(t)*radius
    m.loft([[-.477,s*.38,s*.47,x*.55,z*.55],[0,s*.81,s,x,z],[.319,s*.596,s*.69,x-.229*z,z+.231*x],[h,.016,.016,x*.676-z*.576,z*.76+x*.515]],hot?(j%2?0xff6b18:0xffc825):(j%2?0x23ecba:0x55ddff),5,M.flare,false)
   }
   for(let j=0;j<15;j++)m.oval(v(sin(j*2.61),r()*1.79-.382,cos(j*2.61)),.027,.074,.027,hot?0xffda68:0xbfffff,4,3,M.flare)
   break
 }
 case 'hit':m.oval(v(),1,1,1,0xffb435,5,3,M.glow);break
 case 'snowdust':m.oval(v(),1,.8,1,0xf4f8ff,6,4,M.glow);break
 case 'ice':m.oval(v(),1,1,1,0x80ffdf,5,3,M.glow);break
 case 'leaf0':case 'leaf1':case 'leaf2':case 'leaf3':case 'leaf4':{const c=[0x3c5c48,0xe08a2a,0xc4562a,0x4c8a62,0xe6c452][+name[4]];if(name==='leaf0')m.box(v(),.22,1.6,.1,c,M.cloth);else{m.tri(v(-.6,0,0),v(0,-1,.1),v(.6,0,0),c,M.cloth);m.tri(v(.6,0,0),v(0,1,-.1),v(-.6,0,0),tint(c,1.15),M.cloth);m.tri(v(.6,0,0),v(0,-1,.1),v(-.6,0,0),c,M.cloth);m.tri(v(-.6,0,0),v(0,1,-.1),v(.6,0,0),tint(c,1.1),M.cloth)}break}
 case 'food':m.oval(v(),1,1,1,0xf7c557,5,3,M.glow);break
 case 'book':
  m.box(v(),.266,.07,.208,0xc1ab7a)
  for(let i of [-1,1])m.box(v(0,i*.042,0),.283,.016,.218,0x59202b,M.wood)
  m.box(v(),.062,.109,.224,hide)
  break
 case 'dressing':{
    m.rod(v(0,-.055,0),v(0,.056,0),.062,.062,0xe3d1b1,10,M.cloth)
    for(let j=0;j<4;j++)ring(m,v(),.064,.064,-.052+j*.027,-.037+j*.027,tint(0xffefce,1-j*.042),10,M.cloth)
    m.oval(v(.019,.011,.061),.021,.026,.008,0xa23722,7,4,M.cloth)
    break
   }
 case 'roll':{
    m.rod(v(-.051,0,0),v(.052,0,0),.035,.035,0xe9dfbe,10)
    m.box(v(.007,-.057,0),.074,.092,.007,0xf0dfb2)
    break
   }
 case 'staff':
   m.rod(v(0,-1.04,0),v(0,.819,0),.025,.034,hide,8,M.wood)
   m.oval(v(0,.88,0),.066,.109,.066,0x6df4e2,7,4,M.glow)
   break
 }
 cache.set(name,m.pack());return m
}
// Trunk segments share a Y-oriented unit mesh with end grain.
export function logMesh(){
 if(cache.has('timber'))return cache.get('timber')
 let m=new Mesh(),r=rng(12)
 let n=12
 for(let j=0;j<n;j++){
  let a=j*TAU/n,b=(j+1)*TAU/n
  m.face(v(sin(a),-.5,cos(a)),v(sin(b),-.5,cos(b)),v(sin(b),.5,cos(b)),v(sin(a),.5,cos(a)),tint(0x714227,.73+.46*r()),M.wood)
 }
 for(let side of [-1,1]){
  let y=side*.5
  for(let [i,c] of [0x90552c,0xe2a258,0xc47f42,0xe5b373,0xb57038,0xda9c52].entries()){
    let rad=[1,.91,.7,.64,.43,.36][i]
    m.rod(v(0,y-.002*side,0),v(0,y,0),rad,rad,c,12,M.wood)
    y+=side*.001
  }
 }
 cache.set('timber',m.pack());return m
}
export function logTransform(a,b,r){
 return align(a,b,undefined,0).scale(v(r,a.distanceTo(b),r)).setPosition(mix(a,b,.5))
}
