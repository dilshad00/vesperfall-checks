import {Mesh} from './mesh'
import {PI,TAU,rng,min,max,floor,hypot} from './core'
// How water looks. One program for rivers, lakes, floods and puddles.
//   mode 0  a sheet with its own depth in every point (rivers, lakes)
//   mode 1  land far away: ground and hollows are fixed, uBrim says how full they are
//   mode 2  the water round the traveller, read from a picture of the cells
// The scene behind is copied first. Water bends it, swallows its light a little
// more with every centimetre, and mirrors what stands beyond it.
const RINGS=`uniform vec4 uRing,uRing2;
float ringOf(vec2 at,vec4 r){if(r.w<=0.)return 0.;float d=length(at-r.xy)-r.z*5.5,e=d/(1.8+.35*r.z);return .62*r.w*exp(-r.z*.32)*sin(d*1.25+1.57)*exp(-e*e)*min(1.,r.z*4.);}
vec2 ringTilt(vec2 p){if(uRing.w<=0.&&uRing2.w<=0.)return vec2(0.);float a=ringOf(p,uRing)+ringOf(p,uRing2);return -vec2(ringOf(p+vec2(.25,0.),uRing)+ringOf(p+vec2(.25,0.),uRing2)-a,ringOf(p+vec2(0.,.25),uRing)+ringOf(p+vec2(0.,.25),uRing2)-a)*4.;}
`
export {RINGS}
export const waterVS=`
precision highp float;
attribute vec3 aPos,aN,aCol,aInfo;
uniform mat4 uVP;uniform vec3 uEye,uStep;uniform float uTint;uniform vec3 uBrim;uniform sampler2D uSky;uniform float uTime;uniform vec4 uAir;
// The ring that runs out from an explosion on the water: x, z, age, size (waves.js).
uniform vec4 uRing,uRing2;
float ringOf(vec2 at,vec4 r){if(r.w<=0.)return 0.;float d=length(at-r.xy)-r.z*5.5,e=d/(1.8+.35*r.z);return .62*r.w*exp(-r.z*.32)*sin(d*1.25+1.57)*exp(-e*e)*min(1.,r.z*4.);}
varying vec3 vPlace;varying vec4 vFlow;varying float vDeep;
void main(){
 vec3 p=aPos;vDeep=aInfo.z;vFlow=vec4(aCol.xyz,0.);float lift=.012;
 if(uTint>1.5){
  p=vec3(uStep.x+aPos.x*.3,0.,uStep.z+aPos.z*.3);vec4 q=texture2D(uSky,p.xz/38.4);
  p.y=q.x+uStep.y;vDeep=q.y;vFlow=vec4(q.zw,0.,1.);lift=.03;
 }else if(uTint>.5){
  float level=aN.y>.5?uBrim.y-aPos.y:-1.,d=max(aN.x-uBrim.x,level);if(aN.z>.5&&d<.6)d=-.12;
  p.y+=max(.018,level);vDeep=d;vFlow=vec4(level>0.?1.:0.,0.,0.,level>0.?.35:1.);lift=.045;
 }else {
  p.y-=uStep.y*(uStep.x>0.?1.-smoothstep(uStep.x-38.,uStep.x,p.x):1.);
  // Small waves, higher in a storm; none on a brook.
  float wide=smoothstep(.1,.9,aInfo.z)*(1.-smoothstep(.3,.6,aCol.z));p.y+=wide*.034*(1.+2.6*uAir.x)*(sin(p.x*.9+p.z*.5-uTime*1.5)+.6*sin(-p.x*.6+p.z*1.15-uTime*1.9))+smoothstep(.05,.6,aInfo.z)*(ringOf(p.xz,uRing)+ringOf(p.xz,uRing2));
  // A stream bends down over the bank where the lake or the river has sunk.
  if(uStep.z>0.)p.y-=uStep.z*(1.-smoothstep(.93,1.05,length((p.xz-vec2(62.,-58.))/vec2(20.,14.5))));
  if(uStep.x<0.)p.y+=uStep.x*(1.-smoothstep(3.6,5.4,abs(p.z+24.25-sin(.222*p.x)*.94)));
 }
 // Thin water and the ground below it are almost one plane. Seen from far away
 // they would flicker through each other, so the water comes a little nearer.
 vec3 way=uEye-p;float l=length(way);p+=way*min(.3,lift*(1.+.03*l)/max(.3,abs(way.y)));
 vPlace=p;gl_Position=uVP*vec4(p,1.);
}`
export const waterFS=`
precision highp float;
uniform sampler2D uMap,uGrain,uPool,uSky,uBrush;uniform mat4 uVP;
uniform vec3 uEye,uSun,uMist,uPoolAt;uniform vec4 uAir,uCut,uNook;uniform vec2 uField;
uniform float uTime,uNight,uTint,uStand,uRush,uAlpine;
varying vec3 vPlace;varying vec4 vFlow;varying float vDeep;
// The picture of the cells, rounded off: its shores have no corners.
vec4 cells(vec2 p){vec2 q=fract(p/.3),c=(q*(q-1.)+.5)/128.,u=p/38.4;return (texture2D(uSky,u-c)+texture2D(uSky,u+c)+texture2D(uSky,vec2(u.x-c.x,u.y+c.y))+texture2D(uSky,vec2(u.x+c.x,u.y-c.y)))*.25;}
float far(vec2 u){float a=texture2D(uMap,u).a;return a*a*40.;}
// Rings of single raindrops: every cell of a grid has its own drop and its own beat.
${RINGS}vec2 rings(vec2 p,float t){vec2 c=floor(p);float h=fract(sin(dot(c,vec2(12.99,78.23)))*43758.5),k=t*1.25+h*7.,a=fract(k);vec2 o=vec2(fract(h*91.7+floor(k)*.37),fract(h*57.3+floor(k)*.71))*.5+.25,d=p-c-o;float r=length(d),e=(r-a*.42)*26.;return d/max(.02,r)*sin(e)*exp(-e*e*.16)*(1.-a)*(1.-smoothstep(.2,.25,max(abs(d.x),abs(d.y))-.2));}
void main(){
 vec2 w=vPlace.xz;float deep=vDeep,rough=vFlow.z,soil=vFlow.w,cover=1.;vec2 flow=vFlow.xy;
 if(uTint>1.5){
  vec2 e=min(w-uNook.xy,uNook.zw-w);cover=smoothstep(.1,1.8,min(e.x,e.y));
  vec4 q=cells(w);deep=q.y;flow=q.zw;rough=max(texture2D(uBrush,w/38.4).r*1.25*smoothstep(.015,.08,deep),clamp((length(flow)-2.3)*.28,0.,.5)*smoothstep(.08,.35,deep));
 }else if(uCut.z>uCut.x){vec2 e=min(w-uCut.xy,uCut.zw-w);if(min(e.x,e.y)>1.8)discard;}
 // A wet rim runs round every puddle.
 float film=step(.5,uTint),edge=mix(smoothstep(-.012,.03,deep),smoothstep(-.001,.02,deep),film),rim=film*smoothstep(-.03,-.002,deep);
 if(max(edge,rim)*cover<.01)discard;
 vec3 way=uEye-vPlace;float whole=length(way),dist=max(.3,whole-uStand);vec3 view=way/whole;
 // Small waves: slopes of a sum of many sines, carried along by the current in
 // two overlapping phases, so that they stream without being stretched.
 float speed=length(flow),froth=clamp(rough,0.,.95),a0=fract(uTime*.31),a1=fract(uTime*.31+.5),w0=1.-abs(a0*2.-1.);vec2 run=flow*3.2;
 mat2 turn=mat2(.8,.6,-.6,.8);
 vec4 n0=texture2D(uGrain,(w-run*(a0-.5))*.31),n1=texture2D(uGrain,(w-run*(a1-.5))*.31+.37);
 vec4 m0=texture2D(uGrain,turn*(w-run*(a0-.5))*.93),m1=texture2D(uGrain,turn*(w-run*(a1-.5))*.93+.61);
 vec4 c0=texture2D(uGrain,w*.17+vec2(uTime*.012,uTime*.017)),c1=texture2D(uGrain,turn*w*.62-vec2(uTime*.031,-uTime*.022));
 vec4 big=mix(n1,n0,w0)*2.-1.,small=mix(m1,m0,w0)*2.-1.;vec2 calm=(c0.xy+c1.xy-1.)*2.;
 float open=smoothstep(.02,.5,deep),wind=.35+.65*uAir.x;
 vec2 slope=calm*mix(.014,.11,open)*wind+(big.xy*.10+small.xy*.07)*min(1.,speed*.7)*mix(.35,1.,open)+(big.xy*.3+small.xy*.28)*rough;
 vec3 ring=vec3(0.);
 if(uPoolAt.z>0.){vec2 q=(w-uPoolAt.xy)/uPoolAt.z,e=smoothstep(vec2(0.),vec2(.08),q)*smoothstep(vec2(0.),vec2(.08),1.-q);if(e.x*e.y>0.)ring=(texture2D(uPool,q).xyz-.502)*2.*e.x*e.y;}
 slope+=ring.xy*.8/(1.+1.5*length(ring.xy));
 // The waves themselves catch the light, and so does the ring of an explosion.
 if(uTint<.5){float k=smoothstep(.1,.9,deep)*(1.-smoothstep(.3,.6,rough))*.034*(1.+2.6*uAir.x),a=cos(w.x*.9+w.y*.5-uTime*1.5),b=.6*cos(-w.x*.6+w.y*1.15-uTime*1.9);slope-=k*vec2(.9*a-.6*b,.5*a+1.15*b)*1.6;slope+=ringTilt(w)*.8*smoothstep(.05,.6,deep);}
 float drip=uRush*(1.-smoothstep(9.,17.,dist));if(drip>.01)slope+=(rings(w*2.3,uTime)+rings(turn*w*3.1+4.7,uTime*1.13))*.16*drip;
 vec3 n=normalize(vec3(slope.x,1.,slope.y));if(uEye.y<vPlace.y)n.y=-n.y;
 float facing=clamp(dot(n,view),.0,1.),fres=.02+.98*pow(1.-facing,5.);
 // Light in the water. Red goes first in a clear river; rain water carries soil.
 float light=mix(1.,.3,uNight)*mix(1.,.85,uAir.x),d=max(0.,deep),through=(d*(1.-.25*film)+.05*film)*(1.+.3/max(.35,view.y));soil*=.1;
 // Turquoise over a pale bed, teal at a man's depth, dark blue below: a clear bay.
 vec3 thirst=mix(vec3(1.5,.42,.25),vec3(1.7,1.5,1.7),soil),glow=mix(mix(vec3(.10,.40,.50),vec3(.035,.29,.41),smoothstep(.2,1.1,d)),vec3(.03,.165,.29),smoothstep(.9,3.6,d));glow=mix(glow,vec3(.2,.2,.15),soil)*light;
 vec3 left=exp(-thirst*through),under=vec3(0.);vec2 uv=gl_FragCoord.xy*uField;float copy=step(.5,uAlpine);
 if(copy>.5){
  vec2 bend=(uVP*vec4(n.x,0.,n.z,0.)).xy*min(.16,.03+d*.45)/max(.7,whole),u=clamp(uv-bend,vec2(.002),vec2(.998));
  // What stands in front of the water must not be bent into it.
  if(far(u)<dist-.12-.05*dist)u=uv;under=texture2D(uMap,u).rgb;
  // Wet ground is darker. On the bed of a sunny river the light plays.
  under*=mix(1.,.84,max(rim,film*edge));
  float play=pow(clamp(1.-abs(c1.z-small.z*.5-.5)*2.4,0.,1.),5.);under*=1.+.55*play*open*(1.-smoothstep(.5,1.8,d))*(1.-uNight)*(1.-uAir.x)*(1.-soil);
 }
 // The mirror: sky first, then whatever the ray meets in the picture.
 vec3 rd=reflect(-view,n);rd.y=abs(rd.y)+.01;
 vec3 sky=mix(uMist*1.02,mix(vec3(.42,.6,.76),uMist*.9,uAir.x*.8)*mix(1.,.3,uNight),smoothstep(.05,.75,rd.y))*mix(1.,.8,uAir.x);
 if(copy>.5&&fres>.05&&dist<45.){
  float reach=.45+.07*dist,t=reach;vec2 last=uv;float hit=0.;
  for(int i=0;i<9;i++){
   vec3 p=vPlace+rd*t;vec4 s=uVP*vec4(p,1.);if(s.w<.1)break;vec2 u=s.xy/s.w*.5+.5;if(u.x<0.||u.x>1.||u.y>1.||u.y<0.)break;last=u;
   float z=far(u),k=max(.3,distance(uEye,p)-uStand);if(z<39.&&z<k+.05&&z>k-.8-reach*1.6){hit=1.;break;}
   t+=reach;reach*=1.6;
  }
  vec4 seen=texture2D(uMap,last);vec2 e=smoothstep(vec2(0.),vec2(.09),last)*smoothstep(vec2(0.),vec2(.09,.3),1.-last);
  sky=mix(sky,seen.rgb,e.x*e.y*hit*.9);
 }
 fres*=mix(.55,1.,smoothstep(0.,.03,d));
 // The sun breaks on the finest waves only, into many small sparks.
 vec2 fine=(texture2D(uGrain,w*2.3+vec2(uTime*.11,-uTime*.07)).xy+texture2D(uGrain,turn*w*3.7-vec2(uTime*.09,-uTime*.13)).xy-1.)*.22;
 vec3 h=normalize(view+uSun),nf=normalize(n+vec3(fine.x,0.,fine.y)*open);float spark=smoothstep(.9965,.9995,dot(nf,h))*1.7*(1.-.93*uAir.x)*smoothstep(.0,.05,d);
 vec3 shine=sky+mix(vec3(1.,.86,.62),vec3(.6,.75,1.),uNight)*spark/max(.12,fres);shine=min(shine,vec3(1.25)/max(.2,fres));
 // White water where it breaks, and a thin line of lather on the ring crests.
 float lather=(big.a+small.a)*.28+.5,foam=smoothstep(1.1-froth,1.45-froth,lather)*step(.03,froth);foam*=.3+.7*smoothstep(.25,.8,lather);foam=clamp(max(foam*.95,smoothstep(.55,1.2,length(ring.xy))*.3*smoothstep(.3,.7,lather)),0.,1.);
 vec3 white=vec3(.9,.95,.95)*mix(1.,.34,uNight)*mix(1.,.72,uAir.x);
 float veil=min(.95,1.-exp2(-dist*dist*.00003-dist*.0024));
 vec3 col;float alpha;
 if(copy>.5){col=mix(under*left+glow*(1.-left),shine,fres);col=mix(under,col,edge);col=mix(col,white,foam*edge);col=mix(col,uMist,veil*edge);alpha=max(edge,rim)*cover;}
 else{float a=1.-dot(left,vec3(.3333));float own=a*(1.-fres)+fres;col=(glow*a*(1.-fres)+shine*fres)/max(.01,own);col=mix(col,white,foam);col=mix(col,uMist,veil);alpha=max(own,foam)*edge*cover;}
 gl_FragColor=vec4(col,alpha);
}`
// Slopes in red and green, height in blue, lather in alpha. A sum of sines with
// whole numbers of waves repeats without a seam.
export function waveMap(){
 const N=128,r=rng(7341),out=new Uint8Array(N*N*4),A=[new Float32Array(N*N),new Float32Array(N*N),new Float32Array(N*N),new Float32Array(N*N)]
 for(let k=0;k<62;k++){
  const lace=k>=40,a=r()*TAU,l=lace?6+13*r():2+11*r()**1.6,x=Math.round(Math.sin(a)*l),y=Math.round(Math.cos(a)*l),q=hypot(x,y);if(q<1)continue
  const amp=lace?q**-.35:q**-1.9,ph=r()*TAU,S=new Float32Array(N),C=new Float32Array(N);for(let i=0;i<N;i++){S[i]=Math.sin(TAU*i/N+ph)*amp;C[i]=Math.cos(TAU*i/N+ph)*amp}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N+i,p=(x*i+y*j)&(N-1);if(lace)A[3][o]+=S[p];else{A[0][o]-=C[p]*x;A[1][o]-=C[p]*y;A[2][o]+=S[p]}}
 }
 for(let c=0;c<4;c++){let s=0;for(const q of A[c])s+=q*q;const g=(c===3?46:40)/Math.sqrt(s/N/N);for(let o=0;o<N*N;o++)out[o*4+c]=max(0,min(255,128+A[c][o]*g))}
 return out
}
export const GRID=128,PATCH=8
// The points of the near water, and its triangles in patches of eight by eight.
function gridOf(){
 const N=GRID,v=new Float32Array(N*N*3),I=new Uint16Array(N*N*6);for(let j=0;j<N;j++)for(let i=0;i<N;i++){v[(j*N+i)*3]=i;v[(j*N+i)*3+2]=j}
 let o=0;for(let b=0;b<N/PATCH;b++)for(let a=0;a<N/PATCH;a++)for(let j=b*PATCH;j<(b+1)*PATCH;j++)for(let i=a*PATCH;i<(a+1)*PATCH;i++){const q=j*N+i,s=i<N-1&&j<N-1;I[o++]=q;I[o++]=s?q+N:q;I[o++]=s?q+N+1:q;I[o++]=q;I[o++]=s?q+N+1:q;I[o++]=s?q+1:q}
 return {v,I}
}
export class WaterPaint{
 constructor(g){
  this.g=g;this.waves=g.createTexture();g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,this.waves);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,128,128,0,g.RGBA,g.UNSIGNED_BYTE,waveMap());g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.generateMipmap(g.TEXTURE_2D)
  // Without half floats that can be filtered, the near water is drawn like the far one.
  this.fine=!!g.RGBA16F&&g.getParameter(g.MAX_VERTEX_TEXTURE_IMAGE_UNITS)>0;if(!this.fine)return
  this.cells=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.cells);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,GRID,GRID,0,g.RGBA,g.HALF_FLOAT,null);for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR)
  this.foam=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.foam);g.texImage2D(g.TEXTURE_2D,0,g.R8,GRID,GRID,0,g.RED,g.UNSIGNED_BYTE,null);for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR)
  const q=gridOf();this.v=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.v);g.bufferData(g.ARRAY_BUFFER,q.v,g.STATIC_DRAW);this.i=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.i);g.bufferData(g.ELEMENT_ARRAY_BUFFER,q.I,g.STATIC_DRAW)
 }
 // Before the first water of a frame: the uniforms that all of it shares.
 ready(r,q){
  const g=this.g,c=r.cam.position,t=r.post,copy=t?r.pondOf():null
  if(copy?.copy){g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,copy.copy);g.copyTexSubImage2D(g.TEXTURE_2D,0,0,0,0,0,copy.W,copy.Q)}
  g.activeTexture(g.TEXTURE5);g.bindTexture(g.TEXTURE_2D,this.waves);if(this.fine){g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,this.foam);g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,this.cells)}
  g.useProgram(q.program);g.uniform1i(q.Map,7);g.uniform1i(q.Grain,5);g.uniform1i(q.Sky,4);g.uniform1i(q.Pool,6);g.uniform1i(q.Brush,3)
  g.uniformMatrix4fv(q.VP,false,r.vp.elements);g.uniform3f(q.Eye,c.x,c.y,c.z);g.uniform3f(q.Sun,r.sun.x,r.sun.y,r.sun.z);g.uniform3fv(q.Mist,r.mist);g.uniform1f(q.Night,r.night);g.uniform1f(q.Time,r.time%2000);g.uniform1f(q.Stand,r.stand||0)
  g.uniform4f(q.Air,r.air.storm,r.air.wet,r.air.flash,r.air.fog);g.uniform1f(q.Rush,r.air.rain??0);for(let i=0;i<2;i++){const s=r.rings?.[i],at=i?q.Ring2:q.Ring;if(at)g.uniform4f(at,s?s.x:0,s?s.z:0,s?r.time-s.born:0,s?s.size:0)}g.uniform1f(q.Alpine,copy?.copy?1:0);g.uniform2f(q.Field,1/(t?.width||r.canvas.width),1/(t?.height||r.canvas.height));const p=r.pool2&&r.pool2At;g.uniform3f(q.PoolAt,...(p||[0,0,0]))
 }
 draw(r,q,{mesh,field}){
  const g=this.g
  if(!field){
   const type=r.bind(mesh),b=mesh.brim;g.uniform3f(q.Step,mesh.mouth||0,mesh.sink||0,mesh.lake||0);g.uniform1f(q.Tint,b?1:0);g.uniform4fv(q.Cut,mesh.cut||[0,0,0,0]);if(b)g.uniform3f(q.Brim,b.brim,b.level,0)
   g.drawElements(g.TRIANGLES,mesh.i.length,type,0);r.calls++;r.tris+=mesh.i.length/3;return
  }
  if(!this.fine)return this.plain(r,q,field)
  g.activeTexture(g.TEXTURE4);g.texSubImage2D(g.TEXTURE_2D,0,0,0,GRID,GRID,g.RGBA,g.FLOAT,field.data);g.activeTexture(g.TEXTURE3);g.texSubImage2D(g.TEXTURE_2D,0,0,0,GRID,GRID,g.RED,g.UNSIGNED_BYTE,field.foam)
  g.uniform1f(q.Tint,2);g.uniform3f(q.Step,field.x,field.y,field.z);g.uniform4fv(q.Nook,field.edge);g.uniform4f(q.Cut,0,0,0,0)
  g.bindBuffer(g.ARRAY_BUFFER,this.v);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.i);g.vertexAttribPointer(0,3,g.FLOAT,false,12,0);for(let j=1;j<4;j++)g.disableVertexAttribArray(j)
  const n=GRID/PATCH,S=PATCH*PATCH*6;for(let b=0;b<n;b++)for(let a=0;a<n;a++)if(field.wet[b*n+a]){let e=a;while(e<n&&field.wet[b*n+e])e++;g.drawElements(g.TRIANGLES,(e-a)*S,g.UNSIGNED_SHORT,(b*n+a)*S*2);r.calls++;r.tris+=(e-a)*S/3;a=e}
  for(let j=1;j<4;j++)g.enableVertexAttribArray(j)
 }
 // Old cards cannot read the picture of the cells: there every point carries its own numbers.
 plain(r,q,f){
  const N=GRID;let m=this.mesh;if(!m){m=this.mesh=new Mesh();m.live=true;for(let j=0;j<N;j++)for(let i=0;i<N;i++){m.vertex({x:0,y:0,z:0},{x:0,y:1,z:0},[0,0,0],34,1,0);if(i&&j){const k=j*N+i;m.i.push(k-N-1,k-1,k,k-N-1,k,k-N)}}m.pack()}
  const x0=Math.round(f.x/.3-.5),z0=Math.round(f.z/.3-.5);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=(j*N+i)*12,k=(((z0+j)&(N-1))*N+((x0+i)&(N-1)))*4;m.v[o]=f.x+i*.3;m.v[o+1]=f.data[k]+f.y;m.v[o+2]=f.z+j*.3;m.v[o+6]=f.data[k+2];m.v[o+7]=f.data[k+3];m.v[o+11]=i&&j&&i<N-1&&j<N-1?f.data[k+1]:-.1}
  m.stamp=(m.stamp||0)+1;this.draw(r,q,{mesh:m})
 }
 done(r){const g=this.g;g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,r.needles);g.activeTexture(g.TEXTURE5);g.bindTexture(g.TEXTURE_2D,r.peopleMap);g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,r.farMap.color);g.activeTexture(g.TEXTURE0)}
}
