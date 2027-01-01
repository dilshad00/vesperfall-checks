import {v,at,sub,add,cos,sin,abs,min,max,hypot,floor,lerp,PI,TAU,tint,rng,align,Z} from './core'
import {Mesh,MAT as M} from './mesh'
// Building with real materials. A textured corner carries its place on the
// picture where other corners keep a bone and a shade (see Mesh.vertex), and the
// number of the material in the hundreds of its kind. size is how many metres one
// picture covers.
const skin=(layer,base,size)=>({k:100*(layer+1)+base,size})
export const SKIN={
 castle:skin(0,2,3.4),ashlar:skin(1,2,3),crag:skin(2,2,7),brick:skin(3,2,1.5),field:skin(4,2,2),slate:skin(5,2,2.2),shingle:skin(6,1,2.2),plaster:skin(7,2,2.4),
 plank:skin(8,1,1.6),flag:skin(9,2,2.8),cobble:skin(10,2,2),fine:skin(11,1,.8),beam:skin(12,1,1.5),velvet:skin(13,0,.9),jacquard:skin(14,0,.7),iron:skin(15,6,.9)
}
const up=v(0,1,0)
// One flat face through any number of corners. The picture lies level on walls.
export function face(m,pts,c,s,n=null,{turn=0,shift=0,size=s.size}={}){
 n=n||sub(pts[1],pts[0]).cross(sub(pts[pts.length-1],pts[0])).normalize()
 const flat=abs(n.y)>.75,T=flat?v(1,0,0):v(n.z,0,-n.x).normalize(),B=flat?v(0,0,-1):n.clone().cross(T).normalize(),C=cos(turn),S=sin(turn),j=m.count
 for(const p of pts){const a=p.dot(T)/size+shift,b=p.dot(B)/size+shift*.37;m.vertex(p,n,c,s.k,a*S+b*C,a*C-b*S)}
 for(let i=1;i<pts.length-1;i++)m.i.push(j,j+i,j+i+1);return m
}
// A box. grain 'x', 'y' or 'z' lays the wood along that side.
export function block(m,p,w,h,d,c,s,{grain=null,shift=0,skip='',size}={}){
 const a=p.x-w/2,b=p.x+w/2,e=p.y-h/2,f=p.y+h/2,g=p.z-d/2,k=p.z+d/2,q=[[a,e,g],[b,e,g],[b,f,g],[a,f,g],[a,e,k],[b,e,k],[b,f,k],[a,f,k]].map(x=>v(...x)),o={shift,size:size||s.size}
 const side=(ids,n,axes)=>face(m,ids.map(i=>q[i]),c,s,n,{...o,turn:grain&&axes[0]!==grain&&axes[1]===grain?PI/2:0})
 if(!skip.includes('f'))side([4,5,6,7],v(0,0,1),'xy');if(!skip.includes('b'))side([1,0,3,2],v(0,0,-1),'xy');if(!skip.includes('l'))side([0,4,7,3],v(-1,0,0),'zy');if(!skip.includes('r'))side([5,1,2,6],v(1,0,0),'zy');if(!skip.includes('t'))side([7,6,2,3],v(0,1,0),'xz');if(!skip.includes('u'))side([0,1,5,4],v(0,-1,0),'xz');return m
}
// A turned shape: rows of [height, radius], and the picture wrapped round it.
export function turned(m,p,rows,n,c,s,{caps=true,start=0,arc=TAU,size=s.size,flat=false}={}){
 const mean=rows.reduce((a,r)=>a+r[1],0)/rows.length,laps=max(1,Math.round(arc*mean/size)),runs=arc===TAU?laps:arc*mean/size;let along=0
 const len=[0];for(let i=1;i<rows.length;i++)len.push(along+=hypot(rows[i][0]-rows[i-1][0],rows[i][1]-rows[i-1][1]))
 if(flat){for(let i=1;i<rows.length;i++)for(let t=0;t<n;t++){const P=(r,u)=>v(p.x+sin(start+u*arc)*r[1],p.y+r[0],p.z+cos(start+u*arc)*r[1]),a=P(rows[i-1],t/n),b=P(rows[i-1],(t+1)/n),e=P(rows[i],(t+1)/n),f=P(rows[i],t/n),mid=start+(t+.5)/n*arc,dr=rows[i-1][1]-rows[i][1],dy=rows[i][0]-rows[i-1][0],q=v(sin(mid)*dy,dr,cos(mid)*dy).normalize(),j=m.count;[[a,t/n,len[i-1]],[b,(t+1)/n,len[i-1]],[e,(t+1)/n,len[i]],[f,t/n,len[i]]].forEach(([x,u,l])=>m.vertex(x,q,c,s.k,l/size,u*runs));m.i.push(j,j+1,j+2,j,j+2,j+3)}}
 else{const j=m.count;rows.forEach((r,i)=>{const a=rows[max(0,i-1)],b=rows[min(rows.length-1,i+1)],dy=b[0]-a[0],dr=a[1]-b[1],l=hypot(dy,dr)||1;for(let t=0;t<=n;t++){const u=start+t/n*arc;m.vertex(v(p.x+sin(u)*r[1],p.y+r[0],p.z+cos(u)*r[1]),v(sin(u)*dy/l,dr/l,cos(u)*dy/l),c,s.k,len[i]/size,t/n*runs);if(i&&t){const q=j+i*(n+1)+t;m.i.push(q-n-2,q-n-1,q,q-n-2,q,q-1)}}})}
 if(caps)for(const [r,w] of [[rows[0],-1],[rows[rows.length-1],1]])if(r[1]>.02)face(m,Array.from({length:n},(_,t)=>{const u=start+w*t/n*arc;return v(p.x+sin(u)*r[1],p.y+r[0],p.z+cos(u)*r[1])}),c,s,v(0,w,0),{size});return m
}
export const beam=(m,a,b,w,d,c,s=SKIN.beam,hint=Z)=>{const l=a.distanceTo(b);return m.local(align(a,b,hint,0),()=>block(m,v(0,l/2,0),w,l,d,c,s,{grain:'y',shift:(a.x*7.3+a.z*3.1+a.y)%1}))}
