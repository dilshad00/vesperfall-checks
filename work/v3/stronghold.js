import {v,at,add,sub,cos,sin,abs,min,max,hypot,floor,lerp,PI,TAU,tint,blend,rng,Z,atan2} from './core'
import {ShapeUtils,Vector2} from 'three'
import {MAT as M} from './mesh'
import {SKIN as S,face,block,turned,beam} from './masonry'
import {pane,sheet} from './glaze'
// The High Court seen from outside, after the user's picture: a square keep above
// everything, round towers with battlements, a few red cones, a gatehouse, and
// walls that step down to it. castle.js fills the hall behind the gate, so the
// front wall, its opening and the hall's shell stay where they were.
const stone=0xb0aba1,pale=0xbfb9ad,dark=0x7c7870,red=0x9a3d2a,lamp=0xffb454,iron=0x3a3a40,cloth=0x7d161d,gold=0xe0a63c,oak=0x5d4028
const tone=(r,c=stone)=>tint(c,.9+.2*r())
// Battlements along a line: a low wall with raised teeth on a ledge of corbels.
function teeth(m,a,b,y,r,detail,{thick=.55,step=1.5,out=0,corbels=true}={}){
 const l=hypot(b.x-a.x,b.z-a.z),n=max(1,Math.round(l/step)),yaw=atan2(b.z-a.z,-(b.x-a.x))
 m.local(at(v((a.x+b.x)/2,y,(a.z+b.z)/2),-atan2(b.z-a.z,b.x-a.x)),()=>{
  block(m,v(0,.42,out),l+.02,.84,thick,tone(r),S.castle,{skip:'u'});block(m,v(0,.88,out),l+.04,.1,thick+.14,pale,S.ashlar)
  for(let i=0;i<n;i++)if(i%2===0||n<3){const x=-l/2+(i+.5)*l/n;block(m,v(x,1.36,out),l/n*1.02,.86,thick,tone(r),S.castle,{skip:'u',shift:i*.31});if(detail)block(m,v(x,1.83,out),l/n*1.1,.1,thick+.12,pale,S.ashlar)}
  if(corbels&&detail)for(let i=0,k=Math.round(l/.8);i<=k;i++)block(m,v(-l/2+i*l/k,-.16,out+thick*.5+.02),.26,.34,.42,tone(r,dark),S.ashlar)
 })
}
// The same round a tower.
function crown(m,p,R,r,detail,n){
 const k=detail?n*2:n*2,q=R+.42;turned(m,p,[[-.7,R+.02],[-.12,q],[.86,q]],n*2,tone(r),S.castle,{caps:false});turned(m,v(p.x,p.y,p.z),[[.02,.02],[.021,q-.5]],n,dark,S.flag,{caps:false})
 for(let i=0;i<k;i++)if(i%2===0){const a=(i+.5)/k*TAU,w=TAU*q/k*1.12;m.local(at(v(p.x+sin(a)*(q-.2),p.y+1.28,p.z+cos(a)*(q-.2)),a),()=>{block(m,v(),w,.86,.46,tone(r),S.castle,{skip:'u',shift:i*.23});if(detail)block(m,v(0,.47,0),w*1.08,.1,.56,pale,S.ashlar)})}
 if(detail)for(let i=0;i<n*2;i++){const a=i/(n*2)*TAU;m.local(at(v(p.x+sin(a)*(R+.16),p.y-.58,p.z+cos(a)*(R+.16)),a),()=>block(m,v(),.24,.4,.4,tone(r,dark),S.ashlar))}
}
// A slit or a small arched window with a dressed frame. Some have a light behind.
function light(m,x,y,z,w,h,lit,detail){
 // Real glass, with a chamber behind it (garret.js). The small arch above only shows a likeness.
 const a=w/2,real=detail&&pane(m,x,y,z-.02,w,h,.045);if(real)sheet(m,[[x-a,y-h/2],[x+a,y-h/2],[x+a,y+h/2],[x-a,y+h/2]],z+.03,0x84786a,y);else m.view(x,y,z+.03,w,h);m.tri(v(x-a,y+h/2,z+.03),v(x+a,y+h/2,z+.03),v(x,y+h/2+a*1.25,z+.03),0x84786a,M.view,Z);void lit
 if(!detail)return
 for(const s of [-1,1])block(m,v(x+s*(a+.09),y,z+.06),.18,h+.1,.16,pale,S.ashlar);block(m,v(x,y-h/2-.09,z+.09),w+.5,.16,.24,pale,S.ashlar)
 for(const s of [-1,1])m.local(at(v(x+s*(a*.62+.04),y+h/2+a*.75+.02,z+.06),0,0,s*-.9),()=>block(m,v(),a*1.7+.1,.18,.16,pale,S.ashlar))
 if(lit&&w>.45){block(m,v(x,y,z+.05),.05,h,.05,iron,S.iron);block(m,v(x,y+h*.12,z+.05),w,.05,.05,iron,S.iron)}
}
const outline=[[-.12,1.02],[.02,1.16],[.1,1.05],[.24,1.1],[.27,.97],[.42,.93],[.36,.82],[.5,.72],[.36,.68],[.32,.56],[.2,.58],[.24,.44],[.34,.4],[.56,.56],[.68,.72],[.84,.74],[.78,.6],[.62,.42],[.44,.24],[.3,.16],[.34,.08],[.6,.12],[.78,.24],[.92,.16],[.78,.02],[.56,-.06],[.3,-.12],[.2,-.3],[.22,-.44],[.46,-.5],[.52,-.72],[.46,-.98],[.62,-1.04],[.6,-1.14],[.3,-1.12],[.3,-.8],[.12,-.7],[-.02,-.66],[-.1,-.86],[-.3,-1.02],[-.22,-1.12],[-.52,-1.14],[-.58,-1.04],[-.36,-.8],[-.36,-.56],[-.42,-.34],[-.52,-.2],[-.72,-.22],[-.8,-.02],[-.68,.2],[-.8,.42],[-.7,.62],[-.84,.8],[-.62,.84],[-.52,.66],[-.6,.42],[-.5,.16],[-.62,.0],[-.56,-.1],[-.42,-.06],[-.32,.12],[-.34,.36],[-.22,.52],[-.34,.66],[-.2,.74],[-.3,.88],[-.14,.9]]
export const lion=ShapeUtils.triangulateShape(outline.map(([x,y])=>new Vector2(x,y)),[]).map(t=>t.map(i=>outline[i]))
export function lionBanner(m,x,y,z,w,h,r,back=.85){
 // A long red cloth with a gold border, swallow-tailed, and a rampant lion on it.
 const n=9,wave=f=>.05*sin(f*5+x)*f+.02;const C=(u,f)=>v(x+(u-.5)*w,y-f*h,z+wave(f)+.03*sin(u*7+f*3)*f)
 for(let i=0;i<n;i++)for(let j=0;j<4;j++){const f0=i/n,f1=(i+1)/n,u0=j/4,u1=(j+1)/4,edge=j===0||j===3,tail=q=>q>.86?(q-.86)*h*.55*(1-abs(2*0-0)):0,P=[C(u0,f0),C(u1,f0),C(u1,f1),C(u0,f1)];if(i===n-1){P[2].y+=abs(u1-.5)<.01?h*.09:0;P[3].y+=abs(u0-.5)<.01?h*.09:0}face(m,P,tint(cloth,.96+.05*((i+j)%2)),S.velvet,Z)}
 for(const s of [0,1])for(let i=0;i<n;i++){const a=C(s?.93:.02,i/n),b=C(s?.98:.07,i/n),c=C(s?.98:.07,(i+1)/n),d=C(s?.93:.02,(i+1)/n);for(const q of [a,b,c,d])q.z+=.012;m.face(a,b,c,d,gold,M.cloth,Z)}
 // A lion rampant, drawn as one outline.
 const k=min(w*.4,h*.2),P=([a,b])=>{const u=.5+a*k/w,f=.44-b*k/h,p=C(u,f);p.z+=.022;return p}
 for(const [a,b,c] of lion)m.tri(P(a),P(b),P(c),gold,M.cloth,Z)
 m.rod(v(x-w*.62,y+.02,z+.03),v(x+w*.62,y+.02,z+.03),.045,.045,0x6a4a2a,6,M.wood);for(const s of [-1,1])m.rod(v(x+s*w*.4,y+.02,z+.03),v(x+s*w*.32,y-.05,z-back),.035,.045,iron,5,M.metal);for(const s of [-1,1])m.oval(v(x+s*w*.64,y+.02,z+.03),.08,.08,.08,gold,7,5,M.metal)
}
const flagAt=(m,p,r)=>{m.rod(add(p,v(0,-1.2,0)),add(p,v(0,2.6,0)),.045,.03,iron,5,M.metal);for(let i=0;i<4;i++){const f=i/4,g=(i+1)/4,k=q=>v(p.x+q*1.7,p.y+2.5-.12*q,p.z+.16*sin(q*5));m.face(k(f),k(g),add(k(g),v(0,-.8+.25*g,0)),add(k(f),v(0,-.8+.25*f,0)),tint(cloth,1.1-.1*i),M.cloth,Z)}}
function tower(m,x,y,z,R,H,r,detail,{cone=0,lights=[],slope=1.12}={}){
 const n=detail?18:11;turned(m,v(x,y,z),[[0,R*slope],[H*.2,R*1.02],[H-.7,R]],n,tone(r),S.castle,{caps:false})
 if(detail)for(const f of [.36,.68])turned(m,v(x,y+H*f,z),[[-.12,R+.03],[-.1,R+.14],[.1,R+.14],[.12,R+.03]],n,pale,S.ashlar,{caps:false})
 crown(m,v(x,y+H,z),R,r,detail,detail?9:6)
 // An upper turret inside the battlements carries the cone.
 if(cone){const q=R*.72,h=cone*.42;turned(m,v(x,y+H,z),[[0,q],[h,q],[h+.1,q+.16],[h+.35,q+.16]],n,tone(r),S.castle,{caps:false});turned(m,v(x,y+H+h+.3,z),[[0,q+.42],[cone*.32,q*.72],[cone,.05]],detail?14:9,tint(red,.92+.16*r()),S.slate,{caps:false,flat:!detail});m.rod(v(x,y+H+h+cone+.2,z),v(x,y+H+h+cone+1.2,z),.05,.02,gold,5,M.metal);for(let i=0;i<4;i++)m.local(at(v(x,y+H,z),i*TAU/4+.4),()=>light(m,0,h*.55,q*.985,.34,.8,i%2===0,false))}
 for(const [a,h,lit] of lights)m.local(at(v(x,y,z),a),()=>light(m,0,h,(h<H*.2?lerp(R*slope,R*1.02,h/(H*.2)):lerp(R*1.02,R,(h-H*.2)/(H*.8)))-.02,lit?.5:.24,lit?1.05:1.25,lit,detail))
}
// A straight-walled building with battlements all round.
function hall(m,x,y,z,w,d,H,r,detail,{lights=[],strips=true}={}){
 const a=w/2,b=d/2;for(const [q,n,l,k] of [[[[-a,b],[a,b]],v(0,0,1),'f',0],[[[a,-b],[-a,-b]],v(0,0,-1),'b',1],[[[a,b],[a,-b]],v(1,0,0),'r',2],[[[-a,-b],[-a,b]],v(-1,0,0),'l',3]]){const [p,o]=q,P=(e,h)=>v(x+e[0],y+h,z+e[1]);face(m,[P(p,0),P(o,0),P(o,H),P(p,H)],tone(r),S.castle,n,{shift:k*.37});teeth(m,v(x+p[0],0,z+p[1]),v(x+o[0],0,z+o[1]),y+H,r,detail,{out:.12})}
 face(m,[v(x-a,y+H+.02,z+b),v(x+a,y+H+.02,z+b),v(x+a,y+H+.02,z-b),v(x-a,y+H+.02,z-b)],dark,S.flag,v(0,1,0))
 // Dressed corners.
 if(strips&&detail)for(const s of [-1,1])for(const e of [-1,1])for(let h=.4,i=0;h<H-.4;h+=.62,i++)block(m,v(x+s*(a-.3+.02),y+h,z+e*(b-.3+.02)),i%2?.72:.62,.56,i%2?.62:.72,tint(pale,.86+.2*r()),S.ashlar,{skip:'tu',shift:i*.17})
 for(const [side,u,h,lit] of lights)m.local(at(v(x,y,z),side*PI/2),()=>light(m,u,h,(side%2?a:b)-.01,lit?.62:.26,lit?1.3:1.2,lit,detail))
}
export function stronghold(m,detail){
 const r=rng(5021)
 // The shell of the hall, with the opening of the gate.
 for(const s of [-1,1]){block(m,v(s*9.15,3.4,-2.85),13.7,15,.7,tone(r),S.castle);block(m,v(s*15.6,3.4,-14),.8,15,23,tone(r),S.castle)}
 block(m,v(0,8.05,-2.85),4.7,5.7,.7,tone(r),S.castle);block(m,v(0,3.4,-24),32,15,3,tone(r),S.castle);block(m,v(0,10.6,-14),32,.6,23,dark,S.flag);block(m,v(0,-2.6,-14),32,5,23,dark,S.castle)
 // ---- the gatehouse: two towers, a pointed arch between them, a chamber above
 for(const s of [-1,1])tower(m,s*4.4,-2.6,1.1,2.25,17.4,r,detail,{lights:[[s*.75,6.4,true],[s*-.1,14.2,true],[s*1.1,9.4,false],[s*.7,13.4,false]]})
 block(m,v(0,8.9,.2),5.2,6.6,2.6,tone(r),S.castle,{skip:'u'});teeth(m,v(-2.4,0,1.5),v(2.4,0,1.5),12.2,r,detail,{step:.95});block(m,v(0,8.9,-1.9),5,6.6,1.6,tone(r),S.castle)
 for(let i=0;i<13;i++){const f=(i+.5)/13,a=PI*f,p=v(2.45*cos(a),3+2.75*sin(a)**.86,1.56);m.local(at(p,0,0,a-PI/2),()=>block(m,v(),.68,.78,.5,tint(pale,.86+.22*r()),S.ashlar,{shift:i*.2}))}
 for(const s of [-1,1])for(let i=0;i<5;i++)block(m,v(s*2.42,.35+i*.62,1.52),i%2?.62:.78,.58,.5,tint(pale,.86+.2*r()),S.ashlar,{shift:i*.3})
 light(m,-.95,9.1,1.5,.62,1.35,true,detail);light(m,.95,9.1,1.5,.62,1.35,true,detail)
 if(detail)for(const y of [4.75,5.6,6.4])m.box(v(0,y,-2.42),4,.1,.16,0x353343,M.metal)
 if(detail)for(let x=-3;x<=3;x++){m.box(v(x*.62,5.5,-2.44),.105,2.2,.155,0x353343,M.metal);m.tri(v(x*.62-.06,4.4,-2.44),v(x*.62+.06,4.4,-2.44),v(x*.62,4.1,-2.44),0x353343,M.metal,Z)}
 lionBanner(m,-4.4,9.4,3.72,1.35,4.4,r);lionBanner(m,4.4,9.4,3.72,1.35,4.4,r)
 // ---- curtain walls to both sides, stepping up behind
 for(const s of [-1,1]){const x=s*11.6;block(m,v(x,3.6,.2),10.6,12.4,1.7,tone(r),S.castle,{skip:'u'});teeth(m,v(x-5.3,0,1),v(x+5.3,0,1),9.8,r,detail);if(detail)block(m,v(x,1.2,1.12),10.6,.24,.3,pale,S.ashlar);for(const u of [-3.4,-.6,2.4])light(m,x+u,5.6,1.05,u<-1?.5:.24,1.15,u<-1,detail)}
 // ---- great round towers in front
 tower(m,-14.4,-6,-.6,3.3,30.5,r,detail,{lights:[[.1,12,true],[-.6,17.5,false],[.45,19.6,true],[.05,24.6,false],[-.35,26.4,true],[1.1,14,false]]})
 tower(m,10.4,-6,1.2,3.05,25,r,detail,{lights:[[-.85,11,true],[.8,15,false],[-.75,18,true],[.05,22.6,true],[.95,20.4,false]]});lionBanner(m,10.4,15.4,4.55,1.7,6.2,r)
 // ---- the keep, square and highest
 hall(m,-2.6,10.4,-13.4,11.6,10.6,24.5,r,detail,{lights:[[0,-3.2,8,true],[0,0,8,true],[0,3.2,8,false],[0,-2.2,14.6,true],[0,2.2,14.6,true],[0,0,20.4,true],[0,-3.6,20,false],[1,-2.6,9,true],[1,2.2,13,false],[1,0,19.5,true],[3,-2,9,true],[3,2.4,15.4,true],[3,0,20.4,false]]})
 for(const [sx,sz] of [[-1,1],[1,1],[1,-1],[-1,-1]])tower(m,-2.6+sx*5.6,20,-13.4+sz*5.1,1.35,17.2,r,detail,{slope:.2,lights:detail?[[sx*.5,11.4,false]]:[]})
 flagAt(m,v(-2.6,35.2,-13.4),r)
 // ---- halls round it, each a step lower
 hall(m,-11.6,10.4,-11.4,8,9.6,13.6,r,detail,{lights:[[0,-1.7,6,true],[0,1.6,6,true],[3,0,7,true],[0,0,10.6,false]]})
 hall(m,9.4,10.4,-9.6,13,9,9.4,r,detail,{lights:[[0,-3.8,4.6,true],[0,-.8,4.6,true],[0,3.6,4.6,true],[1,0,5,true]]})
 hall(m,8.6,10.4,-18.6,11,8.4,15.4,r,detail,{lights:[[0,-2.6,11,true],[0,1.8,11.4,true],[1,-1,8,true],[1,1.8,12,false]]})
 // ---- the red cones: two slender towers on the right, one small one far back
 tower(m,16.4,-6,-9.4,2.35,31.5,r,detail,{cone:8,lights:[[.2,20,true],[.9,24,true],[1.3,17,false],[-.4,27,false]]})
 tower(m,20.6,-6,-3.4,1.95,24.4,r,detail,{cone:6.4,lights:[[.3,15,true],[.9,19,true],[1.5,12,false]]})
 tower(m,-7.6,10,-20.4,1.9,20.6,r,detail,{cone:6.2,lights:[[0,15,true],[-.8,12,false]]});flagAt(m,v(16.4,37.4,-9.4),r)
 // ---- the wings: lower walls and end towers
 for(const s of [-1,1]){const a=s<0?v(-17.4,0,-.8):v(21.6,0,-2.4),b=s<0?v(-24.6,0,-3.6):v(28.6,0,-6.4),l=hypot(b.x-a.x,b.z-a.z);m.local(at(v((a.x+b.x)/2,2.6,(a.z+b.z)/2),-atan2(b.z-a.z,b.x-a.x)),()=>{block(m,v(),l+.6,13,1.5,tone(r),S.castle,{skip:'u'})});teeth(m,s<0?b:a,s<0?a:b,9.1,r,detail,{out:.5})}
 tower(m,-25.6,-5,-4,2.7,18.6,r,detail,{lights:[[.1,12,true],[-.8,9.6,false],[-1.2,14,true]]});tower(m,29.4,-7,-6.8,2.5,19.4,r,detail,{lights:[[.2,13,true],[1,10,false]]})
}
