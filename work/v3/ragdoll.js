import {Matrix4,Quaternion,Vector3,v,clamp,min,max,abs,sin,cos,PI,hypot} from './core'
// A human body without a will. Eleven rigid parts with the weight they have in
// life, held together at the joints; every joint bends as far as a joint does
// and no further, elbows and knees one way only. The muscles let go one after
// another: first the knees, then the arms, the back and the neck last.
// Solved in small steps (positions first, speeds from positions), after
// Mueller, Macklin et al., Detailed Rigid Body Simulation, 2020.
//  parts   0 pelvis 1 chest 2 head 3 4 right arm 5 6 left arm 7 8 right leg 9 10 left leg
export const OWNER=[0,1,2,3,4,4,5,6,6,7,8,8,9,10,10,1,0,0,0,0,0,2,2,2,1,1,2,2]
const MASS=[13,25,5.4,2.5,1.9,2.5,1.9,9.2,4.7,9.2,4.7],MAIN=[0,1,2,3,4,6,7,9,10,12,13]
// joint: parent, child, which saved point, kind
const LINKS=[[0,1,-1,'back'],[1,2,1,'neck'],[1,3,3,'shoulder',-1],[3,4,4,'elbow',-1],[1,5,6,'shoulder',1],[5,6,7,'elbow',1],[0,7,9,'hip',-1],[7,8,10,'knee',-1],[0,9,12,'hip',1],[9,10,13,'knee',1]]
const TONE={back:[15,.8],neck:[10,.65],shoulder:[4,.35],elbow:[5,.3],hip:[3,.16],knee:[2,.1]},LOOSE={back:7,neck:5,shoulder:2.4,elbow:2.2,hip:2.4,knee:2}
const SUB=9,G=9.81
// ---- small arithmetic on plain numbers
const rot=(q,x,y,z,o)=>{const a=q[0],b=q[1],c=q[2],w=q[3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);o[0]=x+w*tx+b*tz-c*ty;o[1]=y+w*ty+c*tx-a*tz;o[2]=z+w*tz+a*ty-b*tx;return o}
const unrot=(q,x,y,z,o)=>{const a=-q[0],b=-q[1],c=-q[2],w=q[3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);o[0]=x+w*tx+b*tz-c*ty;o[1]=y+w*ty+c*tx-a*tz;o[2]=z+w*tz+a*ty-b*tx;return o}
const qmul=(a,b,o)=>{const x=a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],y=a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],z=a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],w=a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2];o[0]=x;o[1]=y;o[2]=z;o[3]=w;return o}
const norm=q=>{const l=1/(Math.sqrt(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]+q[3]*q[3])||1);q[0]*=l;q[1]*=l;q[2]*=l;q[3]*=l;return q}
const conj=(q,o)=>{o[0]=-q[0];o[1]=-q[1];o[2]=-q[2];o[3]=q[3];return o}
const turn=(q,x,y,z)=>{const a=q[0],b=q[1],c=q[2],w=q[3];q[0]+=.5*(x*w+y*c-z*b);q[1]+=.5*(y*w+z*a-x*c);q[2]+=.5*(z*w+x*b-y*a);q[3]-=.5*(x*a+y*b+z*c);norm(q)}
const A=[0,0,0],B=[0,0,0],C=[0,0,0],D=[0,0,0],E=[0,0,0],qa=[0,0,0,1],qb=[0,0,0,1],qc=[0,0,0,1],qd=[0,0,0,1]
// inverse inertia of a part, applied to a vector in the world
const spinOf=(b,x,y,z,o)=>{unrot(b.q,x,y,z,E);return rot(b.q,E[0]*b.i[0],E[1]*b.i[1],E[2]*b.i[2],o)}
const bulk=(b,rx,ry,rz,nx,ny,nz)=>{const x=ry*nz-rz*ny,y=rz*nx-rx*nz,z=rx*ny-ry*nx;unrot(b.q,x,y,z,E);return b.w+E[0]*E[0]*b.i[0]+E[1]*E[1]*b.i[1]+E[2]*E[2]*b.i[2]}
const push=(b,rx,ry,rz,x,y,z)=>{b.x[0]+=x*b.w;b.x[1]+=y*b.w;b.x[2]+=z*b.w;spinOf(b,ry*z-rz*y,rz*x-rx*z,rx*y-ry*x,D);turn(b.q,D[0],D[1],D[2])}
const twist=(a,b,x,y,z,k=1)=>{const l=hypot(x,y,z);if(l<1e-7)return;const nx=x/l,ny=y/l,nz=z/l;unrot(a.q,nx,ny,nz,E);const wa=E[0]*E[0]*a.i[0]+E[1]*E[1]*a.i[1]+E[2]*E[2]*a.i[2];unrot(b.q,nx,ny,nz,E);const wb=E[0]*E[0]*b.i[0]+E[1]*E[1]*b.i[1]+E[2]*E[2]*b.i[2],p=l*k/(wa+wb);spinOf(a,nx*p,ny*p,nz*p,D);turn(a.q,D[0],D[1],D[2]);spinOf(b,-nx*p,-ny*p,-nz*p,D);turn(b.q,D[0],D[1],D[2])}
// The turn from one frame to another as a vector: its direction the axis, its length the angle.
const vector=(q,o)=>{const s=q[3]<0?-1:1,x=q[0]*s,y=q[1]*s,z=q[2]*s,l=hypot(x,y,z),k=l<1e-6?2:2*Math.atan2(l,q[3]*s)/l;o[0]=x*k;o[1]=y*k;o[2]=z*k;return o}
const m=new Matrix4(),p3=new Vector3(),s3=new Vector3(),q3=new Quaternion()
const place=(b,l)=>{rot(b.q,l[0],l[1],l[2],A);return [b.x[0]+A[0],b.x[1]+A[1],b.x[2]+A[2]]}
const within=(b,x,y,z)=>{const o=[0,0,0];return unrot(b.q,x-b.x[0],y-b.x[1],z-b.x[2],o)}
// ---- building one from the bones of the moment
export function build(bind,pts,saved=null){
 const J=pts.map(p=>[p.x,p.y,p.z]),mid=(a,b,k=.5)=>a.map((q,i)=>q+(b[i]-q)*k),tall=max(.3,hypot(...J[1].map((q,i)=>q-J[0][i]))/.587)
 const quat=k=>{bind[k].decompose(p3,q3,s3);return [q3.x,q3.y,q3.z,q3.w]},centre=[mid(mid(J[9],J[12]),J[0],.5),mid(J[0],J[1],.62),J[2],mid(J[3],J[4],.46),mid(J[4],J[5],.6),mid(J[6],J[7],.46),mid(J[7],J[8],.6),mid(J[9],J[10],.44),mid(J[10],J[11],.5),mid(J[12],J[13],.44),mid(J[13],J[14],.5)]
 const size=[[.32,.2,.2],[.36,.42,.22],[.17,.24,.2],[.09,.31,.09],[.08,.4,.08],[.09,.31,.09],[.08,.4,.08],[.15,.44,.15],[.1,.5,.13],[.15,.44,.15],[.1,.5,.13]]
 const parts=MASS.map((M,k)=>{const [a,b,c]=size[k].map(q=>q*tall),n=M*tall**3,b0={x:[...centre[k]],q:norm(quat(MAIN[k])),v:[0,0,0],o:[0,0,0],px:[0,0,0],pq:[0,0,0,1],w:1/n,i:[12/(n*(b*b+c*c)),12/(n*(a*a+c*c)),12/(n*(a*a+b*b))].map(q=>q*.8),n,touch:0};return b0})
 const axis=(q,y=1)=>{const o=[0,0,0];return rot(q,0,y,0,o)},dirOf=(a,b)=>{const d=b.map((q,i)=>q-a[i]),l=hypot(...d)||1;return d.map(q=>q/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const waist=mid(J[0],J[1],.2),ahead=k=>{const o=[0,0,0];return rot(parts[k].q,0,0,1,o)}
 const links=LINKS.map(([a,b,i,kind,side])=>{
  const at=i<0?waist:J[i],l={a,b,i,kind,side,la:within(parts[a],...at),lb:within(parts[b],...at),q0:qmul(conj(parts[a].q,qa),parts[b].q,[0,0,0,1])}
  if(kind==='elbow'||kind==='knee'){
   const up=dirOf(kind==='elbow'?J[i-1]:J[i-1],J[i]),lo=dirOf(J[i],J[i+1]);let h=cross(up,lo),n=hypot(...h);const f=ahead(kind==='elbow'?1:0),wanted=cross(up,kind==='elbow'?f:f.map(q=>-q));if(n<.17||kind==='knee'&&h[0]*wanted[0]+h[1]*wanted[1]+h[2]*wanted[2]<0){h=wanted;n=hypot(...h);if(n<.05){h=cross(up,[0,1,.01]);n=hypot(...h)||1}}
   h=h.map(q=>q/n);l.ha=unrot(parts[a].q,...h,[0,0,0]);l.hb=unrot(parts[b].q,...h,[0,0,0]);l.da=unrot(parts[a].q,...up,[0,0,0]);l.db=unrot(parts[b].q,...lo,[0,0,0])
  }
  if(kind==='shoulder'||kind==='hip'){const k=i+1;l.db=unrot(parts[b].q,...dirOf(J[i],J[k]),[0,0,0])}
  return l
 })
 // Where each part can touch: [part, place, radius].
 const R=(k,at,r)=>[k,within(parts[k],...at),r*tall],F=(k,i)=>{const o=[0,0,0];rot(parts[k].q,0,0,1,o);const f=J[i].map((q,j)=>q+o[j]*.14*tall);f[1]-=.04*tall;return f},handOf=(i)=>J[i].map((q,j)=>q+(q-J[i-1][j])*.3),chestAt=(side,k,z)=>{const c=mid(J[0],J[1],k),o=[0,0,0];rot(parts[1].q,side*.085*tall,0,z*tall,o);return c.map((q,j)=>q+o[j])}
 const hipAt=s=>{const o=[0,0,0];rot(parts[0].q,s*.075*tall,-.02*tall,-.015*tall,o);return centre[0].map((q,j)=>q+o[j])}
 const spheres=[R(0,hipAt(-1),.1),R(0,hipAt(1),.1),R(1,chestAt(-1,.42,0),.1),R(1,chestAt(1,.42,0),.1),R(1,chestAt(-1,.76,-.005),.108),R(1,chestAt(1,.76,-.005),.108),R(2,J[2],.103),R(3,J[3],.062),R(3,J[4],.047),R(4,J[5],.036),R(4,handOf(5),.034),R(5,J[6],.062),R(5,J[7],.047),R(6,J[8],.036),R(6,handOf(8),.034),R(7,J[10],.06),R(8,J[11],.046),R(8,F(8,11),.036),R(9,J[13],.06),R(10,J[14],.046),R(10,F(10,14),.036)]
 const local=bind.map((b,k)=>{const o=parts[OWNER[k]??1];return m.compose(p3.set(...o.x),q3.set(...o.q),s3.set(1,1,1)).clone().invert().multiply(b)})
 const marks=[[0,J[0]],[1,J[1]],[2,J[2]],[1,J[3]],[3,J[4]],[4,J[5]],[1,J[6]],[5,J[7]],[6,J[8]],[0,J[9]],[7,J[10]],[8,J[11]],[0,J[12]],[9,J[13]],[10,J[14]]].map(([k,at])=>[k,within(parts[k],...at)])
 const doll={parts,links,spheres,local,marks,tall,rest:bind};if(saved)load(doll,saved);return doll
}
export const save=d=>d.parts.map(b=>[...b.x,...b.q].map(q=>Math.round(q*1e5)/1e5))
export function load(d,l){l.forEach((q,k)=>{const b=d.parts[k];b.x=q.slice(0,3);b.q=norm(q.slice(3,7));b.v=[0,0,0];b.o=[0,0,0]})}
export const jointAt=(d,i)=>{const [k,l]=d.marks[i];return place(d.parts[k],l)}
export const boneAt=(d,k)=>{const b=d.parts[OWNER[k]??1];return new Matrix4().compose(p3.set(...b.x),q3.set(...b.q),s3.set(1,1,1)).multiply(d.local[k])}
// ---- one sixtieth of a second. world: {floor, slope, near(x,y,z,r) -> [{n:[..],d}]}
export function step(d,h0,env,o={}){
 const h=h0/SUB,P=d.parts,age=o.age??9,cut=o.cut>=0?o.cut:-9,off=cut>=0?d.links.find(l=>l.i===cut):null,balls=off?[...d.spheres,[off.b,off.lb,.05*d.tall],[off.a,off.la,.05*d.tall]]:d.spheres,calm=clamp((age-2.2)/2.5)*5;let hits=0
 for(const b of P)b.touch=0
 for(let n=0;n<SUB;n++){
  for(const b of P){
   const x=b.x,q=b.q;b.px[0]=x[0];b.px[1]=x[1];b.px[2]=x[2];b.pq[0]=q[0];b.pq[1]=q[1];b.pq[2]=q[2];b.pq[3]=q[3]
   b.v[1]-=G*h;const lift=env.water?.(x[0],x[1],x[2]);if(lift){b.v[1]+=G*1.12*lift.k*h;const g=1-min(1,3.4*lift.k*h);b.v[0]=lift.x+(b.v[0]-lift.x)*g;b.v[1]*=g;b.v[2]=lift.z+(b.v[2]-lift.z)*g;for(let i=0;i<3;i++)b.o[i]*=g}
   for(let i=0;i<3;i++){b.v[i]=clamp(b.v[i],-17,17);b.o[i]=clamp(b.o[i],-22,22);x[i]+=b.v[i]*h}turn(q,b.o[0]*h,b.o[1]*h,b.o[2]*h)
  }
  for(const l of d.links){
   if(l.i===cut)continue;const a=P[l.a],b=P[l.b]
   if(l.kind==='elbow'||l.kind==='knee'){
    rot(a.q,...l.ha,A);rot(b.q,...l.hb,B);twist(a,b,B[1]*A[2]-B[2]*A[1],B[2]*A[0]-B[0]*A[2],B[0]*A[1]-B[1]*A[0],-1)
    rot(a.q,...l.ha,C);rot(a.q,...l.da,A);rot(b.q,...l.db,B);const s=(A[1]*B[2]-A[2]*B[1])*C[0]+(A[2]*B[0]-A[0]*B[2])*C[1]+(A[0]*B[1]-A[1]*B[0])*C[2],f=Math.atan2(s,A[0]*B[0]+A[1]*B[1]+A[2]*B[2]),lo=.03,hi=l.kind==='knee'?2.4:2.5,e=f<lo?f-lo:f>hi?f-hi:0;if(e)twist(a,b,C[0]*e,C[1]*e,C[2]*e,.8)
   }else if(l.kind==='back'||l.kind==='neck'){
    // Forward, sideways and round: each its own reach.
    vector(qmul(conj(a.q,qa),b.q,qb),C);const w=l.kind==='back'?[-.42,.95,.42,.36]:[-.62,.72,.95,.5],x=C[0]-clamp(C[0],w[0],w[1]),y=C[1]-clamp(C[1],-w[2],w[2]),z=C[2]-clamp(C[2],-w[3],w[3]);if(x||y||z){rot(a.q,x,y,z,A);twist(a,b,A[0],A[1],A[2],.7)}
   }else{
    const c=l.kind==='hip'?[l.side*.08,-.8,.6,1.02]:[l.side*.6,.1,.65,1.95];rot(P[l.a].q,c[0],c[1],c[2],A);const L=1/hypot(...A);rot(b.q,...l.db,B);const dot=clamp((A[0]*B[0]+A[1]*B[1]+A[2]*B[2])*L,-1,1),f=Math.acos(dot);const most=o.ties&&l.kind==='shoulder'?2.35:c[3];if(f>most){let x=(A[1]*B[2]-A[2]*B[1]),y=(A[2]*B[0]-A[0]*B[2]),z=(A[0]*B[1]-A[1]*B[0]);const k=hypot(x,y,z)||1,e=(f-most)/k;twist(a,b,x*e,y*e,z*e,.7)}
    // A limb does not spin round its own length.
    qmul(conj(a.q,qa),b.q,qb);qmul(conj(l.q0,qc),qb,qd);let p=qd[0]*l.db[0]+qd[1]*l.db[1]+qd[2]*l.db[2],w=qd[3];if(w<0){p=-p;w=-w}const sure=p*p+w*w,t=2*Math.atan2(p,w),e=(t-clamp(t,-.95,.95))*min(1,sure*2);if(abs(e)>.002){rot(b.q,l.db[0]*e,l.db[1]*e,l.db[2]*e,A);twist(a,b,A[0],A[1],A[2],.2)}
   }
   // What strength is left holds the pose of the last moment.
   const [T,D0]=TONE[l.kind],k=T*max(0,1-age/D0)*(o.limp?0:1);if(k>.05){qmul(conj(l.q0,qc),qmul(conj(a.q,qa),b.q,qb),qb);vector(qb,C);rot(b.q,C[0],C[1],C[2],A);twist(a,b,A[0],A[1],A[2],min(.5,k*h))}
   // The joint itself.
   rot(a.q,...l.la,A);rot(b.q,...l.lb,B);const dx=a.x[0]+A[0]-b.x[0]-B[0],dy=a.x[1]+A[1]-b.x[1]-B[1],dz=a.x[2]+A[2]-b.x[2]-B[2],L=hypot(dx,dy,dz);if(L>1e-7){const nx=dx/L,ny=dy/L,nz=dz/L,ra=[A[0],A[1],A[2]],rb=[B[0],B[1],B[2]],p=L/(bulk(a,...ra,nx,ny,nz)+bulk(b,...rb,nx,ny,nz));push(a,...ra,-nx*p,-ny*p,-nz*p);push(b,...rb,nx*p,ny*p,nz*p)}
  }
  // Ropes round the body itself. Both ends are pulled alike, so that a tied body
  // never turns or travels by its own knots. [place, place or point on the pelvis, how far apart, strength]
  for(const [i,j,far,k] of o.ties||[]){if(!(k>0))continue;const [pa,la]=d.marks[i],[pb,lb]=typeof j==='number'?d.marks[j]:[0,j.map(q=>q*d.tall)],a=P[pa],b=P[pb];rot(a.q,...la,A);rot(b.q,...lb,B);const dx=b.x[0]+B[0]-a.x[0]-A[0],dy=b.x[1]+B[1]-a.x[1]-A[1],dz=b.x[2]+B[2]-a.x[2]-A[2],L=hypot(dx,dy,dz),e=L-far;if(e<=0||L<1e-6)continue;const nx=dx/L,ny=dy/L,nz=dz/L,ra=[A[0],A[1],A[2]],rb=[B[0],B[1],B[2]],p=min(e,.02)*k/(bulk(a,...ra,nx,ny,nz)+bulk(b,...rb,nx,ny,nz));push(a,...ra,nx*p,ny*p,nz*p);push(b,...rb,-nx*p,-ny*p,-nz*p)}
  // Hands and other things that hold it.
  for(const [i,to,k] of o.pins||[]){if(!k)continue;const [part,l]=d.marks[i],b=P[part];rot(b.q,...l,A);const dx=to[0]-b.x[0]-A[0],dy=to[1]-b.x[1]-A[1],dz=to[2]-b.x[2]-A[2],L=hypot(dx,dy,dz);if(L<1e-6)continue;const nx=dx/L,ny=dy/L,nz=dz/L,r=[A[0],A[1],A[2]],p=min(L,o.reach||.05)*k/bulk(b,...r,nx,ny,nz);push(b,...r,nx*p,ny*p,nz*p)}
  // Parts of one body do not pass through each other.
  for(const [i,j] of SELF){const s=d.spheres[i],t=d.spheres[j],a=P[s[0]],b=P[t[0]];rot(a.q,...s[1],A);rot(b.q,...t[1],B);const dx=a.x[0]+A[0]-b.x[0]-B[0],dy=a.x[1]+A[1]-b.x[1]-B[1],dz=a.x[2]+A[2]-b.x[2]-B[2],L=hypot(dx,dy,dz),R=(s[2]+t[2])*.9;if(L<R&&L>1e-5){const nx=dx/L,ny=dy/L,nz=dz/L,ra=[A[0],A[1],A[2]],rb=[B[0],B[1],B[2]],p=(R-L)*.5/(bulk(a,...ra,nx,ny,nz)+bulk(b,...rb,nx,ny,nz));push(a,...ra,nx*p,ny*p,nz*p);push(b,...rb,-nx*p,-ny*p,-nz*p)}}
  // The ground, walls, tables, logs.
  for(const s of balls){
   const b=P[s[0]];rot(b.q,...s[1],A);const x=b.x[0]+A[0],y=b.x[1]+A[1],z=b.x[2]+A[2]
   env.touch(x,y,z,s[2],(nx,ny,nz,deep,held)=>{
    if(deep<=0)return;b.touch++;hits++;rot(b.q,...s[1],A);const r=[A[0]-nx*s[2],A[1]-ny*s[2],A[2]-nz*s[2]],W=bulk(b,...r,nx,ny,nz);unrot(b.q,...r,B);rot(b.pq,B[0],B[1],B[2],C)
    // Stop what comes in; what was inside already is let out slowly.
    const into=-((b.x[0]+r[0]-b.px[0]-C[0])*nx+(b.x[1]+r[1]-b.px[1]-C[1])*ny+(b.x[2]+r[2]-b.px[2]-C[2])*nz),p=min(deep,max(0,into)+(held?0:.0007+.02*max(0,deep-.05)))/W;push(b,...r,nx*p,ny*p,nz*p)
    // What touches the ground sticks to it, up to a point.
    unrot(b.q,...r,B);const lx=B[0],ly=B[1],lz=B[2];rot(b.pq,lx,ly,lz,C);let tx=b.x[0]+r[0]-b.px[0]-C[0],ty=b.x[1]+r[1]-b.px[1]-C[1],tz=b.x[2]+r[2]-b.px[2]-C[2];const u=tx*nx+ty*ny+tz*nz;tx-=u*nx;ty-=u*ny;tz-=u*nz;const L=hypot(tx,ty,tz);if(L>1e-7){const f=min(L/bulk(b,...r,tx/L,ty/L,tz/L),.72*p+.012*b.n*h);push(b,...r,-tx/L*f,-ty/L*f,-tz/L*f)}
   })
  }
  for(const b of P){for(let i=0;i<3;i++)b.v[i]=(b.x[i]-b.px[i])/h;qmul(b.q,conj(b.pq,qa),qb);const s=qb[3]<0?-2/h:2/h;b.o[0]=qb[0]*s;b.o[1]=qb[1]*s;b.o[2]=qb[2]*s;const g=1-(b.touch?2.6+calm+(o.ties?5:0):.35)*h;for(let i=0;i<3;i++){b.o[i]*=g;b.v[i]*=1-(b.touch?.9+calm:.05)*h}}
  // Flesh and sinew slow a joint down.
  for(const l of d.links){if(l.i===cut)continue;const a=P[l.a],b=P[l.b],k=min(.4,(LOOSE[l.kind]+(age<.6&&(l.kind==='back'||l.kind==='neck')?6*(1-age/.6):0))*h*2.2),x=(b.o[0]-a.o[0])*k,y=(b.o[1]-a.o[1])*k,z=(b.o[2]-a.o[2])*k,f=b.n/(a.n+b.n);for(const [i,q] of [[0,x],[1,y],[2,z]]){a.o[i]+=q*f;b.o[i]-=q*(1-f)}}
 }
 return hits
}
// Pairs of touching places that must stay apart: hands and elbows from the trunk, knees and feet from each other.
const SELF=[[9,4],[9,2],[9,0],[13,5],[13,3],[13,1],[8,4],[8,2],[12,5],[12,3],[10,2],[14,3],[10,3],[14,2],[15,18],[16,19],[16,18],[19,15],[10,15],[14,18],[9,13],[6,8],[6,12],[15,2],[18,3]]
export function shove(d,x,y,z,part=-1){d.parts.forEach((b,k)=>{const f=part<0?.85+.3*Math.random():k===part?1.7:.45;b.v[0]+=x*f;b.v[1]+=y*f;b.v[2]+=z*f;if(part===k||part<0){b.o[0]+=z*1.4*(Math.random()-.3);b.o[2]-=x*1.4*(Math.random()-.3);b.o[1]+=(Math.random()-.5)*2}})}
// Somebody tied draws the knees up and kicks out. What the legs gain the trunk loses.
export function wriggle(d,k){const o=[0,0,0];rot(d.parts[0].q,1,0,0,o);k*=1-.85*o[1]*o[1];for(const [i,f] of [[7,-1],[9,-1],[8,1.5],[10,1.5],[1,.3],[0,.25]])for(let j=0;j<3;j++)d.parts[i].o[j]+=o[j]*f*k}
export const partOf=i=>[0,1,2,1,3,4,1,5,6,0,7,8,0,9,10][i]??0
// Whoever lies bound may squirm, but does not turn round like a clock hand: the turning of the whole body about the vertical is taken out.
export function noSpin(d,k=1){
 let M=0,x=0,z=0,vx=0,vz=0;for(const b of d.parts){const m=b.n;M+=m;x+=b.x[0]*m;z+=b.x[2]*m;vx+=b.v[0]*m;vz+=b.v[2]*m}x/=M;z/=M;vx/=M;vz/=M
 let L=0,I=0;for(const b of d.parts){const m=b.n,rx=b.x[0]-x,rz=b.x[2]-z;L+=m*(rz*(b.v[0]-vx)-rx*(b.v[2]-vz));I+=m*(rx*rx+rz*rz)}
 const w=I>1e-6?L/I*k:0;for(const b of d.parts){b.v[0]-=w*(b.x[2]-z);b.v[2]+=w*(b.x[0]-x);b.o[1]-=w}
}
