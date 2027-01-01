import {v,sub,xf,Matrix4,Z,min,max,abs,tint,floor} from './core'
import {Mesh,MAT as M} from './mesh'
// Real windows. While a house is modelled its panes are noted here. Afterwards
// the wall behind every pane is cut away, in the house and in its room, and
// the glass itself becomes a separate, transparent mesh.
let on=null
export const glazing=()=>on
export function glazed(q,fn){
 const old=on;on={H:q.H,w:q.w,d:q.d,panes:[],glass:new Mesh()}
 try{const mesh=fn(),me=on;mesh.panes=me.panes;me.glass.vapor=true;mesh.glass=me.glass.i.length?me.glass.pack():null;return mesh}finally{on=old}
}
// How deep the wall is behind this pane. Higher up lie the lofts of garret.js.
export function pane(m,x,y,z,w,h,out=.042){
 if(!on)return false
 const mat=m.matrix?m.matrix.clone():new Matrix4(),c=xf(mat,v(x,y,z)),n=sub(xf(mat,v(x,y,z+1)),c)
 if(c.y+h/2>on.H+.02){if(abs(n.y)>.1)return false;on.panes.push({mat,inv:mat.clone().invert(),x,y,z,w,h,out,depth:.2,c,n,loft:true});return .2}
 if(c.y<.5||max(abs(n.x),abs(n.z))<.99)return false
 const wall=abs(n.x)>.5?on.w:on.d,depth=max(.1,abs(abs(n.x)>.5?c.x:c.z)-(wall-.12));if(depth>.7)return false
 on.panes.push({mat,inv:mat.clone().invert(),x,y,z,w,h,out,depth,c,n});return depth
}
// One piece of glass: a flat polygon with the tone of old, uneven panes.
export function sheet(m,poly,z,c,mid=null){
 const g=on.glass,old=g.matrix;g.matrix=m.matrix
 // Each corner knows its height above the middle of the window: that is where the room behind is.
 const y0=mid??poly.reduce((s,q)=>s+q[1],0)/poly.length,ids=poly.map(q=>g.vertex(v(q[0],q[1],z),Z,c,M.pane,q[1]-y0));for(let i=1;i<ids.length-1;i++)g.i.push(ids[0],ids[i],ids[i+1])
 g.matrix=old
}
// The sides of the opening, seen from both sides of the wall.
export function reveal(m,x,y,z,w,h,depth,c){
 const a=w/2,b=h/2,q=[[-a,-b],[a,-b],[a,b],[-a,b]]
 for(let i=0;i<4;i++){const [px,py]=q[i],[qx,qy]=q[(i+1)%4],n=v(i===1?-1:i===3?1:0,i===0?1:i===2?-1:0,0);m.face(v(x+px,y+py,z+.02),v(x+qx,y+qy,z+.02),v(x+qx,y+qy,z-depth-.05),v(x+px,y+py,z-depth-.05),tint(c,i===2?.75:1.1),M.wood,n)}
 for(const s of [-1,1]){m.box(v(x+s*(a+.03),y,z-depth-.045),.06,h+.12,.05,c,M.wood);m.box(v(x,y+s*(b+.03),z-depth-.045),w+.12,.06,.05,c,M.wood)}
}
// Cut the box behind every pane out of a mesh. Works on unfinished meshes too.
const F=12
export function punch(mesh,panes,inward=.62){
 if(!panes?.length)return mesh
 const V=mesh.v,out=[],add=p=>{const k=V.length/F;for(let j=0;j<F;j++)V.push(p[j]);return k}
 const boxes=panes.map(q=>{const r=.5*(q.w+q.h)+inward;
  // The space the hole takes up in the mesh itself, to pass over most triangles at once.
  const M=q.inv.clone().invert().elements,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let k=0;k<8;k++){const x=q.x+(k&1?.5:-.5)*q.w,y=q.y+(k&2?.5:-.5)*q.h,z=k&4?q.z+q.out:q.z-inward;for(let j=0;j<3;j++){const c=M[j]*x+M[4+j]*y+M[8+j]*z+M[12+j];lo[j]=min(lo[j],c-1e-4);hi[j]=max(hi[j],c+1e-4)}}
  return {...q,e:q.inv.elements,r,lo,hi,lim:[[0,1,q.x-q.w/2],[0,-1,-(q.x+q.w/2)],[1,1,q.y-q.h/2],[1,-1,-(q.y+q.h/2)],[2,1,q.z-inward],[2,-1,-(q.z+q.out)]]}})
 const local=(e,p)=>[e[0]*p[0]+e[4]*p[1]+e[8]*p[2]+e[12],e[1]*p[0]+e[5]*p[1]+e[9]*p[2]+e[13],e[2]*p[0]+e[6]*p[1]+e[10]*p[2]+e[14]]
 for(let t=0;t<mesh.i.length;t+=3){
  let polys=null
  const id=[mesh.i[t],mesh.i[t+1],mesh.i[t+2]]
  const a=id[0]*F,b=id[1]*F,c=id[2]*F,x0=min(V[a],V[b],V[c]),x1=max(V[a],V[b],V[c]),y0=min(V[a+1],V[b+1],V[c+1]),y1=max(V[a+1],V[b+1],V[c+1]),z0=min(V[a+2],V[b+2],V[c+2]),z1=max(V[a+2],V[b+2],V[c+2])
  for(const q of boxes){
   if(x1<q.lo[0]||x0>q.hi[0]||y1<q.lo[1]||y0>q.hi[1]||z1<q.lo[2]||z0>q.hi[2])continue
   const lim=q.lim
   // Quick test on the whole triangle first.
   if(!polys){const L=id.map(i=>local(q.e,[V[i*F],V[i*F+1],V[i*F+2]]));if(lim.some(([k,s,d])=>L.every(p=>p[k]*s-d<=1e-5)))continue;polys=[id.map(i=>V.slice(i*F,i*F+F))]}
   const next=[]
   for(let poly of polys){
    let rest=poly
    const L0=poly.map(p=>local(q.e,p));if(lim.some(([k,s,d])=>L0.every(p=>p[k]*s-d<=1e-5))){next.push(poly);continue}
    for(const [k,s,d] of lim){
     const f=rest.map(p=>local(q.e,p)[k]*s-d),ins=[],outs=[]
     for(let i=0;i<rest.length;i++){
      const j=(i+1)%rest.length,a=rest[i],b=rest[j],fa=f[i],fb=f[j];(fa>0?ins:outs).push(a)
      if(fa>0!==fb>0&&abs(fa-fb)>1e-9){const u=fa/(fa-fb),p=a.map((x,n)=>n===9||n===10&&a[9]<100?x:x+(b[n]-x)*u);ins.push(p);outs.push(p)}
     }
     if(outs.length>2)next.push(outs);rest=ins;if(rest.length<3)break
    }
   }
   polys=next
  }
  if(!polys){out.push(...id);continue}
  for(const p of polys){const k=p.map(add);for(let i=1;i<k.length-1;i++)out.push(k[0],k[i],k[i+1])}
 }
 mesh.i=out;return mesh
}
export const paneTone=(tones,r)=>tint(tones[floor(r()*tones.length)],.9+.16*r())
