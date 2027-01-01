import {v,add,mix,mul,at,scale,xf,rng,cos,sin,tint,TAU,PI,dist} from './core'
import {Mesh,MAT as M} from './mesh'

const wood=0x603433,ridge=0x3d2542,brass=0xce9b49,stone=0xc28e69,glass=0xffd579
const radial=(t,r,y)=>v(r*sin(t),y,r*cos(t))
function belfry(m,x,z,h,r,paint,spire=true){
 m.local(at(v(x,0,z)),()=>{
   const n=8
   m.loft([[-.39,r*1.151],[.27,r*1.151],[.46,r*.921],[h-.53,r*.954],[h-.41,r*1.147],[h,r*1.073]],paint,n,M.rock)
   for(let j=0;j<n;j++){
     const a=(j+.5)*TAU/n
     m.local(at(v(),a),()=>{
       for(let u=h-1.214;u>.564;u-=1.467){
         m.face(v(-.178*r,u-.409,r*.908),v(.178*r,u-.409,r*.908),v(.178*r,u+.32,r*.908),v(-.178*r,u+.32,r*.908),glass,M.glow)
         m.tri(v(-.178*r,u+.31,r*.908),v(.178*r,u+.31,r*.908),v(0,u+.554,r*.908),glass,M.glow)
       }
       m.rod(v(.391*r,.01,r*.871),v(.39*r,h-.35,r*.891),.066,.071,wood,5,M.wood)
     })
   }
   m.rod(v(0,h-.42,0),v(0,h-.26,0),r*1.21,r*1.21,brass,n,M.metal)
   let hh=h+r*(spire?3.957:1.727)
   m.loft([[h-.23,r*1.571,r*1.571,0,0,ridge],[h-.111,r*1.501],[h+.36,r*.983],[hh-.214,.114],[hh+.13,.039]],spire?0x29304c:0x853637,10,M.cloth)
   m.rod(v(0,hh-.21,0),v(0,hh+.562,0),.083,.037,brass,5,M.metal)
   m.oval(v(0,hh-.101,0),.138,.14,.138,brass,6,4,M.metal)
   if(spire){
      const a=v(0,hh+.552,0),b=v(.141,hh+.167,0),c=v(1.534,hh+.607,-.19)
      m.tri(a,b,c,0xd44431,M.clothWind)
   }
 })
}
function croft(m,x,z,angle,w,h,d){
 m.local(at(v(x,0,z),angle),()=>{
   const beam=0x4a2631,plaster=0xd8ac84,roof=0x823f37
   const top=h+.871*w
   m.box(v(0,h*.5,0),2*w,h,2*d,plaster,M.rock)
   for(let s of [-1,1]){
     m.tri(v(w,h,d*s),v(-w,h,d*s),v(0,top,d*s),plaster,M.rock,v(0,0,s))
     m.beam(v(w*s,0,-d),v(w*s,h,-d),.14,.14,beam)
     m.beam(v(w*s,0,d),v(w*s,h,d),.14,.14,beam)
     m.box(v(w*s*.42,h*.56,d+.024),.418,.716,.054,glass,M.glow)
     m.box(v(w*s*.42,h*.56,-d-.024),.418,.716,.054,glass,M.glow)
     m.box(v(0,h-.152,d*s),2.16*w,.12,.146,beam,M.wood)
     for(let k of [-1,1])m.box(v(s*w,h*.5,d*k*.48),.069,.684,.39,glass,M.glow)
     const a=v(w*s*1.224,h-.214,-d-.336),b=v(0,top,-d-.366),c=v(0,top,d+.364),e=v(w*s*1.224,h-.214,d+.337)
     m.face(a,b,c,e,roof,M.cloth,v(s*.719,.707,0))
     m.line([b,a,e,c],[.107,.099,.099,.107],beam,M.wood,5)
   }
   m.rod(v(0,top,-d-.41),v(0,top,d+.41),.104,.104,beam,6,M.wood)
   m.box(v(w*.473,top-.15,-d*.39),.392,1.471,.454,0xd3926a,M.rock)
 })
}
function mill(){
 const m=new Mesh()
 m.rod(v(0,0,-.414),v(0,0,.321),.197,.168,brass,8,M.metal)
 for(let j=0;j<4;j++){
   m.local(at(v(),0,0,j*PI/2),()=>{
      m.rod(v(),v(0,2.882,0),.094,.048,wood,5,M.wood)
      m.face(v(0,.673,0),v(.419,.685,.099),v(.72,2.671,.081),v(0,2.882,0),0xffd79d,M.cloth)
      for(let i=0;i<6;i++)m.rod(v(0,.728+i*.38,0),v(.477+i*.051,.724+i*.37,.147),.035,.029,wood,4,M.wood)
   })
 }
 return m.pack()
}
function haven(x,y,z,scaleFactor,seed,spire){
 const r=rng(seed),m=new Mesh(),origin=v(x,y,z),turn=Math.atan2(-x,-z)
 const mat=at(origin,turn,0,0,scaleFactor)
 const falls=new Mesh()
 m.loft([[-9.129,.176,.185,1.225,.29],[-5.13,1.827,2.01,.569,.51],[-3.76,3.647,3.216,0,.006],[-1.94,4.61,4.221],[-.7,5.291,4.691],[-.189,5.37,4.623,0,0,0x58603c],[.037,5.031,4.407,0,0,0x8f9e56]],0x584453,13,M.rock)
 for(let j=0;j<23;j++){
   const angle=TAU*j/23,sp=.547+r()*.927,l=1.497+r()*4.163
   const a=radial(angle,4.749,-.916)
   a.z*=.858
   const b=radial(angle+.084,3.611-r()*.621,-l)
   m.rod(b,a,.118,sp,tint(0x604650,.794+.491*r()),6,M.rock,false)
   m.oval(a,sp,sp*.771,sp,tint(0x705856,.723+r()*.556),6,4,M.rock)
   m.oval(add(a,v(0,.57,0)),sp*1.036,.587,sp*1.067,tint(0x708134,.737+.412*r()),7,4,M.grass)
   if(j%3===1)m.oval(radial(angle,4.115+r()*1.821,-l-1.21),.443,.873,.64,0x644653,5,3,M.rock)
 }
 belfry(m,.64,-1.32,spire?6.731:4.821,1.16,stone,spire)
 belfry(m,-2.486,-1.474,spire?3.971:2.45,.807,0xe4c4a1,spire)
 croft(m,-1.071,1.073,-.394,1.16,2.342,1.291)
 croft(m,2.177,1.371,.494,1.091,1.548,.888)
 for(let j=0;j<9;j++){
   const a=j*2.39,l=2.417+r()*2.463,q=radial(a,4.05,.087)
   q.z*=.865
   m.rod(q,add(q,v(0,l,0)),.128,.04,wood,5,M.wood)
   for(let k=0;k<3;k++){
     const h=l*(.238+.221*k)
     m.rod(add(q,v(0,h,0)),add(q,v(0,h+l*.618,0)),.821-k*.118,.011,tint(0x285145,.785+.422*r()),6,M.leaves)
   }
 }
 // Water arches away from the lip and dissolves into the cloud layer.
 for(let j=0;j<3;j++){
   let left=[],right=[]
   for(let i=0;i<9;i++){
     let f=i/8,y=.129-f*f*(origin.y+5.4+3.2*j)
     let x=.393+j*.312+.156*sin(f*5.598+j*2.321)
     let z=3.746+f*(5.171-.364*j)
     let a=v(x,y,z),b=add(a,v(.424+.339*f,.039,-.083))
     left.push(a);right.push(b)
   }
   falls.strip(left,right,0x8cdfe5,M.cascade,v(0,.34,.924))
 }
 falls.vapor=true
 return {mesh:m.pack(),fall:falls.pack(),origin,mat,scale:scaleFactor,turn,hub:spire?null:xf(mat,v(.64,3.754,.133))}
}

// Broken billows are attached to the island rims. A deeper layer in
// the sky shader supplies the horizon without a field of distant meshes.
function vapor(seed){
 const m=new Mesh(),r=rng(seed)
 for(let j=0;j<12;j++){
   const s=1.47+2.15*r(),x=(j%6-2.5)*1.764+(r()-.5)*1.42
   const y=1.572*r()-.471-.163*Math.abs(x)
   const z=(r()-.5)*4.32
   m.oval(v(x,y,z),s*1.51,s*.806,s*1.298,tint(0xf9dddd,.49+.464*r()),9,6,M.cloud)
 }
 m.vapor=true
 return m.pack()
}
let islands,banks,windmill
function make(){
 const r=rng(88512)
 islands=[[34,8,-39,1.146,1],[-27,12,-35,1.099,0],[46,3,5,1.281,0],[-47,4,5,1.043,1],
          [15,9,45,1.053,1],[-29,2,31,.874,0],[-9,13,-68,1.249,1],[57,14,31,.872,1]]
      .map(([x,y,z,size,tower],j)=>haven(x,y,z,size,984+j*43,tower))
 windmill=mill()
 const shapes=[vapor(32),vapor(911),vapor(348)]
 banks=[]
 for(let i=0;i<23;i++){
    const a=2.39996*i,near=(i%3===1),sz=near?.983+r()*.72:1.44+r()*1.387
    const d=near?20+r()*14:36+r()*37
    const p=v(d*sin(a),-3.72+1.41*r(),d*cos(a)-4)
    banks.push({m:shapes[i%3],p,sz,angle:a,phase:r()*6.28})
 }
 for(let [i,a] of islands.entries()){
    banks.push({m:shapes[i%3],p:add(a.origin,v(0,-3.282*a.scale,0)),sz:.917*a.scale,angle:a.turn,phase:i})
 }
}
export function drawSkylands(r,t){
 if(!islands)make()
 for(let a of islands){
   if(!r.visible(a.origin,13.1*a.scale))continue
   r.draw(a.mesh,a.mat,a.origin,13.1*a.scale,.494,false)
   if(a.hub)r.draw(windmill,at(a.hub,a.turn,0,t*.731,a.scale),a.hub,a.scale*3.2,.493,false)
   r.draw(a.fall,a.mat,a.origin,18,.41,false)
 }
 const eye=r.cam.position
 banks.sort((a,b)=>dist(b.p,eye)-dist(a.p,eye))
 for(let a of banks){
   if(!r.visible(a.p,10*a.sz)||r.quality==='low'&&dist(eye,a.p)>57)continue
   let p=add(a.p,v(.947*sin(t*.072+a.phase),.232*cos(t*.129+a.phase),.528*sin(t*.046+a.phase)))
   r.draw(a.m,at(p,a.angle,0,0,v(a.sz,a.sz*.832,a.sz)),p,a.sz*10,.432,false)
 }
}
