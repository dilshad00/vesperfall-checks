import {v,UP,add,sub,scale,mix,tint,blend,rng,noise,clamp,lerp,smooth,TAU,PI,sin,cos,min,max,abs,floor,round,hypot} from './core'
import {MAT as M} from './mesh'
// The second way to grow leaves and grass (12.0). Leaves are sprigs cut out of a
// painted sheet and set all round a bough; grass is a dense stand of tufts between
// the old single blades. The player chooses both in the settings, each by itself,
// and the first way stays exactly as it was.
export const green={leaves:true,grass:true,fine:0,small:false,thin:false,rev:0}
// Everything grown inside f is grown the first way: it throws the shadows.
export function plainly(f){const was=green.leaves;green.leaves=false;try{return f()}finally{green.leaves=was}}
export function grown(fine,small,f){const a=green.fine,b=green.small;green.fine=fine;green.small=small;try{return f()}finally{green.fine=a;green.small=b}}
const polar=(a,r,y)=>v(sin(a)*r,y,cos(a)*r)
// ------------------------------------------------------------- the sheet
// Broad leaves, small leaves, and four stands of
// blades of which the last is wheat. Brightness only; the colour comes from the plant.
const PAD=.03
export const FIELD={broad:[0,0],small:[.5,0]}
const uv=([x,y],s,t)=>[x+.5*(PAD+(1-2*PAD)*s),y+.5*(PAD+(1-2*PAD)*t)]
const grey=b=>{b=clamp(round(b),0,255);return 'rgb('+b+','+b+','+b+')'}
function paintSprigs(q,ox,oy,S,seed,count,size,slim){
 const r=rng(seed),leaf=(x,y,a,L,b)=>{
  q.save();q.translate(x,y);q.rotate(a);const W=L*slim
  for(const s of [-1,1]){q.fillStyle=grey(b*(s>0?1:.8));q.beginPath();q.moveTo(0,0);q.bezierCurveTo(L*.18,s*W*.95,L*.66,s*W*.8,L,0);q.closePath();q.fill()}
  q.strokeStyle=grey(b*1.18);q.lineWidth=max(1,L*.035);q.beginPath();q.moveTo(L*.05,0);q.lineTo(L*.86,0);q.stroke();q.restore()}
 const c=S/2,list=[]
 for(let k=0;k<count;k++){const f=(k+.5)/count,a=k*2.39996+r()*.7,d=Math.sqrt(f)*S*.4*(.86+.2*r());list.push([c+cos(a)*d,c+sin(a)*d,a+(r()-.5)*2.1,S*size*(.72+.56*r()),f,r()])}
 // Twigs, then the leaves from the shade outwards into the light.
 q.lineCap='round';for(let k=0;k<9;k++){const a=k*TAU/9+r()*.5;q.strokeStyle=grey(62);q.lineWidth=S*.008;q.beginPath();q.moveTo(ox+c,oy+c);q.quadraticCurveTo(ox+c+cos(a+.3)*S*.2,oy+c+sin(a+.3)*S*.2,ox+c+cos(a)*S*.36,oy+c+sin(a)*S*.36);q.stroke()}
 for(const layer of [0,1,2])for(const [x,y,a,L,f,u] of list){if(floor(u*3)!==layer)continue;const m=L+S*.02;leaf(clamp(ox+x,ox+m,ox+S-m),clamp(oy+y,oy+m,oy+S-m),a,L,[92,152,208][layer]+44*((u*17)%1))}
}
function paintBlades(q,ox,oy,S,seed,corn){
 const r=rng(seed),n=corn?21:34
 for(let k=0;k<n;k++){const f=k/n,x=ox+S*(.1+.8*r()),H=S*(corn?.66+.16*r():(.42+.5*r())*(.82+.18*f)),lean=(r()-.5)*S*(corn?.14:.42),w=S*(corn?.0075:.011+.012*r()),b=(corn?150:104)+(corn?80:128)*f+20*r(),X=clamp(x+lean,ox+S*.05,ox+S*.95),Y=oy+S-H,mx=x+lean*.22,my=oy+S-H*.6
  const g=q.createLinearGradient(0,oy+S,0,Y);g.addColorStop(0,grey(b*.55));g.addColorStop(.5,grey(b*.9));g.addColorStop(1,grey(b*1.12));q.fillStyle=g
  q.beginPath();q.moveTo(x-w,oy+S);q.quadraticCurveTo(mx-w,my,X,Y);q.quadraticCurveTo(mx+w,my,x+w,oy+S);q.closePath();q.fill()
  if(corn){const a=Math.atan2(X-mx,my-Y);q.save();q.translate(X,Y);q.rotate(a);for(let e=6;e>=0;e--)for(const s of [-1,1]){q.fillStyle=grey(b*(s>0?1.12:.86));q.beginPath();q.ellipse(s*S*.0105,S*(.021*e-.05),S*.0105,S*.021,s*.42,0,TAU);q.fill();q.strokeStyle=grey(b);q.lineWidth=S*.0028;q.beginPath();q.moveTo(s*S*.012,S*(.021*e-.06));q.lineTo(s*S*.03,S*(.021*e-.115));q.stroke()}q.restore()}}
}
export function greenSheet(n){
 const c=document.createElement('canvas');c.width=c.height=n;const q=c.getContext('2d',{willReadFrequently:true}),h=n/2,e=n/4
 paintSprigs(q,0,0,h,4401,150,.088,.36);paintSprigs(q,h,0,h,7717,230,.064,.33)
 for(let k=0;k<4;k++){q.save();q.beginPath();q.rect(h+k%2*e,h+(k>>1)*e,e,e);q.clip();paintBlades(q,h+k%2*e,h+(k>>1)*e,e,311+k*97,k===3);q.restore()}
 return c
}
// Smaller pictures of the sheet, in which as much stays covered as in the large
// one. Without this, leaves thin out and trees grow bald with distance.
export function greenLevels(canvas){
 let n=canvas.width,a=canvas.getContext('2d').getImageData(0,0,n,n).data;const out=[],h0=n/2,want=[]
 const cells=[[0,0,2],[1,0,2],[2,2,4],[3,2,4],[2,3,4],[3,3,4]]
 const share=(d,N,[x,y,k],t)=>{const s=N/k;let c=0;for(let j=y*s;j<(y+1)*s;j++)for(let i=x*s;i<(x+1)*s;i++)c+=d[(j*N+i)*4+3]>=t;return c/s/s}
 for(const c of cells)want.push(share(a,n,c,128))
 while(n>1){
  const N=n/2,b=new Uint8Array(N*N*4)
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let r=0,w=0;for(const k of [(2*y*n+2*x)*4,(2*y*n+2*x+1)*4,((2*y+1)*n+2*x)*4,((2*y+1)*n+2*x+1)*4]){r+=a[k]*a[k+3];w+=a[k+3]}const o=(y*N+x)*4;b[o]=b[o+1]=b[o+2]=w?r/w:120;b[o+3]=w/4}
  if(N>=16)for(const [i,c] of cells.entries()){let lo=8,hi=200;for(let k=0;k<7;k++){const t=(lo+hi)/2;if(share(b,N,c,t)>want[i])lo=t;else hi=t}const f=128/((lo+hi)/2),s=N/c[2];for(let y=c[1]*s;y<(c[1]+1)*s;y++)for(let x=c[0]*s;x<(c[0]+1)*s;x++){const o=(y*N+x)*4+3;b[o]=min(255,b[o]*f)}}
  out.push({n:N,data:b});a=b;n=N
 }
 return out
}
// ------------------------------------------------------------- leaves
const side=(d,t)=>{const a=abs(d.y)<.9?v(d.z,0,-d.x).normalize():v(1,0,0),b=v().crossVectors(d,a);return a.multiplyScalar(cos(t)).addScaledVector(b,sin(t))}
function sprig(m,c,face,size,turn,shade,field,tall=1){
 const a=side(face,turn).multiplyScalar(size),b=v().crossVectors(face,a).multiplyScalar(tall),j=m.count
 for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=v(c.x+a.x*x+b.x*y,c.y+a.y*x+b.y*y,c.z+a.z*x+b.z*y),[n,col]=shade(p),[s,t]=uv(field,x*.5+.5,y*.5+.5);m.vertex(p,n,col,M.frond,t,s)}
 m.i.push(j,j+1,j+2,j,j+2,j+3)
}
// One ball of leaves. Light and dark follow its roundness, not the single card, so
// a crown reads as soft heaps with lit tops and deep hollows.
export function tuft(m,p,R,H,color,share=1){
 const r=rng((p.x*26151+p.z*18629+p.y*42841)|0),f=min(3,green.fine),N=max(3,round([24,16,9,6][f]*clamp(.42+.5*R,.5,1.35)*share)),field=green.small?FIELD.small:FIELD.broad,big=(.2+.36*R)*[1,1.08,1.24,1.4][f],o=r()*TAU
 const lit=blend(color,0xd8d84a,.16),shade=deep=>q=>{const X=(q.x-p.x)/R,Y=(q.y-p.y)/H,Z=(q.z-p.z)/R;return [v(X,Y+.42,Z).normalize(),tint(blend(color,lit,smooth(0,1.1,Y)),deep*lerp(.5,1.34,smooth(-1.15,1.15,Y)))]}
 for(let i=0;i<N;i++){
  const y=1-2*(i+.5)/N,s=Math.sqrt(max(0,1-y*y)),a=o+i*2.39996,d=v(sin(a)*s,y,cos(a)*s),inner=N>5&&i%4===3,k=inner?.34:[.76,.74,.68,.62][f]+.2*r()
  const c=v(p.x+d.x*R*k,p.y+d.y*H*k,p.z+d.z*R*k),j=v(r()-.5,r()-.5,r()-.5),face=i%3===2?side(d,r()*TAU):add(d,scale(j,1.25)).normalize()
  sprig(m,c,face,big*(.82+.36*r()),r()*TAU,shade((inner?.56:1)*(.88+.26*r())),field)
 }
}
// A hanging strand, for willows: from a, falling by L.
export function strand(m,s,out,L,w,sideways,n,col,J){
 for(let j=0;j<J;j++){const at=f=>add(add(s,scale(out,sin(f*1.7))),v(0,-L*f,0)),f0=j/J,f1=(j+1.12)/J,a=at(f0),b=at(f1),W=scale(sideways,2.3*(1-.4*f0)),k=m.count
  for(const [q,x,t,c] of [[a,-1,0,.78],[a,1,0,.92],[b,1,1,1.12],[b,-1,1,1]]){const [u,z]=uv(FIELD.small,.5+.3*x,t);m.vertex(x<0?sub(q,W):add(q,W),n,tint(col,c*(.8+.3*(j+t)/J)),M.frond,z,u)}
  m.i.push(k,k+1,k+2,k,k+2,k+3)}
}
// ------------------------------------------------------------- grass
// A tuft is one card with a painted stand of blades. The corners carry which stand
// it is, whether they are up or down, and how far they may bend.
export function stand(m,x,y0,y1,z,a,w,h,kind,tone,lean=.12){
 const s=polar(a,w/2,0),d=polar(a+PI/2,h*lean,0),flip=(x*7.3+z*3.1)%1>.5,n=v(d.x*1.4,1,d.z*1.4).normalize(),j=m.count,K=kind*4
 m.vertex(v(x-s.x,y0-.05,z-s.z),n,tone,M.tuft,K+(flip?1:0),0);m.vertex(v(x+s.x,y1-.05,z+s.z),n,tone,M.tuft,K+(flip?0:1),0)
 m.vertex(v(x+s.x+d.x,y1+h,z+s.z+d.z),n,tone,M.tuft,K+2+(flip?0:1),h*.8);m.vertex(v(x-s.x+d.x,y0+h,z-s.z+d.z),n,tone,M.tuft,K+2+(flip?1:0),h*.8)
 m.i.push(j,j+1,j+2,j,j+2,j+3)
}
export const lushTones={open:[0x45652a,0x8f9f38],street:[0x35602f,0x84a03e],coast:[0x4f7c44,0xa9ae5c],wheat:[0xa87628,0xd2a444]}
export const meadowTone=(pair,x,z,u)=>blend(...pair,clamp(.62*noise(x*.13+5,z*.13-9)+.5*noise(x*.6,z*.6)-.16+.3*u))
// Tufts for a square of ground, S metres wide. free() says where grass may stand,
// ground() how high the earth is; both are only asked at the corners of a net.
export function sward(m,{x0,z0,S,count,seed,free,ground,tone,high,wide,kind=u=>floor(u*2.999),net=.5}){
 // The setting Low is for weak phones: fewer tufts, each a little wider.
 if(green.thin){count=round(count*.55);wide*=1.3}
 const r=rng(seed),G=round(S/net),N=G+1,ok=new Uint8Array(N*N),Y=new Float32Array(N*N)
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=x0+i*net,z=z0+j*net;if(ok[j*N+i]=free(x,z)?1:0)Y[j*N+i]=ground(x,z)}
 const at=(x,z)=>{const a=clamp((x-x0)/net,0,G-.001),b=clamp((z-z0)/net,0,G-.001),i=floor(a),j=floor(b),u=a-i,w=b-j,k=j*N+i;return ok[k]&&ok[k+1]&&ok[k+N]&&ok[k+N+1]?lerp(lerp(Y[k],Y[k+1],u),lerp(Y[k+N],Y[k+N+1],u),w):null}
 // Every tuft has a small square of its own: the same number covers the ground without holes.
 const Q=Math.ceil(Math.sqrt(count)),cell=S/Q
 for(let k=0;k<Q*Q;k++){
  const x=x0+(k%Q+.04+.92*r())*cell,z=z0+(floor(k/Q)+.04+.92*r())*cell,a=r()*TAU,u=r(),q=r(),g=at(x,z);if(g===null)continue
  // Bare rock shows where it is steep; grass thins out towards it instead of clinging on as strokes.
  {const i=min(G-1,floor((x-x0)/net)),j=min(G-1,floor((z-z0)/net)),c=j*N+i,steep=hypot(Y[c+1]-Y[c],Y[c+N]-Y[c])/net;if(steep>.62&&u<(steep-.62)*3.2)continue}
  let w=wide*(.8+.45*q);const dx=sin(a)*w/2,dz=cos(a)*w/2;let l=at(x-dx,z-dz),R=at(x+dx,z+dz)
  if(l===null||R===null||abs(l-R)>w){w*=.45;l=at(x-dx*.45,z-dz*.45);R=at(x+dx*.45,z+dz*.45);if(l===null||R===null)continue}
  const h=high(x,z,u);if(h>.03)stand(m,x,l,R,z,a,w,h,kind(q),tone(x,z,u))
 }
}
