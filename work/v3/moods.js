// Shaders: the mood of the last pass, chosen in the settings beside the art style. Every style
// runs its picture through mood() before it finds its last colours, so any shader goes with any
// style. Nothing of the world changes, only the light it is shown in.
export const MOODS=[['natural','Natural'],['dark','Dark fantasy'],['cinema','Cinematic'],['vivid','Vivid'],['dream','Dreamlight'],['ink','Old ink']]
export const SAY={natural:'As the Vale is.',dark:'Cold shade, black woods and heavy air. Only fire keeps its colour.',cinema:'Deep contrast, teal shade and golden light, like a film.',vivid:'Clear edges and strong colours.',dream:'Soft light that spills over everything bright.',ink:'An old print: brown ink on warm paper.'}
// Three ways to see the Saga style.
export const SAGAS=[['first','Original'],['sky','Bright sky'],['clear','Clear distance']]
export const SAGA_SAY={first:'Broad blocks far off, and a heavy sky of slate, sea green and cream.',sky:'The same, under the sky of the painted style with its own colours.',clear:'Far people, houses and trees are drawn sharp instead of in broad blocks.'}
export const moodOf=k=>Math.max(0,MOODS.findIndex(m=>m[0]===k))
// c: the colour so far, z: metres (40 is far, more than 39.85 is sky), glow: what shines near by.
export const moodGLSL=`
uniform float uMood;
float moodFar(vec2 p){float a=texture2D(uMap,p).a;return a*a*40.;}
vec3 mood(vec3 c,vec2 uv,float z,vec3 glow){
 if(uMood<.5)return c;
 float sky=smoothstep(39.75,39.95,z),y=lum(c),r1=mix(5.,2.2,smoothstep(2.,26.,z));vec2 e=uField;
 // Eight looks round about: how bright the neighbourhood is, and what stands in front of this place.
 vec3 wide=vec3(0.);float shut=0.,edge=0.;vec2 d=vec2(.924,.383);
 for(int j=0;j<8;j++){float k=(j/2*2==j)?1.:2.1;vec4 s=texture2D(uMap,uv+d*e*r1*k);float q=s.a*s.a*40.,g=z-q;wide+=s.rgb;shut+=smoothstep(.05+.012*z,.22+.05*z,g)*(1.-smoothstep(.7+.1*z,2.2+.3*z,g));if(k<1.5)edge+=smoothstep(.06*z+.12,.16*z+.4,abs(g));d=vec2(d.x*.7071-d.y*.7071,d.x*.7071+d.y*.7071);}
 wide*=.125;shut*=.125*(1.-sky);
 vec2 p=uv-.5;float rim=dot(p,p);vec3 o=c;
 if(uMood<1.5){
  // Dark fantasy. Colour drains into the cold, the woods go black, the air lies heavy; fire and
  // lamps burn all the more.
  float warm=smoothstep(.1,.42,c.r-c.b)*smoothstep(.3,.62,c.r)*(1.-sky);
  o+=(o-wide)*.32;y=max(0.,lum(o));vec3 cold=mix(vec3(y),o,.64)*mix(vec3(.66,.84,.9),vec3(1.05,.97,.82),smoothstep(.2,.85,y));
  cold=pow(max(cold,0.),vec3(mix(1.34,1.12,uNight)))*mix(1.34,1.34,uNight)*(1.-.75*shut);
  float air=(1.-exp(-z*z*.0011-z*.006))*(1.-sky);cold=mix(cold,vec3(.105,.14,.155)*(1.-.45*uNight)+glow*.5,air*.62);
  float s=smoothstep(.15,.95,y);vec3 above=mix(vec3(.07,.09,.105),mix(vec3(.33,.39,.4),vec3(.93,.87,.74),smoothstep(.45,1.,s)),s);cold=mix(cold,mix(above,above*vec3(.42,.52,.72),uNight),sky*.86);
  o=mix(cold,o*vec3(1.12,.94,.76),warm*.8)+glow*vec3(1.1,.72,.4)*.34;o*=1.-.62*smoothstep(.06,.5,rim);
 }else if(uMood<2.5){
  // Cinematic: a film curve, teal in the shade, gold in the light.
  o=max(o+(o-wide)*.2,0.)*(1.-.5*shut)*.9;o=mix(o,o*o*(3.-2.*o),.35);o=o*(2.51*o+.03)/(o*(2.43*o+.59)+.14);y=lum(o);
  o=mix(vec3(y),o,1.14);o+=vec3(-.028,.012,.034)*(1.-smoothstep(.0,.45,y))+vec3(.05,.018,-.045)*smoothstep(.38,.85,y);o+=glow*vec3(1.,.74,.46)*.5*(1.-o);o*=1.-.36*smoothstep(.1,.5,rim);
 }else if(uMood<3.5){
  o+=(o-wide)*.62;y=lum(o);o=mix(vec3(y),o,mix(1.3,1.08,sky));o=mix(o,o*o*(3.-2.*o),.42)*(1.-.42*shut)*1.05;
 }else if(uMood<4.5){
  // Dreamlight: bright things flow over, far things pale into rose and blue.
  o=mix(o,wide,.42);o=1.-(1.-o)*(1.-min(vec3(1.),glow*vec3(1.05,.9,.86)*1.15));y=lum(o);o=mix(vec3(y),o,1.12)*vec3(.95,.93,.97)+vec3(.05,.04,.065);
  float air=1.-exp(-z*z*.0009);o=mix(o,mix(vec3(.86,.72,.8),vec3(.3,.34,.62),uNight),air*.2*(1.-.5*sky));
 }else{
  // Old ink: lines where things end, strokes in the shade, a breath of the true colour.
  float line=clamp(edge*.36+smoothstep(.045,.2,abs(lum(c)-lum(wide)))*.75,0.,1.),t=clamp(y*1.22+.04-.4*shut,0.,1.);vec2 q=gl_FragCoord.xy;
  float a=abs(fract((q.x+q.y)*.16)-.5)*2.,b=abs(fract((q.x-q.y)*.16)-.5)*2.,hatch=smoothstep(.0,.5,a-(.62-t)*2.2)*mix(1.,smoothstep(.0,.5,b-(.34-t)*3.2),step(t,.36));
  vec3 page=vec3(.93,.865,.715)*(1.-.3*smoothstep(.12,.5,rim)),ink=vec3(.155,.095,.06);float tone=mix(.58,1.,smoothstep(.05,.7,t))*mix(.62,1.,hatch);
  o=mix(ink,page,tone);o=mix(o,page*(.45+.75*c/max(.12,max(c.r,max(c.g,c.b)))),.34);o=mix(o,ink,line*.82);
 }
 return clamp(o,0.,1.3);
}
`
