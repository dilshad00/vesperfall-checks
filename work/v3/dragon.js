import {Mesh,MAT as M} from './mesh'
import {joint} from './motion'
import {v,at,xf,align,mul,sub,add,mix,scale,UP,X,Z,clamp,lerp,tint,rng,min,max,cos,sin,TAU,PI,smooth,angleDiff,planar} from './core'

// Rhyl, the keeper's storm dragon. Every section shares an actual ring of
// vertices with the next one, including the articulated wing membrane.
// Local +Z faces forward. The full rig uses the same 28 matrix slots as a
// human, so a whole dragon needs only one skinned draw per pass.
const ink=0x152b3c,deep=0x1f4754,scaleBlue=0x286478,crest=0x529997,throat=0xcf9b58
const horn=0xd59d5a,tip=0xffdda6,blue=0x42d2db,plum=0x773d54,russet=0xc77358
const neck=[.494,.465,.394],tail=[.533,.479,.453,.412,.398,.493]
const wing=[1.02,1.01,1.118,1.142]
const chords=[1.381,1.685,2.27,1.791,.932]
let body
function spine(m,p,r,l,tilt=.38){
 const top=add(p,v(0,l*.642,-tilt*l*.411))
 m.line([p,top,add(p,v(0,l,-tilt*l))],[r,r*.52,.004],horn,M.wood,6)
 m.oval(p,r*1.297,r*.925,r*1.21,deep,7,4)
}
function plate(m,x,y,z,size,side,color){
 const P=(dx,dy,dz)=>v(x+dx*side*size,y+dy*size,z+dz*size)
 const q=P(.314,.046,-.041),a=P(0,.418,.399),b=P(.052,.69,-.337),c=P(-.081,.03,-1.089),d=P(.031,-.574,-.219),e=P(0,-.33,.452)
 const n=v(side,.47,.18).normalize()
 m.tri(a,b,q,tint(color,1.11),M.cloth,n).tri(b,c,q,color,M.cloth,n)
 m.tri(c,d,q,tint(color,.624),M.cloth,v(side,-.45,-.36))
 m.tri(d,e,q,tint(color,.748),M.cloth,v(side,-.46,.29))
 m.tri(e,a,q,tint(color,.856),M.cloth,v(side,.03,.39))
}
function head(m){
 m.bone(4)
 m.local(at(v(),0,PI/2),()=>m.loft([
   [-.289,.114,.156,0,-.024,deep],[-.149,.26,.224,0,-.035,scaleBlue],
   [.036,.303,.246,0,-.043,scaleBlue],[.222,.264,.207,0,-.026,crest],
   [.336,.205,.163,0,.012,deep],[.579,.185,.124,0,.032,scaleBlue],
   [.699,.149,.119,0,.029,deep],[.762,.104,.075,0,.061,ink]],deep,14,M.cloth))
 m.oval(v(0,-.131,.443),.19,.047,.309,0x33192a,12,5)
 m.oval(v(0,-.123,.276),.137,.058,.144,0xff9647,9,4,M.flare)
 for(let side of [-1,1]){
   const P=(x,y,z)=>v(side*x,y,z)
   // The paired swept horns have ivory ridges and a gold brow.
   let root=P(.144,.184,.078),heel=P(.223,.286,-.091),spire=P(.318,.489,-.403)
   m.line([root,heel,spire,P(.329,.603,-.654)],[.111,.084,.047,.004],horn,M.wood,9)
   m.oval(heel,.084,.093,.079,horn,8,4,M.wood)
   for(let i=0;i<6;i++){
     const a=i/6,r=.092-.044*a
     m.rod(mix(heel,spire,a),mix(heel,spire,a+.06),r,r-.006,i===0?0x8e5c39:tip,8,M.wood,false)
   }
   const a=P(.247,.098,-.036),b=P(.477,.166,-.453),c=P(.338,-.059,-.254),d=P(.398,-.172,-.338)
   m.tri(a,b,c,plum,M.cloth,v(side,.1,.79)).tri(a,c,d,russet,M.cloth,v(side,.18,.29))
   m.rod(a,b,.049,.005,crest,6).rod(a,d,.042,.004,deep,6)
   m.local(at(P(.226,.07,.253),.946*side,.147,-.178*side),()=>{
     m.oval(v(),.112,.081,.046,ink,11,6)
     m.oval(v(0,0,.023),.081,.055,.034,0xffa623,12,6,M.glow)
     m.oval(v(.003,0,.053),.016,.052,.009,0x170f22,7,4,M.wood)
     m.oval(v(-.038,.026,.05),.015,.012,.01,0xffffd7,7,4,M.glow)
   })
   m.line([P(.119,.089,.448),P(.211,.166,.265),P(.295,.186,.109),P(.33,.168,-.165)],[.018,.051,.066,.01],crest,M.cloth,8)
   m.line([P(.146,.105,.39),P(.256,.152,.256),P(.296,.134,.123)],[.008,.014,.006],tip,M.metal,5)
   m.oval(P(.12,.049,.658),.06,.039,.066,0x193442,9,5)
   m.oval(P(.13,.064,.684),.033,.036,.041,0x0d1421,8,4)
   for(let j=0;j<5;j++){
      const z=.347+j*.076,x=.183-.007*j
      m.rod(P(x,-.126,z),P(x,-.192-(j===3?.072:.017),z+.014),.023,.002,tip,6,M.wood)
   }
   for(let i=0;i<3;i++)plate(m,side*(.251-i*.024),-.031-i*.042,.115-i*.104,.162,side,i===1?crest:scaleBlue)
   m.line([P(.138,-.089,.678),P(.202,-.137,.509),P(.237,-.126,.241),P(.309,-.11,.014)],[.022,.019,.031,.008],throat,M.cloth,6)
   m.rod(P(.126,.054,.635),P(.151,.138,.565),.03,.006,horn,6,M.wood)
 }
 spine(m,v(0,.261,.066),.068,.2,1.19)
 for(let j=0;j<4;j++)m.oval(v(0,.234-.04*j,.216+j*.087),.076-.011*j,.027,.082,crest,8,4)
 m.bone(5)
 m.local(at(v(),0,PI/2),()=>m.loft([
   [-.073,.134,.063],[.03,.202,.119],[.157,.194,.104],[.426,.158,.07],[.571,.144,.062],[.676,.093,.041]],throat,11,M.cloth))
 m.oval(v(0,.059,.315),.146,.036,.31,0x783846,9,5)
 for(let s of [-1,1]){
   m.line([v(.124*s,-.038,.601),v(.165*s,-.059,.421),v(.192*s,-.037,.154),v(.23*s,-.134,-.147)],[.019,.018,.044,.005],scaleBlue,M.cloth,7)
   for(let i=0;i<4;i++)m.rod(v(.129*s,.043,.285+.081*i),v(.129*s,.114,.302+.081*i),.021,.003,tip,5,M.wood)
 }
}

// Join unequal sections of the flowing neck and tail. Each section is in
// the space of one joint, so the connections stay closed as Rhyl turns.
function chain(m,start,radii,forward){
 let n=12,prev=0
 for(let j=0;j<radii.length;j++){
    let end=start+j>11,base=end?11:start+j,rad=radii[j],z=end?-tail[5]:0
    m.bone(base)
    const row=m.count
    for(let k=0;k<n;k++){
      const a=k*TAU/n,dy=cos(a),dx=sin(a)
      const color=dy<-.616?throat:dy>.674?crest:dy>.1?scaleBlue:deep
      const t=m.vertex(v(dx*rad,dy*rad*1.158,z),v(dx,dy,forward*.148).normalize(),tint(color,1-.029*j),M.cloth)
      if(j){
        const b=(k+1)%n
        m.i.push(prev+k,prev+b,t,prev+b,t,row+b)
      }
    }
    prev=row
    if(end)break
    const s=rad*(forward>0?.78:1)
    spine(m,v(0,rad*.984,-.009),s*.305,s*(forward>0?1.259:1.023),.907)
    for(let side of [-1,1]){
      plate(m,(rad*.875)*side,rad*.168,z,s*.736,side,j%2?0x3b7780:0x306b72)
      if(j<4)m.oval(v(side*rad*.97,rad*.25,.027),.026,.021,.048,blue,6,4,M.glow)
    }
    if(forward>0){
     m.oval(v(0,-rad*.886,.005),rad*.68,.091,rad*.631,throat,9,4,M.wood)
    }
 }
}
function wingFan(m,base,side){
 // Wingspan 9.3 m. The three knuckles trail the shoulder during
 // upstrokes. Gold finger bones support a thin dusky red membrane.
 const rows=8
 let prev=0
 const point=(k,f)=>{
   const last=k===4
   let span=last?wing[3]:0,back=last?-.749:0
   span+=f*(.036+.078*k)+.116*sin(PI*f)*k*.32
   return v(side*span,.209*sin(PI*f)-.113*f,back-chords[k]*f)
 }
 for(let k=0;k<=4;k++){
   const index=base+min(k,3)
   m.bone(index)
   const row=m.count,lower=k===0||k===4
   for(let j=0;j<rows;j++){
     const f=j/(rows-1),p=point(k,f)
     let color=[ink,deep,0x743249,plum,0xad4f41,russet,0xcb8449,throat][j]
     const h=m.vertex(p,v(.087*side,.966,.379-.707*f).normalize(),tint(color,lower?.793:1.11),M.cloth)
     if(j*k>0)m.i.push(prev+j-1,prev+j,h,prev+j-1,h,h-1)
   }
   prev=row
   if(k<4){
     const from=point(k,0),to=v(wing[k]*side,0,k===3?-.749:0),r=.113-k*.021
     m.rod(from,to,r,r*.641,scaleBlue,8,M.cloth)
     m.oval(from,r*1.21,r*1.153,r*1.14,deep,8,5)
     m.rod(add(from,v(0,.025,r*.721)),add(to,v(0,.018,r*.522)),r*.353,r*.158,throat,6,M.wood)
     if(k===2){
       m.line([from,v(.138*side,.137,.125),v(.199*side,.114,.287)],[.073,.041,.004],tip,M.wood,7)
       m.rod(from,v(.017*side,.204,.073),.046,.006,horn,6,M.wood)
     }
   }
   if(k>0){
     const rim=[0,.285,.554,.831,1,1.113].map(f=>point(k,f))
     m.line(rim,[.066,.044,.036,.031,.021,.002],k===4?ink:deep,M.cloth,6)
     for(let j=0;j<4;j++){
       const f=.499+.115*j,d=.016+j*.0065
       for(let u of [-1,1]){
         if(k===4&&u===side)continue
         m.oval(add(point(k,f),v(u*(.069+.074*sin(j*.611)),.011,-.032)),d,.016,d*1.377,j===1?blue:tip,6,4,j===1?M.glow:M.cloth)
       }
     }
   }
 }
}
function limb(m,index,side,front){
 const r=front?.153:.204
 m.bone(index)
 // Limb segments run down local Y. Flexion is driven by the ankle target.
 m.loft([[-.596,r*.644,r*.608],[-.465,r*.776,r*.81],[-.201,r,r*1.28],[-.061,r*1.02,r*1.22],[.114,r*.73,r*.688]],scaleBlue,9,M.cloth)
 m.oval(v(0,-.584,0),r*.622,r*.69,r*.716,deep,8,5)
 plate(m,side*r*.892,-.154,0,.177,side,crest)
 m.bone(index+1)
 m.loft([[-.606,.079,.083],[-.477,.067,.078],[-.232,.093,.111],[-.039,.106,.131],[.057,.057,.086]],deep,9,M.cloth)
 for(let i=0;i<3;i++)
   m.oval(v(0,-.221-i*.114,.053),.089-.008*i,.093,.048,throat,7,4,M.cloth)
 m.oval(v(0,-.568,.074),.14,.089,.19,deep,8,5)
 for(let i=-1;i<=1;i++){
   const a=v(.096*i,-.556,.088),b=v(.131*i,-.574,.189+.052*(1-i*i))
   m.rod(a,b,.058,.039,scaleBlue,7,M.cloth)
   m.rod(b,add(b,v(.041*i,-.074,.123)),.041,.004,tip,6,M.wood)
 }
}
export function dragonMesh(){
 if(body)return body
 const m=new Mesh(),r=rng(3178)
 m.local(at(v(),0,PI/2),()=>m.loft([
   [-1.139,.116,.136,0,.007,deep],[-.904,.322,.293,0,-.027,deep],
   [-.583,.403,.396,0,.027,scaleBlue],[-.234,.407,.411,0,.053,scaleBlue],
   [.19,.491,.518,0,.001,scaleBlue],[.447,.448,.498,0,-.028,deep],
   [.64,.37,.417,0,-.053,scaleBlue],[.879,.176,.172,0,-.166,deep]
 ],deep,15,M.cloth))
 for(let i=0;i<8;i++){
   const q=i/7,z=.546-1.364*q,h=.49-.226*q
   m.oval(v(0,-h+.051,z),.304-q*.112,.119,.173,tint(throat,1-.21*q),11,4,M.cloth)
   spine(m,v(0,h*.923,z),.089,.247-.102*q,.897)
   for(let s of [-1,1]){
     const radius=.399+.061*cos((z-.153)*4.114)
     for(let j=0;j<3;j++){
       let x=radius*(j===0?.818:j===1?1:.916)
       plate(m,s*x,.231-.205*j,z-j*.04,.224,s,tint(j===0?crest:scaleBlue,.724+.32*r()))
     }
     if(i%2===0)m.oval(v(.879*radius*s,.265,z),.029,.031,.053,blue,6,4,M.glow)
   }
 }
 chain(m,1,[.378,.293,.243,.219],1)
 chain(m,6,[.319,.242,.191,.153,.105,.054,.013],-1)
 m.bone(11)
 for(let s of [-1,1]){
   m.tri(v(),v(.241*s,.079,-.532),v(0,.039,-.787),russet,M.cloth,UP)
   m.tri(v(),v(0,.039,-.787),v(0,-.364,-.712),plum,M.cloth,v(s,0,0))
   m.rod(v(),v(.241*s,.081,-.532),.036,.006,horn,6,M.wood)
 }
 head(m)
 for(let i=0;i<2;i++){
   const s=i*2-1
   wingFan(m,12+4*i,s)
   limb(m,20+4*i,s,true);limb(m,22+4*i,s,false)
 }
 return body=m.pack()
}

export function dragonCore(o,t,look){
 const {flight:f,cry,bank,yaw,fallen}=o,land=1-f,moving=1-fallen
 const wave=sin(t*2.052)
 const lookYaw=look?clamp(angleDiff(planar(o,look),yaw),-.646,.646):0
 const sway=(.104*sin(t*1.097)+lookYaw*land*.916)*moving
 const tension=(o.flinch||0)*moving
 const pitch=o.pitch+.046*f*sin(o.phase+.721)-.121*tension
 const root=at(v(o.x,o.y+.036*wave*land*moving,o.z),yaw,pitch,bank+.793*fallen)
 let frames=[root]
 // Pitch is absolute in the chest frame at each joint. The tip is thus
 // free to counter-rotate while the throat compresses for a breath.
 let base=v(0,.089,.567)
 for(let j=0;j<4;j++){
   const rise=lerp([-.284,-.267,-.141,.023][j],[-.865,-.709,-.148,.163][j],land)
   const h=rise+.064*wave*moving-.19*cry-.273*tension+fallen*.792
   let q=at(base,sway*(.218+.286*j)+.066*sin(.81*t-j*.721)*moving,h+.112*land*sin(t*.816)*moving,-.073*land*wave*moving)
   frames.push(mul(root,q))
   if(j<3)base=xf(q,v(0,0,neck[j]))
 }
 frames.push(mul(frames[4],at(v(0,-.194,.091),0,.051+.028*wave*moving+.484*cry+.139*fallen)))
 const chest=xf(root,v(0,0,.172)),face=xf(frames[4],v(0,.014,.186)),mouth=xf(frames[4],v(0,-.211,.824))
 return {chest,face,mouth,frames}
}
export function dragonRig(o,t,look,floor=()=>0){
 let core=dragonCore(o,t,look),b=core.frames
 const f=o.flight,land=1-f,dead=o.fallen,moving=1-dead
 const root=b[0],phase=o.phase,beat=o.beat
 let p=v(0,.008,-.928)
 for(let j=0;j<6;j++){
   const u=j/5
   const yaw=-o.bank*.879*u+sin(t*1.911-j*.663)*(.133+.221*u)*moving+land*(.182+.247*u)
   const pitch=lerp(-.561+.496*u,-.132+.153*sin(t*1.741-j*.874),f)-.045*j*land
   const q=at(p,yaw,pitch*(1-dead*.7),.125*sin(t-j*.488)*moving)
   b.push(mul(root,q))
   p=xf(q,v(0,0,-tail[j]))
   if(f<.96){
     const w=xf(root,p),d=floor(w.x,w.z)+.068+.206*(1-u)-w.y
     if(d>0)p.y+=d
   }
 }
 // A travelling wave across the wing joints delays the wrist and tips.
 for(let i=0;i<2;i++){
   const s=2*i-1
   let jointCenter=v(.282*s,.264,.285)
   for(let j=0;j<4;j++){
     let lag=phase-j*.382,drag=beat*sin(lag)
     let spread=.061+.187*sin(phase*.41)+drag*(.672+.057*j)
     let folded=[1.169,-.132,-.56,-.571][j]-.285*dead
     const close=[1.028,-.632,1.164,1.187][j]
     const angle=s*lerp(folded,spread+.05*j-.123,f)
     const sweep=s*lerp(close,[.444,-.528,-.151,.148][j]+.185*beat*cos(lag),f)
     let q=at(jointCenter,sweep,lerp(-.124,-.131*drag,f),angle,v(1,1,.47+.53*f))
     b[12+i*4+j]=mul(root,q)
     jointCenter=xf(q,v(wing[j]*s,0,0))
   }
 }
 const flat=at(v(o.x,0,o.z),o.yaw),hint=v(sin(o.yaw),0,cos(o.yaw))
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   let s=i*2-1,front=1-j*2,z=j?-.661:.447
   let hip=xf(root,v(s*(j?.298:.327),j?-.019:-.068,z))
   let leg=xf(flat,v(s*(j?.512:.471)+.237*dead,0,z+front*.237))
   leg.y=floor(leg.x,leg.z)+.086
   let air=xf(root,v(s*.439,-.426+.069*sin(phase-j*1.02),z-(j?.828:.662)))
   let foot=mix(leg,air,f)
   let pole=v(cos(o.yaw)*.34*s,0,-sin(o.yaw)*.34*s).addScaledVector(hint,-front)
   pole.y=lerp(0,-front*.898,f)
   let knee=joint(hip,foot,.59,.566,pole)
   b[20+i*4+j*2]=align(knee,hip,hint,.59).setPosition(hip)
   b[21+i*4+j*2]=align(foot,knee,hint,.57).setPosition(knee)
 }
 return core
}
export function drawDragon(r,o,t,look,ground){
 if(!o||!r.visible(o,6))return
 const rig=dragonRig(o,t,look,ground)
 r.draw(dragonMesh(),rig.frames,rig.chest,6,.511,true,1.141+.356*o.flinch)
}
