import {v,sin,cos,min,max,hypot,rng,TAU,PI} from './core'
// Falling water. Sheets leave the lip in an arc like thrown stones, tear into
// threads on the way down and are gone in their own mist before they land.
// Twelve numbers for each corner: place; across, time in the air, layer; kind,
// size, seed; the way the spray is thrown (x, height, z). The shader does the rest.
export const cascadeVS=`
precision highp float;
attribute vec3 aPos,aN,aCol,aInfo;
uniform mat4 uVP;uniform vec3 uEye;uniform float uTime;
varying vec4 vAt;varying vec3 vWhat;varying float vFar,vLife;
void main(){
 vec3 p=aPos;vLife=1.;vAt=vec4(aN,aCol.y);vWhat=vec3(aCol.x,aCol.z,aInfo.y);
 if(aCol.x<.5){
  // The deeper it has dropped, the more it sways.
  float s=aN.y*aN.y;p.x+=s*.16*sin(uTime*1.7+aN.y*5.+aCol.z*3.);p.z+=s*.13*sin(uTime*1.3+aN.y*6.+aCol.z*5.);
 }else{
  vec3 right=normalize(vec3(uVP[0][0],uVP[1][0],uVP[2][0])),up=normalize(vec3(uVP[0][1],uVP[1][1],uVP[2][1]));
  float life=fract(uTime*(aCol.x<1.5?.13+.06*fract(aCol.z*7.3):.75)+aCol.z),R;vLife=life;
  if(aCol.x<1.5){
   // Vapour rolls outwards over the pool, then climbs and thins.
   float go=1.-(1.-life)*(1.-life);p.xz+=aInfo.xz*go;p.y+=aInfo.y*life*life;R=aCol.y*(.45+1.05*go);
  }else{p.xz+=aInfo.xz*life;p.y+=aInfo.y*life-3.1*life*life;R=aCol.y;}
  vec3 to=uEye-p;float d=length(to);p+=to*min(R*.75,d*.5)/d;
  p+=(right*aN.x+up*aN.y*(aCol.x<1.5?.86:1.7))*R;
 }
 vFar=length(p-uEye);gl_Position=uVP*vec4(p,1.);
}`
export const cascadeFS=`
precision highp float;
uniform float uTime,uNight;uniform vec3 uMist,uSun;
varying vec4 vAt;varying vec3 vWhat;varying float vFar,vLife;
float cell(vec2 i){i=mod(i,vec2(97.,89.));vec3 q=fract(vec3(i.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float soft(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(cell(i),cell(i+vec2(1.,0.)),f.x),mix(cell(i+vec2(0.,1.)),cell(i+vec2(1.,1.)),f.x),f.y);}
void main(){
 vec3 c;float a;
 if(vWhat.x<.5){
  float u=vAt.x,q=vAt.y,seed=vWhat.y*17.,wide=vAt.w;
  // One pattern falls with the water: q is time in the air, so it stretches by itself.
  float flow=(q*vWhat.z-uTime)*1.,x=u*wide+seed;
  float bend=.35*(soft(vec2(x*.9,flow*1.3))-.5);
  float big=soft(vec2((x+bend)*2.1,flow*2.2)),mid=soft(vec2((x+bend)*5.3+4.,flow*3.6)),thread=soft(vec2((x+bend*.6)*15.+9.,flow*2.7)),fine=soft(vec2(x*34.,flow*6.5));
  float water=big*.36+mid*.27+thread*.25+fine*.12;
  // A closed, glassy skin at the lip; strands further down; then only vapour.
  float open=mix(.12,.56,smoothstep(.02,.8,q)),body=smoothstep(open-.17,open+.15,water);
  float rim=1.-abs(u),torn=smoothstep(0.,mix(.16,.62,q),rim+(mid-.5)*mix(.12,.55,q));
  a=body*torn*mix(.93,.72,q)*(1.-smoothstep(.7,1.,q)*.8)*smoothstep(0.,.03,q);
  float white=smoothstep(.34,.68,water+.2*smoothstep(.0,.35,q));
  c=mix(vec3(.27,.44,.52),vec3(.86,.92,.95),white);
  c+=vec3(.10,.09,.07)*smoothstep(.62,.85,thread*.6+fine*.4)*(1.-uNight);
 }else if(vWhat.x<1.5){
  float r=length(vAt.xy),seed=vWhat.y*31.;
  vec2 p=vAt.xy*1.5+seed;p.y-=uTime*.22;
  float n=soft(p)*.55+soft(p*2.3+7.)*.3+soft(p*5.1)*.15;
  a=smoothstep(1.,.1,r+(n-.42)*.95)*smoothstep(0.,.16,vLife)*(1.-vLife)*(1.-vLife*.35)*.3;
  c=mix(vec3(.74,.82,.88),vec3(.93,.95,.95),smoothstep(.3,.7,n));
 }else{
  float r=length(vAt.xy);a=smoothstep(1.,.2,r)*.75*smoothstep(0.,.08,vLife)*(1.-smoothstep(.75,1.,vLife));c=vec3(.88,.94,.97);
 }
 c*=mix(vec3(1.),vec3(.2,.27,.42),uNight);
 c=mix(c,uMist,.55*(1.-exp(-vFar*.0065)));
 a=clamp(a*smoothstep(.3,1.6,vFar),0.,1.);if(a<.004)discard;
 gl_FragColor=vec4(c*a,a);
}`
export function cascadeData(FALLS){
 const out=[],put=(p,n,c,q)=>out.push(p.x,p.y,p.z,...n,...c,...q),r=rng(515)
 for(const f of FALLS){
  const H=f.top-f.foot,T=Math.sqrt(2*H/9.8),sx=-f.dz,sz=f.dx
  // Sheets, the slow ones close to the rock, the fast ones further out.
  for(const [share,speed,off,seed] of [[1.02,.62,0,.13],[.86,.85,-.12,.47],[.62,1.02,.2,.71],[.4,1.2,-.24,.93]]){
   const rows=20,cols=6,at=(i,j)=>{const q=i/rows,u=j/cols*2-1,w=f.w*share*(1+.5*q*q+.12*q),go=f.out*speed*(q+.07)*.93,side=off*f.w+u*w;return [v(f.x+f.dx*go+sx*side,f.top-H*q*q+.05*(1-q)-.03*u*u,f.z+f.dz*go+sz*side),[u,q,seed],[0,w,seed],[0,T,0]]}
   for(let i=0;i<rows;i++)for(let j=0;j<cols;j++)for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])put(...at(i+a,j+b))
  }
  const quad=(p,c,q)=>{for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])put(p,[a,b,0],c,q)}
  const X=f.x+f.dx*f.out*.95,Z=f.z+f.dz*f.out*.95,k=f.size
  // Mist: thick where the water lands, some already along the last third of the fall.
  for(let i=0;i<30;i++){const a=TAU*r(),e=(.5+1.9*r())*k,s=.3*k*r();quad(v(X+sin(a)*s*2+sx*(r()-.5)*f.w,f.foot+.15*k+.5*k*r(),Z+cos(a)*s*2+sz*(r()-.5)*f.w),[1,(1.1+1.1*r())*k,r()],[sin(a)*e+f.dx*1.1*k,(1.2+2.6*r())*k,cos(a)*e+f.dz*1.1*k])}
  for(let i=0;i<14;i++){const q=.66+.3*r(),e=r()*TAU;quad(v(f.x+f.dx*f.out*q+sx*(r()-.5)*f.w*2.2,f.top-H*q*q,f.z+f.dz*f.out*q+sz*(r()-.5)*f.w*2.2),[1,(.7+.7*r())*k,r()],[sin(e)*.9*k+f.dx*.7*k,-.9*k,cos(e)*.9*k+f.dz*.7*k])}
  for(let i=0;i<46;i++){const a=TAU*r(),e=(.7+1.7*r())*k;quad(v(X+sx*(r()-.5)*f.w*2,f.foot+.05,Z+sz*(r()-.5)*f.w*2),[2,.018+.022*r(),r()],[sin(a)*e,2.2+1.5*r(),cos(a)*e])}
 }
 return new Float32Array(out)
}
