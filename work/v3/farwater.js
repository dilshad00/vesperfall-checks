import {v,min,max,abs,floor,hypot,clamp} from './core'
import {Mesh,MAT as M} from './mesh'
import {SEA,river} from './layout'
import {waterAt} from './places'
// Water beyond the reach of the drops. Nobody needs to follow every litre out
// there: how much rain stands on the land is known, and so is the shape of the
// ground. It fills the hollows from the bottom, and a risen river lies level.
// The near water takes over with the same numbers, so nothing appears or goes.
const FINE=19.2,SUB=32,WIDE=76.8
export class FarWater{
 constructor(land,hollow){this.land=land;this.hollow=hollow;this.tiles=new Map();this.film=0;this.brim=1;const l=[];for(let i=0;i<1500;i++)l.push(hollow(400+(i%50)*.83,300+(i/50|0)*1.07));this.relief=l.sort((a,b)=>b-a)}
 // Mean depth of the water left on the land, metres. The brim is the height up to which hollows are full.
 step(dt,gain,loss){this.film=clamp(this.film+gain*dt-(this.film>0?loss*dt:0),0,.14);let lo=0,hi=.2;if(this.film<=0){this.brim=1;return}for(let k=0;k<12;k++){const m=(lo+hi)/2;let s=0;for(const h of this.relief){if(h<=m)break;s+=h-m}s/this.relief.length>this.film?lo=m:hi=m}const mean=this.relief.reduce((a,h)=>a+h,0)/this.relief.length;this.brim=this.film>mean?mean-this.film:(lo+hi)/2}
 // How deep it is somewhere, above the bottom of the hollow. On a slope it does not stay.
 at(x,z,h,g,rise){const flat=g==null?1:clamp(1.25-g*7),d=this.film>0?(h*flat-this.brim):0,L=rise>.5&&abs(z-river(x))<70?SEA+rise-(this.land.base(x,z)-h):0;return max(d*flat,L)}
 // The land out there never changes, so every sheet is made once. How full the
 // hollows are and how high the river stands is told to the card as two numbers.
 draw(r,F,near){
  const eye=r.cam.position,rise=F.rise;if(this.film<.0006&&rise<.35){if(this.tiles.size)this.tiles.clear();return}
  const state=this.state??={brim:1,level:-999};state.brim=this.film>0?this.brim+.012:9;state.level=rise>.3?SEA+rise:-999;let budget=F.hurry?999:1
  for(const [size,from,far] of [[FINE,0,58],[WIDE,58,175]]){
   if(size===WIDE&&rise<.5)continue;const n=Math.ceil(far/size),a=floor(eye.x/size),b=floor(eye.z/size),todo=[],A=floor(eye.x/FINE),B=floor(eye.z/FINE),m=Math.ceil(58/FINE)
   // The wide sheets leave out what the finer ones cover, those what the near water covers.
   const cut=size===WIDE?[(A-m)*FINE,(B-m)*FINE,(A+m+1)*FINE,(B+m+1)*FINE]:near
   for(let j=b-n;j<=b+n;j++)for(let i=a-n;i<=a+n;i++){
    const x=(i+.5)*size,z=(j+.5)*size,d=hypot(x-eye.x,z-eye.z);if(d>far+size*.7)continue
    if(cut&&x-size/2>=cut[0]&&x+size/2<=cut[2]&&z-size/2>=cut[1]&&z+size/2<=cut[3])continue
    const key=size+':'+i+','+j,t=this.tiles.get(key);if(!t){todo.push([d,key,i,j,size]);continue}
    t.used=r.frame;if(t.top<=state.brim&&t.low>=state.level)continue
    t.mesh.cut=cut;t.mesh.brim=state;r.draw(t.mesh,undefined,v(x,t.y,z),size*.75,1,false)
   }
   // A sheet is measured a few rows at a time, the nearest first.
   todo.sort((p,q)=>p[0]-q[0]);for(const [,key,i,j,size] of todo){if(budget--<=0)break;const t=this.sheet(i,j,size,r.frame,F.hurry?99:5,key);if(t)this.tiles.set(key,t)}
  }
  if(r.frame%120===0)for(const [k,t] of this.tiles)if(r.frame-t.used>240)this.tiles.delete(k)
 }
 sheet(i0,j0,size,frame,rows,key){
  const W=SUB+1,s=size/SUB,q0=this.work?.key===key?this.work:this.work={key,row:0,G:new Float32Array(W*W)},G=q0.G,end=min(W,q0.row+rows)
  for(;q0.row<end;q0.row++)for(let a=0;a<W;a++)G[q0.row*W+a]=this.land.base((i0*SUB+a)*s,(j0*SUB+q0.row)*s)
  if(q0.row<W)return null;this.work=null;const m=new Mesh(),rooms=this.land.rooms||[];let top=-9,low=1e9,sum=0
  for(let b=0;b<W;b++)for(let a=0;a<W;a++){
   const k=b*W+a,x=(i0*SUB+a)*s,z=(j0*SUB+b)*s,g=G[k],l=max(0,a-1),q=min(SUB,a+1),u=max(0,b-1),d=min(SUB,b+1),steep=hypot((G[b*W+q]-G[b*W+l])/((q-l)*s),(G[d*W+a]-G[u*W+a])/((d-u)*s))
   const p=waterAt(x,z),pool=p&&g<p.y,h=pool?-1:this.hollow(x,z)*clamp(1.25-steep*7),near=abs(z-river(x))<70?1:0,shut=rooms.some(o=>abs(x-o.mid.x)<o.hx+.1&&abs(z-o.mid.z)<o.hz+.1)?1:0
   m.vertex(v(x,g,z),v(h,near,shut),[0,0,0],M.fresh,1,0);top=max(top,h);if(near)low=min(low,g);sum+=g
   if(a&&b)m.i.push(k-W-1,k-1,k,k-W-1,k,k-W)
  }
  m.pack();m.vapor=true;return {mesh:m,top,low,y:sum/(W*W),used:frame}
 }
}
