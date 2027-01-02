import {smooth,hypot,min,max} from './core'
import {hour} from './days'
// Fog with a body. Nothing is tinted by distance any more: the picture knows how deep it is at
// every point, and from the eye to there the air is walked through step by step. It lies in the
// hollows and thins out upwards, hangs in banks that drift with the wind, and the sun shines
// through it past trunks, roofs and towers, whose shadows are taken from the wide shadow map.
// Drawn small (a quarter of the picture each way), then laid over the scene along its edges.
// r.haze = [thickness, height in metres, how blue the far country is]
export function mistOf(w){
 const a=w.air||{},h=hour(w.s),dawn=smooth(4.4,6.2,h)*(1-smooth(8.4,11,h)),dusk=smooth(17,19.4,h)*(1-smooth(21,23.5,h)),night=h<5||h>21?1:0,fog=a.fog||0,wind=a.wind??.3
 return [(.0062+.0165*dawn+.0095*dusk+.005*night)*(1.12-.3*min(1,wind))+.046*fog*fog+.005*(a.rain||0)+.003*(a.storm||0),6.5+3.5*dawn+1.5*dusk+13*fog+4*(a.rain||0),1+.5*dawn+.5*(a.storm||0)+2.2*fog]
}
const common=`
precision highp float;precision highp sampler2D;
varying vec2 vUv;uniform sampler2D uMap;
float metres(vec2 p){float d=texture2D(uMap,p).r*2.-1.;return 126./(1050.06-d*1049.94);}
`
export const marchFS=common+`
uniform sampler2D uGrain,uFarMap;uniform mat4 uLitVP;uniform mat3 uFrame;
uniform vec2 uField;uniform vec3 uEye,uSun,uMist;uniform vec4 uAir,uWind,uBase;uniform float uNight,uGrove,uFarSize,uDusk;
float billow(vec3 p){
 vec2 w=-uWind.xy*uWind.w;
 float a=textureLod(uGrain,p.xz*.0083+w*.0075+p.y*vec2(.011,.017),0.).a,b=textureLod(uGrain,p.xz*.027+w*.021-p.y*vec2(.031,.023),0.).a;
 return smoothstep(.4,.64,a*.66+b*.34);
}
float lie(float y){float h=y-uBase.x;return h>0.?exp(-h/uBase.y):1.+min(.7,-h*.06);}
// 1 in the sun, 0 behind a tree or a house. Past the edge of the map everything is lit.
float open(vec3 p){
 if(uFarSize<=0.)return 1.;
 vec3 q=(uLitVP*vec4(p,1.)).xyz*.5+.5;vec2 e=abs(q.xy-.5);float rim=smoothstep(.5,.42,max(e.x,e.y));if(rim<=0.)return 1.;
 vec2 d=textureLod(uFarMap,q.xy,0.).xy;return mix(1.,step(q.z-.0035,d.x+d.y/255.),rim);
}
void main(){
 float raw=texture2D(uMap,vUv).r,sky=step(.9999995,raw);vec3 ray=uFrame*vec3((vUv*2.-1.)*uField,-1.);float len=length(ray);vec3 dir=ray/len;
 float dist=mix(metres(vUv)*len,1e4,sky),reach=min(dist,72.);
 vec2 g=mod(gl_FragCoord.xy,2.);float jig=(g.x<1.?(g.y<1.?.125:.625):(g.y<1.?.875:.375));
 float to=max(0.,dot(dir,uSun)),day=1.-uNight,clear0=1.-.86*uAir.x;
 // Towards the sun fog glows, away from it it only pales.
 float ahead=(.26+.62*to*to+1.05*pow(to,9.))*(1.-.5*sky*to);
 vec3 sun=mix(vec3(1.,.86,.64),vec3(1.,.66,.4),uDusk*.8)*ahead*clear0;sun=mix(sun,vec3(.3,.42,.66)*(.35+1.1*pow(to,7.)),uNight);
 vec3 air0=uMist*mix(vec3(.74,.86,1.),vec3(.8,.92,1.1),uNight)*(.68-.1*uAir.x),top=uMist*vec3(.9,.98,1.08);
 float T=1.,was=0.;vec3 sum=vec3(0.);
 const int N=14;
 for(int i=0;i<N;i++){
  float f=(float(i)+1.)/float(N),till=reach*f*sqrt(f),dt=till-was,t=was+dt*jig;was=till;vec3 p=uEye+dir*t;
  float s=uBase.z*lie(p.y)*(.1+2.1*billow(p));if(s<.00002)continue;
  float lit=open(p),a=exp(-s*dt),up=clamp((p.y-uBase.x)/uBase.y*.5,0.,1.);
  sum+=T*(1.-a)*(mix(air0,top,up)+sun*lit*.72);T*=a;if(T<.02)break;
 }
 // Further out the rest of the way is reckoned at once.
 if(dist>reach){
  float L=min(dist,mix(900.,240.,sky))-reach;vec3 p=uEye+dir*reach;float k=dir.y/uBase.y,h0=max(0.,p.y-uBase.x)/uBase.y,x=clamp(k*L,-6.,40.);
  float through=abs(x)<.01?L:L*(1.-exp(-x))/x;through=min(through,L*3.)*exp(-h0);
  float bank=.72+.55*billow(uEye+dir*(reach+min(L,160.)*.5));
  float a=uBase.z*.62*bank*through;
  // Distance itself: blue in the valleys, clear on the heights. Never over the sky.
  float yon=dist,blue=(yon*.00105+yon*yon*.0000072)*uBase.w*mix(1.,.5,smoothstep(3.,44.,p.y+dir.y*L))*(1.-sky);
  vec3 deep=uMist*mix(vec3(.64,.82,1.),vec3(.95,.99,1.05),smoothstep(120.,420.,yon));
  float A=exp(-a),B=exp(-min(1.9,blue));
  vec3 c=air0+.1*uMist+sun*.6;sum+=T*(1.-A)*c;T*=A;sum+=T*(1.-B)*(deep*(.92+.08*day)+sun*.13);T*=B;
 }
 // Under the golden crowns the air has its own light already.
 float keep=1.-.72*uGrove;
 gl_FragColor=vec4(min(vec3(1.),sum*keep),mix(1.,T,keep));
}
`
export const layFS=common+`
uniform sampler2D uSky;uniform vec2 uField,uCell;
void main(){
 vec2 at=vUv*uField-.5,low=floor(at),f=at-low;float z=metres(vUv);vec4 sum=vec4(0.);float all=0.;
 for(int j=0;j<2;j++)for(int i=0;i<2;i++){
  vec2 o=vec2(float(i),float(j)),uv=(low+o+.5)*uCell;float b=abs(metres(uv)-z)/(.25+.06*z),w=(.25+.75*(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y))/(.02+b*b);
  sum+=texture2D(uSky,uv)*w;all+=w;
 }
 gl_FragColor=sum/all;
}
`
export class Mist{
 constructor(g){this.g=g;this.y=null;this.n=0}
 // Where the ground lies round about, so that fog fills the hollows of every country.
 level(r){
  const c=r.cam.position,f=r.groundAt;if(!f)return this.y??=c.y-1.6
  if(this.y==null||this.n++%12===0||hypot(c.x-this.at.x,c.z-this.at.z)>30){let low=f(c.x,c.z);for(let i=0;i<8;i++)low=min(low,f(c.x+34*Math.sin(i*.7854),c.z+34*Math.cos(i*.7854))+1.5);low=max(low,-.6);if(this.y==null||hypot(c.x-this.at.x,c.z-this.at.z)>30)this.y=low;this.want=low;this.at={x:c.x,z:c.z}}
  return this.y+=(this.want-this.y)*.02
 }
 draw(r){
  const g=this.g,t=r.post,W=Math.ceil(t.width/4),H=Math.ceil(t.height/4),c=r.cam,e=c.matrixWorld.elements,field=Math.tan(c.fov*Math.PI/360)
  if(this.of!==t.color){
   if(this.fb){g.deleteFramebuffer(this.fb);g.deleteFramebuffer(this.over);g.deleteTexture(this.tex)}
   this.of=t.color;this.tex=g.createTexture();g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,this.tex);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,W,H,0,g.RGBA,g.UNSIGNED_BYTE,null);for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.NEAREST);for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
   this.fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.tex,0)
   // The same picture without its depth, because the depth is being read.
   this.over=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.over);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t.color,0)
  }
  g.disable(g.DEPTH_TEST);g.disable(g.BLEND);g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,null);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t.depth)
  let q=r.mistMarch;g.useProgram(q.program);g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.viewport(0,0,W,H)
  const far=r.map&&r.farAt;g.uniform1i(q.Map,0);g.uniform1i(q.Grain,1);g.uniform1i(q.FarMap,4);g.uniform1f(q.FarSize,far?1/r.farMap.size:0);if(far)g.uniformMatrix4fv(q.LitVP,false,r.farVP.elements)
  g.uniformMatrix3fv(q.Frame,false,[e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10]]);g.uniform2f(q.Field,field*c.aspect,field);g.uniform3f(q.Eye,c.position.x,c.position.y,c.position.z);g.uniform3f(q.Sun,r.sun.x,r.sun.y,r.sun.z);g.uniform3fv(q.Mist,r.mist)
  g.uniform4f(q.Air,r.air.storm,r.air.wet,r.air.flash,r.air.fog);g.uniform4f(q.Wind,...(r.wind||[.9,.4,.3,0]));g.uniform1f(q.Night,r.night);g.uniform1f(q.Dusk,Math.max(0,(r.dusk||0)*(1-r.night)));g.uniform1f(q.Grove,r.grove||0)
  const [k,high,blue]=r.haze||[.005,7,1];g.uniform4f(q.Base,this.level(r),high,k*(1+.5*(r.shoreline||0)),blue);g.drawArrays(g.TRIANGLES,0,3)
  q=r.mistLay;g.useProgram(q.program);g.bindFramebuffer(g.FRAMEBUFFER,this.over);g.viewport(0,0,t.width,t.height);g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,this.tex);g.activeTexture(g.TEXTURE0)
  g.uniform1i(q.Map,0);g.uniform1i(q.Sky,7);g.uniform2f(q.Field,W,H);g.uniform2f(q.Cell,1/W,1/H);g.enable(g.BLEND);g.blendFuncSeparate(g.ONE,g.SRC_ALPHA,g.ZERO,g.ONE);g.drawArrays(g.TRIANGLES,0,3)
  g.disable(g.BLEND);g.bindTexture(g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,t.fb);g.enable(g.DEPTH_TEST);r.calls+=2
 }
}
