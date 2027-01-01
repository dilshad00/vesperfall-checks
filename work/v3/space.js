import {v,add,sub,mix,scale,clamp,min,max,abs,dist,hypot,round,floor,lerp} from './core'
const CELLS=4
const key=(x,z)=>x*65536+z
const neighbourDirs=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]
// Local grid for buildings, stumps and living trees. The same widths are used
// by the character sweeps, visibility checks and falling timber.
export class Space{
 constructor(world){this.w=world;this.index=new Map();this.version='';this.rebuild()}
 rebuild(){
  let {town,wilds}=this.w
  let version=town.revision+':'+wilds.revision
  if(version===this.version)return
  this.version=version;this.index.clear()
  for(let box of town.boxes)this.insert(box)
  for(let o of wilds.trees.values())this.insert(o)
  for(let rock of wilds.rocks)this.insert(rock)
  for(const o of wilds.boulders||[])this.insert(o)
 }
 insert(a){
   let r=a.rad||0,l=floor((a.minX??a.x-r)/CELLS),h=floor((a.maxX??a.x+r)/CELLS),u=floor((a.minZ??a.z-r)/CELLS),d=floor((a.maxZ??a.z+r)/CELLS)
   for(let x=l;x<=h;x++)for(let z=u;z<=d;z++){
    let k=key(x,z),cell=this.index.get(k)
    if(!cell)this.index.set(k,cell=[])
    cell.push(a)
   }
 }
 around(x,z,r=.5){
   let l=floor((x-r)/CELLS),h=floor((x+r)/CELLS),u=floor((z-r)/CELLS),d=floor((z+r)/CELLS)
   if(l==h&&u==d)return this.index.get(key(l,u))||[]
   let list=[],seen=(h-l+1)*(d-u+1)>6?new Set():null
   for(let i=l;i<=h;i++)for(let j=u;j<=d;j++){
    let c=this.index.get(key(i,j))
    if(c)for(let o of c)if(seen?!seen.has(o):!list.includes(o)){list.push(o);seen?.add(o)}
   }
   return list
 }
 contact(x,z,y,height,r,b){
   if(b.step&&this.feet)return null
   if(b.rad){
    let top=b.y+(b.felled?.65*b.size:b.h)
    if(y>=top||y+height<=b.y-.15)return null
    let dx=x-b.x,dz=z-b.z,u=r+b.rad,d2=dx*dx+dz*dz
    if(d2>=u*u)return null
    let l=Math.sqrt(d2)||.0001
    return {x:dx/l,z:dz/l,d:u-l}
   }
   if(y>=b.y1||y+height<=b.y0||x<b.minX-r||x>b.maxX+r||z<b.minZ-r||z>b.maxZ+r)return null
   let dx=x-clamp(x,b.minX,b.maxX),dz=z-clamp(z,b.minZ,b.maxZ)
   let l=Math.sqrt(dx*dx+dz*dz)
   if(l>=r)return null
   if(l>.00001)return {x:dx/l,z:dz/l,d:r-l}
   let d=min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z)
   if(d==x-b.minX)return{x:-1,z:0,d:d+r}
   if(d==b.maxX-x)return{x:1,z:0,d:d+r}
   return{x:0,z:d==z-b.minZ?-1:1,d:d+r}
 }
 // Logs sample a chain of spheres. Resolve the closest surface in 3D, including
 // the caps of stumps and the rounded transition over the edge of a table.
 contactSphere(p,r,b){
   const round=!!b.rad,top=round?b.y+(b.felled?.65*b.size:b.h):b.y1,base=round?b.y-.15:b.y0
   if(p.y>=top+r||p.y<=base-r)return null
   let dx,dz,side,ax,az
   if(round){
    let x=p.x-b.x,z=p.z-b.z,l=Math.sqrt(x*x+z*z)
    if(l>=r+b.rad)return null
    ax=l>.00001?x/l:1;az=l>.00001?z/l:0;side=b.rad-l
    dx=ax*max(0,-side);dz=az*max(0,-side)
   }else{
    if(p.x>=b.maxX+r||p.x<=b.minX-r||p.z>=b.maxZ+r||p.z<=b.minZ-r)return null
    dx=p.x-clamp(p.x,b.minX,b.maxX);dz=p.z-clamp(p.z,b.minZ,b.maxZ)
   }
   let dy=p.y-clamp(p.y,base,top),l2=dx*dx+dy*dy+dz*dz
   if(l2>=r*r)return null
   if(l2>1e-12){let d=Math.sqrt(l2);return {n:v(dx/d,dy/d,dz/d),d:r-d}}
   // The sample has entered a solid. Choose its shortest route back out.
   if(!round){
    let sx=p.x-b.minX,ex=b.maxX-p.x,sz=p.z-b.minZ,ez=b.maxZ-p.z
    side=min(sx,ex,sz,ez)
    ax=side===sx?-1:side===ex?1:0;az=ax?0:side===sz?-1:1
   }
   let up=top-p.y,down=p.y-base
   if(up<=side&&up<=down)return {n:v(0,1,0),d:r+up}
   if(down<=side)return {n:v(0,-1,0),d:r+down}
   return {n:v(ax,0,az),d:r+side}
 }
 support(a,r=.25){
   let y=this.w.land.floor(a.x,a.z)
   // Apply the same step tolerance as move(). Only land on a support that
   // was already below the feet before integrating this tick's fall.
   if(a.y<y+.08)return y
   for(let b of this.around(a.x,a.z,r)){
     let top=b.rad?b.y+(b.felled?.65*b.size:b.h):b.y1
     if(top<=y||top>a.y+.125)continue
     if(this.contact(a.x,a.z,top-.025,.08,r*.78,b))y=top
   }
   return y
 }
 free(x,z,r=.27,ignore){
  let y=this.w.land.floor(x,z)
  if(this.w.s.zone===2&&max(abs(x),abs(z+4)-7)>16)return false
  if(this.w.s.zone===0&&x>120&&y<-.3)return false
  for(let a of this.around(x,z,r))if(a!==ignore&&this.contact(x,z,y+.135,1.45,r,a))return false
  return true
 }
 // Advance by small distances so a sprint cannot cross a thin wall.
 move(a,dx,dz,r=.27){
  // Only the traveller climbs steps by himself (upstairs.js).
  this.feet=a===this.w.p;try{return this.go(a,dx,dz,r)}finally{this.feet=false}
 }
 go(a,dx,dz,r){
  let land=this.w.land,steps=max(1,Math.ceil(hypot(dx,dz)/.17)),x0=a.x,z0=a.z
  for(let i=0;i<steps;i++){
    let x=a.x+dx/steps,z=a.z+dz/steps
    let y=land.floor(a.x,a.z),alt=max(y,a.y)+.125
    let near=this.around(x,z,r+.28)
    for(let j=0;j<3;j++){
     let fixed=true
     for(let b of near){
      let hit=this.contact(x,z,alt,1.49,r,b)
      if(!hit)continue
      x+=hit.x*(hit.d+.00012);z+=hit.z*(hit.d+.00012);fixed=false
     }
     if(fixed)break
    }
    let next=land.floor(x,z)
    // A bank of earth is climbed on hands and feet, a little at a time.
    if(next-alt>.12&&next>y&&land.deck(x,z)==null&&(land.dirt.dug(x,z)||land.dirt.dug(a.x,a.z))){x=a.x+(x-a.x)*.22;z=a.z+(z-a.z)*.22;next=land.floor(x,z)}
    if(next-alt>.245&&next>y){
     if(land.floor(a.x,z)-alt<.245)x=a.x
     else if(land.floor(x,a.z)-alt<.245)z=a.z
     else break
    }
    // Villagers keep their feet dry. They slide along a dock instead of off it.
    if(a.role&&x>120&&this.w.s.zone===0&&y>-.3&&land.floor(x,z)<-.3){
     if(land.floor(a.x,z)>-.3)x=a.x
     else if(land.floor(x,a.z)>-.3)z=a.z
     else break
    }
    if(this.w.s.zone==1){x=clamp(x,-12,12);z=clamp(z,-31,9.2)}
    if(this.w.s.zone==2){x=clamp(x,-16,16);z=clamp(z,-22,11)}
    a.x=x;a.z=z
  }
  return hypot(a.x-x0,a.z-z0)
 }
 line(a,b,r=.05,ignore=null,ground=false){
  let d=max(.01,dist(a,b)),steps=Math.ceil(d/.23)
  for(let i=1;i<steps;i++){
    let t=i/steps,x=lerp(a.x,b.x,t),z=lerp(a.z,b.z,t),y=lerp(a.y,b.y,t)
    if(ground&&this.w.land.floor(x,z)>y+.08)return false
    for(let o of this.around(x,z,r))if(o!==ignore&&this.contact(x,z,y,.11,r,o))return false
  }
  return true
 }
 straight(a,b,r=.26,ignore){
  let d=dist(a,b),steps=Math.ceil(d/.215)
  for(let i=1;i<=steps;i++)if(!this.free(lerp(a.x,b.x,i/steps),lerp(a.z,b.z,i/steps),r,ignore))return false
  return true
 }
 // Bounded eight-neighbour A* with diagonal corner checks and path pulling.
 path(a,dest,r=.265,reach=.2){
   if(this.straight(a,dest,r))return [{x:dest.x,z:dest.z}]
   let start={x:round(a.x*2),z:round(a.z*2),g:0,f:0,prev:null}
   let tx=dest.x*2,tz=dest.z*2
   // What is free is remembered for two seconds, or until something is built or falls.
   const now=(this.w.s?.time||0),seen=this.seen??={v:'',at:-9,m:new Map()};if(seen.v!==this.version||now-seen.at>2||now<seen.at){seen.v=this.version;seen.at=now;seen.m.clear()}
   let available=seen.m.get(r);if(!available)seen.m.set(r,available=new Map());let known=new Map(),open=[start]
   let ok=(x,z)=>{
    let k=key(x,z),s=available.get(k)
    if(s==null){s=this.free(x*.5,z*.5,r);available.set(k,s)}
    return s
   }
   // The open cells are kept in a heap, the most promising on top.
   const put=n=>{let i=open.push(n)-1;while(i){const p=(i-1)>>1;if(open[p].f<=n.f)break;open[i]=open[p];i=p}open[i]=n},take=()=>{const top=open[0],n=open.pop();if(open.length){let i=0;for(;;){let c=2*i+1;if(c>=open.length)break;if(c+1<open.length&&open[c+1].f<open[c].f)c++;if(open[c].f>=n.f)break;open[i]=open[c];i=c}open[i]=n}return top}
   let best=start,small=Infinity
   known.set(key(start.x,start.z),start)
   for(let step=0;open.length&&step<960;step++){
     let n=take();if(known.get(key(n.x,n.z))!==n)continue
     let left=hypot(tx-n.x,tz-n.z)
     if(left<small){best=n;small=left}
     if(left<max(.72,reach*1.7))break
     for(let j=0;j<8;j++){
       let q=neighbourDirs[j],x=n.x+q[0],z=n.z+q[1],k=key(x,z),g=n.g+(j<4?1:1.414)
       let old=known.get(k)
       if(old&&old.g<=g)continue
       if(!ok(x,z)||j>=4&&(!ok(n.x,z)||!ok(x,n.z)))continue
       let h=hypot(x-tx,z-tz)
       let next={x,z,g,f:g+1.085*h,prev:n}
       put(next);known.set(k,next)
     }
   }
   let chain=[]
   for(let k=best;k&&k.prev;k=k.prev)chain.push({x:k.x*.5,z:k.z*.5})
   chain.reverse()
   if(this.straight(chain[chain.length-1]||a,dest,r))chain.push({x:dest.x,z:dest.z})
   let out=[],point=a
   for(let i=0;i<chain.length;){
    let j=chain.length-1
    while(j>i&&!this.straight(point,chain[j],r))j--
    point=chain[j];out.push(point);i=j+1
   }
   return out
 }
}
