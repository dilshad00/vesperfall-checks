import {v,X,Z,UP,at,add,scale,sub,TAU,PI,min,max,clamp,abs,sin,cos,hash,noise,rng,tint,blend,lerp,smooth,hypot,floor,round} from './core'
import {Mesh,MAT as M} from './mesh'
import {lit} from './deep'
import {wildness,wild as wildLand,roadAt,region} from './beyond'
import {PITS,craggy,viaductAt,shapeLand,soil,waterAt,waterFull,snowAt,wayAt,iceAt} from './places'
import {SEA,shore,coast,headland,eastRoad,roadHeight,portGround,onEastRoad,bare,dockAt,bridges,trail,river,clear,activity,settlements,villageBed,underCanopy,gladePath} from './layout'

import {dirtOf} from './dirt'
import {raftTop} from './deluge'
import {padded} from './graveyard'
import {scaffoldAt} from './gallows'
// How deep a point lies under its water when that is full. On the banks it is a little below nought.
const bedAt=(x,z,y)=>{let q=waterFull(x,z);if(!q)for(let i=0;i<8&&!q;i++)q=waterFull(x+2.1*Math.sin(i*.785),z+2.1*Math.cos(i*.785));return q&&!q.sea?clamp((q.y-y)/max(.05,q.share??1),-1,9):-1}

const SIZE=16
const water=-.76
// Slightly raised, individually chipped stones. A damaged square of terrain
// loses its paving when it is rebuilt by dig(), including at tile seams.
function paving(m,land,sx,sz){
 if(land.zone===0&&sx+SIZE>124&&sx<168&&sz<14&&sz+SIZE>-6){harbourStones(m,land,sx,sz);return}
 const deep=land.zone===1
 if(sx>10||sx+SIZE< -11||sz>14||sz+SIZE<(deep?-29:-18))return
 const step=deep?.83:.401,row=deep?.64:.319
 const roads=land.zone===2?[[6.9,-4],[-6,-9],[-7,2]]:[[5.91,2],[-5.06,-5.2],[4.39,-11.92],[-5.12,3.8],[6.457,-5.29],[-6.6,-13.97]]
 for(let j=floor(sz/row)-1;j<=(sz+SIZE)/row+1;j++){
  let z=j*row
  if(z<(deep?-28.6:-18.47)||z>(deep?5:13.169)||z<sz||z>=sz+SIZE)continue
  for(let i=-20;i<=20;i++){
   const x=(i+.486*(j&1))*step
   if(x<sx||x>=sx+SIZE)continue
   const rnd=rng(Math.round(hash(i+729,j+123)*8127401))
   let clearance=1.27+.156*sin(z*.97)-abs(x)
   if(deep)clearance=3.35+.5*sin(z*.71)-abs(x)
   else for(let [wall,center] of roads){
    if(x*wall>0&&abs(x)<abs(wall))clearance=max(clearance,.73-abs(z-center))
   }
   if(clearance<-.058||rnd()>.48+min(.311,clearance*.529)||land.deck(x,z)!=null||land.ground(x,z)<-.078||land.openCell(x,z)&&land.cutNear(x,z,.2))continue
   const a=step*(.359+.132*rnd()),b=row*(.359+.122*rnd()),l=x+(.5-rnd())*.052,u=z+(.5-rnd())*.046
   const tone=deep?lit(tint(blend(0x3b3c4a,0x74707c,rnd()),1),l,0,u):blend(0x595154,0xb49e7a,rnd()),dy=.008+rnd()*.014
   const mid=m.vertex(v(l,land.ground(l,u)+dy,u),UP,tint(tone,1.141),M.rock,.99)
   const outline=[[-.695,1],[.628,.973],[1,.541],[1,-.607],[.701,-.984],[-.618,-1],[-1,-.624],[-.985,.676]]
   for(let k=0;k<outline.length;k++){
    const [dx,dz]=outline[k]
    let px=l+a*(dx+.174*(rnd()-.5)),pz=u+b*(dz+.174*(rnd()-.5))
    m.vertex(v(px,land.ground(px,pz)+.0023,pz),v(.111*dx,1,.123*dz).normalize(),tone,M.rock,.739)
    m.i.push(mid,mid+1+k,mid+1+(k+1)%8)
   }
  }
 }
}
// Worn setts down the street and along the head of the piers.
function harbourStones(m,land,sx,sz){
 const step=.52,row=.41
 for(let j=floor(sz/row);j*row<sz+SIZE;j++)for(let i=floor(sx/step);i*step<sx+SIZE;i++){
  const z=j*row,x=(i+.5*(j&1))*step
  if(z<sz||x<sx)continue
  const street=x>125&&x<163&&abs(z-4)<2.5+.3*sin(x),square=x>149&&x<163&&z>-3.5&&z<9
  if(!street&&!square||hash(i+91,j-37)<.13||land.deck(x,z)!=null||land.ground(x,z)<.35||land.openCell(x,z)&&land.cutNear(x,z,.26))continue
  const r=rng(Math.round(hash(i+729,j+123)*8127401)),a=step*(.4+.08*r()),b=row*(.4+.08*r())
  const tone=blend(0x5a6068,0xa9a292,r()),mid=m.vertex(v(x,land.ground(x,z)+.02,z),UP,tint(tone,1.1),M.rock,.99)
  for(let k=0;k<8;k++){
   const q=TAU*(k+.5)/8,px=x+a*clamp(1.35*sin(q),-1,1),pz=z+b*clamp(1.35*Math.cos(q),-1,1)
   m.vertex(v(px,land.ground(px,pz)+.003,pz),v(.12*sin(q),1,.12*Math.cos(q)).normalize(),tone,M.rock,.76)
   m.i.push(mid,mid+1+k,mid+1+(k+1)%8)
  }
 }
}
export const baseH=(x,z,zone)=>{
 const ax=abs(x),d=abs(x-trail(z))
 if(zone==1)return .18*sin(x*.65)*sin(z*.54)+smooth(6,16,ax)*(noise(x*.103,z*.124)*4)
 if(zone==2)return smooth(10,19,max(ax,abs(z+4)-7))*(.55*sin(x*.4)*cos(z*.41)-smooth(16,26,max(ax,abs(z+4)-7))*28)
 let wild=smooth(11.7,23,ax)+smooth(16,23,z)+smooth(-17,-28,z)
 let lateral=smooth(2.1,11.8,d)
 let pass=smooth(16,48,z)
 let road=pass*(4.4+.62*sin(z*.356)+sin(z*.125)*.68)+smooth(-29,-70,z)*32.87
 let riverDepth=(1-smooth(1.65,4.32,abs(z-river(x))))*2.24
 let hill=clamp(wild)*(1-smooth(-62,-72,z)*(1-smooth(15,32,ax)))
 let knoll=smooth(11.8,27,d)*(noise(x*.059,z*.059)*9-1)+smooth(18,48,d)*11*noise(.027*x,.021*z)
 let banks=lateral*(noise(x*.154,z*.129)*3.93+.31+pass*2.36)+knoll+(.1+.25*lateral)*sin(z*.623+x*.5)
 let y=road+banks*hill
 if(z>48){
   let approach=smooth(48,68,z)
   const ridge=1.73*Math.sin((z-64)*.248)+.67*cos(z*.337)
   let trailFloor=6.03+smooth(62,97,z)*5.71+.42*ridge+.23*sin(x*.34+z*.43)
   let side=smooth(1.32,7.31,d)*(.86+noise(x*.22,z*.12)*1.21)
   let uplift=smooth(7.44,22,d)*(2.03+noise(x*.12,z*.097)*5.41)+smooth(11,31,d)*5.72
   let alpine=trailFloor+side+uplift+smooth(1,9,d)*noise(x*.18,z*.26)*1.5
   y=lerp(y,alpine,approach*(1-smooth(32,72,d))*(1-smooth(106,133,z)))
 }
 if(x< -18.7){
   const glow=underCanopy(x,z),cross=abs(z-gladePath(x))
   const bank=1.08+.28*sin(x*.208)+.137*cos(z*.72+x*.1)+.4*(1-smooth(.25,4.5,cross))
   const ground=bank+smooth(2.5,14,cross)*(.73*sin(x*.21+z*.415)+1.3*(noise(.114*x,.148*z)-.5))
   y=lerp(y,ground,glow)
 }
 const far=zone?0:wildness(x,z);if(far>0)y=far<1?lerp(y,wildLand(x,z),far):wildLand(x,z)
 if(x>11){
   // East of Bellwick the road follows the river down to the shore.
   const shoreward=coast(x),off=abs(z-eastRoad(x))
   if(shoreward>0){
    const head=headland(z),c=shore(z)-x
    const dunes=1.05+.9*noise(x*.07,z*.08)+smooth(22,60,c)*2.6*noise(x*.035,z*.04)
    const cliff=head*(11.4+1.7*noise(x*.09,z*.09))*smooth(6,34,c+26*head)
    let land=lerp(dunes,1.15,portGround(x,z))+cliff
    // Sand shelves gently, while the headland falls away in a rock face.
    const run=lerp(15,5.5,head)
    land=c>run?land:c>0?SEA+(land-SEA)*smooth(0,1,c/run):SEA-min(8.5,-c*lerp(.115,.55,head))
    y=lerp(y,land,shoreward)
   }
   const edge=(1-smooth(1.7,8.5,off))*smooth(11,17,x)*(1-smooth(150,162,x))
   if(edge>0)y=lerp(y,roadHeight(x)+.06*sin(x*.9+z),edge)
   // Graded banks at both ends of the harbour bridge.
   const span=abs(z+24.25)
   if(abs(x-150)<6&&span<15)y=lerp(y,.13+max(0,span-5.2)*.17,(1-smooth(1.9,5.6,abs(x-150)))*(1-smooth(7,14.5,span)))
 }
 y=shapeLand(x,z,y)
 if(abs(x-84)<6&&abs(z+24.25)<15){const span=abs(z+24.25);y=lerp(y,.13+max(0,span-5.2)*.12,(1-smooth(1.9,5.6,abs(x-84)))*(1-smooth(7,14.5,span)))}
 if(riverDepth>0&&x<shore(z)+4)y=lerp(y,-riverDepth,clamp(riverDepth*1.52))
 return y
}
export class Terrain{
 constructor(s){this.s=s;this.zone=s.zone;this.tiles=new Map();this.H=new Map();this.clock=1;this.dirt=dirtOf(this);this.initWater()}
 // The land as nature made it, at whole metres.
 corner(x,z){
  const id=(x*65536+z)
  let y=this.H.get(id)
  if(y==null){y=baseH(x,z,this.zone);if(!this.zone&&(this.s.fields||this.s.lots))y=padded(this.s,x,z,y);this.H.set(id,y)}
  return y
 }
 sample(x,z){const y=this.corner(x,z);return this.dirt.chunks.size?y+this.dirt.d(x*8,z*8):y}
 base(x,z){
  const i=floor(x),j=floor(z),u=x-i,w=z-j,b=this.corner(i+1,j),c=this.corner(i,j+1)
  if(u+w<1){const a=this.corner(i,j);return a+(b-a)*u+(c-a)*w}
  const d=this.corner(i+1,j+1);return d+(c-d)*(1-u)+(b-d)*(1-w)
 }
 excavation(x,z){
  return max(0,-this.dirt.delta(x,z))
 }
 openCell(x,z){return this.dirt.openCell(x,z)}
 bare(x,z){return this.dirt.bare(x,z)}
 cutNear(x,z,r){for(const [a,b] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]])if(this.dirt.dug(x+a,z+b))return true;return false}
 near(x,z,r){for(const [a,b] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]])if(this.dirt.bare(x+a,z+b))return true;return false}
 ground(x,z){
  return this.dirt.chunks.size?this.base(x,z)+this.dirt.delta(x,z):this.base(x,z)
 }
 deck(x,z){
  if(!this.zone&&this.s.ice?.length){const i=iceAt(this.s,x,z);if(i!=null)return i}
  if(x<-36&&x>-42.1&&z>31.6&&z<36.4&&!this.zone){const j=scaffoldAt(this,x,z);if(j!=null)return j}
  if(this.raft&&!this.zone){const y=raftTop(this,x,z);if(y!=null)return y}
  if(!this.zone&&this.s.lodge>=1&&abs(x+6.84)<=1.638&&abs(z-3.8)<=2.163)return .198
  if(!this.zone){const dock=dockAt(x,z)??viaductAt(x,z);if(dock!=null)return dock}
  // Only cells that hold part of a house are searched.
  if(this.rooms){
   if(this.roomList!==this.rooms){this.roomList=this.rooms;this.roomCells=new Map();for(const o of this.rooms)for(let i=floor((o.mid.x-o.hx)/8);i<=floor((o.mid.x+o.hx)/8);i++)for(let j=floor((o.mid.z-o.hz)/8);j<=floor((o.mid.z+o.hz)/8);j++){const k=i*4096+j,l=this.roomCells.get(k);if(l)l.push(o);else this.roomCells.set(k,[o])}}
   const l=this.roomCells.get(floor(x/8)*4096+floor(z/8))
   if(l)for(const room of l)if(abs(x-room.mid.x)<room.hx&&abs(z-room.mid.z)<room.hz)return room.floor
  }
  return null
 }
 floor(x,z){
  const deck=this.deck(x,z)
  if(deck!=null)return deck
  if(this.zone==0&&abs(z+24.25)<5.22&&bridges.some(b=>abs(x-b)<2.06))return .147+.194*sin(clamp((z+29.47)/10.44)*PI)
  return this.ground(x,z)
 }
 standing(x,z){return v(x,this.floor(x,z),z)}
 slope(x,z){return v(this.ground(x-.25,z)-this.ground(x+.25,z),.5,this.ground(x,z-.25)-this.ground(x,z+.25)).normalize()}
 // A quick hole, for whatever has no spade of its own.
 dig(x,z,R=.62,deep=.38){return this.dirt.scoop(x,z,R,deep)>.002}
 restore(x,z){return this.dirt.mend(x,z)}
// Water over this point, when the ground lies below its surface.
 wet(x,z,depth=0){if(this.zone)return null;const q=waterAt(x,z);return q&&this.floor(x,z)<q.y-depth?q:null}
 initWater(){
   let m=this.stream=new Mesh()
   return
   for(let x=-104;x<shore(river(x))+2;x+=2){
    let a=river(x),b=river(x+2)
    let c=tint(0x52879a,.91+.14*hash(x,4))
    m.face(v(x,water,a+4.3),v(x+2,water,b+4.3),v(x+2,water,b-4.3),v(x,water,a-4.3),c,M.water,UP)
   }
   this.stream.pack()
 }
 color(x,z){
  let k=hash(x,z),h=this.sample(x,z),veg=noise(x*.31,z*.31)
  if(this.zone==1)return lit(tint(blend(0x40394a,0x5d5164,veg),.58+k*.46),x,h,z)
  let d=abs(x-trail(z)),village=activity(x,z)
  let t=1-smooth(.96,2.39,d+.57*k-.24)
  if(village)t=max(t,.67*(1-smooth(0,1,veg)))
  if(village&&(abs(z-6.65)<.8||abs(z+3.8)<1.4))t=max(.88,t)
  let alpine=smooth(45,76,z)*(1-smooth(110,145,z))
  if(alpine>.01)t=lerp(t,1-smooth(.71,1.77,d+.46*k-.19),alpine)
  let grass=blend(0x415331,0xafa545,veg)
  if(d>3)grass=blend(grass,0x384735,smooth(3,11,d)*.77)
  let road=blend(0xb18a66,0xf5ce8f,k)
  if(this.zone==2)grass=blend(grass,0x8ab8a5,.66)
  if(alpine>.01){
    grass=blend(grass,blend(0x494329,0x969345,veg),alpine*.78)
    road=blend(road,blend(0xa66f43,0xe4bc82,k),alpine*.74)
  }
  if(!this.zone&&x<-100)t=max(t,1-smooth(.96,2.39,roadAt(x,z)+.57*k-.24))
  {const e=this.zone?0:wildness(x,z);if(e>0){const g=region(x,z),c=g==='plains'?blend(0x5a7030,0xb3ab4c,veg):g==='autumn'?blend(0x5b5a2c,0xa8893e,veg):g==='birches'?blend(0x4c6a34,0x93a24c,veg):g==='mountains'?blend(blend(0x4a5c3c,0x6d7448,veg),blend(0x575258,0x746c6c,veg),smooth(10,19,h+8*(noise(x*.06,z*.06)-.5))):blend(0x3d5a34,0x7f8c42,veg);grass=blend(grass,c,e*.85)}}
  let base=blend(grass,road,t)
  if(abs(x)<13.5&&abs(z)<19)base=blend(base,blend(0x2a522f,0x839449,veg),villageBed(x,z,this.zone)*.939)
  if(!this.zone&&abs(z-river(x))<3.5)base=blend(0x34474b,0x839991,k)
  if(!this.zone&&x< -18.7){
    const glow=underCanopy(x,z)
    let fern=blend(0x224a38,0x48652c,veg)
    fern=blend(fern,0x6f572d,clamp(.33+.31*k)*(1-smooth(.08,.88,abs(z-gladePath(x)))))
    base=blend(base,fern,glow)
  }
  if(!this.zone&&x>11){
    const road=1-smooth(.9,2.3,onEastRoad(x,z)+.6*k-.3)
    if(road>0)base=blend(base,blend(0xa98560,0xe3bd86,k),road*.92)
    const c=shore(z)-x,near=coast(x)
    if(near>0){
     const sand=(1-smooth(11,19,c+4*veg))*(1-headland(z)),head=headland(z)
     base=blend(base,blend(0x4d6a3a,0x9aa65a,veg),near*.5*(1-sand))
     base=blend(base,blend(0xa98c62,0xcdb084,k),sand*near)
     if(head>.2&&c<9)base=blend(base,blend(0x4a4650,0x857d7c,k),head*(1-smooth(4,9,c)))
     base=blend(base,blend(0x9b7f5f,0xc4a57b,k),portGround(x,z)*.8*(1-sand*.6))
     if(c<4.5)base=blend(base,0x7d6a52,.62*(1-smooth(1.5,4.5,c)))
     if(c<0)base=blend(base,0x3f6a66,.75*smooth(0,-22,c))
    }
  }
  if(!this.zone){
   const q=soil(x,z,h)
   if(q){if(q[0])base=blend(base,blend(0x8f6f4c,0xd9b586,k),q[0]*.9);if(q[1])base=blend(base,blend(0x4c3524,0x7a5638,(k+(abs(z*1.3)%1>.5?.35:0))*.8),q[1]);if(q[2])base=blend(base,blend(0x4d4a3c,0x9a9078,k),q[2]*.9)}
   const w=waterAt(x,z);if(w&&h<w.y-.1)base=blend(base,blend(0x3a4238,0x6f7a68,k),smooth(.05,.7,w.y-h)*.85)
  }
  if(!this.zone){const n=snowAt(x,z);if(n>.01){const w=wayAt(x,z).d,steep=abs(this.sample(x+1,z)-this.sample(x-1,z))+abs(this.sample(x,z+1)-this.sample(x,z-1)),lie=n*(1-.75*smooth(1.6,3.6,steep))*(1-.5*(1-smooth(.6,1.6,w+.5*k)));base=blend(base,blend(0xccdbee,0xf6faff,k),lie*(.9+.1*veg))}}
  return tint(base,(.81+.34*k)*(.88+.21*noise(x*.123,z*.163)))
 }
 make(i,j,lod){
  let sx=i*SIZE,sz=j*SIZE,step=lod?2:1,N=SIZE/step,h=new Mesh(),near=lod===0
  let lookup=(x,z)=>this.sample(x,z)
  for(let r=0;r<=N;r++)for(let l=0;l<=N;l++){
    let x=sx+l*step,z=sz+r*step,y=lookup(x,z)
    let n=v(lookup(x-1,z)-lookup(x+1,z),2,lookup(x,z-1)-lookup(x,z+1)).normalize()
    let shade=clamp(1+(y-(lookup(x-1,z)+lookup(x+1,z)+lookup(x,z-1)+lookup(x,z+1))*.25)*.39,.65,1)
    const cliff=this.zone?0:.75*smooth(.3,.55,1-n.y)
    // Under the rock of the castle hill the soil keeps back, so it never shows through.
    const g=hypot(n.x,n.z)/n.y,back=!this.zone&&g>.9&&craggy(x,z)?.85*smooth(.9,1.8,g)/hypot(n.x,n.z):0
    let t=h.vertex(v(x-n.x*back,y,z-n.z*back),n,cliff?blend(this.color(x,z),blend(0x5d5a66,0x8b8580,hash(x,z)),cliff):this.color(x,z),M.ground,shade,this.zone?0:bedAt(x,z,y))
    if(near&&l*r>0&&this.dirt.openCell(x-.5,z-.5))continue
    if(near&&!this.zone&&l*r>0&&PITS.some(([a,b,c,d])=>x-1>=a&&x<=b&&z-1>=c&&z<=d))continue
    if(l*r>0&&(this.zone!==2||y> -22||h.v[(t-N-2)*12+1]> -22))h.i.push(t-N-2,t-1,t-N-1,t-1,t,t-N-1)
  }
  for(let side=0;side<4;side++){
    let prev=-1
    for(let r=0;r<=N;r++){
      let j=side<2?r+(side?N*(N+1):0):r*(N+1)+(side==2?0:N)
      let k=j*12
      let n=h.vertex(v(h.v[k],h.v[k+1]-2.5,h.v[k+2]),UP,[h.v[k+6],h.v[k+7],h.v[k+8]],M.ground)
      const X=h.v[k],Z=h.v[k+2],pit=near&&!this.zone&&PITS.some(([a,b,c,d])=>X>=a&&X<=b&&Z>=c&&Z<=d)
      // Where the soil is open there is no skirt to hang into the hole.
      const gap=near&&prev>=0&&this.dirt.chunks.size&&(side<2?[[-.5,-.5],[-.5,.5]]:[[-.5,-.5],[.5,-.5]]).some(([p,q])=>this.dirt.openCell(X+p,Z+q))
      if(prev>=0&&!pit&&!gap&&(this.zone!==2||h.v[k+1]> -22))h.i.push(n-1,prev,n,n,j,prev)
      prev=j
    }
  }
  if(near)paving(h,this,sx,sz)
  let x=sx+SIZE/2,z=sz+SIZE/2
  let tile={x,z,key:i+','+j,mid:v(x,this.sample(x,z),z),mesh:h.pack(),lod}
  return tile
 }
 draw(r,decoration){
  let eye=r.cam.position,di=floor(eye.x/SIZE),dj=floor(eye.z/SIZE),R=this.zone==2?3:this.zone?2:6
  this.clock++
  // Where the soil was opened the metre grid makes room for the fine one.
  for(const c of this.dirt.fresh(eye,this.clock))for(const p of [-1,0,1])for(const q of [-1,0,1])this.tiles.delete(floor((c.i+p)/4)+','+floor((c.j+q)/4))
  this.dirt.draw(r)
  for(let i=di-R;i<=di+R;i++)for(let j=dj-R;j<=dj+R;j++){
    let x=i*SIZE+8,z=j*SIZE+8
    if(this.zone==2&&(abs(x)>32||abs(z)>38))continue
    let d=hypot(eye.x-x,eye.z-z)
    if(d>R*SIZE+6)continue
    let k=i+','+j,t=this.tiles.get(k)
    let mid=t?.mid||v(x,this.ground(x,z),z)
    // Cliffs reach far above and below the middle of their tile.
    const tall=abs(x)<50&&z<-36&&z>-130?27:17
    if(d>24&&!r.visible(mid,tall))continue
    let lod=d<37?0:1
    if(!t||t.lod>lod){t=this.make(i,j,lod);this.tiles.set(k,t)}
    t.last=this.clock
    r.draw(t.mesh,undefined,mid,tall-1,this.zone==1?1.5:.95,false)
    if(!t.lod&&this.dirt.chunks.size)for(let a=i*4;a<i*4+4;a++)for(let b=j*4;b<j*4+4;b++){const c=this.dirt.at(a,b);if(c?.mesh){const p=v(a*4+2,this.ground(a*4+2,b*4+2),b*4+2);r.draw(c.mesh,undefined,p,4.2,this.zone==1?1.5:.95,hypot(p.x-eye.x,p.z-eye.z)<16)}}
    decoration?.(t,eye,d)
  }
  if(this.clock%64===0){for(let [k,t] of this.tiles)if(t.last<this.clock-140)this.tiles.delete(k);if(this.H.size>130000)this.H.clear()}
 }
}
