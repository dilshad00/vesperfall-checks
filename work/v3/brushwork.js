// How a view becomes a picture by hand. The card looks for the direction in which
// every form runs, lays areas of one colour along it as a flat brush would (an
// anisotropic Kuwahara filter: Kyprianidis, Kang, Doellner 2009), and draws the
// lines where forms meet (difference of Gaussians along the flow, Winnemoeller).
// Three sheets come out: a first loose wash, the finished colour, and the drawing.
const floor=Math.floor
const VS='attribute vec2 a;varying vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}'
const HEAD='precision highp float;varying vec2 u;uniform sampler2D A,B,C,D;uniform vec2 p;uniform vec4 k;\n'
const NOISE=`
float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
float fbm(vec2 q){return vn(q)*.5+vn(q*2.03+7.1)*.27+vn(q*4.1+3.7)*.15+vn(q*8.3+1.3)*.08;}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 way(vec2 q){vec3 g=texture2D(B,q).xyz;float E=g.x,F=g.y*2.-1.,G=g.z,d=sqrt(max(0.,(E-G)*(E-G)+4.*F*F)),l1=.5*(E+G+d),l2=.5*(E+G-d);vec2 t=vec2(l1-E,-F);float n=length(t);t=n>.0015?t/n:vec2(.97,.24);return vec3(t,l1+l2>.0008?(l1-l2)/(l1+l2):0.);}
`
const TENSOR=HEAD+NOISE+`void main(){
#define T(x,y) texture2D(A,u+vec2(x,y)*p).rgb
 vec3 a=T(-1.,-1.),b=T(0.,-1.),c=T(1.,-1.),d=T(-1.,0.),e=T(1.,0.),f=T(-1.,1.),g=T(0.,1.),h=T(1.,1.);
 vec3 x=(c+2.*e+h-a-2.*d-f)*.25,y=(f+2.*g+h-a-2.*b-c)*.25;float s=1.6;gl_FragColor=vec4(min(1.,s*dot(x,x)),clamp(s*dot(x,y),-1.,1.)*.5+.5,min(1.,s*dot(y,y)),1.);}`
const BLUR=HEAD+'void main(){vec3 s=vec3(0.);float n=0.;for(int i=-9;i<=9;i++){float x=float(i),w=exp(-x*x/(2.*k.z*k.z));s+=texture2D(A,u+k.xy*p*x).rgb*w;n+=w;}gl_FragColor=vec4(s/n,1.);}'
// Before the first stroke a painter decides about the light. The view is opened up:
// shadows are lifted and lean to violet, lights to gold, greens become fresh. k holds
// the darkest, middle and brightest tone of the view, D how far things are (0: sky).
const LIGHT=HEAD+NOISE+`
void main(){
 vec2 e=u-.5;vec3 c=texture2D(A,u).rgb/(1.-.25*smoothstep(.035,.553,dot(e,e)));float sky=1.-step(.02,texture2D(D,u).a),land=1.-sky,L=lum(c);
 float t=clamp((L-k.x)/max(.12,k.z-k.x),0.,1.15),m=clamp((k.y-k.x)/max(.12,k.z-k.x),.06,.8),want=mix(m,mix(.46,.2,k.w),.85),g=log(want)/log(m);
 float N=mix(pow(max(t,.0001),g),t*mix(.82,.5,k.w)+mix(.17,.06,k.w),sky*.9);N=mix(N,N*N*(3.-2.*N),.30);N=.05+mix(.88,.8,k.w)*N;
 vec3 q=c/max(L,.012);q=mix(vec3(1.),q,mix(1.17,1.12,sky));q=clamp(q,0.,3.2);
 // Blue firs in the game, green ones on paper. The sky goes from teal to periwinkle.
 float teal=land*smoothstep(.0,.35,min(q.g,q.b)-q.r)*smoothstep(-.25,.2,q.g-q.b+.25);q=mix(q,vec3(q.r*1.12+.16,q.g*1.04,q.b*.70),teal);
 float green=land*smoothstep(.02,.4,q.g-max(q.r,q.b));q=mix(q,q*mix(vec3(.96,1.02,.86),vec3(1.20,1.0,.66),smoothstep(.16,.6,N)),green);
 // Corn and dry grass: yellow, not brown.
 float corn=land*smoothstep(.55,1.05,q.r-q.b)*smoothstep(.45,.95,q.g/max(.01,q.r)+.18)*smoothstep(.22,.6,N);q=mix(q,vec3(q.r*1.02,q.g*1.13,q.b*.72),corn);
 float cyan=sky*smoothstep(.0,.4,q.b-q.r);q=mix(q,vec3(q.r+.24,q.g*.86,q.b*1.12),cyan);
 q/=max(.05,lum(q));vec3 o=q*N;
 vec3 shade=vec3(.90,.93,1.22),sun=vec3(1.09,1.03,.70);shade/=lum(shade);sun/=lum(sun);
 o*=mix(vec3(1.),shade,(1.-smoothstep(.08,.46,N))*(.62-.3*sky));o*=mix(vec3(1.),sun,smoothstep(.38,.85,N)*(.8-.35*sky));
 // Too bright a colour turns paler instead of being cut off.
 float top=max(o.r,max(o.g,o.b));if(top>.97){vec3 less=o*.97/top;float l=min(lum(o),.95);vec3 pale=mix(vec3(l),o,clamp((.97-l)/max(.001,top-l),0.,1.));o=mix(less,pale,.3);}
 gl_FragColor=vec4(clamp(o,0.,1.),1.);}`
// Eight sectors of an ellipse that lies along the form. The calmest one wins.
const KUWA=HEAD+NOISE+`void main(){
 vec3 w=way(u);float sky=1.-step(.02,texture2D(D,u).a),R=k.x*(1.+.9*sky),a=R*clamp(1.+w.z*k.y,1.,2.),b=R*clamp(1./(1.+w.z*k.y),.42,1.);vec4 m[8];vec3 s[8];for(int i=0;i<8;i++){m[i]=vec4(0.);s[i]=vec3(0.);}
 for(int j=-6;j<=6;j++)for(int i=-6;i<=6;i++){vec2 q=vec2(float(i),float(j))/6.;float r=dot(q,q);if(r>1.)continue;
  vec2 o=w.xy*q.x*a+vec2(-w.y,w.x)*q.y*b;vec3 c=texture2D(A,u+o*p).rgb;float g=exp(-3.2*r);float t=atan(q.y,q.x)*1.2732395+8.;
  for(int e=0;e<8;e++){float d=abs(mod(t-float(e)+4.,8.)-4.);float f=r<.004?.125:max(0.,1.-d*.8);f*=f*g;m[e]+=vec4(c*f,f);s[e]+=c*c*f;}}
 vec4 o=vec4(0.);for(int e=0;e<8;e++){vec3 c=m[e].rgb/max(.0001,m[e].a),v=abs(s[e]/max(.0001,m[e].a)-c*c);float d=sqrt(v.r+v.g+v.b)*k.z,f=1./(1.+pow(d,8.));o+=vec4(c*f,f);}
 gl_FragColor=vec4(o.rgb/o.a,1.);}`
// Lines. In red those where one tone meets another, in green the outlines of the
// things themselves: where the distance jumps, and where they stand against the sky.
const LINES=HEAD+NOISE+`
float dog(vec2 q){vec3 w=way(q);vec2 n=vec2(-w.y,w.x);float a=0.,b=0.,x=0.,y=0.;for(int i=-5;i<=5;i++){float t=float(i)*.7*k.x,f=exp(-t*t/(2.*k.x*k.x)),g=exp(-t*t/(2.*5.*k.x*k.x)),l=lum(texture2D(A,q+n*t*p).rgb);a+=l*f;x+=f;b+=l*g;y+=g;}return a/x-k.y*b/y;}
float far(vec2 q){float a=texture2D(D,q).a;return a<.02?60.:a*a*40.;}
void main(){float s=0.,n=0.;for(int d=0;d<2;d++){vec2 q=u;vec2 t=way(u).xy*(d==0?1.:-1.);for(int i=0;i<5;i++){float f=exp(-float(i*i)/10.);if(d==0||i>0){s+=dog(q)*f;n+=f;}vec3 w=way(q);vec2 v=w.xy;if(dot(v,t)<0.)v=-v;t=v;q+=v*p*1.2;}}
 float l=1.-smoothstep(-k.w,0.,s/n-k.z),z=far(u),j=0.;vec2 r=p*1.15;
 j=max(max(abs(far(u+vec2(r.x,0.))+far(u-vec2(r.x,0.))-2.*z),abs(far(u+vec2(0.,r.y))+far(u-vec2(0.,r.y))-2.*z)),.7*max(abs(far(u+r)+far(u-r)-2.*z),abs(far(u+vec2(r.x,-r.y))+far(u-vec2(r.x,-r.y))-2.*z)));
 gl_FragColor=vec4(l,smoothstep(.05,.22,j/max(1.,z)),0.,1.);}`
// The finished gouache. B: direction, C: lines, D: distance.
const PAINT=HEAD+NOISE+`uniform vec4 z;uniform sampler2D E;
vec3 at(vec2 q){return texture2D(A,q).rgb;}
void main(){
 vec2 X=u/p;vec3 w=way(u);float a=texture2D(D,u).a,sky=1.-step(.02,a),near=(1.-sky)*(1.-smoothstep(4.,30.,a*a*40.)),grain=fbm(X*.42),tooth=vn(vec2(X.x*.8-X.y*.6,X.x*.6+X.y*.8)*.61);
 // The hand is not a ruler: forms sway by a hair.
 vec2 q=u+(vec2(vn(X*.05),vn(X*.05+31.))-.5)*1.5*p;vec3 c=at(q),soft=(at(q+vec2(1.2,0.)*p)+at(q-vec2(1.2,0.)*p)+at(q+vec2(0.,1.2)*p)+at(q-vec2(0.,1.2)*p))*.25;c=clamp(c+(c-soft)*.9,0.,1.);
 vec3 wide=vec3(0.);for(int i=0;i<8;i++){float t=float(i)*.7854;wide+=at(q+vec2(cos(t),sin(t))*p*5.);}wide/=8.;
 float L=lum(c);
 // Washes: tones gather in a few steps with soft borders.
 float n=7.,s=L*n+(vn(X*.06)-.5)*.5,st=(floor(s)+smoothstep(.22,.78,fract(s)))/n;c*=mix(1.,(st+.02)/(L+.02),.42);
 // Short marks of the brush along the form, and colour that is never quite even.
 float t=0.;vec2 Y=vec2(X.x*.83-X.y*.56,X.x*.56+X.y*.83),wy=vec2(w.x*.83-w.y*.56,w.x*.56+w.y*.83);for(int i=-5;i<=5;i++)t+=vn((Y+wy*float(i)*1.9)*.43+13.);t=t/11.-.5;c*=1.+t*mix(.17,.05,sky)*(.35+.65*smoothstep(.1,.5,w.z));
 vec3 warm=vec3(1.05,1.,.93),cool=vec3(.95,.99,1.07);c*=mix(cool,warm,smoothstep(.3,.7,fbm(X*.02+3.)));c*=1.+.13*(fbm(X*.045+8.)-.5);
 // Pigment gathers at the border of a wash; light spills over the brightest edge.
 float edge=length(c-wide);c*=1.-.18*smoothstep(.06,.3,edge)*(1.-sky);c+=texture2D(E,u).rgb*vec3(1.,.74,.36)*.34*(1.-c);
 vec2 ln=texture2D(C,u+(vec2(vn(X*.08),vn(X*.08+8.))-.5)*p*1.4).rg;float ink=clamp(ln.r*mix(.42,.62,near)*(1.-.85*sky)+ln.g*mix(.38,.7,near),0.,.8)*(.62+.6*vn(X*.11+3.));
 c=mix(c,c*vec3(.36,.27,.27)+vec3(.035,.02,.03),clamp(ink,0.,.86));
 // Paper: its tooth shows where the paint is thin.
 c*=.965+.07*grain;c=mix(c,vec3(.985,.955,.88),smoothstep(.66,.9,tooth*.6+grain*.5)*.10*smoothstep(.35,.9,lum(c)));
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`
// Only what shines: the sun, windows, bright cloud.
const GLOW=HEAD+NOISE+'void main(){vec3 c=texture2D(A,u).rgb;gl_FragColor=vec4(c*smoothstep(.72,.97,lum(c)),1.);}'
// The first wash: thin, pale, running into the paper.
const WASH=HEAD+NOISE+`void main(){vec2 X=u/p,q=u+vec2(vn(X*.03)-.5,vn(X*.03+9.)-.5)*p*22.;vec3 c=texture2D(A,q).rgb;float g=fbm(X*.33);vec3 paper=vec3(.957,.913,.812)*(.97+.06*g);gl_FragColor=vec4(mix(paper,c,.66+.2*(fbm(X*.02)-.5)),1.);}`
// The first lines, before there is any colour.
const SKETCH=HEAD+NOISE+`void main(){vec2 X=u/p;vec2 l=texture2D(C,u+(vec2(vn(X*.06),vn(X*.06+8.))-.5)*p*2.4).rg;vec3 paper=vec3(.957,.913,.812)*(.965+.07*fbm(X*.3));gl_FragColor=vec4(mix(paper,vec3(.42,.33,.29),clamp(max(l.r*.7,l.g)*(.45+.5*vn(X*.9)),0.,.8)),1.);}`
// Heavy steps are done tile by tile, with a breath in between, so that neither the
// picture on the screen nor a small card ever waits long.
export async function brushwork(source,W=1440,H=900,far=null,breathe=()=>new Promise(f=>requestAnimationFrame(f))){
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const g=canvas.getContext('webgl',{preserveDrawingBuffer:true,antialias:false,alpha:false});if(!g)return null
 try{
  const prog=f=>{const q=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,f]]){const c=g.createShader(t);g.shaderSource(c,s);g.compileShader(c);if(!g.getShaderParameter(c,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(c));g.attachShader(q,c)}g.bindAttribLocation(q,0,'a');g.linkProgram(q);return q}
  const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0)
  const tex=(w,h,data)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR);if(data){g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,data)}else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);return t}
  const sheet=()=>{const t=tex(W,H),f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return {t,f}}
  const run=async(q,to,a,b,c,k=[0,0,0,0],z=[0,0,0,0],tiles=1,extra=null)=>{g.useProgram(q);g.bindFramebuffer(g.FRAMEBUFFER,to?to.f:null);g.viewport(0,0,W,H);[a,b,c,deep,extra].forEach((t,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t||null);g.uniform1i(g.getUniformLocation(q,'ABCDE'[i]),i)});g.uniform2f(g.getUniformLocation(q,'p'),1/W,1/H);g.uniform4f(g.getUniformLocation(q,'k'),...k);g.uniform4f(g.getUniformLocation(q,'z'),...z);if(tiles<2){g.drawArrays(g.TRIANGLES,0,3);return}
   g.enable(g.SCISSOR_TEST);for(let j=0;j<tiles;j++)for(let i=0;i<tiles;i++){const x=Math.floor(W*i/tiles),y=Math.floor(H*j/tiles);g.scissor(x,y,Math.floor(W*(i+1)/tiles)-x,Math.floor(H*(j+1)/tiles)-y);g.drawArrays(g.TRIANGLES,0,3);g.flush();if(i%2)await breathe()}g.disable(g.SCISSOR_TEST)}
  const keep=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(canvas,0,0);return c}
  // How far everything is comes from the game. Without it all counts as land.
  const deep=g.createTexture();g.bindTexture(g.TEXTURE_2D,deep);for(const e of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,e,g.CLAMP_TO_EDGE);for(const e of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,e,g.NEAREST);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);if(far)g.texImage2D(g.TEXTURE_2D,0,g.RGBA,far.W,far.H,0,g.RGBA,g.UNSIGNED_BYTE,far.data);else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]))
  // The tones of the view, without the sky if there is enough else.
  const small=document.createElement('canvas');small.width=96;small.height=60;const sc=small.getContext('2d');sc.drawImage(source,0,0,96,60);const px=sc.getImageData(0,0,96,60).data,all=[],land=[];for(let y=0;y<60;y++)for(let x=0;x<96;x++){const o=(y*96+x)*4,l=(px[o]*.299+px[o+1]*.587+px[o+2]*.114)/255;all.push(l);if(far&&far.data[(floor((59.5-y)/60*far.H)*far.W+floor((x+.5)/96*far.W))*4+3]>5)land.push(l)}
  const tones=(land.length>900?land:all).sort((a,b)=>a-b),tone=f=>tones[Math.min(tones.length-1,floor(tones.length*f))],K3=[tone(.015)*.8,tone(.5),Math.max(tone(.985),.3),far?.night||0]
  const T=prog(TENSOR),Bl=prog(BLUR),K=prog(KUWA),src=tex(W,H,source),lit=sheet(),a=sheet(),b1=sheet(),flow=sheet(),one=sheet(),two=sheet(),lines=sheet(),shine=sheet()
  await run(prog(LIGHT),lit,src,null,null,K3);await run(T,a,lit.t);await run(Bl,b1,a.t,null,null,[1,0,2.6,0]);await run(Bl,flow,b1.t,null,null,[0,1,2.6,0])
  await run(K,one,lit.t,flow.t,null,[2.3,1,34,0],undefined,5);await run(K,two,one.t,flow.t,null,[2.1,1,30,0],undefined,5)
  await run(prog(LINES),lines,one.t,flow.t,null,[.8,.985,-.004,.05],undefined,3)
  await run(prog(GLOW),a,two.t);for(const r of [2,5]){await run(Bl,b1,a.t,null,null,[r,0,5,0]);await run(Bl,a,b1.t,null,null,[0,r,5,0])}await run(Bl,shine,a.t,null,null,[1,1,3,0])
  await run(prog(PAINT),null,two.t,flow.t,lines.t,undefined,undefined,3,shine.t);const paint=keep();await breathe()
  await run(prog(SKETCH),null,one.t,flow.t,lines.t);const draw=keep()
  await run(Bl,a,two.t,null,null,[2.4,0,4,0]);await run(Bl,b1,a.t,null,null,[0,2.4,4,0]);await run(prog(WASH),null,b1.t);const wash=keep()
  // A card that has given up leaves black sheets behind.
  if(g.isContextLost()||[paint,draw,wash].some(c=>{const d=c.getContext('2d').getImageData(0,H>>1,W,2).data;let s=0;for(let i=0;i<d.length;i+=16)s+=d[i]+d[i+1]+d[i+2];return s<W*4}))return null
  if(g.getError())return null;return {paint,draw,wash}
 }catch(e){console.warn('brushwork',e.message);return null}finally{g.getExtension('WEBGL_lose_context')?.loseContext()}
}
