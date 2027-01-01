import {rng,sin,cos,TAU,PI} from './core'
// A body that breaks into thousands of glowing flakes (reference/ascend-hit-2027-01-02.jpg), and the burning
// shreds of somebody who steps out of the world and in again. The flakes lie in one buffer that never changes:
// where each belongs on a body, and its own luck. Everything they do is worked out on the graphics chip from
// the time since the blow, so that a swarm costs one call, however thick it is.
//   mode 0: the swarm   1: shreds of one who goes   2: shreds that come together   3: where the beam strikes
export const MOST=2600
const VS=`
precision highp float;
attribute vec3 aPos,aN,aCol,aInfo;
uniform mat4 uVP;uniform vec3 uAt,uDir,uRight,uUp,uEye;uniform vec4 uState;uniform vec2 uGround;
varying vec2 vAt;varying vec4 vTone;
void main(){
 float t=uState.x,size=uState.y,yaw=uState.z,mode=uState.w,c=cos(yaw),s=sin(yaw),luck=aN.z;
 vec3 q=vec3(aPos.x*c+aPos.z*s,aPos.y,-aPos.x*s+aPos.z*c)*size,d=normalize(aCol*2.-1.+1e-4),p=uAt+q,axis;float len,wid,live;
 if(mode<.5){
  // Most of it hangs where the body was, swells and drifts like a shoal. One in six is flung far out.
  float flung=step(.84,aInfo.x),k=mix(2.1,4.4,flung),g=(1.-exp(-k*t))/k,life=.9+1.9*aInfo.z*aInfo.z+.35*(1.-flung);
  vec3 go=d*mix(.5+3.1*aInfo.y*aInfo.y,8.+19.*aInfo.y,flung)*size+uDir*(mix(1.3,5.,flung)*(.4+aInfo.y));
  p+=go*g;float e=smoothstep(.05,.8,t);
  p+=e*size*.2*vec3(sin(q.y*3.1+t*1.9+luck*5.),.7*sin(q.x*4.+t*1.5+luck*9.),cos(q.y*2.7-t*1.6+luck*7.));
  p+=uDir*q.y*.42*e;p.y+=.16*e*size-.4*max(0.,t-1.25)*max(0.,t-1.25)*(.5+luck);
  vec2 fly=vec2(dot(go,uRight),dot(go,uUp));float a=luck*6.283+t*(3.*aInfo.y-1.5),slow=smoothstep(.06,.5,t);
  vec2 way=normalize(mix(normalize(fly+1e-4),vec2(cos(a),.22*sin(a)),slow));axis=uRight*way.x+uUp*way.y;
  live=(1.-smoothstep(life*.72,life,t))*smoothstep(0.,.03,t);
  len=(.02+.034*aInfo.y*aInfo.y+.008*luck)*(1.+7.*exp(-8.*t)*(.3+flung));wid=(.013+.017*aCol.z)*(.4+.6*abs(cos(luck*40.+t*(4.+7.*aCol.y))));
  float far=max(1.,distance(p,uEye)/8.);len*=far*sqrt(size);wid*=far*sqrt(size);
  float shine=.7+.75*pow(abs(sin(luck*71.+t*(4.+8.*aCol.x))),2.);
  vec3 tone=aCol.y<.36?vec3(2.1,1.55,2.15):aCol.y<.78?vec3(1.65,.5,2.05):aCol.y<.93?vec3(.72,.16,1.6):vec3(.1,.02,.17);
  tone=mix(tone,vec3(1.6,1.45,1.65),exp(-9.*t));if(flung>.5)tone=mix(tone,vec3(.72,.42,1.5),.55);vTone=vec4(tone*shine,mix(.6,.4,flung));len*=1.75;wid*=1.9;
 }else if(mode<1.5){
  // Torn into long white and violet flames along the way he goes.
  float g=(1.-exp(-5.*t))/5.,life=.16+.5*aInfo.z;vec3 way=normalize(uDir+vec3(0.,.35,0.)+d*.16);
  p+=way*(aInfo.y-.28)*19.*g*size+d*vec3(1.1,.3,1.1)*g*size;p+=.05*vec3(sin(p.y*9.+t*30.+luck*9.),0.,cos(p.y*8.+t*26.+luck*7.))*size;axis=way;live=(1.-smoothstep(life*.45,life,t))*smoothstep(0.,.02,t);
  len=(.06+.3*aInfo.y*aInfo.y)*(.35+.65*smoothstep(0.,.09,t))*size;wid=(.014+.03*aCol.z*aCol.z)*size*(1.-.5*smoothstep(0.,life,t));
  float cool=smoothstep(.0,life*.75,t+.22*aCol.x*aCol.x);vTone=vec4(mix(vec3(1.15,.95,1.3),vec3(.4,.1,1.35),cool)*(.45+.55*aCol.y),.22);
 }else if(mode>2.5){
  // Where the great beam strikes: splinters of blue light sprayed back in a fan, that fall, glow and go out.
  float life=.35+1.1*aInfo.z*aInfo.z,k=2.4+2.*aCol.y,g=(1.-exp(-k*t))/k;vec3 go=(normalize(d-uDir*(.65+.5*aCol.y))+vec3(0.,.35,0.))*(3.+24.*aInfo.y*aInfo.y)*size;p=uAt+d*.35*size+go*g;p.y-=3.6*t*t*(.3+.7*luck);
  vec3 now=go*exp(-k*t)-vec3(0.,7.2*t*(.3+.7*luck),0.);axis=normalize(now+1e-4);live=(1.-smoothstep(life*.5,life,t))*smoothstep(0.,.02,t);float far=max(1.,distance(p,uEye)/10.);len=(.03+.012*length(now))*far*(.6+.6*aCol.x);wid=(.011+.016*aCol.z)*far;
  float cool=clamp(t/life,0.,1.);vTone=vec4(mix(mix(vec3(1.6,1.8,1.9),vec3(.25,1.25,1.9),smoothstep(0.,.35,cool)),vec3(.03,.16,.9),smoothstep(.4,1.,cool))*(.7+.6*abs(sin(luck*50.+t*23.))),.25);
 }else{
  // And out of pieces in the air the new body closes up.
  float u=clamp(t/.24,0.,1.),far=(1.-u)*(1.-u);p+=(d*(.5+1.3*aInfo.y)-uDir*(1.+3.2*aInfo.x))*far*size;axis=normalize(d*vec3(.3,1.,.3)*.5-uDir*(.25+far)+vec3(0.,.3,0.));
  live=smoothstep(0.,.05,t)*(1.-smoothstep(.15+.08*aInfo.z,.23+.1*aInfo.z,t));len=(.03+.12*aInfo.y*aInfo.y+.16*far)*size;wid=(.012+.02*aCol.z)*size;vTone=vec4(mix(vec3(.42,.13,1.3),vec3(1.1,.85,1.3),u*aCol.x)*(.5+.5*aCol.y),.25);
 }
 p.y=max(p.y,uGround.x+.02);vec3 to=normalize(uEye-p),side=normalize(cross(axis,to)+vec3(1e-4,0.,0.));
 vAt=aN.xy;gl_Position=uVP*vec4(p+(axis*aN.x*len+side*aN.y*wid)*live,1.);if(live<.01)gl_Position=vec4(2.,2.,2.,1.);
}`
const FS=`
precision highp float;
varying vec2 vAt;varying vec4 vTone;
void main(){vec2 e=1.-abs(vAt);float a=smoothstep(.36,.56,e.x)*smoothstep(.4,.62,e.y),g=e.x*e.y;gl_FragColor=vec4(vTone.rgb*(a+.3*g*g*(1.-a)),a*vTone.a);}`
// Somebody standing: trunk, head, arms a little away from the body, legs.
function place(r){
 const u=r(),a=r()*TAU,q=Math.sqrt(r()),h=r();if(u<.44)return [cos(a)*q*(.17+.05*h),.92+.58*h,sin(a)*q*.13]
 if(u<.53){const b=Math.acos(2*h-1);return [Math.sin(b)*cos(a)*.11,1.68+cos(b)*.14,Math.sin(b)*sin(a)*.12]}
 const s=r()<.5?-1:1;if(u<.74)return [s*(.21+.27*h)+cos(a)*q*.055,1.44-.58*h,sin(a)*q*.055+.1*h];return [s*(.1+.07*h)+cos(a)*q*.08,.92-.88*h,sin(a)*q*.08+.03*h]
}
export class Flakes{
 constructor(g){
  this.g=g;const make=(k,s)=>{const o=g.createShader(k);g.shaderSource(o,s);g.compileShader(o);if(!g.isContextLost()&&!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(o));return o}
  const p=this.p=g.createProgram();g.attachShader(p,make(g.VERTEX_SHADER,VS));g.attachShader(p,make(g.FRAGMENT_SHADER,FS));['aPos','aN','aCol','aInfo'].forEach((n,i)=>g.bindAttribLocation(p,i,n));g.linkProgram(p)
  this.u={};for(const n of ['uVP','uAt','uDir','uRight','uUp','uEye','uState','uGround'])this.u[n]=g.getUniformLocation(p,n)
  const r=rng(60601),D=new Float32Array(MOST*6*12);let o=0;for(let i=0;i<MOST;i++){const at=place(r),luck=r(),c=[r(),r(),r()],f=[r(),r(),r()];for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){D.set([...at,x,y,luck,...c,...f],o);o+=12}}
  this.b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.b);g.bufferData(g.ARRAY_BUFFER,D,g.STATIC_DRAW)
 }
 draw(r,list){
  const g=this.g,u=this.u,e=r.cam.matrixWorld.elements,c=r.cam.position;g.useProgram(this.p);g.bindBuffer(g.ARRAY_BUFFER,this.b);for(let j=0;j<4;j++)g.vertexAttribPointer(j,3,g.FLOAT,false,48,j*12)
  g.uniformMatrix4fv(u.uVP,false,r.vp.elements);g.uniform3f(u.uRight,e[0],e[1],e[2]);g.uniform3f(u.uUp,e[4],e[5],e[6]);g.uniform3f(u.uEye,c.x,c.y,c.z)
  g.enable(g.BLEND);g.blendFuncSeparate(g.ONE,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.depthMask(false)
  for(const q of list){const n=Math.min(MOST,Math.round(MOST*q.share*(r.p.detail<.6?.6:1)));g.uniform3f(u.uAt,q.p.x,q.p.y,q.p.z);g.uniform3f(u.uDir,q.dir.x,q.dir.y,q.dir.z);g.uniform4f(u.uState,q.age,q.size,q.yaw||0,q.mode);g.uniform2f(u.uGround,q.floor??-1e4,0);g.drawArrays(g.TRIANGLES,0,n*6);r.calls++;r.tris+=n*2}
  g.disable(g.BLEND);g.depthMask(true)
 }
}
void PI
