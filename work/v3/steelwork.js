import data from '../art/blade.bin'
import colour from '../art/steel-a.webp'
import relief from '../art/steel-b.webp'
import {Mesh} from './mesh'
import {swordOf,stormSword,STORMBLADE} from './swords'
// The traveller's sword and its scabbard: a real thing that was modelled and photographed (Ornate Medieval
// Dagger, Poly Haven, CC0), drawn out to a sword by art-tools/convert-sword.py. They are drawn by a
// shader of their own (render.js renderSteel): polished steel is mostly what it reflects.
const made=new Map()
let buffer
function part(name,tier){
 buffer??=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)
 const size=new DataView(buffer).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size))),[o,n,c]=head[name],at=4+size+o,P=new Int16Array(buffer,at,n*3),a1=at+n*6+(n*6%4?4-n*6%4:0),N=new Int8Array(buffer,a1,n*4),U=new Uint16Array(buffer,a1+n*4,n*2),I=new Uint16Array(buffer,a1+n*8,c),m=new Mesh()
 for(let k=0;k<n;k++)m.v.push(P[k*3]/20000,P[k*3+1]/20000,P[k*3+2]/20000,N[k*4]/127,N[k*4+1]/127,N[k*4+2]/127,U[k*2]/65535,U[k*2+1]/65535,tier,6,0,1)
 m.i=Array.from(I);m.pack();m.steel=true;return m
}
export const steelImages=[colour,relief]
export function fineSword(tier=0){if(tier===STORMBLADE){if(!made.has('storm')){const m=stormSword(true);m.plain=stormSword(false);m.steel=true;made.set('storm',m)}return made.get('storm')}const k='s'+tier;if(!made.has(k)){const m=part('sword',tier);m.plain=swordOf(tier);made.set(k,m)}return made.get(k)}
export function fineScabbard(plain){if(!made.has('c')){const m=part('scabbard',0);m.plain=plain();made.set('c',m)}return made.get('c')}
// ------------------------------------------------------------- the shader (WebGL 2)
export const steelVS=`#version 300 es
in vec3 aPos;in vec3 aN;in vec3 aCol;uniform mat4 uVP,uModel;out vec3 vP,vN;out vec2 vUv;flat out float vTier;out float vY;
void main(){vec4 p=uModel*vec4(aPos,1.);vP=p.xyz;vN=mat3(uModel)*aN;vUv=aCol.xy;vTier=aCol.z;vY=aPos.y;gl_Position=uVP*p;}`
export const steelFS=`#version 300 es
precision highp float;in vec3 vP,vN;in vec2 vUv;flat in float vTier;in float vY;out vec4 ink;
uniform sampler2D uColour,uRelief;uniform vec3 uEye,uSun,uMist,uFire;uniform float uNight,uShade,uTint,uFog,uHeat,uIn,uTime;
float speck(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
// What a mirror sees: a bright band of sky over a dark line of woods, warm ground, clouds as soft bars.
vec3 world(vec3 d,float rough){
 float az=atan(d.x,d.z),soft=mix(.03,.4,rough),wood=.07+.045*sin(az*5.)+.03*sin(az*13.+1.)+.02*sin(az*29.);
 vec3 low=uMist*uMist*mix(.62,.8,uNight),high=mix(vec3(.055,.105,.22),vec3(.012,.02,.05),uNight);
 vec3 sky=mix(low,high,smoothstep(0.,.75,d.y));
 float bars=smoothstep(.5,.98,.5+.5*sin(az*2.+d.y*7.+sin(az*3.)*1.3));sky+=bars*mix(vec3(.34,.31,.26),vec3(.03,.04,.065),uNight)*(1.-rough*.6);
 vec3 trees=mix(vec3(.018,.026,.022),vec3(.004,.006,.011),uNight),ground=mix(vec3(.12,.1,.062),vec3(.01,.013,.02),uNight)*(.65+.35*smoothstep(-1.,0.,d.y));
 vec3 c=mix(ground,trees,smoothstep(-.28-soft,-.05,d.y));c=mix(c,sky,smoothstep(wood-soft*.6,wood+soft*.6+.015,d.y));
 return mix(c,vec3(.05,.036,.025)+.16*vec3(.9,.5,.2)*smoothstep(.1,.9,d.y)*(.6+.4*bars),uIn);
}
// The enchanted sword burns by itself: signs run down the middle, one side is white fire, the other dark
// glass full of scratches. Every few seconds a surge of light runs from the guard to the point.
vec3 enchanted(){
 vec3 n=normalize(vN),v=normalize(uEye-vP);if(dot(n,v)<0.)n=-n;float what=vUv.y,x=vUv.x,nv=max(dot(n,v),0.);vec3 seen=world(reflect(-v,n),.12),sunny=mix(vec3(1.25,1.08,.82),vec3(.3,.38,.62),uNight)*(1.-uShade)*max(dot(n,uSun),0.);
 if(what<.5){
  float cell=floor(vY*58.),f=fract(vY*58.),sign=step(.32,speck(vec2(cell,3.)))*smoothstep(.08,.2,f)*smoothstep(.95,.8,f),run=.72+.28*sin(vY*23.-uTime*5.)+.25*speck(vec2(floor(uTime*9.),cell));
  float core=exp(-pow((x-.485)/.055,2.)),wide=exp(-pow((x-.47)/.2,2.)),white=smoothstep(.56,.68,x),scratch=step(.965,speck(vec2(floor(x*60.+vY*19.),floor(vY*90.))));
  float beat=fract(uTime*.31),surge=exp(-pow((vY-.1-beat*1.5)/.13,2.))*(1.-beat*.5);
  vec3 teal=vec3(.05,.92,.78),c=seen*vec3(.2,.5,.47)*.8+vec3(.006,.05,.046)+sunny*vec3(.03,.08,.07);
  c+=teal*(core*(.55+1.5*sign)*run+wide*.34)+scratch*vec3(.16,.3,.28);
  c=mix(c,vec3(1.05,1.16,1.04)+seen*.25,white*(.9+.1*run));c+=vec3(1.5,1.3,.85)*surge*(.35+.65*smoothstep(.1,.5,x));return c;}
 if(what<1.5)return seen*vec3(.06,.055,.05)*(1.+3.*pow(1.-nv,4.))+vec3(.006,.005,.005)+sunny*.025;
 if(what<2.5)return vec3(.85,.34,.05)*(.3+.5*nv)+seen*vec3(.3,.15,.04)+sunny*vec3(.3,.13,.03);
 if(what<3.5)return vec3(.06,1.1,.92)*(.75+.25*sin(uTime*3.1))*(.45+.75*pow(nv,2.))+vec3(.7,1.,.95)*pow(nv,14.);
 return vec3(.022,.014,.011)+seen*.05+sunny*vec3(.05,.03,.02);
}
void main(){
 if(vTier>2.5){vec3 col=sqrt(max(enchanted(),0.))*uTint;float far=length(uEye-vP);col=mix(col,uMist,uFog*(1.-exp(-far*.011))*.6);ink=vec4(col,sqrt(min(far*.025,.9925)));return;}
 vec3 c=texture(uColour,vUv).rgb,m=texture(uRelief,vUv).rgb;c*=c;float metal=1.-step(.503,m.b),rough=metal>.5?m.b*2.02:(m.b-.506)*2.02;
 vec3 n=normalize(vN),v=normalize(uEye-vP);if(dot(n,v)<0.)n=-n;
 vec3 a=dFdx(vP),b=dFdy(vP);vec2 s=dFdx(vUv),t=dFdy(vUv);vec3 bp=cross(b,n),ap=cross(n,a),T=bp*s.x+ap*t.x,B=bp*s.y+ap*t.y;float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));
 vec2 r=m.rg*2.-1.;r.y=-r.y;float blade=smoothstep(.2,.24,vY)*metal;r*=mix(1.,.35,blade);n=normalize(mat3(T*k,B*k,n)*vec3(r,sqrt(max(.05,1.-dot(r,r)))));
 // The blade is ground and polished; the fittings are cast and only rubbed bright.
 rough=mix(rough,min(rough,.14)+.02,blade);n=normalize(n+blade*.55*(n-v*dot(n,v)));float shine=1.-uShade;
 vec3 tone=vec3(1.),fit=vec3(1.);if(vTier>.5&&vTier<1.5){tone=vec3(.93,1.,1.12);fit=vec3(1.12,1.1,1.02);}else if(vTier>1.5){tone=vec3(.8,.92,1.2);fit=vec3(1.5,.98,.3);}
 vec3 f0=metal>.5?mix(clamp(c*2.1+.2,0.,.8)*fit,vec3(.8,.83,.87)*tone*(.8+.35*sqrt(max(c.g,0.))),blade):vec3(.045);
 float nv=max(dot(n,v),0.),fres=pow(1.-nv,5.);vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*fres,d=reflect(-v,n);
 vec3 light=mix(vec3(1.25,1.08,.82),vec3(.3,.38,.62),uNight)*shine,h=normalize(v+uSun);float nh=max(dot(n,h),0.),p=mix(900.,14.,sqrt(rough)),ns=max(dot(n,uSun),0.);
 vec3 col=world(d,rough)*F*mix(1.,.72,uShade)*(metal>.5?1.12:1.);col+=light*F*pow(nh,p)*mix(2.6,.4,sqrt(rough))*smoothstep(-.05,.2,ns);
 // Leather has a light of its own, metal hardly any.
 vec3 amb=mix(vec3(.5,.52,.56),vec3(.12,.15,.25),uNight)*(.7+.3*n.y);col+=c*(amb+light*ns*1.1)*(metal>.5?.1:1.5);
 vec3 l=uFire-vP;float q=dot(l,l);l=normalize(l);col+=vec3(1.3,.62,.2)*uHeat*(F*pow(max(dot(reflect(-l,n),v),0.),mix(60.,8.,rough))*2.+c*max(dot(n,l),0.)*1.4)/(1.+q*.5);
 col=sqrt(max(col,0.))*uTint;float far=length(uEye-vP);col=mix(col,uMist,uFog*(1.-exp(-far*.011)));ink=vec4(col,sqrt(min(far*.025,.9925)));}`
