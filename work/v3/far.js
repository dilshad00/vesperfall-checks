import {may,made} from './spare'
import {v,at,add,sub,scale,mul,hash,rng,tint,blend,noise,lerp,smooth,clamp,floor,max,min,abs,sin,cos,hypot,TAU,UP,xf,dist} from './core'
import {Mesh,MAT as M} from './mesh'
import {baseH} from './terrain'
import {scatterTree} from './wilds'
import {wheatAt,snowAt} from './places'
import {wildness,woods} from './beyond'
import {card} from './canopy'
import {green,sward,lushTones,meadowTone} from './greens'
import {trodden,coast,underCanopy,trail,onEastRoad,activity,shore} from './layout'

// The distance. Land, trees and flowers beyond the detailed circle are built
// in large light blocks from the same positions, so nothing appears from
// nowhere as the player walks. Two blocks are prepared per frame at most.
const LAND=48,WOOD=32,FIELD=12
const reachLand=300,reachWood=262
// ---- trees: one card each, see canopy.js
const wood=(land,i,j)=>{
 const m=new Mesh(),x0=i*WOOD,z0=j*WOOD,a=Math.ceil(x0/4.54-.5),b=Math.ceil(z0/4.54-.5)
 for(let u=a;(u+.0)*4.54<x0+WOOD+2;u++)for(let w=b;w*4.54<z0+WOOD+2;w++){
  const o=scatterTree(u,w,land)
  if(!o||o.x<x0||o.x>=x0+WOOD||o.z<z0||o.z>=z0+WOOD||land.s.stumps[o.id])continue
  card(m,o)
 }
 return m.count?m.pack():null
}
// ---- land, sunk a little so detailed tiles always win
const stone=[.43,.42,.45]
const plain=N=>(land,i,j)=>{
 if(i*LAND>shore((j+.5)*LAND)+70)return null
 const m=new Mesh(),x0=i*LAND,z0=j*LAND,step=LAND/N,cache=new Map(),H=(a,b)=>{const k=a*64+b;let h=cache.get(k);if(h==null)cache.set(k,h=baseH(x0+a*step,z0+b*step,0));return h}
 // The shade under every tree lies on the land itself, so woods sit on it.
 const dark=new Float32Array((N+1)**2)
 for(let u=Math.ceil((x0-4)/4.54);u*4.54<x0+LAND+4;u++)for(let w=Math.ceil((z0-4)/4.54);w*4.54<z0+LAND+4;w++){
  const o=scatterTree(u,w,land);if(!o||land.s.stumps[o.id])continue
  const R=(o.kind?4.1:3)*o.size,A=(o.x-x0)/step,B=(o.z-z0)/step,q=R/step
  for(let b=max(0,Math.ceil(B-q-.6));b<=min(N,B+q+.6);b++)for(let a=max(0,Math.ceil(A-q-.6));a<=min(N,A+q+.6);a++)dark[b*(N+1)+a]+=max(0,1.1-hypot(a-A,b-B)/(q+.6))
 }
 for(let b=0;b<=N;b++)for(let a=0;a<=N;a++){
  const x=x0+a*step,z=z0+b*step,h=H(a,b),e=H(a+1,b),w=H(a-1,b),s=H(a,b+1),n0=H(a,b-1),low=min(h,e,w,s,n0)
  const n=v(w-e,2*step,n0-s).normalize(),wide=noise(x*.021+7,z*.021),fine=noise(x*.19,z*.19)
  const c=tint(blend(land.color(x,z),stone,.8*smooth(.3,.55,1-n.y)),(.86+.34*wide+.16*(fine-.5))*(1-.42*min(1,dark[b*(N+1)+a])*n.y))
  const id=m.vertex(v(x,low-.35,z),n,c,M.ground)
  if(a&&b)m.i.push(id-N-2,id-1,id-N-1,id-1,id,id-N-1)
 }
 return m.pack()
}
const ground=plain(14),rough=plain(7)
// Out to the edge of sight only the shape and the colour of the land are left.
const VAST=160
const vast=(land,i,j)=>{
 if(i*VAST>shore((j+.5)*VAST)+90)return null
 const m=new Mesh(),N=9,step=VAST/N,known=new Map(),H=(a,b)=>{const k=a*64+b;let h=known.get(k);if(h==null)known.set(k,h=baseH(i*VAST+a*step,j*VAST+b*step,0));return h}
 for(let b=0;b<=N;b++)for(let a=0;a<=N;a++){const x=i*VAST+a*step,z=j*VAST+b*step,h=H(a,b),n=v(H(a-1,b)-H(a+1,b),2*step,H(a,b-1)-H(a,b+1)).normalize(),wood=wildness(x,z)>.3?woods(x,z):.5,snow=snowAt(x,z)
  const c=tint(blend(blend(land.color(floor(x),floor(z)),[.12,.2,.13],.62*min(1,wood*1.3)*(1-snow)),stone,.8*smooth(.3,.55,1-n.y)*(1-snow)),.8+.3*noise(x*.021+7,z*.021));const id=m.vertex(v(x,h-3.2+2.6*wood*(1-snow),z),n,c,M.ground);if(a&&b)m.i.push(id-N-2,id-1,id-N-1,id-1,id,id-N-1)}
 return m.pack()
}
// ---- grass and flowers past the detailed meadow
const blooms=[0xf4f8ff,0xffe9b8,0xf2a9b8,0xb7a4ea,0xffd36a]
const prairie=(land,i,j)=>field(land,i,j,true)
const field=(land,i,j,remote)=>{
 const m=new Mesh(),r=rng((hash(i+611,j-227)*4e8)|0),x0=i*FIELD,z0=j*FIELD,sea=coast(x0+6),dim=underCanopy(x0+6,z0+6)
 if(green.grass){
  const pair=dim>.24?[0x2a633e,0x83ab40]:sea>.4?lushTones.coast:lushTones.open,open=(x,z)=>!(land.bare(x,z)||land.near(x,z,.2)||land.wet(x,z)||land.deck(x,z)!=null||trodden(x,z)||abs(x-trail(z))<1.6||onEastRoad(x,z)<1.8||activity(x,z)&&abs(x)<13)&&land.ground(x,z)>=-.45,at={x0,z0,S:FIELD,net:1,ground:(x,z)=>land.ground(x,z)}
  sward(m,{...at,count:remote?196:484,seed:(hash(i+37,j-71)*4e8)|0,free:(x,z)=>open(x,z)&&!wheatAt(x,z),tone:(x,z,u)=>meadowTone(pair,x,z,u),high:(x,z,u)=>.24+.2*noise(x*.55,z*.534)+.17*u,wide:remote?2:1.3})
  if([[0,0],[1,0],[0,1],[1,1],[.5,.5]].some(([a,b])=>wheatAt(x0+a*FIELD,z0+b*FIELD)))sward(m,{...at,count:remote?400:900,seed:(hash(i-37,j+71)*4e8)|0,free:(x,z)=>open(x,z)&&wheatAt(x,z),tone:(x,z,u)=>blend(...lushTones.wheat,u),high:(x,z,u)=>.72+.26*u,wide:remote?1.5:.95,kind:()=>3})
  if(remote)return m.count?m.pack():null
 }
 for(let k=0;k<120;k++){
  const x=x0+r()*FIELD,z=z0+r()*FIELD,q=r(),a=r()*TAU,s=r()
  if(land.bare(x,z)||land.near(x,z,.2)||land.wet(x,z)||land.deck(x,z)!=null||trodden(x,z)||abs(x-trail(z))<1.6||onEastRoad(x,z)<1.8||activity(x,z)&&abs(x)<13)continue
  const y=land.ground(x,z);if(y<-.45)continue
  const n=noise(x*.55,z*.534),h=.2+.34*n+.16*s,c=blend(dim>.24?0x2a633e:sea>.4?0x5d8147:0x4b6a2e,dim>.24?0x83ab40:sea>.4?0xb9bb62:0xa4a83c,n*.8+.3*q),corn=wheatAt(x,z);if(corn){c[0]=.86;c[1]=.65;c[2]=.27}
  for(let b=0;b<3;b++){
   const t=a+b*2.1,w=.055+.03*s,px=x+.16*sin(t),pz=z+.16*cos(t),l=v(cos(t)*w,0,-sin(t)*w),up=v(.3*sin(t),.85,.3*cos(t)),o=m.vertex(v(px-l.x,y-.03,pz-l.z),up,tint(c,.6),M.blade,.6,0)
   m.vertex(v(px+l.x,y-.03,pz+l.z),up,tint(c,.66),M.blade,.6,0);m.vertex(v(px+.12*sin(t+1),y+h,pz+.12*cos(t+1)),up,tint(c,1.22),M.blade,1,h);m.i.push(o,o+1,o+2)
  }
  if(q<(sea>.3?.36:.24)){
   const f=blooms[floor(s*5)],p=v(x,y+h*.92,z),g=.075+.05*s
   for(let b=0;b<2;b++){const t=a+b*PIh,o=m.vertex(add(p,v(sin(t)*g,.012,cos(t)*g)),UP,f,M.petal,1,h);m.vertex(add(p,v(sin(t+2.1)*g,.03,cos(t+2.1)*g)),UP,tint(f,1.08),M.petal,1,h);m.vertex(add(p,v(sin(t+4.2)*g,.012,cos(t+4.2)*g)),UP,tint(f,.9),M.petal,1,h);m.i.push(o,o+1,o+2)}
  }
 }
 return m.count?m.pack():null
}
const PIh=Math.PI/2
// How often the soil of one field of grass has been turned.
const soilOf=(land,i,j)=>{const d=land.dirt;if(!d.chunks.size)return 0;let n=0;for(let a=0;a<FIELD/4;a++)for(let b=0;b<FIELD/4;b++)n+=d.at(i*FIELD/4+a,j*FIELD/4+b)?.rev||0;return n}
export class Distance{
 constructor(land){this.land=land;this.maps=[new Map(),new Map(),new Map(),new Map(),new Map(),new Map()];this.stumps=0}
 ring(r,which,size,make,from,to,budget,height,fog,radius){
  const eye=r.cam.position,map=this.maps[which],R=Math.ceil((to+size)/size),ci=floor(eye.x/size),cj=floor(eye.z/size),want=[]
  for(let i=ci-R;i<=ci+R;i++)for(let j=cj-R;j<=cj+R;j++){
   const x=(i+.5)*size,z=(j+.5)*size,d=hypot(x-eye.x,z-eye.z)
   if(d<=from-size*.72||d>to)continue
   const key=i+','+j,t=map.get(key),mid=t?.mid
   if(t===undefined){want.push([d,i,j,key,x,z]);continue}
   t.used=r.frame
   if(which===2&&(r.frame+i*7+j)%40===0){const q=soilOf(this.land,i,j);if(q!==t.soil){t.soil=q;t.mesh=make(this.land,i,j)}}
   if(t.mesh&&r.visible(mid,radius))r.draw(t.mesh,undefined,mid,radius,fog,false)
  }
  if(want.length){
   want.sort((a,b)=>a[0]-b[0])
   // Everything at once while loading, then a little at a time.
   const count=this.filled?budget:want.length
   for(const [d,i,j,key,x,z] of want.slice(0,count)){
    if(this.filled&&!may('far'+which))break
    const t={mesh:made('far'+which,()=>make(this.land,i,j)),mid:v(x,this.land.ground(floor(x),floor(z))+height,z),used:r.frame,soil:which===2?soilOf(this.land,i,j):0};map.set(key,t)
    if(t.mesh&&r.visible(t.mid,radius))r.draw(t.mesh,undefined,t.mid,radius,fog,false)
   }
  }
  if(r.frame%97===which)for(const [k,t] of map)if(r.frame-t.used>400)map.delete(k)
 }
 draw(r,nearWood,nearField){
  if(this.rev!==green.rev){this.rev=green.rev;this.maps[1].clear();this.maps[2].clear();this.maps[5].clear();this.filled=false}
  const cut=Object.keys(this.land.s.stumps).length
  if(cut!==this.stumps){this.stumps=cut;this.maps[1].clear()}
  this.ring(r,0,LAND,ground,84,150,2,4,.96,38);this.ring(r,3,LAND,rough,150+LAND*.72,reachLand,2,4,.96,38)
  this.ring(r,4,VAST,vast,reachLand-20,r.quality==='low'?640:920,1,4,.96,128)
  this.ring(r,1,WOOD,wood,nearWood,r.quality==='low'?190:reachWood,3,6,1.18,27)
  this.ring(r,2,FIELD,field,nearField,r.quality==='low'?26:46,3,.4,1.01,9)
  // The dense meadow runs on to 72 m in fewer, broader tufts.
  if(green.grass&&r.quality!=='low')this.ring(r,5,FIELD,prairie,46+FIELD*.72,72,3,.4,1.01,9)
  this.filled=true
 }
}
