import {Flakes} from './flakes'
import {useHalves} from './sculpt'
import {Mist,marchFS,layFS} from './mist'
import {greenSheet,greenLevels,green} from './greens'
import {Arena} from './arena'
import {cascadeVS,cascadeFS,cascadeData} from './cascade'
import {WaterPaint,waterVS,waterFS} from './waterpaint'
import {GRID,TILT} from './album'
import {underCanopy} from './layout'
import {PerspectiveCamera,OrthographicCamera,Matrix4,Frustum} from 'three'
import {v,scale,sub,add,TAU,sin,cos,PI,clamp,lerp,rng,UP,at,smooth,floor,max,min,round,hypot,abs} from './core.js'
import skyImage from '../art/sky-gold.webp'
import gloomImage from '../art/sky-storm.webp'
import rangeImage from '../art/range.webp'
import peopleImage from '../art/people.webp'
import wearImage from '../art/wear.webp'
import {steelImages,steelVS,steelFS} from './steelwork'

import skinsImage from '../art/skins.webp'
import reliefImage from '../art/relief.webp'
import {RINGS} from './waterpaint'
import {moodGLSL} from './moods'

const DEFAULT_SUN=v(.292,.416,-.82).normalize()
const pose=`
#ifdef SKIN
#ifdef FEW
uniform vec4 uBones[84];
#else
uniform vec4 uBones[96];
#endif
// One float holds two bones and a weight in sixteenths: a + 32 b + 1024 w.
vec3 follow(int k,vec4 q){return vec3(dot(uBones[k],q),dot(uBones[k+1],q),dot(uBones[k+2],q));}
vec3 convert(vec3 p,float w){
 float code=floor(aInfo.y+.5),blend=floor(code/1024.);
 float rest=code-blend*1024.,second=floor(rest/32.);
 vec4 q=vec4(p,w);
 vec3 a=follow(int(rest-second*32.+.5)*3,q);
 return blend<.5?a:mix(a,follow(int(second+.5)*3,q),blend/15.);
}
#elif defined(BATCH)
attribute vec4 aRow0,aRow1,aRow2;
vec3 convert(vec3 p,float w){
 vec4 q=vec4(p,w);
 return vec3(dot(aRow0,q),dot(aRow1,q),dot(aRow2,q));
}
#else
uniform mat4 uModel;
vec3 convert(vec3 p,float w){return (uModel*vec4(p,w)).xyz;}
#endif
`
const vertex=`
precision highp float;
attribute vec3 aPos,aN,aCol,aInfo;
uniform mat4 uVP;
uniform float uTime,uGrove;
uniform vec3 uStep;
uniform vec4 uGust;
// The wind: where to (xy), how strong, how far it has run. uSwing is 1 for the crowns of trees.
uniform vec4 uWind;uniform float uSwing;
#if defined(FX) && !defined(DEPTH)
// The ring that runs out from an explosion on the water: x, z, age, size (waves.js).
uniform vec4 uRing,uRing2;
float ringOf(vec2 at,vec4 r){if(r.w<=0.)return 0.;float d=length(at-r.xy)-r.z*5.5,e=d/(1.8+.35*r.z);return .62*r.w*exp(-r.z*.32)*sin(d*1.25+1.57)*exp(-e*e)*min(1.,r.z*4.);}
#endif
#ifdef FLORA
// Pressure waves, see shock.js: x, z, age and reach. .xy is the way out times the push, .z how lately it came by.
uniform vec4 uShock,uShock2;
vec3 pushed(vec2 at,vec4 s){
 if(s.w<=0.)return vec3(0.);
 vec2 o=at-s.xy;float d=max(.05,length(o)),u=1.-d/s.w;if(u<=.001)return vec3(0.);
 float since=s.z+s.w/46.*log(u);if(since<=0.)return vec3(0.);
 float k=pow(u,1.6)*pow(max(.05,(s.w-8.)/17.),.8);
 return vec3(o/d*k*exp(-2.1*since)*cos(6.5*since)*smoothstep(0.,.05,since),k*exp(-3.*since));
}
#endif
`+pose+`
#ifndef DEPTH
uniform mat4 uLight;
uniform vec3 uEye,uSun,uFire,uLamp;
uniform vec4 uRoom,uEmbers,uAir;
uniform float uNight,uFog,uTint,uAlpine,uHeat,uHall,uLoft,uStand,uLush;
varying vec3 vLit,vSun,vShadow,vLocal,vPlace,vAxis;
varying vec4 vData;
#ifdef TEX
varying vec3 vSkin,vFace;
#endif
#ifdef SKIN
varying vec3 vRest,vTurn;varying vec4 vCut;
#endif
#endif
#ifdef SKIN
uniform vec4 uMend;uniform float uRot;
#endif
void main(){
 // Hundreds carry the number of a material, see masonry.js. The rest is as ever.
 // Rounded, because some chips divide a little off.
 float kind=floor(aInfo.x-100.*floor(aInfo.x*.01+.0005)+.5);
#ifdef SKIN
 // Painted skin, eyes and hair: colour holds the atlas position and a tone.
 float paint=step(30.5,kind);kind=mix(kind,7.,paint);
 // Red and green share one 16 bit value, and blue uses the unused shade slot.
 // Some chips cannot unpack a full 24 bits.
 float red=floor(aCol.z/256.+.001);
 vec3 tone=vec3(red/127.5,(aCol.z-red*256.)/127.5,aInfo.z);
 vec3 base=mix(aCol,tone,paint);
 // Painted clothes, see wear.js: red and green say where on the sheet, blue packs the dye.
 float wear=floor(aInfo.x*.01+.0005);
 if(wear>.5){float r=floor(aCol.z/16384.+.00001),g=floor((aCol.z-r*16384.)/128.+.001);base=vec3(r,g,aCol.z-r*16384.-g*128.)/127.;base*=2.*base;}
#else
 vec3 base=aCol;
#endif
 vec3 shape=aPos;
#ifdef SKIN
 // Muscles start as a thin film and swell behind the wave. Empty clothes sink onto the bones.
 float reach=length(aPos-vec3(.016,1.3,.05))*(1.+.62*max(smoothstep(.2,.26,abs(aPos.x))*step(.6,aPos.y),smoothstep(1.46,1.56,aPos.y)))/1.3;
 float film=step(3.5,uMend.x)*step(uMend.x,4.5)*(1.-smoothstep(.02,.34,uMend.y-reach))*(aInfo.z-1.);
 float empty=step(1.5,uMend.x)*step(uMend.x,2.5)*uRot*(1.-paint)*(1.-step(5.5,kind)*step(kind,6.5))*(.021-.008*smoothstep(.2,.3,abs(aPos.x)));
 shape-=aN*(film+empty);
#endif
#ifdef FX
 // Beat the wings before the only transform. Some older drivers corrupt this
 // shader when a vertex is transformed twice inside a branch.
 float moth=step(16.5,kind)*step(kind,17.5);
 vec3 hub=convert(vec3(0.),1.);
 float wide=length(convert(vec3(1.,0.,0.),0.)),tall=length(convert(vec3(0.,1.,0.),0.));
 float beat=(sin(30.*uTime+hub.z*3.67+hub.x*1.993)*.98+.409)*moth;
 shape.y+=abs(shape.x)*sin(beat);
 shape.x*=cos(beat);
#endif
 vec3 p=convert(shape,1.);
#ifdef FLORA
 // A tree bends as a whole, the more the higher up, and the gust runs from tree to tree.
 vec3 root=convert(vec3(0.),1.),stem=convert(vec3(0.,1.,0.),0.);
 float girth=max(.01,length(stem)),high=clamp(shape.y/9.,0.,1.25),stand=uSwing*smoothstep(.93,.99,stem.y/girth)*high*high*girth*uWind.z;
 float gale=uWind.w-dot(root.xz,uWind.xy)*.16+.7*sin(root.x*.37+root.z*.29);
 vec2 bow=uWind.xy*stand*(.3+.25*sin(gale)+.09*sin(gale*2.37+root.x))+vec2(-uWind.y,uWind.x)*stand*.1*sin(gale*1.43+root.z);
 p.xz+=bow;p.y-=dot(bow,bow)/(7.*girth);
 float airy=.7+1.5*uWind.z;
 vec3 blow=uShock.w+uShock2.w>0.?pushed(p.xz,uShock)+pushed(p.xz,uShock2):vec3(0.);
 if(kind==4.||kind==5.||kind==12.||kind==18.||kind==22.||kind==25.||kind==40.){p.xz+=blow.xy*.3;p.y+=blow.z*.09*sin(uTime*31.+p.x*7.+p.z*5.);}
 if(kind==4.||kind==5.||kind==12.){
   float gust=sin(p.x*.46+p.z*.51+uTime*1.3)+.38*sin(p.y*3.+p.z*1.53+uTime*2.2);
   p.x+=gust*airy*(kind==4.?.045:kind==12.?.088:.023);
 }
 if(kind==18.||kind==22.||kind==25.){
   float gust=sin(uTime*1.31+p.z*.42+p.x*.29)+.4*sin(uTime*2.19+p.z*1.72);
   p.x+=gust*airy*(kind==22.?.096:kind==25.?.034*aInfo.z:.064);
   p.y+=gust*airy*.038;
 }
 if(kind==40.){
   // Whole boughs swing slowly; every sprig trembles a little for itself.
   float gust=sin(uTime*1.31+p.z*.42+p.x*.29)+.4*sin(uTime*2.19+p.z*1.72);
   p.x+=airy*(gust*.05+.018*sin(uTime*3.7+p.y*5.1+p.z*4.3));p.y+=airy*(gust*.026+.014*sin(uTime*4.3+p.x*5.7));
 }
 if(kind==19.||kind==20.||kind==41.){
   vec2 diff=p.xz-uStep.xz;
   float d2=dot(diff,diff);
   float wave=sin(p.x*.97+p.z*1.349+uTime*1.69)+.61*sin(uTime*2.337+p.z*2.653+p.x*1.439);
   // Waves run over the meadow in the direction of the wind.
   float roll=.5+.5*sin(uWind.w*1.25-dot(p.xz,uWind.xy)*.42+1.3*sin(p.x*.11+p.z*.07));
   float wind=wave*.146+.154;
   p.x+=wind*aInfo.y;p.xz+=uWind.xy*aInfo.y*uWind.z*(.1+.5*roll*roll);p.y-=aInfo.y*uWind.z*.13*roll*roll;
   p.z+=sin(uTime+p.x*1.45)*.108*aInfo.y;
   if(uGust.w>0.){
     vec2 flow=vec2(sin(uGust.z),cos(uGust.z));
     vec2 pos=p.xz-uGust.xy;
     float along=dot(flow,pos),span=.74+.295*max(.0,along);
     float edge=abs(dot(pos,vec2(flow.y,-flow.x)));
     float pressure=(1.-smoothstep(span*.58,span,edge))*(1.-smoothstep(.34,2.32,abs(along-uGust.w)));
     p.xz+=flow*aInfo.y*pressure*.87;
     p.y-=pressure*aInfo.y*.32;
   }
   p.xz+=blow.xy*aInfo.y*1.25;p.y-=min(.75,length(blow.xy)*.8)*aInfo.y*.7;
   if(d2<.547){
     float push=(1.-smoothstep(.032,.547,d2))*aInfo.y;
     p.xz+=diff*(push*.629/max(.016,sqrt(d2)));
     p.y-=push*.512;
   }
 }
#endif
#ifdef FX
 #ifndef DEPTH
 if(kind==30.){
   float swell=smoothstep(.0,3.2,aInfo.z)*(1.-.55*smoothstep(60.,190.,distance(uEye.xz,p.xz)));
   float a=p.x*.31+p.z*.12-uTime*.92,b=p.x*.17-p.z*.29+uTime*.71,c=p.x*.83+p.z*.61-uTime*1.63;
   p.y+=swell*(1.+1.3*uAir.x)*(.21*sin(a)+.14*sin(b)+.045*sin(c))+.035*sin(uTime*.8+p.z*.11);
   // Breakers roll up the beach where it grows shallow.
   float near=smoothstep(.2,1.,aInfo.z)*(1.-smoothstep(2.2,4.2,aInfo.z));p.y+=near*pow(.5+.5*sin(aInfo.z*2.6+uTime*1.05+.5*sin(p.z*.07)),5.)*(.4+.3*uAir.x)+smoothstep(.05,.6,aInfo.z)*(ringOf(p.xz,uRing)+ringOf(p.xz,uRing2));
 }
 if(kind==29.){
   vec3 cell=vec3(17.,12.,17.);
   float flake=step(aInfo.y,-.5);
   vec3 drop=mod(aN*cell+mix(vec3(1.9,-15.5,.8),vec3(.7,-1.15,.35),flake)*uTime+flake*vec3(.5*sin(uTime*.9+aN.x*40.),0.,.5*cos(uTime*.7+aN.z*40.))-uEye,cell)-cell*.5;
   vec2 face=normalize(vec2(drop.z,-drop.x)+vec2(.0001,0.));
   p=uEye+drop+vec3(face.x*aPos.x-.12*aPos.y,aPos.y,face.y*aPos.x-.05*aPos.y);
 }
 #endif
 float vapor=fract(uTime*.563+aInfo.y*.617);
 // No branch here either, for the same reason as the moth above.
 vec3 rise=convert(vec3(.117*sin(aInfo.y*3.+vapor*7.)*vapor+.163*vapor*vapor,.86*vapor,.084*vapor*sin(uTime*1.64+aInfo.y)),0.);
 p+=rise*step(14.5,kind)*step(kind,15.5);
 if(kind==24.){
   float turn=sin(uTime*8.1+aPos.x*4.7+aPos.z*4.1);
   p.y+=max(.0,aPos.y)*turn*.029;
   p.x+=aPos.y*.017*sin(uTime*11.+p.z*3.2);
 }
 if(kind==23.){
  p.x+=.007*sin(10.74*uTime+p.z*4.);
  p.y+=.006*sin(13.52*uTime+p.x*7.9);
 }
 if(kind==10.){
  p.x+=sin(uTime*5.1+p.z*19.)*.048;
  p.y+=sin(uTime*12.+p.x*12.)*.055;
 }
#endif
#ifdef HULL
 // The outline is the object grown a little and set behind itself in depth.
 vec3 middle=uStep;float away=distance(p,uEye);
 p+=normalize(normalize(convert(aN,0.))+.9*normalize(p-middle+vec3(1e-4)))*(.0034*away+.004);
 vec4 near=uVP*vec4(p,1.),deep=uVP*vec4(p+(p-uEye)/away*uTint,1.);
 gl_Position=vec4(near.xy/near.w*deep.w,deep.zw);
#else
 gl_Position=uVP*vec4(p,1.);
#endif
#ifndef DEPTH
 vPlace=p;
 vec3 normal=normalize(convert(aN,0.));
#ifdef TEX
 vSkin=vec3(aInfo.yz,floor(aInfo.x*.01+.0005)-1.);vFace=normal;
#endif
 vec3 eye=uEye-p;
 float whole=length(eye),dist=max(.3,whole-uStand);vec3 view=eye/max(.01,whole);
 
#ifdef SKIN
 float ao=kind==25.||kind>39.5&&kind<41.5?1.:aInfo.z;
#else
 float ao=kind==25.||kind>39.5&&kind<41.5||aInfo.x>=100.?1.:aInfo.z;
#endif
#ifdef SKIN
 ao=mix(ao,1.,paint);
#endif
 float up=normal.y*.5+.5;
 float lum=dot(normal,uSun);
 float hemi=.39+up*.41;
 float spec=0.;
#ifdef FLORA
 if(kind==4.||kind==5.||kind==25.){hemi*=.95;lum=max(.055,lum);}
 if(kind==18.||kind==22.){
  hemi=.4+.193*up;lum=.12+.84*lum;
 }
#endif
 // Leaves and blades are thin: the sun comes through from behind.
 float thin=step(39.5,kind)*step(kind,41.5),through=0.;
 if(kind==40.){hemi=.34+.26*up;lum=.12+.84*lum;through=max(0.,dot(-view,uSun));through*=.3*through*(.55+.45*up);}
 if(kind==41.){hemi=.69;lum=max(0.,lum);through=max(0.,dot(-view,uSun));through*=.16*through;}
 if(kind==7.){hemi+=.077;lum=.15+.84*lum;}
#ifdef SKIN
 // Light travels through skin, so its edge between light and dark is soft.
 lum=mix(lum,.3+.62*lum,paint);
#endif
 if(kind==6.||kind==9.||kind==7.){
   spec=pow(max(0.,dot(normal,normalize(view+uSun))),kind==6.?24.:11.);
   spec*=kind==6.?.91:kind==7.?.13:.48;
 }
#ifdef SKIN
 // Hair shines in a band across its strands, which hang down over the head.
 float hair=paint*step(.667,aCol.y)*step(aCol.x,.5);
 vec3 fall=vec3(0.,-1.,0.)+normal*(normal.y+.22);
 vec3 halfway=normalize(view+uSun);
 float along=dot(fall,halfway)/max(.05,length(fall));
 spec=mix(spec,pow(max(0.,1.-along*along),22.)*.34*smoothstep(-.1,.5,lum),hair);
#endif
 float rim=1.-abs(dot(normal,view));
 rim=rim*rim*rim*max(0.,lum+.08);
#ifdef FLORA
 rim*=1.-thin;
#endif
 vec3 col=base*uTint;
#ifndef SKIN
 // Where blades of grass are too far to be drawn, the land takes their colour.
 if(kind==3.){
  // Under a dense meadow it is green everywhere.
  float afar=max(max(uLoft,uLush*.25),smoothstep(34.,70.,dist)*.8)*smoothstep(-.015,.045,base.g-base.r)*smoothstep(-.35,.25,p.y);
  col*=mix(vec3(1.),vec3(1.34,1.52,.86),afar);
  // Between and beyond the tufts of a dense meadow the land has their colour (greens.js, lushTones), with its own light and shade.
  float turf=uLush*(1.-uGrove)*smoothstep(-.015,.045,base.g-base.r)*smoothstep(-.35,.25,p.y)*smoothstep(.62,.8,normal.y)*mix(.5,.9,smoothstep(6.,22.,dist));
  float wavy=.5+.25*sin(p.x*.31+1.7*sin(p.z*.13))+.25*sin(p.z*.27+1.3*sin(p.x*.17));
  col=mix(col,mix(vec3(.25,.34,.135),vec3(.37,.43,.155),wavy)*uTint*clamp(dot(base,vec3(.3,.6,.1))*3.4,.62,1.12),turf);
 }
 // Round Frosthold, above the snow line, it lies on all that faces up.
 if(uFog>.5&&kind!=3.&&(kind<23.5||kind==25.||kind>39.5&&kind<41.5)){
  float lie=(1.-smoothstep(38.,58.,distance(p.xz,vec2(-128.,-128.))))*smoothstep(28.,36.,p.y);
  if(uRoom.z>0.){vec2 e=uRoom.zw-abs(p.xz-uRoom.xy);lie*=1.-step(-.1,min(e.x,e.y))*step(p.y,uLamp.y+1.6);}
  float hold=kind==4.||kind==25.||kind==18.||kind==22.||kind==40.?.8*smoothstep(-.05,.75,normal.y):kind==5.||kind==41.||kind==19.||kind==20.?.5:smoothstep(.45,.8,normal.y);
  float rocky=step(1.5,kind)*step(kind,2.5);
  up=mix(up,min(up,.6),lie*rocky);
  col=mix(col,vec3(.86,.92,1.02)*uTint*(1.+.45*rocky),lie*hold*.93);
 }
#endif
 vec3 cool=mix(vec3(.73,.82,1.04),vec3(.83,.8,.9),step(6.5,kind)*step(kind,7.5));
 vec3 warm=vec3(1.,.827,.556);
 vec3 fire=uFire-p;
 float d2=dot(fire,fire);
 vec3 indoor=vec3(1.,.46,.13)*max(.0,dot(normal,normalize(fire))*.72+.16+.24*step(1.01,uHeat))*1.62*uHeat/(d2+1.14*uHeat)*(1.+.1*sin(uTime*11.)+.07*sin(uTime*23.7));
 vLit=col*(hemi*mix(cool,vec3(.38,.56,.8),uNight)*ao+indoor);
 vSun=(col*(.16+max(0.,lum)*.69)+rim*.36+spec)*mix(warm,vec3(.26,.32,.54),uNight);
#ifdef FLORA
 vSun+=col*vec3(1.05,.98,.3)*through*(1.-.8*uNight);
#endif
 // Low sunlight still catches the contour of hair, cloth and skin in
 // the tree's shadow. Compute the grazing angle once per vertex.
 if((kind==0.||kind==7.)&&uGrove>.0){
   float edge=1.-abs(dot(normal,view));
   float behind=max(0.,dot(-view,uSun));
   vLit+=vec3(.296,.157,.089)*uGrove*(1.-uNight)*edge*edge*behind*behind;
 }
 if(uRoom.z>0.){
   vec2 edge=uRoom.zw-abs(p.xz-uRoom.xy);
   float mask=smoothstep(-.13,.184,min(edge.x,edge.y))*(1.-smoothstep(.72,1.5,p.y-uLamp.y));
   vec3 l=uLamp-p,f=uEmbers.xyz-p;
   // Rooms after the user's pictures (w below zero) have calmer light that also reaches the far sides.
   float calm=step(uEmbers.w,-.5),blue=max(0.,uEmbers.w);
   vec3 glow=mix(mix(vec3(1.,.35,.099),vec3(.265,.665,1.),blue),vec3(.95,.47,.2),calm);
   float firePower=1.+.081*sin(uTime*12.62)+.13*sin(uTime*4.85);
   float lamp=max(0.,dot(normal,normalize(l))+.29)*2.2*uHall/(1.86*uHall+dot(l,l));
   float embers=max(0.,dot(normal,normalize(f))+.41)*(2.62-blue*.67)*firePower/(1.29+dot(f,f));
   vec3 spill=lamp*mix(vec3(1.,.653,.311),vec3(.5,.42,.32),calm)+embers*glow+vec3(.4,.37,.37)*calm;
   vec3 bounce=vLit*.653+col*spill+spill*.032;
   vLit=mix(vLit,bounce/(1.+.36*max(vec3(.0),bounce-.48)),mask);
   vSun*=1.-mask*.73;
   // Moss does not grow on a swept floor.
   if(kind>1.5&&kind<2.5)up=mix(up,min(up,.6),mask);
 }
#ifdef FX
 if(kind==24.){vLit=aCol*vec3(1.21,1.118,1.042)*(1.13+.183*sin(uTime*12.+aPos.z*3.));vSun=vec3(.0);}
 if(kind==23.){vLit=vec3(1.7,1.35,.596);vSun=vec3(0.);}
 if(kind==8.||kind==10.){vLit=aCol*(1.1+(.067*sin(uTime*7.+p.z)));vSun=vec3(.0);}
 if(kind==14.){vLit=col*(.94+.21*sin(uTime*2.+p.y*4.));vSun*=.29;}
 if(kind==13.){vLit=col;vSun*=0.;}
#endif
 vAxis=aN*aN;
#ifdef SKIN
 vRest=aPos;vTurn=aN;vCut=vec4(aCol.xy,aPos.z,wear);
 {// What hangs on the arm takes the side view with the arm, everything else the one without. Hands are 2.
  float code=floor(aInfo.y+.5),mix2=floor(code/1024.)/15.,rest=code-floor(code/1024.)*1024.,b2=floor(rest/32.),b1=rest-b2*32.;if(code<32.){b1=code;b2=code;}
  float one=step(2.5,b1)*step(b1,8.5)+step(27.5,b1)*step(b1,29.5),two=step(2.5,b2)*step(b2,8.5)+step(27.5,b2)*step(b2,29.5);vCut.z=mix(one,two,mix2)+step(4.5,b1)*step(b1,8.5)*(step(b1,5.5)+step(7.5,b1));
  // 4: a coloured painting that is dyed anew.
  vCut.z+=4.*step(.02,max(abs(base.r-1.),max(abs(base.g-1.),abs(base.b-1.))))*step(wear,6.5)*step(.5,wear);}

#endif
#ifdef FX
 // Kept out of any branch: some old drivers corrupt transforms inside one.
 float puff=step(31.5,kind)*step(kind,34.4);
 vAxis=mix(vAxis,vec3(dot(hub.xz,vec2(.713,.377)),wide,tall),puff);up=mix(up,aInfo.z,puff);
#endif
 #ifdef FX
 // Windows: which way they face, and how high in the window this point is.
 float window=step(34.5,kind)*(1.-step(35.5,kind)*step(kind,36.5))*step(kind,39.5);vAxis=mix(vAxis,normal,window);up=mix(up,aInfo.z,window);
#endif
 if(kind==25.||kind==40.)vLocal=vec3(aInfo.yz,0.);
 else if(kind==41.){
  // Four stands of blades: which one, whether this corner is up, and its side.
  float which=floor(aInfo.z*.25+.01),rest=aInfo.z-which*4.,top=step(1.5,rest),along=rest-2.*top,row=step(1.5,which);
  vLocal=vec3(.5+.25*(which-2.*row+.02+.96*along),.5+.25*(row+.02+.965*(1.-top)),top);
 }
 else if(abs(kind-3.)<.3||kind==9.){vLocal=p;
#ifndef SKIN
  if(kind==3.)vLocal.y=aInfo.y;
#endif
 }
 else if(kind==34.||kind==38.)vLocal=aCol;
 else vLocal=aPos;
#ifdef FX
 // Glass: which side is seen, how far the view through it reaches, its light.
 float pane=step(34.5,kind)*step(kind,35.5);
 vLocal=mix(vLocal,vec3(dot(normal,view),uTint>0.?smoothstep(uTint*.62,uTint*.96,dist):1.,0.),pane);
 vLit=mix(vLit,aCol,pane);vSun*=1.-pane;
#endif
#ifdef SKIN
 if(paint>.5)vLocal=vec3(aCol.xy,3.+dot(tone,vec3(.3333)));
#endif
 // Overcast light is flat and cool. Lightning lifts everything for a moment.
 vSun*=1.-.83*uAir.x;
 vLit*=mix(vec3(1.),vec3(.83,.92,.98),uAir.x);
 vLit+=base*uAir.z*vec3(.62,.72,.98)*(.35+.4*up);
 float veil=uFog<0.?(-uFog)*(1.+1.31*(1.-smoothstep(8.,43.,p.y))):uFog<.06?mix(.46,.032,smoothstep(8.,44.,p.y)):uFog;
 if(uFog>.4&&uFog<1.3)veil*=mix(1.,.121,smoothstep(4.,32.,p.y)*smoothstep(45.,88.,dist));
 // Seen from afar the castle is lit like a painting: evening gold from the left,
 // blue shade on the right, whichever way the sun has gone.
 if(uFog>=0.&&uFog<.06&&abs(kind-8.)>.4){
   float grand=mix(.74,1.,smoothstep(16.,70.,dist)),gold=max(0.,dot(normal,vec3(-.63,.42,.65))),shade=max(0.,dot(normal,vec3(.7,.1,.3)));
   vec3 stone=base*mix(.84,1.08,smoothstep(33.,60.,p.y));
   vec3 day=stone*(vec3(.47,.5,.6)+gold*vec3(1.06,.8,.5)*(1.-.5*max(0.,normal.y))+max(0.,normal.y)*vec3(.06,.07,.1)-shade*vec3(.1,.08,.02));
   vec3 dark=stone*(vec3(.13,.18,.34)+gold*vec3(.2,.28,.46));
   vLit=mix(vLit,mix(day,dark,uNight),grand);vSun*=mix(.3,.2,smoothstep(16.,70.,dist));
 }
#ifdef FLORA
 if(kind==4.||kind==25.){
    float canopy=smoothstep(.45,1.12,p.y);
    float backlight=pow(max(.0,dot(-view,uSun)),3.)*(1.-uNight);
    vLit*=vec3(.87,.96,1.086);
    vSun*=vec3(.98,1.,.96);
    vSun+=backlight*canopy*(col*vec3(1.,.77,.22)+vec3(.062,.043,.008));
 }
#endif
 if(abs(kind-3.)<.3||kind==2.){
    // Ambient color from the canopy, including reflected blue light in depressions.
    float valley=(1.-smoothstep(8.,43.,p.y))*smoothstep(12.,62.,dist);
    vLit+=vec3(.009,.022,.044)*valley*(1.-uNight);
 }
 if(uFog>0.&&dist>9.){
   float catchLight=pow(max(.0,dot(-view,uSun)),6.);
   float mist=smoothstep(9.,56.,dist)*(1.-smoothstep(10.,39.,p.y));
   float alpineHaze=uAlpine*smoothstep(31.,153.,dist)*(1.-smoothstep(36.,91.,p.y));
   vLit+=vec3(.123,.094,.051)*catchLight*mist*(1.-uNight);
   vLit+=vec3(.018,.034,.052)*alpineHaze;
   veil*=1.+.38*mist+.24*alpineHaze;
 }
#ifdef FX
 if(kind==15.){
   up=.121*abs(dot(normal,view))*smoothstep(.03,.169,vapor)*(1.-smoothstep(.31,.942,vapor));
   vLit=col;vSun=vec3(0.);
 }
 if(kind==27.){
    up=abs(dot(normal,view));
    float lit=clamp(.42*normal.y+.36*dot(uSun,normal)+.33+.14*(aCol.r-.5),0.,1.);
    vec3 milk=mix(vec3(.372,.361,.577),vec3(1.012,.812,.688),lit);
    vLit=mix(milk,vec3(.112,.173,.345)+lit*vec3(.137,.215,.291),uNight);
    vSun=vec3(0.);
 }
 if(kind==28.){vSun=vec3(0.);vLit=mix(.51*vec3(.622,.888,1.)+vLit*.551,vec3(.19,.42,.67),uNight);}
 if(kind==30.){
   float k=smoothstep(.0,3.2,aInfo.z)*(1.+1.3*uAir.x);
   float a=p.x*.31+p.z*.12-uTime*.92,b=p.x*.17-p.z*.29+uTime*.71;
   normal=normalize(vec3(-k*(.0651*cos(a)+.0238*cos(b)),1.,-k*(.0252*cos(a)-.0406*cos(b))));
   vLit=normal;vSun=vec3(0.);up=aInfo.z;
 }
 if(kind==33.)vLit=aCol;
 if(kind==37.||kind==39.){vLit=aCol;vSun=vec3(0.);}
 if(kind==38.){vLit=aCol;vSun=vec3(0.);up=uTint;}
 if(kind==34.){vLit=vec3(aN.x,0.,0.);vSun=vec3(0.);up=aInfo.z;}
 if(kind==29.){up=.34*uTint;vLit=aCol*mix(.92,.42,uNight)+uAir.z*.4;vSun=vec3(0.);}
 if(kind==26.){up=aInfo.z*uTint;vLit=aCol;vSun=vec3(0.);}
 if(kind==17.){vLit=col*mix(1.14,.74,uNight);vSun=col*.26;}
#endif
#ifdef FLORA
 if(kind==20.){
    vLit=col*mix(vec3(.46,.632,.739),vec3(.261,.501,.596),uNight);
    vSun=col*mix(vec3(.78,.606,.444),vec3(.166,.184,.32),uNight);
 }
#endif
#ifdef FX
 if(kind==21.){vLit=vec3(1.57,1.52,.595);vSun=vec3(.18);}
#endif
#ifdef FLORA
 if(kind==18.||kind==22.)vLit*=vec3(.74,.92,1.16);
 if(kind==22.)vLit+=vec3(.03,.054,.051)*(1.-uNight);
#endif
 veil*=1.+2.7*uAir.w;
 // The haze lies low. Whoever climbs above it looks down through less of it.
 veil*=1.-.74*uLoft;
 vData=vec4(kind,dist,kind==18.?max(aInfo.y,.545*(1.-abs(dot(normal,view)))):up,veil);
 #ifdef SKIN
 // People cast shadows from a simpler mesh, so stand further off its surface.
 vShadow=(uLight*vec4(p+normal*.062,1.)).xyz*.5+.5;
#else
 vShadow=(uLight*vec4(p+normal*.029,1.)).xyz*.5+.5;
#endif
#endif
}
`
// The air under the great trees. Everything that stands in it, near or far, a
// whole tree or the picture of one, must use the same air, or distant trees
// come out clearer than the ones in front of them.
const groveAir=`
// The air between here and the horizon. Land, trees, pictures of trees and the
// castle all stand in the same one: thick and blue in the valleys, clear on the
// heights. x is how much of it there is, yzw its colour.
vec4 valeAir(float d,float y,vec3 mist,float thick){
 float a=(d*.0021+d*d*.0000265)*thick*mix(1.,.42,smoothstep(3.,44.,y));
 vec3 deep=mist*vec3(.6,.8,.98),pale=mist*vec3(.96,.98,1.04);
 return vec4(min(.9,1.-exp(-a)),mix(deep,pale,smoothstep(110.,290.,d)*.75));
}
float groveFog(float dist,float y,float halo){
 return 1.-exp2(-dist*(.018+.004*exp2(-max(0.,y-2.48)*.292)+.007*halo)-dist*dist*.00119);
}
vec3 groveVeil(vec3 ray,float y,float dist,float halo,float foliage){
 float overstory=smoothstep(3.32,11.26,y),height=smoothstep(.04,.84,ray.y);
 float gold=(1.-smoothstep(.037,.492,ray.y))*(.54+.46*halo),horizon=(1.-smoothstep(.0,.326,ray.y))*halo;
 float layer=1.-exp2(-.00147*dist*dist-.0145*dist);
 vec3 blaze=mix(vec3(.623,.508,.368),vec3(1.085,.655,.483),gold);
 blaze=mix(blaze,vec3(1.2,.79,.695),horizon*layer);
 vec3 high=mix(vec3(.391,.443,.402),vec3(.254,.357,.361),height);
 vec3 veil=mix(blaze,high,clamp(overstory*.741+height*.496,0.,1.));
 veil=mix(veil,vec3(.094,.229,.266)+vec3(.074,.059,.129)*halo,uNight);
 return mix(veil,vec3(.493,.417,.273),smoothstep(2.18,5.6,y)*foliage*.346*(1.-uNight));
}
// Light that the air throws back on top of the haze, for things far off.
vec3 groveGlow(vec3 ray,float y,float halo){
 float light=1.-uNight,over=smoothstep(3.32,11.26,y);
 return light*(vec3(.178,.119,.057)*.5*(.41+.59*halo)+vec3(1.,.57,.24)*.092*halo*(.316+.684*(1.-over))+vec3(.201,.072,.047)*.785*(1.-smoothstep(.07,.486,abs(ray.y))));
}
`
const frag=`
precision highp float;
varying vec3 vLit,vSun,vShadow,vLocal,vPlace,vAxis;
varying vec4 vData;
#ifdef SKIN
varying vec3 vTurn;varying vec4 vCut;uniform sampler2D uWear;
#endif
uniform sampler2D uMap,uGrain,uBrush,uNeedles,uFarMap,uPeople;
#if defined(FLORA)&&!defined(SKIN)
uniform sampler2D uGreens;
#endif
uniform mat4 uFarLight;
uniform vec4 uAir;
uniform float uClear,uLush,uDusk,uNight,uPixel,uTime,uGrove,uFarSize,uRot,uVale,uSky2;
#ifdef FX
${RINGS}#endif
#ifdef SKIN
varying vec3 vRest;uniform vec4 uMend;
#endif
#ifdef TEX
varying vec3 vSkin,vFace;
uniform mediump sampler2DArray uSkins,uRelief;
uniform vec3 uLamp;uniform vec4 uRoom,uEmbers;
#endif
${groveAir}
uniform vec3 uMist,uEye,uSun,uPoolAt;
uniform sampler2D uPool;
#ifdef FX
// What one sees through a window nobody has built a room behind: floor, ceiling
// and back wall found by following the view into the house, daylight that falls
// in from here, a lamp somewhere that takes over at night, and the sky in the glass.
vec3 glazedRoom(vec3 n,float high,vec3 tone,float wavy){
 vec3 rd=normalize(vPlace-uEye);if(dot(rd,n)>0.)n=-n;
 vec3 side=normalize(vec3(n.z,0.,-n.x)+vec3(1e-4,0.,0.));float in0=max(.05,-dot(rd,n));
 float t=min(2.7/in0,rd.y<0.?(1.25+high)/max(1e-3,-rd.y):(1.05-high)/max(1e-3,rd.y));
 vec3 p=vPlace+rd*t;float deep=t*in0,y=high+rd.y*t,x=dot(p,side);
 float back=smoothstep(2.6,2.7,deep),floorY=step(y,-1.2);
 // On the back wall stand dark shapes: shelves, a cupboard, a door.
 float c=floor(x*.62),h=fract(sin(c*12.99+floor(dot(vPlace,n))*4.1)*43758.5),q=fract(x*.62);
 float thing=back*step(.12,q)*step(q,.88)*step(y,-.3+.9*h),shelf=thing*step(.5,h)*step(.82,fract(y*2.9));
 vec3 wall=tone*mix(.62,.9,back)*(1.-.45*floorY);wall=mix(wall,tone*vec3(.42,.36,.32),thing*.8);wall+=shelf*.05;
 float fall=exp(-deep*.62)*(.35+.65*smoothstep(1.1,-1.2,y));
 vec3 day=wall*(vec3(.17,.17,.18)+fall*vec3(.62,.66,.7))*(1.-uNight)*(1.-.35*uAir.x);
 // The lamp: seen itself when one looks at it, and its light on everything round it.
 vec2 l=vec2((fract(x*.27+h*.13)-.5)/.27,y-.25);float glow=exp(-dot(l,l)*.55);
 // In the evening the whole room is lit and the glass shines out into the street.
 vec3 lamp=(wall*vec3(1.42,.93,.5)*(.6+1.4*glow)+vec3(.44,.26,.1)*uDusk)*mix(.1,1.35,uDusk)+vec3(1.,.82,.5)*back*exp(-dot(l,l)*9.)*mix(.12,.9,uDusk);
 float slant=1.-in0,fres=.05+.8*slant*slant*slant*slant;vec3 up=reflect(rd,n);
 vec3 sky=mix(uMist*.95,vec3(.62,.76,.88),smoothstep(-.1,.7,up.y))*(1.-.75*uNight);
 return mix(day+lamp,sky,min(.85,fres+.1*wavy*(1.-uNight))*(1.-.65*uDusk));
}
#endif
#ifdef FX
// Out of a window high up in the castle: sky with slow clouds, stars, and three
// chains of hills that slide past one another as one walks by.
vec3 outlook(vec3 tone,float wavy){
 vec3 rd=normalize(vPlace-uEye);float a=atan(rd.x,rd.z),y=rd.y;
 vec3 haze=mix(uMist,vec3(.95,.72,.5),.35*uDusk*(1.-uNight)),sky=mix(haze*1.1,mix(vec3(.42,.6,.84),vec3(.035,.05,.12),uNight),smoothstep(-.05,.55,y));
 float c=texture2D(uGrain,vec2(a*.42+uTime*.0011,y*1.1+.2)).a*.6+texture2D(uGrain,vec2(a*1.1-uTime*.0017,y*2.6)).a*.4;sky=mix(sky,mix(vec3(1.,.95,.88),vec3(.09,.11,.18),uNight)*(1.-.35*uAir.x),smoothstep(.5,.72,c)*smoothstep(-.02,.25,y)*.75);
 vec2 g=floor(vec2(a*70.,y*70.));float s=fract(sin(dot(g,vec2(12.99,78.23)))*43758.5);sky+=uNight*step(.985,s)*smoothstep(.1,.3,y)*.7*(1.-smoothstep(.1,.45,length(fract(vec2(a*70.,y*70.))-.5)));
 vec3 col=sky;for(int i=0;i<3;i++){float k=float(i),shift=dot(vPlace.xz,vec2(rd.z,-rd.x))*(.0012+.0035*k),h=.05-.085*k+(texture2D(uGrain,vec2((a+shift)*(.19+.12*k)+k*.37,.31+k*.21)).a-.5)*(.3-.05*k);
  float hill=smoothstep(-.004,.004,h-y);vec3 wood=mix(vec3(.2,.31,.2),vec3(.3,.36,.24),texture2D(uGrain,vec2((a+shift)*3.,y*5.+k)).a)*mix(1.,.16,uNight);col=mix(col,mix(haze,wood,.3+.27*k),hill);}
 return mix(col,vec3(.8,.86,.9)*(1.-.8*uNight),.05+.07*wavy)*(.93+.14*tone.b);
}
#endif
float farDepth(vec2 p,float d){
 return step(d,dot(texture2D(uFarMap,p).xy,vec2(1.,.0039215686)));
}
float testDepth(vec2 p,float d){
 vec2 q=texture2D(uMap,p).xy;
 return step(d,dot(q,vec2(1.,.0039215686)));
}

#ifdef CUT
// The view from above: whatever stands between the eye and the traveller opens.
uniform vec4 uCut,uNook,uSide;
void opened(){
 vec3 to=uCut.xyz-uEye,at=vPlace-uEye;float L=length(to),t=dot(at,to)/L,high=vPlace.y-uCut.y;
 vec2 q=vPlace.xz-uNook.xy;
 if(uSide.w>0.&&abs(q.x)<uNook.z+2.1&&abs(q.y)<uNook.w+2.1){
  // Of the room itself: no roof, and no wall on the side of the camera.
  float up=vPlace.y-uSide.x;
  if(up>uSide.w)discard;
  float wall=max(uSide.y==0.?-9.:uSide.y*q.x-uNook.z,uSide.z==0.?-9.:uSide.z*q.y-uNook.w);
  if(up>.32&&wall>-.2||up>1.02&&wall>-.85)discard;
 }
 if(t<L-1.1&&high>.35){
  float R=length(at-to*(t/L)),grain=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
  // Crowns and gables high above the head open much wider than a fence does.
  if(R<(uCut.w+min(7.,.95*max(0.,high-1.9)))*(.93+.12*grain))discard;
 }
}
#endif

// ---- a bed the water has left: wet silt first, then stones, and in the depth mud that dries and cracks.
#ifndef SKIN
uniform vec4 uLow,uTarn;
vec2 cellAt(vec2 g){return fract(sin(vec2(dot(g,vec2(127.1,311.7)),dot(g,vec2(269.5,183.3))))*43758.5);}
// x: way to the nearest middle, y: way to the border, z: a number of its own
vec3 cells(vec2 p){vec2 g=floor(p),f=p-g;float a=9.,b=9.,id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),h=cellAt(g+o),r=o+.12+.76*h-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h.x+h.y*.37;}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b)-sqrt(a),fract(id*7.31));}
vec3 bedOf(vec3 col,vec2 q,float deep,float dist){
 // Which water this bed belongs to follows from the place.
 vec2 l=(q-vec2(62.,-58.))/vec2(20.,14.5);float low=length(l)<1.32?uLow.x:abs(q.y+24.25-sin(.222*q.x)*.94)<8.?uLow.y:length(q-vec2(34.,74.))<6.?uLow.w:q.x>15.&&q.x<73.&&q.y<-20.&&q.y>-85.?uLow.z:length(q-uTarn.xy)<uTarn.z?uTarn.w:0.;
 float dry=smoothstep(-.02,.1,low-deep);if(dry<.01)return col;
 float age=smoothstep(.05,1.1,low-deep),near=1.-smoothstep(16.,34.,dist),n=texture2D(uGrain,q*.061).w,f=texture2D(uGrain,q*.37).w,g=texture2D(uGrain,q*1.3).w;
 float stony=smoothstep(.44,.6,n+.22*(1.-smoothstep(.15,.9,deep))-.05);
 vec3 silt=mix(vec3(.56,.475,.36),vec3(.72,.635,.5),f*.7+.3*g)*(.86+.28*n),tone=silt;
 // Mud: plates with raised, paler rims and dark cracks between them. They open as it dries.
 vec3 c=cells(q*1.55+.35*vec2(f,g)),c2=cells(q*4.3+3.);float gap=.085*age,crack=1.-smoothstep(gap*.45,gap+.02,c.y),fine=(1.-smoothstep(0.,.05,c2.y))*.45*age;
 tone=mix(tone,tone*(.9+.24*c.z),near*.8);tone*=1.+.12*near*age*(1.-smoothstep(.1,.26,c.y));tone*=1.-near*(crack*.68*step(.02,age)+fine*.35);
 // Stones: round, each of its own colour, lit from above and dark underneath.
 vec3 s1=cells(q*3.1+.7),s2=cells(q*7.7+5.);float b1=(1.-smoothstep(.3,.46,s1.x))*step(.28,s1.z),b2=1.-smoothstep(.3,.44,s2.x);
 vec3 k1=mix(vec3(.4,.39,.4),vec3(.74,.69,.61),s1.z)*(1.22-.5*smoothstep(0.,.45,s1.x)),k2=mix(vec3(.37,.35,.34),vec3(.7,.63,.54),s2.z)*(1.18-.42*smoothstep(0.,.42,s2.x));
 vec3 shingle=mix(silt*.62,k2,b2*near);shingle=mix(shingle,mix(silt*.85,silt*1.05,f),1.-near);shingle=mix(shingle,k1,b1*near);
 tone=mix(tone,shingle,stony);
 // What has only just come out is dark and shines.
 float wet=1.-smoothstep(0.,.55,low-deep-.04);tone*=mix(1.,.5,max(wet,.35*smoothstep(1.2,2.4,deep)));
 return mix(col,col*tone/vec3(.36,.385,.31),dry);
}
#endif
void main(){
#ifdef CUT
 opened();
#endif
#ifdef FLORA
 // Holes between leaves go first, before any shadow or lighting work.
 float ink=0.;
#ifndef SKIN
 if(vData.x>39.5&&vData.x<41.5){
   vec4 twig=texture2D(uGreens,vLocal.xy);if(twig.a<.5)discard;ink=twig.r;
 }else
#endif
 if(abs(vData.x-25.)<.31){
   vec4 twig=texture2D(uNeedles,vLocal.xy);
   if(twig.a<mix(.419,.298,smoothstep(9.,38.,vData.y)))discard;
   ink=clamp(twig.r/max(.476,twig.a),.12,1.);
 }else if(abs(vData.x-18.)<.19){
   // Blend three projections in the local frame. A single diagonal projection
   // turns leaf groups into stripes on steep branches and on the underside.
   vec3 axis=vAxis*vAxis;
   axis/=max(.001,axis.x+axis.y+axis.z);
   vec3 q=vLocal*mix(.584,.764,uGrove);
   vec4 brush=texture2D(uBrush,q.zy+vec2(.369,.71))*axis.x+texture2D(uBrush,q.xz+vec2(.281,.052))*axis.y+texture2D(uBrush,q.xy)*axis.z;
   if(brush.a<.515+.023*uGrove-.201*smoothstep(11.,32.,vData.y)+.644*pow(max(.0,vData.z),1.627))discard;
   ink=clamp(brush.r/max(.46,brush.a),.05,1.);
 }
#endif
 float s=1.,outer=1.;
 // A wide, coarse map carries shade to the middle distance. The sharp map
 // around the player fades into it, so no edge travels with the camera.
 vec2 rim=abs(vShadow.xy-.5);
 if(uFarSize>0.&&vData.y<62.&&(max(rim.x,rim.y)>.37||uPixel<=0.)){
   vec3 q=(uFarLight*vec4(vPlace,1.)).xyz*.5+.5;
   vec2 e=abs(q.xy-.5);
   if(max(e.x,e.y)<.495&&q.z>0.&&q.z<1.){
     float d=q.z-.0021;vec2 k=vec2(.6,-.6)*uFarSize;
     float sh=farDepth(q.xy+k.xx,d)+farDepth(q.xy+k.xy,d)+farDepth(q.xy+k.yx,d)+farDepth(q.xy+k.yy,d);
     outer=mix(.035+.24125*sh,1.,smoothstep(.4,.49,max(e.x,e.y)));
   }
 }
 s=outer;
 if(uPixel>0. && all(lessThan(abs(vShadow.xy-.5),vec2(.499)))&&vShadow.z>.0&&vShadow.z<1.){
   float d=vShadow.z-.00068;
   vec2 p=vShadow.xy;
#ifdef SKIN
   vec2 k=vec2(1.05,-1.05)*uPixel;
#else
   vec2 k=vec2(.43,-.43)*uPixel;
#endif
   float sh=testDepth(p+k.xx,d)+testDepth(p+k.xy,d)+testDepth(p+k.yx,d)+testDepth(p+k.yy,d);
   float edge=max(abs(p.x-.5),abs(p.y-.5));
   s=mix(.035+.24125*sh,outer,smoothstep(.37,.49,edge));
 }
#ifdef SKIN
 // Shadow edges are far coarser than a face. Blur them there.
 s=mix(s,.55,vLocal.z>2.?.62:.36*(1.-smoothstep(9.,16.,vData.y)));
#endif
 vec3 col=vLit+vSun*s;
 float k=vData.x;
 float dist=vData.y;
 bool raw=true;
#ifdef TEX
 // Real materials: grain and colour from a photograph, relief from its slopes.
 // Light is known per corner, so the relief tells how much more or less of it a
 // point gets than the flat face would.
 if(vSkin.z>-.5){
   raw=false;
   vec3 at=vec3(vSkin.xy,floor(vSkin.z+.5)),grain=texture(uSkins,at).rgb,slope=texture(uRelief,at).rgb;grain=pow(grain,vec3(1.12))*1.42;
   vec3 face=normalize(vFace),ex=dFdx(vPlace),ey=dFdy(vPlace);vec2 ux=dFdx(vSkin.xy),uy=dFdy(vSkin.xy);
   float turn=ux.x*uy.y-uy.x*ux.y;turn=turn<0.?-1.:1.;
   vec3 T=(ex*uy.y-ey*ux.y)*turn,B=(ey*ux.x-ex*uy.x)*turn;T/=max(1e-6,length(T));B/=max(1e-6,length(B));
   float near=1.-smoothstep(26.,90.,dist);vec3 n=normalize(face+(T*(slope.x*2.-1.)+B*(slope.y*2.-1.))*(.45+.95*near)),d=n-face;
   float hollow=mix(1.,slope.z,.55+.35*near),sun=clamp((max(0.,dot(n,uSun))+.12)/(max(0.,dot(face,uSun))+.12),0.,2.3);
   float lift=1.+.5*d.y+.42*dot(d,vec3(-.63,.42,.65))*uVale;
   if(uRoom.z>0.&&abs(vPlace.x-uRoom.x)<uRoom.z+.6&&abs(vPlace.z-uRoom.y)<uRoom.w+.6)lift+=(.8*dot(d,normalize(uLamp-vPlace))+.9*dot(d,normalize(uEmbers.xyz-vPlace)))*(uEmbers.w<-.5?.62:1.);
   col=(vLit*max(.12,lift)*hollow+vSun*s*sun*mix(1.,hollow,.5))*grain;
   if(k>5.5&&k<6.5){vec3 h=normalize(normalize(uEye-vPlace)+uSun);float g=pow(max(0.,dot(n,h)),26.);col+=vSun*s*g*1.6+vLit*pow(max(0.,1.-abs(dot(n,normalize(uEye-vPlace)))),3.)*.5;}
 }
#endif
 // The country from afar: dark grass, golden meadows, heather, and bare rock in
 // layers wherever a slope is too steep to hold any soil.
 if(raw&&uVale>.5&&dist>34.&&k>1.5&&k<3.5){
   float w=smoothstep(34.,84.,dist);vec2 q=vPlace.xz;
   if(k>2.5){
     float a=texture2D(uGrain,q*.0093).w,b=texture2D(uGrain,q*.031+.37).w,c=texture2D(uGrain,q*.118+.11).w,fine=texture2D(uGrain,q*.47).w;
     float green=smoothstep(-.02,.035,col.g-col.b),trod=smoothstep(.004,.05,col.r-col.g),steep=(1.-smoothstep(.78,.86,vData.z+.09*(b-.5)+.05*(c-.5)))*(1.-trod);
     vec3 field=mix(vec3(.7,.86,.66),vec3(1.42,1.2,.58),smoothstep(.44,.6,a*.6+b*.4));
     field=mix(field,vec3(1.22,.78,.84),smoothstep(.56,.66,b)*.6);field=mix(field,vec3(1.18,.98,.74),smoothstep(.6,.7,c)*.55);
     field*=(.66+.68*c)*(.84+.32*fine);
     // A dense meadow runs on without blotches.
     field=mix(field,vec3(1.02,1.03,.96)*(.9+.2*fine),.72*uLush);
     float layer=texture2D(uGrain,vec2((q.x+q.y)*.021,vPlace.y*.105+.05*b)).w,crack=texture2D(uGrain,vec2((q.x-q.y)*.16,vPlace.y*.05)).w;
     vec3 cliff=vec3(dot(col,vec3(.38,.42,.2)))*vec3(1.3,1.22,1.24)*(.62+.7*smoothstep(.3,.7,layer))*(.78+.44*smoothstep(.35,.65,crack));
     col=mix(col,mix(col*mix(field,vec3(1.12),trod),cliff,steep),w*green);
   }else col*=mix(1.,.8+.4*texture2D(uGrain,vec2((q.x+q.y)*.06,vPlace.y*.09)).w,w);
 }
 if(raw&&(dist<45.0&&k<7.5||dist<150.&&k>2.5&&k<3.5)){
   // On land, height is left out: added to z it cancels on every slope that faces
   // south, and the grain is drawn out into long smears.
   vec2 p=vLocal.xz+vec2(.44,1.)*vLocal.y*step(.5,abs(k-3.));
   // A dug wall of bare earth is not a slope: there the grain has to run down with it.
   p+=vec2(.8,1.1)*vPlace.y*step(abs(k-3.),.3)*step(vData.z,.72)*step(1.12,col.r/max(col.b,.004));
   // The castle's masonry lies level instead of slanting across the walls.
   if(uVale>.5&&k>1.5&&k<2.5&&vPlace.y>27.&&vPlace.z<-62.&&abs(vPlace.x)<37.)p=vec2(vPlace.x+vPlace.z,vPlace.y*1.7);
   if(k<1.5)p=vec2(vLocal.x+vLocal.z,vLocal.y*(k>.5?.22:.95));
   vec3 a=texture2D(uGrain,p*(abs(k-3.)<.3?.145:k<1.5?.88:.33)).rgb-.5;
   float factor=(k<.5?.12:k<1.5?.38:k<2.5?.31:k<3.5?.49:k<6.5?.22:.052);
   col*=1.+factor*(a.x+a.y*.55+a.z*.22)*(1.-smoothstep(24.,k>2.5&&k<3.5?150.:45.,dist));
#ifndef SKIN
   if(k>2.9&&k<3.1&&vLocal.y>.0&&uVale>.5&&uLow.x+uLow.y+uLow.z+uLow.w+uTarn.w>.01)col=bedOf(col,vPlace.xz,vLocal.y,dist);
#endif
   if(k>2.5&&k<3.5){
    vec2 n=texture2D(uGrain,p*.029).yz;
    col*=.69+.64*texture2D(uGrain,p*.081).w;
    col*=.752+n.x*.31+n.y*.16;
    vec2 streak=texture2D(uGrain,vec2(p.x*.41,p.y*.54)).rg;
    col*=.93+.16*streak.y;
    col+=vec3(.054,.044,.022)*smoothstep(.684,.81,streak.x)*smoothstep(.34,.61,streak.y);
   }
  if(k>1.5&&k<2.5){
     float rock=texture2D(uGrain,p*vec2(.231,.344)).w;
     col*=.63+rock*.72+step(.618,rock)*.126;
     float fleck=texture2D(uGrain,p*.89).w;
     float moss=smoothstep(.63,.76,vData.z)*smoothstep(.499,.728,rock*.64+.36*fleck);
     col*=mix(vec3(.86+.29*fleck),vec3(.913,1.18,.61),moss);
   }
#ifdef FLORA
   if(k>3.5&&k<4.5){
     float leaf=texture2D(uGrain,p*.39).w;
     float fleck=texture2D(uGrain,p*1.18+vec2(leaf*.32,-leaf*.32)).w;
     col*=.535+.48*leaf+step(.524,leaf)*.134+.31*fleck;
     col+=vec3(.101,.082,.029)*smoothstep(.573,.666,fleck)*smoothstep(.414,.589,leaf);
   }
#endif
 }
#ifdef FX
 else if(k>8.5&&k<9.5){
   vec2 t=vLocal.xz*vec2(.44,1.8);
   float wave=texture2D(uGrain,t+vec2(uTime*.048,-uTime*.11)).x;
   col+=smoothstep(.66,.93,wave)*.43;
 }
#endif
#ifdef FLORA
 if(abs(k-40.)<.3)col*=.3+.95*ink*ink+.2*ink;
 if(abs(k-41.)<.3){float off=smoothstep(5.,24.,dist);col*=mix(.32+.95*ink,.62+.42*ink,off*.7)*mix(mix(.36,.78,off),1.04,smoothstep(0.,.85,vLocal.z));}
 if(abs(k-25.)<.31){
   col=col*(.618+.648*ink)+vec3(.052,.067,.034)*ink*(1.-.78*uNight);
 }
 if(abs(k-18.)<.19){
    col*=.528+ink*.615;
    float lit=1.-.54*uNight;
    col+=mix(vec3(.091,.071,.017),vec3(.036,.058,.038),uGrove)*lit*ink;
    col+=vec3(.088,.073,.023)*lit*smoothstep(.756,.946,ink);
 }
#endif
 if(uAir.y>.01&&k>1.5&&k<3.5){
   // Rain darkens soil and stone, then gathers in the low patches.
   float pool=texture2D(uGrain,vPlace.xz*.043).w*.7+texture2D(uGrain,vPlace.xz*.19).w*.3;
   float puddle=k>2.5?smoothstep(.53,.6,pool)*uAir.y*smoothstep(15.,19.,dist):.18*uAir.y;
   // Bare earth drinks the rain and turns to mud instead of holding a pool.
   puddle*=1.-.88*smoothstep(1.75,2.5,col.r/max(col.b,.004));
   col*=1.-.27*uAir.y;
   float ring=texture2D(uGrain,vPlace.xz*1.7+vec2(uTime*.6,-uTime*.47)).z;
   col=mix(col,uMist*(.74+.3*ring*step(.05,uAir.y)),puddle*.5*(1.-smoothstep(20.,44.,dist)));
 }
#ifdef SKIN
 if(vLocal.z>2.){
   vec4 art=texture2D(uPeople,vLocal.xy);
   // Full alpha takes the person's own tone. The white of the eye does not.
   float own=clamp(art.a*2.-1.,0.,1.);
   vec3 light=vec3(dot(col,vec3(.3333))/max(.08,vLocal.z-3.));
   col=art.rgb*mix(light,col,own);
   // Single strands, running down the painted locks.
   float hair=step(.667,vLocal.y)*step(vLocal.x,.5)*(1.-smoothstep(3.5,9.,dist));
   float strand=texture2D(uGrain,vec2(vLocal.x*23.,vLocal.y*1.7)).a*.6+texture2D(uGrain,vec2(vLocal.x*61.+.3,vLocal.y*2.9)).a*.4;
   col*=1.+hair*(strand-.5)*1.25;
 }
 // Painted clothes: the views of the sheet are laid on from the front, the back and
 // the sides, and melt into each other where the body turns.
 if(vCut.w>.5){
   float slot=floor(vCut.w-.5);
   // Two kinds of sheets: narrow ones, and wide ones for skirts (wear.js plan()).
   vec4 plan=mix(vec4(.3046875,.170625,.076171875,.0026354),vec4(.2864583,.1604167,.103125,-.0108333),step(1.5,slot)*step(slot,3.5)+step(7.5,slot));vec2 q=vCut.xy;vec3 n=normalize(vTurn);
   float anew=step(3.5,vCut.z),part=vCut.z-4.*anew,hand=step(1.5,part),arm=step(.5,part),gap=(1.-4.*plan.y-4.*plan.z)/5.;
   vec3 w=vec3(max(0.,n.z),max(0.,-n.z),abs(n.x)*mix(1.,.6,hand));w=w*w*w*w;w+=vec3(step(0.,n.z),step(n.z,0.),0.)*.015;w/=w.x+w.y+w.z;
   float y=(1000.-q.y*plan.x*1536.)/1024.,F=gap+plan.y,S=2.*gap+2.*plan.y+plan.z,B=3.*gap+3.*plan.y+2.*plan.z,T=4.*gap+4.*plan.y+3.*plan.z;
   vec2 at=vec2(mod(slot+.01,3.)-.01,floor(slot/3.+.01)),cell=vec2(1./3.,1./4.5);
   // Most points show one view only. What adds less than a twentieth is not read.
   w=max(vec3(0.),w-.05);w/=w.x+w.y+w.z+.0001;
   vec2 u0=(at+vec2(F+q.x*plan.x,y))*cell,u1=(at+vec2(B-q.x*plan.x,y))*cell,u2=(at+vec2(mix(T,S,arm)-vRest.z*plan.x,y))*cell;
   if(vCut.w>12.5){u0=vCut.xy;w=vec3(1.,0.,0.);}
   vec3 art=vec3(0.);
   if(w.x>0.)art+=texture2D(uWear,u0).rgb*w.x;
   if(w.y>0.)art+=texture2D(uWear,u1).rgb*w.y;
   if(w.z>0.)art+=texture2D(uWear,u2).rgb*w.z;
   // (Weapons say themselves where they lie on the picture.)
   // The dye takes on undyed cloth only: leather, brass and skin keep their own colour.
   float top=max(art.r,max(art.g,art.b)),strong=(top-min(art.r,min(art.g,art.b)))/max(top,.05);
   if(vCut.w>12.5)col=vec3(1.);col=mix(col,vec3(1.),smoothstep(.2,.36,strong)*step(6.5,vCut.w));art=pow(art,vec3(1.1))*1.26;if(anew>.5)art=vec3(min(1.15,dot(art,vec3(.36,.42,.22))*3.2));col*=art;
 }
 float glowing=0.;
 if(uMend.x>.5){
   // Mending and rags. x says what is drawn: 1 skin, 2 clothes, 3 the old flesh,
   // 4 muscle, 5 organs. y is how far the wave from the heart has come.
   vec3 rp=vRest;float ax=abs(rp.x);
   float mn=texture2D(uGrain,vec2(rp.x*1.9+rp.z*1.3,rp.y*1.7-rp.z*.8)*.55).a*.62+texture2D(uGrain,vec2(rp.x*3.3-rp.z*2.1,rp.y*3.1+rp.z*1.2)+.3).a*.38;
   mn=clamp((mn-.3)*2.5,0.,1.);
   float armed=smoothstep(.2,.26,ax)*step(.6,rp.y);
   if(uMend.x>1.5&&uMend.x<2.5){
     if(vLocal.z>2.)discard;
     float low=step(rp.y,1.04),core=(1.-smoothstep(mix(.15,.34,low),mix(.23,.41,low),ax))*smoothstep(.62,.8,rp.y),metal=step(5.5,k)*step(k,6.5),hide=step(.5,k)*step(k,1.5);
     float tear=clamp((texture2D(uGrain,vec2((rp.x+rp.z)*2.6,rp.y*.55)).a-.3)*2.5,0.,1.)*.55+mn*.45;
     // On the dead (y above two) nothing is spared: cloth goes to threads, leather cracks, iron rusts through.
     float corpse=step(1.5,uMend.y),worn=uMend.y-2.*corpse;
     float eaten=worn*(.62+.5*smoothstep(.85,.2,rp.y)+.35*armed*smoothstep(1.35,.95,rp.y))*mix(1.,.34,core*(1.-corpse))*mix(1.,mix(.45,.72,corpse),hide)*mix(1.,0.,metal);
     eaten=mix(eaten,uMend.z*1.1,metal*corpse);
     float gape=length(vec2(rp.x/.115,(rp.y-1.18)/.25))+(mn-.5)*.5;
     if(tear<eaten||gape<uMend.z*(1.-corpse)&&rp.z>.0)discard;
     float grime=clamp(mn*1.5-.25+.35*smoothstep(.9,.1,rp.y),0.,1.)*uMend.w,g0=dot(col,vec3(.35,.5,.15));
     col=mix(col,vec3(g0)*vec3(1.05,.93,.74),.5*uMend.w)*(1.-.18*uMend.w);
     col=mix(col,(g0*.5+.05)*vec3(.92,.68,.42),grime*.72);
     float rust=metal*corpse*smoothstep(.15,.8,worn+mn*.35-.1);
     col=mix(col,vec3(.25,.115,.055)*(.5+1.1*mn)*(.6+g0),rust*.88);
     col=mix(col,vec3(g0*.55+.06)*vec3(1.,.9,.72),corpse*(1.-metal)*smoothstep(.2,1.,worn)*.55);
     col*=mix(.55,1.,smoothstep(.0,.07,tear-eaten));
   }else{
     float gv=length(rp-vec3(.016,1.3,.05))*(1.+.62*max(armed,smoothstep(1.46,1.56,rp.y)))/1.3+(mn-.5)*.17;
     float e=uMend.y-gv;
     if(uMend.x>2.5&&uMend.x<3.5){if(e>-.02)discard;}
     else{
       if(e<0.)discard;
       bool hairy=vLocal.z>2.&&vLocal.y>.667&&vLocal.x<.5;
       if(hairy&&mn>uMend.z*1.02)discard;
       float edge=(1.-smoothstep(0.,.085,e))*step(uMend.y,1.6);
       if(uMend.x>3.5&&uMend.x<4.5){
         // Fibres run along each limb, fan out over the chest, and end in pale sinews.
         float s=rp.x<0.?-1.:1.,qa=(ax-.2)*.88+(rp.y-1.448)*.47,ta=(ax-.2)*.47-(rp.y-1.448)*.88;
         float leg=1.-smoothstep(.84,.95,rp.y),head=smoothstep(1.53,1.58,rp.y);
         float turn=mix(mix(atan(rp.y-1.4,.27-ax)*1.4,ax*19.,smoothstep(1.27,1.2,rp.y)),atan(rp.z,ax-.11),leg);
         turn=mix(mix(turn,atan(rp.z,qa),armed),atan(rp.y-1.62,ax-.01)*1.2,head);
         float far=1.-smoothstep(2.5,8.,dist),fib=sin(turn*34.+mn*5.),groove=smoothstep(.72,1.,sin(turn*4.+rp.y*3.+mn*1.6));
         float sinew=max(armed*(exp(-pow((ta-.6)/.075,2.))+.75*exp(-pow((ta-.31)/.04,2.))),leg*(exp(-pow((rp.y-.52)/.055,2.))+exp(-pow((rp.y-.13)/.09,2.))));
         sinew=max(sinew,(1.-armed)*(1.-leg)*(1.-head)*max((1.-smoothstep(.004,.016,ax))*step(0.,rp.z),.55*smoothstep(.86,1.,sin(rp.y*88.))*step(rp.y,1.24)*step(ax,.075)*step(0.,rp.z)));
         col*=1.+.2*fib*far-.42*groove;
         col=mix(col,dot(col,vec3(.6,.3,.1))*vec3(2.2,1.85,1.5)*(1.+.12*fib*far),clamp(sinew,0.,1.)*.72);
       }
       if(uMend.x<1.5&&uMend.w>.01){
         float smear=smoothstep(.45,.85,mn+.12*smoothstep(1.2,.2,rp.y))*uMend.w;col=mix(col,col*vec3(.5,.4,.3),smear*.75);
       }
       col=mix(col,vec3(.62,.07,.045)*(.35+dot(col,vec3(.5))),edge*.75);glowing=edge;
     }
   }
 }
 if(uRot>.001&&!(uMend.x>1.5&&uMend.x<2.5)){
   // Flesh goes in patches. Its edges are raw at first, then dry and dark.
   vec2 rq=vLocal.z>2.?vLocal.xy*5.3:vec2(vLocal.x*1.9+vLocal.z*1.3,vLocal.y*1.7-vLocal.z*.8);
   float rn=clamp((texture2D(uGrain,rq*.55).a*.6+texture2D(uGrain,rq*1.9+.3).a*.4-.3)*2.5,0.,1.);
   float eaten=smoothstep(.2,1.,uRot)*1.12-.06;
   if(rn<eaten)discard;
   float sick=smoothstep(.0,.4,uRot),grey=dot(col,vec3(.35,.5,.15));
   col=mix(col,grey*mix(vec3(1.02,1.04,.74),vec3(.72,.66,.44),smoothstep(.3,.8,uRot)),sick*.72)*(1.-.16*sick);
   float blotch=smoothstep(.42,.3,abs(rn-eaten-.3));col=mix(col,col*vec3(.62,.44,.5),blotch*sick*(1.-uRot)*.8);
   float raw=1.-smoothstep(.0,.13,rn-eaten);
   col=mix(col,mix(vec3(.05),vec3(grey),.75)*mix(vec3(1.9,.3,.24),vec3(.72,.42,.26),smoothstep(.35,.75,uRot)),raw*smoothstep(.1,.25,uRot));
 }
 col+=glowing*vec3(1.,.6,.2)*(.42+.16*sin(uTime*9.+vRest.y*40.));
#endif
 vec3 air=col;
 float f=(1.-exp2(-dist*dist*vData.w*.000098-dist*vData.w*.0047));
 vec3 distant=uMist+vec3(.033,.024,.016)*smoothstep(30.,145.,dist);
 vec4 vale=valeAir(dist,vPlace.y,uMist,(1.+2.7*uAir.w)*(1.-.35*uSky2));float yonder=uVale*smoothstep(44.,86.,dist);
 // Where the air has a body of its own (mist.js), nothing is tinted here.
 col=mix(col,mix(distant,vale.yzw,yonder),mix(min(.968,f),vale.x,yonder)*(1.-uClear));
 if(uGrove>.0001&&dist>.29){
    // In the forest the new leaves and blades take the light of the old ones.
    k=k>40.5&&k<41.5?19.:k>39.5&&k<40.5?18.:k;
    vec3 ray=normalize(vPlace-uEye);
    float lit=max(0.,dot(ray,uSun));
    float halo=lit*lit*lit;
    float light=1.-uNight;
    float overstory=smoothstep(3.32,11.26,vPlace.y);
    float gold=(1.-smoothstep(.037,.492,ray.y))*(.54+.46*halo);
    float fog=groveFog(dist,vPlace.y,halo);
    // Low shafts break up the horizon. Nearby bark and foliage keep a deep
    // silhouette so the firelit layers behind them can separate in motion.
    float nearTree=1.-smoothstep(7.7,15.8,dist);
    float foliage=step(.5,k)*step(k,1.5)+float(abs(k-18.)<.5||abs(k-22.)<.5);
    fog*=1.-.476*nearTree*foliage;
    float shafts=texture2D(uGrain,vec2(ray.x+.48*ray.y,ray.y*.35)*.527+vec2(uTime*.0016,0.)).w;
    shafts=smoothstep(.32,.73,shafts);
    vec3 shade=mix(air*vec3(.46,.671,.845)+vec3(.024,.042,.064),air*vec3(.778,.917,.883)+vec3(.069,.111,.107),overstory);
    if(abs(k-18.)<.52||abs(k-22.)<.52)shade=mix(shade,shade*vec3(.713,.967,.939),.57);
    if(abs(k-19.)<.35)shade*=vec3(.86,.845,.76);
    if(k<.5||abs(k-7.)<.3||abs(k-17.)<.31||abs(k-20.)<.31||abs(k-21.)<.31||abs(k-12.)<.31)shade=mix(shade,air,.78);
    vec3 veil=groveVeil(ray,vPlace.y,dist,halo,foliage);
    vec3 local=mix(shade,veil,fog);
    float spill=(.041+.138*s)*halo*(.316+.684*(1.-overstory));
    local+=vec3(.178,.119,.057)*light*shafts*(.41+.59*halo)*smoothstep(2.,11.,dist);
    local+=vec3(1.,.55,.202)*spill*light*smoothstep(1.6,17.,dist);
    if(k>18.5&&k<20.5){
      vec2 patchUV=(vPlace.xz+vec2(.57,.28)*vPlace.y)*vec2(.084,.128);
      float gap=texture2D(uGrain,patchUV+vec2(.0017*uTime,0.)).w;
      float dapples=smoothstep(.461,.663,gap);
      local=mix(local*vec3(.77,.84,.94),local*vec3(1.14,1.02,.88),dapples);
      local+=vec3(.427,.192,.062)*max(.0,vData.z-.08)*light*gold*dapples*(.42+.58*s);
    }
    // The shafts are locked to a direction in the world. The near canopy
    // stays dark while thin leaves and the morning air scatter the light.
    float window=clamp(dot(ray,vec3(.466,.536,-.704)),0.,1.);
    window*=window;window*=window;window*=window;window*=window;
    float leakage=window*(.134+.64*shafts)*smoothstep(3.2,15.,dist);
    local+=vec3(.269,.202,.144)*leakage*light;
    if(k>18.5&&k<20.5){
      float foreground=1.-smoothstep(2.,7.51,dist);
      local=mix(local,local*vec3(.613,.743,.826)+vec3(.026,.038,.041),foreground*light);
    }
    if(abs(k-17.)<.25)local=mix(local,air,.337);
    // Pink backlight low in the trees, with a cooler foreground and a thin rim on the traveller.
    float edgeGlow=light*(1.-smoothstep(.07,.486,abs(ray.y)))*smoothstep(4.11,16.4,dist);
    local+=vec3(.201,.072,.047)*edgeGlow*(.57+.43*shafts)*(1.-nearTree*foliage);
    if(k<.5||abs(k-7.)<.33)local+=mix(vec3(.212,.063,.024)*halo,vec3(.117,.077,.125),uNight)*smoothstep(2.47,7.4,dist);
    if(abs(k-12.)<.25)local+=vec3(.221,.038,.017)*uNight;
    if(abs(k-21.)<.29)local=mix(local,vec3(1.76,1.42,.428),.71);
    if(abs(k-24.)<.27||abs(k-8.)<.23)local=air;
    col=mix(col,local,uGrove);
 }
 // The opaque pass stores distance in alpha. Transparent vapour preserves this in the post buffer.
 float z=sqrt(min(distance(uEye,vPlace)*.025,.9925));
 float alpha=z;
#ifdef FX
 if(abs(k-15.)<.25||abs(k-26.)<.25||abs(k-29.)<.25)alpha=vData.z;
#endif
#ifdef FX
 if(abs(k-27.)<.25){
    vec2 uv=(vPlace.xz+vPlace.y*vec2(.536,.762))*.072;
    float puff=texture2D(uGrain,uv-vec2(.0061*uTime,0.)).a;
    float detail=texture2D(uGrain,uv*2.721+vec2(-uTime*.01267,.143)).a;
    float rim=.677*(puff-.493)+.343*(detail-.49);
    alpha=.783*smoothstep(.049,.589,vData.z+rim);
    col=col+vec3(.186,.207,.173)*rim+vec3(.186,.144,.118)*(1.-uNight)*(1.-vData.z);
 }
 // Rings from the ripple simulation: slope in xy, height in z.
 vec3 ring=vec3(0.);
 if(uPoolAt.z>0.&&k>29.5){vec2 pq=(vPlace.xz-uPoolAt.xy)/uPoolAt.z;vec2 pe=smoothstep(vec2(0.),vec2(.08),pq)*smoothstep(vec2(0.),vec2(.08),1.-pq);if(pe.x*pe.y>0.)ring=(texture2D(uPool,pq).xyz-.502)*2.*pe.x*pe.y;}
 if(abs(k-30.)<.25){
    // Shallows show the sand; depth turns to teal. The surface borrows the sky.
    float deep=vData.z;vec3 view=normalize(uEye-vPlace);
    vec2 q=vPlace.xz*.21;
    float r1=texture2D(uGrain,q+vec2(uTime*.021,-uTime*.013)).a,r2=texture2D(uGrain,q*2.7-vec2(uTime*.034,uTime*.027)).a;
    vec3 n=normalize(vLit+vec3((r1-.5)*.62+(r2-.5)*.45,0.,(r2-.5)*.6-(r1-.5)*.3)+vec3(ring.x*1.4,0.,ring.y*1.4)+vec3(ringTilt(vPlace.xz),0.).xzy*smoothstep(.05,.6,deep));
    float facing=max(0.,dot(n,view)),fres=.05+.95*pow(1.-facing,4.);
    vec3 body=mix(vec3(.2,.62,.58),vec3(.035,.2,.27),smoothstep(.2,5.5,deep));
    body=mix(body,vec3(.13,.24,.27),uAir.x*.6)*mix(1.,.24,uNight);
    vec3 sky=mix(uMist*1.03,vec3(.42,.6,.72)*mix(1.,.3,uNight),max(0.,reflect(-view,n).y)*.8);
    col=mix(body,sky,min(.88,fres));
    vec3 h=normalize(view+uSun);
    float spark=pow(max(0.,dot(n,h)),190.)*2.6+pow(max(0.,dot(n,h)),24.)*.16;
    col+=mix(vec3(1.,.78,.47),vec3(.55,.7,1.),uNight)*spark*(1.-.85*uAir.x);
    float wash=sin(deep*7.5+uTime*1.05+r1*5.)*.5+.5;
    float foam=smoothstep(.52,.86,wash*.7+r2*.62)*(1.-smoothstep(.12,.95,deep));
    foam=max(foam,(1.-smoothstep(.0,.11+.07*r1,deep)));
    // White on the crest of a breaker, torn towards the beach.
    float curl=smoothstep(.2,1.,deep)*(1.-smoothstep(2.2,4.2,deep))*pow(.5+.5*sin(deep*2.6+uTime*1.05+.5*sin(vPlace.z*.07)+.35),6.);foam=max(foam,smoothstep(.34,.95,curl*(.45+1.1*r2)+.35*(r1-.5)));
    foam=max(foam,smoothstep(.64,.73,r2*.72+r1*.4)*smoothstep(1.4,4.,deep)*(.1+.62*uAir.x));
    col=mix(col,vec3(.95,.97,.95)*mix(1.,.27,uNight),foam*.86);
    float far=1.-exp2(-dist*dist*.000021-dist*.0021);
    col=mix(col,uMist,min(.96,far*(1.+1.5*uAir.w)));
    alpha=max(foam*.9,mix(.3,.965,smoothstep(.0,2.1,deep)));
    alpha=max(alpha,fres*.8);
 }
 if(abs(k-28.)<.25){
    float strand=texture2D(uGrain,vec2((vPlace.x+vPlace.z)*2.47,(vPlace.y+uTime*4.071)*.113)).a;
    alpha=smoothstep(-4.,2.,vPlace.y)*(.527+.263*strand);
    col+=vec3(.34,.39,.344)*smoothstep(.47,.682,strand);
 }
#endif
#ifdef FX
 if(abs(k-35.)<.25){
   // Old window glass: a pale gleam of sky, stronger at a slant, with ripples.
   float slant=1.-min(1.,abs(vLocal.x)),fres=slant*slant*slant,wavy=texture2D(uGrain,vPlace.xy*.37+vPlace.z*.31).a;
   float gleam=smoothstep(.55,.95,sin((vPlace.x+vPlace.z)*1.7+vPlace.y*2.3+wavy*2.4)*.5+.5);
   vec3 sky=mix(uMist*1.08,vec3(.8,.9,.96),.35)*(1.-.72*uNight);
   float outside=step(0.,vLocal.x);
   // Close by one looks through it, into the room and out of it. Further off
   // the room is no longer built, and the glass shows a likeness of it.
   col=mix(sky,vec3(1.1,.76,.38),outside*.92*uDusk);
   alpha=mix(.06+.5*fres+.12*gleam*(1.-.6*uNight)+outside*(.09+.09*wavy)*uDusk,1.,vLocal.y);
   if(vLocal.y>0.)col=mix(col,glazedRoom(normalize(vAxis),vData.z,vLit,wavy),vLocal.y);
   col=mix(col,uMist,min(.8,f)*vLocal.y);
 }
 if(abs(k-38.)<.25){
   // Lamplight on the ground before a window, with the shade of its bars.
   float t=vLocal.y,u=vLocal.x,edge=1.-smoothstep(mix(.62,.3,t),1.,abs(u)),fall=pow(1.-t,1.6)*smoothstep(-.02,.04,t);
   float bars=mix(.72,1.,smoothstep(.02,.02+.09*(1.+t),abs(u)));
   col=vec3(1.,.74,.4)*(1.+.05*sin(uTime*2.3+vPlace.x));alpha=.72*vData.z*vLocal.z*edge*fall*bars*(1.-min(.8,f));
 }
 if(abs(k-39.)<.25){col=outlook(vLit,texture2D(uGrain,vPlace.xy*.37+vPlace.z*.31).a);alpha=.9961;}
 if(abs(k-37.)<.25){float wavy=texture2D(uGrain,vPlace.xy*.37+vPlace.z*.31).a;col=mix(glazedRoom(normalize(vAxis),vData.z,vLit,wavy),uMist,min(.8,f));alpha=.9961;}
 if(abs(k-33.)<.25){
   // Smoke: soft lobes that thin out as they rise.
   vec2 q=vLocal.xy+vec2(vAxis.x*.7,-vAxis.x*.4);
   float n=texture2D(uGrain,q*.34+uTime*.013).a*.55+texture2D(uGrain,q*.81-uTime*.021).a*.3+texture2D(uGrain,q*1.9).a*.15;
   float m=1.-length(vLocal.xy)*2.05+(n-.5)*1.5;
   float thick=smoothstep(vData.z-.12,vData.z+.62,m);
   col=mix(vec3(.13,.115,.115),vec3(.44,.4,.385),smoothstep(-.4,.5,vLocal.y+(n-.5)*.9))*mix(1.,.55,uNight)*vLit/vec3(.1725,.145,.137);
   col=mix(col,uMist,min(.8,f));alpha=thick*(1.-vData.z)*.62;
 }
#endif
 gl_FragColor=vec4(col,alpha);
}
`
// Fire has a small program of its own, so nothing else pays for it.
const flameVS=`
precision highp float;
attribute vec3 aPos,aInfo;
uniform mat4 uVP,uModel;uniform vec3 uEye;
varying vec3 vAt,vPlace;
varying vec4 vSize;
void main(){
 vec4 p=uModel*vec4(aPos,1.);vec3 hub=uModel[3].xyz;
 vPlace=p.xyz;vAt=vPlace-hub;
 vSize=vec4(length(uModel[0].xyz),length(uModel[1].xyz),length(uModel[2].xyz),aInfo.z);
 gl_Position=uVP*p;
 // Fire on a tree wraps the leaves it burns. Its depth is taken from its near
 // side, or branches would cut the card into slivers.
 if(aInfo.z<.75){
  vec3 to=uEye-p.xyz;float d=length(to);
  vec4 near=uVP*vec4(p.xyz+to/d*min(vSize.x*.85,d*.4),1.);
  gl_Position.z=near.z/near.w*gl_Position.w;
 }
}`
// A distant tree: one card with pictures from two of four heights, mixed.
const cardVS=`
precision highp float;
attribute vec3 aPos,aN,aCol;
uniform mat4 uVP;uniform vec3 uEye;
varying vec2 vAt;varying vec4 vPick;varying vec3 vPlace;varying float vLow;
void main(){
 vec3 to=uEye-aPos;float d=length(to);to/=d;
 vec3 side=normalize(vec3(to.z,0.,-to.x)+vec3(1e-4,0.,0.)),up=cross(to,side);
 float tilt=clamp(asin(clamp(to.y,0.,1.))/TILT,0.,2.999),first=floor(tilt);
 vAt=aN.xy*.5+.5;vPick=vec4(aCol.x+first,smoothstep(.15,.85,tilt-first),aCol.y,aCol.z);vLow=aN.y;
 vPlace=aPos+(side*aN.x+up*aN.y)*aN.z;gl_Position=uVP*vec4(vPlace,1.);
}`.replace('TILT',TILT.toFixed(5))
const cardFS=`
precision highp float;
uniform sampler2D uMap;uniform vec3 uMist,uEye,uSun;uniform float uClear,uNight,uLoft,uGrove,uStand;uniform vec4 uAir;
${groveAir}
varying vec2 vAt;varying vec4 vPick;varying vec3 vPlace;varying float vLow;
vec4 photo(float cell){vec2 at=vec2(mod(cell,8.),floor(cell/8.+.001));vec4 c=texture2D(uMap,(at+.0156+vAt*.9688)*.125);return vec4(c.rgb,clamp((1.-c.a)*8.5,0.,1.));}
void main(){
 float n=floor(vPick.x+.5);vec4 a=photo(n),b=photo(n+1.);float w=vPick.y,cover=mix(a.a,b.a,w);
 if(cover<.46)discard;
 vec3 col=(a.rgb*a.a*(1.-w)+b.rgb*b.a*w)/max(.01,a.a*(1.-w)+b.a*w)*vPick.z;
 col=mix(col,vec3(.8,.86,.95)*(.55+dot(col,vec3(.6))),vPick.w*smoothstep(.1,.42,dot(col,vec3(.4))+.16*vLow));
 col*=mix(vec3(1.),vec3(.155,.25,.44),uNight);col*=mix(vec3(1.),vec3(.7,.78,.84),uAir.x);
 float dist=max(.3,distance(uEye,vPlace)-uStand),veil=(1.-.74*uLoft)*(1.+2.7*uAir.w);
 float fog=1.-exp(-(dist*.0036+dist*dist*.00006)*veil);
 vec4 vale=valeAir(dist,vPlace.y,uMist,(1.+2.7*uAir.w)*(1.-.35*uLoft));float yonder=smoothstep(44.,86.,dist);
 vec3 open=mix(col,mix(uMist+vec3(.033,.024,.016)*smoothstep(30.,145.,dist),vale.yzw,yonder),mix(fog,vale.x,yonder)*(1.-uClear));
 if(uGrove>.0001){vec3 ray=(vPlace-uEye)/dist;float halo=max(0.,dot(ray,uSun));halo*=halo*halo;open=mix(open,mix(col*vec3(.778,.917,.883)+vec3(.069,.111,.107)*(1.-.7*uNight),groveVeil(ray,vPlace.y,dist,halo,1.),groveFog(dist,vPlace.y,halo))+groveGlow(ray,vPlace.y,halo),uGrove);}
 col=open;
 gl_FragColor=vec4(col,sqrt(min(dist*.025,.9925)));
}`
// Clouds of fire and smoke. Each is one card with the relief of a cauliflower
// (see lumps()): slopes in red and green, height over its surroundings in blue.
// Fire sits in the cracks and dies from the outside in; smoke is lit by the sun.
const puffVS=`
precision highp float;
attribute vec3 aPos,aN,aCol,aInfo;
uniform mat4 uVP;uniform vec3 uEye;
varying vec3 vAt,vFire,vTurn;varying float vFar;
void main(){vAt=aN;vFire=aCol;vTurn=aInfo;vFar=length(aPos-uEye);gl_Position=uVP*vec4(aPos,1.);}`
const puffFS=`
precision highp float;
uniform sampler2D uMap;uniform mat3 uFrame;uniform vec3 uSun,uMist;uniform float uNight;
varying vec3 vAt,vFire,vTurn;varying float vFar;
void main(){
 float kind=vTurn.z,r=length(vAt.xy);
 if(kind>9.5){
  if(kind>10.5){
   // What stays behind of one who steps out of the world: violet smoke that glows from within.
   vec2 cell=vec2(mod(vAt.z,4.),floor(vAt.z*.25+.01))+.5;float l=texture2D(uMap,(cell+vAt.xy*.45)*vec2(.25,.5),1.5).b,k=(1.-smoothstep(.45,1.,r))*smoothstep(vFire.y*.9,vFire.y*.9+.34,l*.9+.25*(1.-r))*vFire.z;
   float lit=smoothstep(.45,.95,l+.35*(1.-r)-.5*vFire.y);gl_FragColor=vec4((vFire.x>.5?mix(vec3(.015,.2,.85),vec3(.75,1.5,1.7),lit):mix(vec3(.3,.08,1.05),vec3(1.25,.95,1.6),lit))*k,k*.35);return;
  }
  // Vapour torn off by speed: white, soft, without any lump or edge.
  float lump=texture2D(uMap,(vec2(mod(vAt.z,4.),floor(vAt.z*.25+.01))+.5+vAt.xy*.45)*vec2(.25,.5),3.).b,g=exp(-r*r*3.4)*(1.-smoothstep(.72,1.,r))*(.62+.7*lump),k=clamp(g*vFire.z,0.,1.);
  gl_FragColor=vec4(mix(vec3(.96,.97,1.),vec3(.42,.5,.72),uNight)*k,k*.78);return;
 }
 if(kind>8.5){
  // Light itself: nothing but a glow, added to what is there.
  float g=exp(-r*r*5.5)*(1.-smoothstep(.7,1.,r)),tone=vAt.z;
  vec3 c=tone<.5?vec3(1.5,1.28,.95):tone<1.5?vec3(.45,.75,1.):tone<2.5?vec3(.75,.55,1.5):tone<3.5?vec3(1.25,.47,.12):tone<4.5?vec3(.12,1.25,.3):tone<5.5?vec3(.1,.85,1.2):tone<6.5?vec3(.55,.18,1.3):vec3(1.3,.72,.55);
  gl_FragColor=vec4(c*g*vFire.z,0.);return;
 }
 vec2 tile=vec2(mod(vAt.z,4.),floor(vAt.z*.25+.01));
 if(kind>5.5&&kind<6.5){
  // The small sun of Sunfall: two sheets of fire turn against each other on a ball, and tongues stand out of its rim.
  float q=r/.62,t=vFire.x;
  if(q<1.){
   vec3 n=vec3(vAt.xy/.62,sqrt(max(0.,1.-q*q)));vec2 m=n.xy/(1.+n.z);float c1=cos(t),s1=sin(t),c2=cos(-1.37*t+1.),s2=sin(-1.37*t+1.);
   float A=texture2D(uMap,(vec2(1.5,.5)+mat2(c1,-s1,s1,c1)*m*.4)*vec2(.25,.5),1.).b,B=texture2D(uMap,(vec2(2.5,1.5)+mat2(c2,-s2,s2,c2)*(m+.12*vec2(A-.5,.5-A))*.33)*vec2(.25,.5),1.).b;
   float f=smoothstep(.62,1.28,A+B),vein=smoothstep(.1,.0,abs(A-B)),rim=q*q*q;
   vec3 c=mix(vec3(.72,.15,.004),vec3(1.02,.45,.03),f)+vec3(.22,.24,.07)*vein+vec3(.26,.22,.04)*rim;
   gl_FragColor=vec4(c,1.);return;
  }
  float a=atan(vAt.y,vAt.x),tongue=.5+.5*sin(a*7.+t*9.)*sin(a*11.-t*6.+1.3)*sin(a*3.+t*3.),k=(1.-smoothstep(1.,1.12+.42*tongue,q))*(1.-smoothstep(.9,1.,r));
  gl_FragColor=vec4(vec3(1.1,.42,.04)*k*k,k*k*.4);return;
 }
 vec4 s=texture2D(uMap,(tile+.5+vAt.xy*.488)*vec2(.25,.5));if(s.a<.02)discard;
 float lump=s.b,crack=.5-lump;
 if(kind>4.5&&kind<5.5){
  // Pure flame: no smoke in it, clear where it has burnt out.
  float h=vFire.x+crack*1.5-.25*r,body=s.a*smoothstep(vFire.y*1.2-.35,vFire.y*1.2+.1,.5*lump+.8*(1.-r))*vFire.z;
  vec3 c=vec3(.62,.06,.008)*smoothstep(0.,.4,h)+vec3(.72,.3,.022)*smoothstep(.36,.82,h)+vec3(.3,.52,.15)*smoothstep(.82,1.25,h)+vec3(.35,.5,.62)*smoothstep(1.3,1.9,h);
  gl_FragColor=vec4(c*body,body*.42*smoothstep(.05,.5,h));return;
 }
 if(kind>6.5&&kind<7.5){
  // Smoke of a fire (smoke.js): soft, without an edge, brown and thick where it is young, pale and
  // torn when it is old, and lit from below by the flame it comes from.
  s=texture2D(uMap,(tile+.5+vAt.xy*.47)*vec2(.25,.5),1.7);lump=s.b;float old=vFire.y,body=s.a*smoothstep(1.,.22,r)*smoothstep(.12+.3*old,.62+.3*old,.55*lump+.62*(1.-r));if(body*vFire.z<.004)discard;
  vec2 e=(s.rg*2.-1.)*.75;vec3 m=vec3(e.x*vTurn.x-e.y*vTurn.y,e.x*vTurn.y+e.y*vTurn.x,0.);m.z=sqrt(max(.05,1.-dot(m.xy,m.xy)));vec3 at=normalize(uFrame*m);
  float day=1.-uNight;vec3 own=mix(vec3(.165,.14,.125),vec3(.43,.4,.375),old);
  vec3 c=own*(vec3(.5,.55,.64)*(.55+.45*at.y)*mix(.2,1.,day)+vec3(1.25,1.08,.86)*max(0.,dot(at,uSun)*.6+.4)*day*.85)*(.76+.46*lump);
  c+=vec3(1.05,.39,.085)*vFire.x*(.22+.5*max(0.,.35-at.y)+.2*(1.-lump))*(.55+.6*uNight);
  c=mix(c,uMist*.85,min(.7,.5*(1.-exp(-vFar*.014))+.22*old*day));float k=body*vFire.z;gl_FragColor=vec4(c*k,k);return;
 }
 // Torn away from the thin places first.
 float hole=texture2D(uMap,(vec2(mod(tile.x+1.,4.),1.-tile.y)+.5+(vAt.yx+vec2(.13,-.21))*.2)*vec2(.25,.5),2.5).b;
 float keep=.34*lump+.46*(1.-r)+1.15*(hole-.22),cover=s.a*smoothstep(vFire.y*1.2-.3,vFire.y*1.2+.06,keep)*vFire.z;if(cover<.01)discard;
 vec2 f=s.rg*2.-1.;vec3 n=vec3(f.x*vTurn.x-f.y*vTurn.y,f.x*vTurn.y+f.y*vTurn.x,0.);n.z=sqrt(max(.05,1.-dot(n.xy,n.xy)));
 vec3 world=normalize(uFrame*n);float sun=max(0.,dot(world,uSun)),sky=.5+.5*world.y,day=1.-uNight;
 vec3 base=kind<.5?vec3(.15,.122,.112):kind<1.5?vec3(.82,.94,1.):kind<2.5?vec3(.3,.22,.5):vec3(.46,.39,.31);
 vec3 lit=base*(vec3(.42,.5,.62)*sky*mix(.28,1.,day)+vec3(1.55,1.3,1.)*sun*day+.1)*(.34+1.32*lump);
 vec3 fire=vec3(0.);
 if(kind<.5||kind>1.5&&kind<2.5){
  float h=vFire.x+crack*2.3+.3*smoothstep(.45,.95,r)*step(.05,vFire.x);
  if(kind<.5){
   fire=vec3(.5,.035,.006)*smoothstep(.02,.34,h)+vec3(.72,.25,.018)*smoothstep(.36,.74,h)+vec3(.35,.55,.13)*smoothstep(.76,1.12,h)+vec3(.5,.75,.95)*smoothstep(1.15,1.7,h);
  }else fire=vec3(.5,.34,1.1)*smoothstep(0.,.5,h)+vec3(.6,.75,.5)*smoothstep(.6,1.2,h);
  lit*=1.-.85*smoothstep(.1,.7,h);
 }
 // Smoke that is going thin lets the sky through and takes its colour.
 lit=mix(lit,uMist*.8,min(.8,.5*(1.-exp(-vFar*.014))+.4*vFire.y));
 gl_FragColor=vec4((lit+fire)*cover,cover);
}`
// Eight reliefs of billowing cloud: great lobes, smaller ones on them, and
// smaller ones again, each a ball that hides what lies behind it.
function lumps(){
 const S=256,out=new Uint8Array(S*4*S*2*4),r=rng(90210)
 for(let tile=0;tile<8;tile++){
  const Z=new Float32Array(S*S).fill(-9),X=new Float32Array(S*S),Y=new Float32Array(S*S),balls=[],put=(x,y,z,q)=>{
   balls.push([x,y,z,q]);const c=S/2,k=S*.5;for(let j=max(0,Math.ceil(c+(y-q)*k));j<=min(S-1,c+(y+q)*k);j++)for(let i=max(0,Math.ceil(c+(x-q)*k));i<=min(S-1,c+(x+q)*k);i++){const a=((i+.5-c)/k-x)/q,b=((j+.5-c)/k-y)/q,d=1-a*a-b*b;if(d<=0)continue;const h=z+q*Math.sqrt(d),o=j*S+i;if(h>Z[o]){Z[o]=h;X[o]=a*.72+((i+.5-c)/k)*.42;Y[o]=b*.72+((j+.5-c)/k)*.42}}}
  const on=(set,n,lo,hi,out0)=>{for(let i=0;i<n;i++){const [x,y,z,q]=set[floor(r()*set.length)],a=r()*TAU,h=r()*1.15-.15,e=Math.sqrt(max(0,1-h*h)),s=lerp(lo,hi,r()),X0=x+cos(a)*e*q*out0,Y0=y+sin(a)*e*q*out0;if(hypot(X0,Y0)+s<.97)put(X0,Y0,z+h*q*out0,s)}}
  put(0,0,0,.46);for(let i=0;i<11;i++){const a=(i+r()*.7)/11*TAU,d=.3+.17*r();put(cos(a)*d,sin(a)*d,.12*(r()-.5),.23+.12*r())}for(let i=0;i<5;i++){const a=r()*TAU,d=.22*r();put(cos(a)*d,sin(a)*d,.24,.2+.1*r())}
  on(balls.slice(),90,.08,.17,.9);on(balls.slice(17),260,.03,.08,.88)
  // Nothing in a cloud is round. Bend the picture and roughen its skin.
  const cell=q=>{const n=q+1,a=Float32Array.from({length:n*n},()=>r()*2-1);return (x,y)=>{x*=q/S;y*=q/S;const i=min(q-1,floor(x)),j=min(q-1,floor(y)),u=smooth(0,1,x-i),w=smooth(0,1,y-j);return lerp(lerp(a[j*n+i],a[j*n+i+1],u),lerp(a[(j+1)*n+i],a[(j+1)*n+i+1],u),w)}}
  const bx=[cell(7),cell(17),cell(39)],by=[cell(7),cell(17),cell(39)],skin=[cell(23),cell(51),cell(101)],Z0=Z.slice(),X0=X.slice(),Y0=Y.slice()
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){
   const o=j*S+i,x=clamp(round(i+bx[0](i,j)*13+bx[1](i,j)*7+bx[2](i,j)*4),0,S-1),y=clamp(round(j+by[0](i,j)*13+by[1](i,j)*7+by[2](i,j)*4),0,S-1),q=y*S+x
   const fold=(1-abs(skin[0](i,j)))*.05+(1-abs(skin[1](i,j)))*.034+(1-abs(skin[2](i,j)))*.022
   Z[o]=Z0[q]>-5?Z0[q]+fold:-9;X[o]=X0[q];Y[o]=Y0[q]
  }
  for(let j=1;j<S-1;j++)for(let i=1;i<S-1;i++){const o=j*S+i;if(Z[o]<-5)continue;const a=Z[o-1],b=Z[o+1],c=Z[o-S],d=Z[o+S];if(a>-5&&b>-5)X[o]+=clamp((a-b)*7,-.5,.5);if(c>-5&&d>-5)Y[o]+=clamp((c-d)*7,-.5,.5)}
  // Height over the neighbourhood: a wide blur taken away from the relief.
  const sum=new Float64Array((S+1)*(S+1)),cnt=new Float64Array((S+1)*(S+1));for(let j=0;j<S;j++)for(let i=0;i<S;i++){const o=(j+1)*(S+1)+i+1,z=Z[j*S+i],on0=z>-5?1:0;sum[o]=(on0?z:0)+sum[o-1]+sum[o-S-1]-sum[o-S-2];cnt[o]=on0+cnt[o-1]+cnt[o-S-1]-cnt[o-S-2]}
  const mean=(i,j,q)=>{const a=max(0,i-q),b=min(S,i+q+1),c=max(0,j-q),d=min(S,j+q+1),at=(t,u,w)=>t[w*(S+1)+u],n=at(cnt,b,d)-at(cnt,a,d)-at(cnt,b,c)+at(cnt,a,c);return n?(at(sum,b,d)-at(sum,a,d)-at(sum,b,c)+at(sum,a,c))/n:0}
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){
   const o=j*S+i,p=((floor(tile/4)*S+j)*S*4+(tile%4)*S+i)*4,z=Z[o],solid=z>-5
   const edge=solid?min(1,(cnt[min(S,j+3)*(S+1)+min(S,i+3)]-cnt[max(0,j-2)*(S+1)+min(S,i+3)]-cnt[min(S,j+3)*(S+1)+max(0,i-2)]+cnt[max(0,j-2)*(S+1)+max(0,i-2)])/25):0
   out[p]=solid?clamp(X[o]*.5+.5)*255:127;out[p+1]=solid?clamp(Y[o]*.5+.5)*255:127;out[p+2]=solid?clamp(.5+(z-mean(i,j,9))*3.4+(z-mean(i,j,26))*1.1)*255:90;out[p+3]=edge*edge*255
  }
 }
 return out
}
const bandVS=`
precision highp float;
attribute vec3 aPos,aN;attribute vec2 aCol;
uniform mat4 uVP;uniform vec3 uEye;
varying vec3 vBand;varying vec2 vKind;varying float vFar;
void main(){vBand=aN;vKind=aCol;vFar=length(aPos-uEye);gl_Position=uVP*vec4(aPos,1.);}`
const bandFS=`
precision highp float;
uniform sampler2D uGrain;uniform float uTime,uNight;uniform vec3 uMist;
varying vec3 vBand;varying vec2 vKind;varying float vFar;
void main(){
 float e=1.-abs(vBand.x),a=vBand.z,solid=1.;vec3 c;
 if(vKind.x<.5){
  // Long threads of smoke drawn out behind the tail, thick in the middle.
  float n=texture2D(uGrain,vec2(vBand.x*.31+.1*sin(vBand.y*.7),vBand.y*.035-uTime*.13)).a;
  float m=texture2D(uGrain,vec2(vBand.x*.93+.4,vBand.y*.09-uTime*.41)).a;
  float body=smoothstep(0.,.62,e+.5*(n-.5)),thread=smoothstep(.5,.82,m*.55+n*.5);
  a*=body*(.5+.34*n+.2*thread);
  c=mix(vec3(.13,.045,.27),vec3(.37,.17,.66),thread*.75+.25*n);
  c+=vec3(.62,.36,1.)*pow(e,5.)*(.13+.3*uNight)+vec3(.34,.16,.6)*uNight*.35;
  c=mix(c,uMist,.3*(1.-exp(-vFar*.014)));
  // It thins out just in front of the lens instead of filling it.
  a*=smoothstep(.25,1.5,vFar);
 }else if(vKind.x<1.5){c=vec3(.93,.96,1.)*mix(1.,.6,uNight);a*=smoothstep(0.,.6,e);}

 else if(vKind.x>6.5){
  // Beams. Cores are solid light, halos only add to what is behind them.
  float k=vKind.x,soft=e*e*(3.-2.*e);
  // Ascendant: 13 the great beam, 14 violet, 15 the salmon threads of flight, 16 red strokes, 17 the coat of the beam.
  if(k>16.5){c=vec3(.04,.62,1.05);a*=pow(e,2.);solid=0.;}
  else if(k>15.5){c=mix(vec3(1.35,.1,.03),vec3(1.6,.8,.34),soft);a*=smoothstep(0.,.5,e);solid=.35;}
  else if(k>14.5){float n=texture2D(uGrain,vec2(vBand.x*.4,vBand.y*.045-uTime*.5)).a;c=mix(vec3(1.05,.46,.3),vec3(1.5,1.18,1.02),soft);a*=pow(e,1.25)*(.62+.6*n);solid=.1;}
  else if(k>13.5){c=mix(vec3(.5,.13,1.45),vec3(1.5,1.2,1.65),pow(e,1.6)*min(1.,a+.25));a*=smoothstep(0.,.55,e);solid=.25;}
  else if(k>12.5){
   // The great beam: a white heart, and round it cyan light that races forward in tongues and threads.
   float run=vBand.y-uTime*34.,n=texture2D(uGrain,vec2(vBand.x*.42+.13*sin(run*.21),run*.045)).a,m=texture2D(uGrain,vec2(vBand.x*1.1+.5,run*.13)).a,heat=e+(n-.5)*.75+(m-.5)*.3;
   c=mix(vec3(.02,.42,1.05),vec3(.12,.95,1.35),smoothstep(.05,.45,heat));c=mix(c,vec3(1.55,1.7,1.75),smoothstep(.42,.86,heat));a*=smoothstep(0.,.34,e+.3*(n-.5));solid=.55;}
  else if(k<7.5){c=mix(vec3(.55,.72,1.5),vec3(1.5,1.55,1.7),soft);a*=smoothstep(0.,.35,e);solid=.8;}
  else if(k<8.5){c=vec3(.3,.42,1.25);a*=pow(e,2.2);solid=0.;}
  else if(k<9.5){c=mix(vec3(.12,1.15,.25),vec3(1.25,1.7,1.2),soft);a*=smoothstep(0.,.35,e);solid=.8;}
  else if(k<10.5){c=vec3(.05,.95,.2);a*=pow(e,2.);solid=0.;}
  else if(k>11.5){c=mix(vec3(1.25,.86,.34),vec3(1.5,1.4,1.05),soft);a*=pow(e,1.6);solid=.12;}
  else{float n=texture2D(uGrain,vec2(vBand.x*.22+vBand.y*.13,vBand.y*.31-uTime*1.3)).a;a*=smoothstep(.1,.75,e*.9+(n-.5)*1.3);c=mix(vec3(1.05,.24,.02),vec3(1.5,1.05,.42),smoothstep(.35,1.,e*.7+n*.55));solid=.25;}
 }else if(vKind.x>3.5){
  // Sparks: white hot in the middle, their own colour at the rim.
  vec3 rim=vKind.x<4.5?vec3(1.3,.42,.06):vKind.x<5.5?vec3(.42,.86,1.2):vec3(.72,.5,1.4);c=mix(rim,vec3(1.35,1.22,1.),e*e*a);a*=smoothstep(0.,.55,e);
 }else if(vKind.x>2.5){
  float n=texture2D(uGrain,vec2(vBand.x*.3+vBand.y*.11,vBand.y*.19+uTime*.2)).a;a*=smoothstep(.2,.85,e*.8+(n-.5)*1.2+.12);c=mix(vec3(.52,.44,.35),vec3(1.05,.72,.42),e*.5)*mix(1.,.5,uNight);
 }else{float n=texture2D(uGrain,vec2(vBand.x*.4+vBand.y*.21,vBand.y*.27)).a;float f=texture2D(uGrain,vec2(vBand.x*1.3,vBand.y*.9+.3)).a;a*=smoothstep(.62,1.02,e*.62+n*.5+f*.34)*smoothstep(0.,.3,e);c=vec3(.93,.97,1.)*mix(1.,.45,uNight);}
 a=clamp(a,0.,1.);gl_FragColor=vec4(c*a,a*solid);
}`
// Drops lie over one another as soft spots. Where they add up to enough there is
// water, and the slope of the sum is the slope of its surface.
const dropVS=`attribute vec3 aPos;attribute vec3 aN;uniform mat4 uVP;varying vec3 vSpot;varying float vDeep;void main(){vSpot=aN;gl_Position=uVP*vec4(aPos,1.);vDeep=gl_Position.w;}`
const spotFS=`precision highp float;uniform float uTint;varying vec3 vSpot;varying float vDeep;void main(){float r=dot(vSpot.xy,vSpot.xy);if(r>1.)discard;float k=1.-r;k*=k;gl_FragColor=vec4(k*uTint,k*vSpot.z*2.*uTint,k*vDeep*.0625*uTint,1.);}`
const wetFS=`
precision highp float;
uniform sampler2D uMap,uSky;uniform vec2 uField;uniform mat3 uFrame;uniform vec3 uSun,uMist;uniform float uNight,uTint;uniform vec4 uAir;
varying vec2 vUv;
vec3 at(vec2 q){return texture2D(uMap,q).rgb*uTint;}
void main(){
 // Red: how surely there is water. Green: how many metres of it. Blue: how far away.
 vec3 c=at(vUv);if(c.r<.12)discard;
 float dist=c.b/c.r*16.,px=max(.0006,dist*uAir.y);vec2 e=uField*clamp(mix(.03,.007,uAir.z)/px,1.,14.);
 vec3 l=at(vUv-vec2(e.x,0.)),r=at(vUv+vec2(e.x,0.)),d=at(vUv-vec2(0.,e.y)),u=at(vUv+vec2(0.,e.y)),l2=at(vUv-2.*vec2(e.x,0.)),r2=at(vUv+2.*vec2(e.x,0.)),d2=at(vUv-2.*vec2(0.,e.y)),u2=at(vUv+2.*vec2(0.,e.y));
 float sure=(c.r*2.+l.r+r.r+d.r+u.r)/6.,a=smoothstep(.2,.36,sure);if(a<.01)discard;
 float reach=px*e.x/uField.x;vec2 g=vec2((l.g-r.g)*.5+(l2.g-r2.g)*.35,(d.g-u.g)*.5+(d2.g-u2.g)*.35)*.5*.5/(reach*1.2);
 vec3 n=normalize(vec3(g*1.15,1.));
 float thick=(c.g*2.+l.g+r.g+d.g+u.g)/6.*.5,deep=1.-exp(-thick*2.6);
 vec3 under=texture2D(uSky,clamp(vUv-n.xy*min(.09,.02+thick*.16)/max(.6,dist*.6),vec2(.002),vec2(.998))).rgb;
 vec3 col=under*mix(vec3(.93,.985,1.),vec3(.34,.66,.74),deep)+vec3(.02,.13,.17)*deep*(1.-.7*uNight)*(1.-.35*uAir.x);
 vec3 w=normalize(uFrame*n),b=normalize(uFrame*reflect(vec3(0.,0.,-1.),n));
 if(uAir.z>.5){
  // Blood: bright where it is thin, nearly black where it lies deep, and wet all over.
  float body=1.-exp(-thick*170.),lit=(.5+.55*max(0.,dot(w,uSun)))*mix(1.,.42,uNight)*(1.-.4*uAir.x);
  vec3 red=mix(vec3(.86,.04,.035),vec3(.44,.006,.016),body)*lit;col=mix(under*vec3(.72,.05,.045),red,.62+.36*body);
  float shine=pow(max(0.,dot(b,uSun)),38.)*(1.-.7*uNight)+.16*pow(max(0.,b.y),7.);
  gl_FragColor=vec4(col+mix(vec3(1.,.86,.78),vec3(.6,.72,1.),uNight)*shine*.55,a);return;
 }
 float fres=.03+.85*pow(1.-n.z,1.9);vec3 sky=mix(uMist*.5,mix(uMist,vec3(.6,.74,.84)*mix(1.,.24,uNight),.55),smoothstep(-.25,.55,b.y))*mix(1.,.75,uAir.x);
 col=mix(col,sky,min(.55,fres));
 float spark=pow(max(0.,dot(b,uSun)),60.);col+=mix(vec3(1.,.92,.78),vec3(.6,.72,1.),uNight)*(spark*.95*(1.-.8*uAir.x)+.12*pow(max(0.,w.y),12.)*(1.-n.z));
 gl_FragColor=vec4(col,a);
}`
const flameFS=`
precision highp float;
uniform sampler2D uGrain;
uniform vec3 uEye,uMist;
uniform float uTime,uNight,uTint;
varying vec3 vAt,vPlace;
varying vec4 vSize;
// Fire with depth. The view ray walks through a flame made of moving noise, so
// tongues pass in front of one another and the edges are thin and torn.
// centre: from the foot of the flame, in metres. size: radius and height.
float lick(vec3 q,float t,float s){
 // Three layers, each climbing faster than the last, stretched upwards.
 float a=texture2D(uGrain,vec2(q.x*.42+q.z*.23+s,q.y*.17-t*.30)).a;
 float b=texture2D(uGrain,vec2(q.z*.61-q.x*.34-s*.7,q.y*.27-t*.55+.4)).a;
 float c=texture2D(uGrain,vec2(q.x*1.27-q.z*.9+s*1.3,q.y*.55-t*1.02)).a;
 return a*.42+b*.36+c*.22;
}
// key holds the seed and the pace of this flame. Both must stay the same for as
// long as it burns: a pace taken from the size would make a growing flame leap
// through its noise, and a seed taken from its place would do so when it moves.
vec4 flame(vec3 at0,vec3 dir,float reach,vec2 size,float key,float low){
 float pace=floor(key*.1),seed=key-pace*10.-1.;
 float R=size.x,H=size.y,fine=clamp(.62/R,.75,3.2),t=uTime*(.8+.28*pace*.05)*.62+seed*3.1;
 float jitter=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
 float span=R*2.3,step0=span/13.;
 vec3 sum=vec3(0.);float clear=1.;
 for(int i=0;i<13;i++){
  vec3 p=at0+dir*(reach-span*.5+(float(i)+.42+.16*jitter)*step0);
  float y=p.y/H;
  vec2 q=p.xz/R;
  // The whole flame leans and snakes, more the higher it is, and is drawn together over its foot.
  float up=clamp(y,0.,1.);
  q+=vec2(sin(t*2.3+y*4.1+seed*9.),cos(t*1.9+y*3.6+seed*5.))*.2*up*(.3+up);q*=1.+.22*up*(1.-up);
  vec3 g=vec3(q.x,y*H/R*.46,q.y)*R*fine*2.35;
  // Thin streams within the great tongues, twice as fast.
  float wisp=texture2D(uGrain,vec2(g.x*.95+g.z*.7+seed,g.y*.24-t*1.3),1.5).a-.5,tear=lick(g,t,seed)-.5+wisp*(.1+.3*up);
  float r=length(q),foot=smoothstep(-.06-.3*low,.16-.1*low,y);
  // Wide at the bottom, breaking into tongues towards the top.
  float body=(.98-.8*pow(up,.75))*foot-r+tear*(2.3+4.4*up)-.3*up*up-1.5*smoothstep(.72,1.3,y);
  float d=clamp(body*2.9,0.,1.);d*=.55+.45*d;
  if(d>.004&&y<1.35){
   float heat=clamp(body*1.25+.62*(1.-up)-.34*r+.5*wisp,0.,1.25);
   vec3 c=mix(vec3(.62,.07,.012),vec3(1.12,.33,.03),smoothstep(.08,.4,heat));
   c=mix(c,vec3(1.34,.76,.19),smoothstep(.34,.66,heat));
   c=mix(c,vec3(1.55,1.34,.86),smoothstep(.66,1.02,heat));
   // A breath of blue where the fuel meets the air.
   c=mix(c,vec3(.2,.32,.95),.5*(1.-smoothstep(.0,.13,y))*(1.-smoothstep(.2,.55,heat)));
   float a=1.-exp(-d*step0/R*6.4);
   sum+=c*a*clear;clear*=1.-a;
   if(clear<.03)break;
  }
 }
 return vec4(sum,1.-clear);
}
void main(){
 // The card only marks where to look. vAt is measured from the flame's foot.
 vec3 from=uEye-(vPlace-vAt),way=vPlace-uEye;float far=length(way);way/=far;
 vec4 fire=flame(from,way,far,vec2(vSize.x*.5,vSize.y),vSize.z,vSize.w<.75?1.:0.);
 // The air round a fire glows.
 vec2 g=vec2(length((vAt-way*dot(vAt,way)).xz)/vSize.x,(vAt.y-.36*vSize.y)/vSize.y);
 float halo=exp(-(g.x*g.x*2.6+g.y*g.y*3.4)*1.9)*(.2+.26*uNight)*smoothstep(1.,.62,max(abs(g.x)/1.45,abs(g.y)/1.12));
 float A=fire.a+(1.-fire.a)*halo;
 vec3 col=(fire.rgb+vec3(1.1,.42,.1)*halo*(1.-fire.a))/max(.001,A);
 col=mix(col,uMist,.42*(1.-exp(-far*.012)));
 gl_FragColor=vec4(col,A*uTint);
}`
const hullFS=`
precision highp float;
void main(){gl_FragColor=vec4(1.,.95,.82,.2);}
`
const depth=`
precision highp float;
void main(){
 float d=gl_FragCoord.z*255.;
 gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);
}
`
// Downsample bright surfaces for a soft, low-resolution glow. This also
// lets the main pass filter subpixel highlights without multisampled geometry.
const screenVS=`
attribute vec2 aPos;
varying vec2 vUv;
void main(){vUv=aPos*.5+.5;gl_Position=vec4(aPos,0.,1.);}
`
const glowFS=`
precision highp float;
uniform sampler2D uMap;
uniform vec2 uField;
varying vec2 vUv;
vec3 threshold(vec2 pt){
 vec3 c=texture2D(uMap,pt).rgb;
 return c*smoothstep(.644,1.01,dot(c,vec3(.36,.52,.12)));
}
void main(){
 vec2 k=uField*.33;
 vec3 sum=threshold(vUv)*.25;
 sum+=(threshold(vUv+k)+threshold(vUv-k)+threshold(vUv+vec2(k.x,-k.y))+threshold(vUv+vec2(-k.x,k.y)))*.1875;
 gl_FragColor=vec4(sum,1.);
}
`
// Light from the bright sky, smeared away from the sun at glow resolution.
// Towers, trunks and roofs are dark in that buffer, so they cut real gaps.
const beamFS=`
precision highp float;
uniform sampler2D uMap;
uniform vec2 uField;
uniform vec3 uRays;
varying vec2 vUv;
void main(){
 vec2 dl=(uRays.xy-vUv)/18.;
 vec2 q=vUv+dl*(.12+.86*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))));
 vec3 beam=vec3(0.);float gain=1.;
 for(int j=0;j<17;j++){beam+=texture2D(uMap,q).rgb*gain;q+=dl;gain*=.957;}
 vec2 far=(uRays.xy-vUv)*vec2(uField.y/uField.x,1.);
 gl_FragColor=vec4(beam*.0588*uRays.z*(1.-smoothstep(.12,1.16,length(far))),1.);
}
`
// Explosions in the last pass, see dust.js and sunfall.js: dusty air, white light, warmth.
const sunGLSL=`
uniform vec4 uNuke,uDust;uniform mat3 uSpin;uniform vec3 uLens;
// Slow, soft clouds of density, in metres of the world.
float murk(vec3 p){
 p.xz+=uDust.w*.02+vec2(1.7,.9)*uLens.z;p.y-=.6*uLens.z;
 float a=sin(p.x*.17+1.9*sin(p.z*.11+p.y*.13))*sin(p.z*.19+1.6*sin(p.x*.09+2.))+.55*sin(p.x*.41+p.y*.37+1.7*sin(p.z*.33))*sin(p.z*.47-p.y*.29+1.3*sin(p.x*.29));
 return clamp(.5+.42*a,0.,1.);
}
// ---- under water (dive.js): the light that is left, its net on the ground, its shafts, and
// the blue that swallows everything after a few dozen steps.
uniform vec4 uDeep;uniform vec3 uEyeAt;
float web(vec2 p,float t){
 float a=sin(p.x*1.7+1.7*sin(p.y*1.1+t*.9))+sin(p.y*1.9+1.6*sin(p.x*1.3-t*.8));vec2 q=vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y)*1.37+4.;
 float b=sin(q.x*1.6+1.8*sin(q.y*1.2-t*.7))+sin(q.y*1.8+1.5*sin(q.x*1.1+t*1.05));float l=1.-min(1.,abs(a)*.85),m=1.-min(1.,abs(b)*.85);return l*l*l+m*m*m;
}
vec3 inWater(vec3 color,vec2 uv,float depth){
 vec3 dir=uSpin*normalize(vec3((uv*2.-1.)*uLens.xy,-1.));float t=uDeep.w,eye=uDeep.x,lake=uDeep.y,far=depth>39.?130.:depth,open=0.,day=mix(1.,.16,uNight);
 if(dir.y>.001&&eye/dir.y<far){far=eye/dir.y;open=1.;}
 vec3 p=uEyeAt+dir*far;float down=max(0.,eye-dir.y*far);vec2 slant=vec2(.42,.3);
 vec3 loss=mix(vec3(.062,.026,.016),vec3(.07,.032,.052),lake);
 if(open<.5&&depth<39.)color*=1.+1.25*day*web((p.xz+slant*down)*.55,t)*exp(-down*.17);
 color*=exp(-loss*(down*.75+far));
 vec3 top=mix(vec3(.13,.52,.6),vec3(.16,.42,.36),lake),mid=mix(vec3(.03,.175,.41),vec3(.04,.2,.2),lake),low=mix(vec3(.028,.04,.235),vec3(.015,.07,.09),lake);
 vec3 blue=mix(mid,top,smoothstep(-.15,.95,dir.y)*exp(-eye*.07));blue=mix(blue,low,smoothstep(.12,-.75,dir.y)*.85+.15*smoothstep(2.,9.,eye));blue*=exp(-eye*.045)*mix(1.,.2,uNight);
 color=mix(color,blue,1.-exp(-far*mix(.068,.115,lake)));
 if(open>.5){
  // The surface from below: a bright, trembling window overhead, a mirror farther out.
  float r=web(p.xz*.5,t*1.3),w1=smoothstep(.5,.78,dir.y+.16*(r-.45));vec3 sky=mix(vec3(.5,.85,.92),vec3(.9,1.,.98),r*.6)*day;
  color=mix(blue*(1.+.34*r*exp(-far*.09)),sky,w1*exp(-eye*.09)*(.55+.45*r))+vec3(.35,.6,.6)*r*r*.1*day*exp(-eye*.1)*exp(-far*.12);
 }
 // Shafts of light, slanting with the sun.
 float shaft=0.,jig=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),reach=min(far,26.);
 for(int i=0;i<7;i++){float s=reach*(float(i)+jig)/7.;vec3 q=uEyeAt+dir*s;float d=max(0.,eye-dir.y*s);float b=web((q.xz+slant*d)*.21,t*.45);shaft+=smoothstep(.35,1.3,b)*exp(-d*.13)*exp(-s*.05);}
 color+=mix(vec3(.2,.52,.58),vec3(.28,.46,.3),lake)*shaft*reach*.0135*day;
 return color;
}
vec3 sunfall(vec3 color,vec2 uv,float depth){
 if(uNuke.x>.002){
  vec3 dir=uSpin*normalize(vec3((uv*2.-1.)*uLens.xy,-1.));float far=depth>39.?85.:depth,tau=0.,jig=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  float high=3.+.24*uDust.w;
  for(int i=0;i<9;i++){
   float f=(float(i)+.35+.65*jig)/9.,t=far*f*f,long1=far*(2.*f/9.);vec3 p=uDust.xyz+dir*t;
   float n=murk(p),out0=length(p*vec3(1.,.55,1.))/uDust.w+.55*(n-.5);
   // It thins out towards the front over a long way, and upwards, so that nowhere there is a rim.
   float thick=(1.-smoothstep(.42,1.12,out0))*exp(-max(0.,p.y)/high)*smoothstep(uNuke.y*1.05-.35,uNuke.y*1.05+.2,n+.12)*(.5+n);
   tau+=thick*long1;
  }
  float veil=1.-exp(-tau*.105*uNuke.x);
  vec3 dust=mix(vec3(.66,.565,.455),vec3(.83,.755,.65),smoothstep(.15,.95,uv.y))*mix(1.,.3,uNight);
  color=mix(color,dust,veil*.94);
 }
 color=mix(color,vec3(.98,.965,.93),uNuke.z);
 return mix(color,color*vec3(1.16,.92,.62),uNuke.w);
}
`
const finishFS=`
precision highp float;
varying vec2 vUv;
uniform sampler2D uMap,uSky,uGrain;
uniform vec2 uField;
uniform float uNight,uTint,uAlpine,uGrove,uFocus,uRush;
uniform vec3 uRays,uTone;uniform vec4 uFront;
float lum(vec3 c){return dot(c,vec3(.26,.62,.12));}
`+sunGLSL+moodGLSL+`
void main(){
 vec2 e=uField;
 vec2 U=vUv;float glint=0.;
 // The skin of pressed air in front of an explosion bends the light: middle, radius and strength, see shock.js.
 if(uFront.w>.01){
  vec2 q=(vUv-uFront.xy)*vec2(e.y/e.x,1.);float l=max(.001,length(q)),x=(l-uFront.z)/(.022+.085*uFront.z),near=texture2D(uMap,vUv).a;
  float ring=exp(-x*x)*uFront.w*smoothstep(1.2,2.4,near*near*40.);
  U-=q/l*vec2(e.x/e.y,1.)*x*ring*(.012+.05*min(uFront.z,.8));glint=exp(-2.6*(x-.5)*(x-.5))*uFront.w*smoothstep(1.2,2.4,near*near*40.);
 }
 vec3 a=texture2D(uMap,U+vec2(-.76,-.76)*e).rgb;
 vec3 b=texture2D(uMap,U+vec2(.76,-.76)*e).rgb;
 vec3 c=texture2D(uMap,U+vec2(-.76,.76)*e).rgb;
 vec3 d=texture2D(uMap,U+vec2(.76,.76)*e).rgb;
 vec4 source=texture2D(uMap,U);
 vec3 center=source.rgb;
 float depth=source.a*source.a*40.0;
 float l=lum(center),la=lum(a),lb=lum(b),lc=lum(c),ld=lum(d);
 float lo=min(l,min(min(la,lb),min(lc,ld))),hi=max(l,max(max(la,lb),max(lc,ld)));
 float amount=hi-lo;
 // Follow the edge rather than blurring across outlines.
 if(amount>max(.044,hi*.118)){
   vec2 dir=vec2((lc+ld)-(la+lb),(la+lc)-(lb+ld));
   float norm=min(abs(dir.x),abs(dir.y))+.045*(la+lb+lc+ld)+.014;
   dir=clamp(dir/norm,vec2(-5.),vec2(5.))*e;
   vec3 nearEdge=(texture2D(uMap,U-dir*.167).rgb+texture2D(uMap,U+dir*.167).rgb)*.5;
   vec3 farEdge=.5*nearEdge+.25*(texture2D(uMap,U-dir*.5).rgb+texture2D(uMap,U+dir*.5).rgb);
   float avg=lum(farEdge);
   vec3 aa=avg<lo||avg>hi?nearEdge:farEdge;
   center=mix(center,aa,.79);
   center=mix(center,(a+b+c+d)*.25,.17*smoothstep(.12,.36,amount));
 }
 // At speed the edges of the picture streak past. The rider stays sharp.
 if(uRush>.02){
  vec2 o=U-vec2(.5,.47);float edge=smoothstep(.27,.74,length(o*vec2(1.12,1.)));
  if(edge>.01){float j0=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));vec2 st=o*uRush*edge*.0135;vec3 s=center;for(int j=1;j<8;j++)s+=texture2D(uMap,U-st*(float(j)-j0)).rgb;center=mix(center,s*.125,min(1.,edge*2.4));}
 }
 center*=1.+.2*glint;
 vec2 p=U-.5;
 vec2 h=e*uTint;
 vec3 bl=texture2D(uSky,U).rgb*.24;
 bl+=(texture2D(uSky,U+vec2(.92,.31)*h).rgb+texture2D(uSky,U-vec2(.92,.31)*h).rgb
     +texture2D(uSky,U+vec2(-.31,.92)*h).rgb+texture2D(uSky,U-vec2(-.31,.92)*h).rgb)*.127;
 bl+=(texture2D(uSky,U+vec2(1.18,1.61)*h).rgb+texture2D(uSky,U-vec2(1.18,1.61)*h).rgb
     +texture2D(uSky,U+vec2(-1.61,1.18)*h).rgb+texture2D(uSky,U-vec2(-1.61,1.18)*h).rgb)*.063;
 // Each tap supplies a depth comparison for short contact shadows and soft defocus.
 if(depth<17.||uFocus>.1){
   float coc=uFocus>.1?max(1.-smoothstep(.814,uFocus*.663,depth),.642*smoothstep(uFocus*1.33,uFocus*3.22,depth)):0.;
   if(uFocus>.1)coc=max(coc,.745*smoothstep(.014,.352,dot(p,p))+.213*smoothstep(1.89,6.2,abs(uFocus-depth)));
   float radius=max(1.,uTint*(.78*(1.-smoothstep(1.,11.,depth))+.316));
   vec2 lensStep=e*mix(radius,max(1.,uTint*.586*coc),step(.01,coc));
   float shade=0.;
   vec3 lens=center;
   vec2 direction=vec2(.769,.093);
   for(int j=0;j<7;j++){
     direction=mat2(-.737,.676,-.676,-.737)*direction;
     vec4 tap=texture2D(uMap,U+lensStep*direction*(.442+float(j)*.173));
     float diff=depth-40.*tap.a*tap.a;
     float bias=.052+.421*source.a;
     shade+=smoothstep(bias,bias+.14,diff)*(1.-smoothstep(.413,.88,diff));
     lens+=tap.rgb;
   }
   center=mix(center,lens*.125,coc);
   center*=1.-shade*.059*(1.-smoothstep(7.,17.,depth))*(1.-coc);
 }
 float y=lum(center);
 vec3 color=mix(vec3(y),center,1.061-.092*uAlpine);
 color+=vec3(.065,.048,.024)*smoothstep(.43,.92,y)*(1.-uNight);
 color+=vec3(-.015,.002,.021)*(1.-smoothstep(.07,.53,y));
 color+=bl*vec3(1.,.929,.77)*mix(.24,.32,uNight)*(1.-center*.89);
 if(uFocus>.1){
   float edge=smoothstep(.011,.411,dot(p,p));
   color+=bl*vec3(.161,.09,.064)*uGrove;
   color=mix(color,vec3(.861,.987,.972)*color+vec3(.044,.032,.033),uGrove*(1.-smoothstep(.12,.47,y))*.56);
   vec2 off=p*e*1.629*edge;
   vec3 fringe=vec3(texture2D(uMap,U+off).r-source.r,0.,texture2D(uMap,U-off).b-source.b);
   color+=fringe*.384;
   vec3 grade=mix(vec3(lum(color)),color,.928);
   grade=grade*vec3(.971,.945,.931)+vec3(.032,.031,.025);
   color=mix(color,grade,uGrove*(1.-uNight));
 }
 if(uRays.z>.002)color+=texture2D(uGrain,U).rgb*mix(vec3(1.,.79,.46),vec3(.45,.66,1.),uNight)*(1.-color*.72);
 if(uDeep.z>.5)color=inWater(color,U,depth);
 if(uNuke.x+uNuke.z+uNuke.w>.001)color=sunfall(color,U,depth);
 color=mood(color,U,depth,bl);
 color*=1.-.25*smoothstep(.035,.553,dot(p,p));
 color*=uTone;
 color+=.012*(1.-color);
 gl_FragColor=vec4(color,1.);
}
`
// Pixel art. The scene is drawn finer than it is shown. Each pixel then takes the
// calmest corner of its surroundings, which gathers leaves, stones and folds of
// cloth into clean patches the way a hand would place them. All colours settle on
// one ramp of brightness, cool in the shade and warm in the light.
const pixelFS=`
precision highp float;
varying vec2 vUv;
uniform sampler2D uMap,uSky,uGrain,uPast;
uniform vec2 uField,uCell;
uniform float uNight,uGrove,uRush;
uniform vec3 uRays,uTone;
`+sunGLSL+`
float lum(vec3 c){return dot(c,vec3(.27,.6,.13));}
`+moodGLSL+`
float far(vec2 p){float a=texture2D(uMap,p).a;return a*a*40.;}
void main(){
 vec2 uv=(floor(gl_FragCoord.xy)+.5)*uCell,h=uCell*.5;
 vec4 A=vec4(0.),B=vec4(0.),C=vec4(0.),D=vec4(0.);vec3 own=vec3(0.);
 for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
  vec2 o=vec2(float(i),float(j));vec3 c=texture2D(uMap,uv+o*h).rgb;float y=lum(c);vec4 t=vec4(c,y*y);
  if(i<1&&j<1)A+=t;if(i>-1&&j<1)B+=t;if(i<1&&j>-1)C+=t;if(i>-1&&j>-1)D+=t;
  if(i*i<2&&j*j<2)own+=c;
 }
 A/=9.;B/=9.;C/=9.;D/=9.;own/=9.;
 float a=A.w-lum(A.rgb)*lum(A.rgb),b=B.w-lum(B.rgb)*lum(B.rgb),c2=C.w-lum(C.rgb)*lum(C.rgb),d=D.w-lum(D.rgb)*lum(D.rgb);
 // The calm corners count for most. A hard choice of one would flicker.
 vec4 k=1./(vec4(a,b,c2,d)+.00035);k*=k;
 vec3 color=(A.rgb*k.x+B.rgb*k.y+C.rgb*k.z+D.rgb*k.w)/(k.x+k.y+k.z+k.w);
 // Close by, the patches. Far off a house is a few pixels wide and must not be
 // gathered at all: there the pixel shows exactly what lies behind its middle,
 // set off a little from what surrounds it.
 float z=far(uv);vec3 wide=(A.rgb+B.rgb+C.rgb+D.rgb)*.25;
 vec3 crisp=(texture2D(uMap,uv+vec2(.22,.22)*uCell).rgb+texture2D(uMap,uv-vec2(.22,.22)*uCell).rgb+texture2D(uMap,uv+vec2(-.22,.22)*uCell).rgb+texture2D(uMap,uv+vec2(.22,-.22)*uCell).rgb)*.25;
 crisp=max(crisp+(crisp-wide)*mix(.55,.95,smoothstep(12.,34.,z)),crisp*.45);
#ifdef RETRO
 color=crisp;
#else
 // Small bright or dark marks, an eye or a lit window, are kept.
 float mark=smoothstep(.1,.3,abs(lum(own)-lum(color)));color=mix(color,own,.3+.6*mark);
 color=mix(color,crisp,smoothstep(6.,19.,z)*(1.-.75*smoothstep(39.4,39.6,z)));
#endif
 float up=far(uv+vec2(0.,uCell.y)),dn=far(uv-vec2(0.,uCell.y)),l=far(uv-vec2(uCell.x,0.)),r=far(uv+vec2(uCell.x,0.));
 float near=1.-smoothstep(20.,38.,z),gap=.3+.09*z;
 float top=smoothstep(gap,gap*2.4,up-z)*near,under=smoothstep(gap,gap*2.4,max(dn,max(l,r))-z)*near*(1.-top);
 // Light: glow and shafts from the shared passes.
 color+=texture2D(uSky,uv).rgb*mix(vec3(.2,.175,.135),vec3(.3,.29,.27),uNight)*(1.-color*.85);
 if(uRays.z>.002)color+=texture2D(uGrain,uv).rgb*mix(vec3(1.,.79,.46),vec3(.45,.66,1.),uNight)*(1.-color*.75);
 if(uDeep.z>.5)color=inWater(color,uv,z);
 if(uNuke.x+uNuke.z+uNuke.w>.001)color=sunfall(color,uv,z);
 color=mood(color,uv,z,texture2D(uSky,uv).rgb*.3);
 color*=uTone;
 vec2 p=uv-.5;color*=1.-.34*smoothstep(.09,.56,dot(p,p));
 float y=lum(color);vec3 hue=color-y;
 // Brightness on a ramp that is finer in the dark, then a firmer contrast.
 float t=sqrt(max(y,0.));t=clamp(t+.1*(t-.5)*(1.-uNight*.5),0.,1.);
 t*=1.-.3*under;t+=.075*top*(1.-.4*uNight);
 vec2 g=mod(gl_FragCoord.xy,2.);float grid=(g.x<1.?(g.y<1.?0.:.75):(g.y<1.?.5:.25))-.375;
#ifdef RETRO
 // The older look: fewer steps, and between them the woven dither of early
 // machines. Only brightness is woven, so that no stray colours appear.
 vec2 m=floor(mod(gl_FragCoord.xy,4.)),n2=floor(m*.5),n1=m-2.*n2;
 float weave=(4.*mod(2.*n1.x+3.*n1.y,4.)+mod(2.*n2.x+3.*n2.y,4.))/16.-.47;
 float steps=12.;t=clamp(t+.06*(t-.5),0.,1.);grid=weave;float open=4.1*(.55+.45*smoothstep(.0,.05,abs(lum(crisp)-lum(wide))+.02));
#else
 float open=smoothstep(36.,39.5,z),steps=16.;
#endif
 // A pixel keeps its colour until the new one is clearly another. Without this,
 // leaves and stones between two steps of the ramp would sparkle in motion.
 vec3 past=texture2D(uPast,uv).rgb;float was=lum(past),old=floor(sqrt(was)*steps+.5),T=t*steps+grid*.2*open,n=floor(T+.5);
 if(abs(T-old)<.64)n=old;t=n/steps;
 // Hue has fewer places to go than brightness, and leans with the light.
 float s=length(hue);vec2 q=vec2(hue.r,hue.b)*(1.12+.16*smoothstep(.02,.1,s));
 q+=vec2(.05,-.075)*(t-.56)*(1.-.6*uNight);
 // The brightest light pales instead of burning out into one flat colour.
 q*=1.-.5*smoothstep(.8,1.,t);
 vec2 Q=q*22.,held=floor(vec2(past.r-was,past.b-was)*22.+.5),fresh=floor(Q+.5);
 q=vec2(abs(Q.x-held.x)<.64?held.x:fresh.x,abs(Q.y-held.y)<.64?held.y:fresh.y)/22.;
 float Y=t*t;vec3 o=vec3(Y+q.x,0.,Y+q.y);o.g=(Y-.27*o.r-.13*o.b)/.6;
 gl_FragColor=vec4(clamp(o,0.,1.),1.);
}
`
// The saga look, after an old painted adventure: the far country and the sky are laid in broad
// blocks of colour, what is nearer in smaller ones, and what one could touch is painted out fully,
// with firm light and near-black shade. The sky keeps to four tones: slate, sea green, sand, cream.
const sagaFS=`
precision highp float;
varying vec2 vUv;
uniform sampler2D uMap,uSky,uGrain;
uniform vec2 uField,uCell;
// 0 the look as it was first, 1 with the painted sky, 2 with a clear distance.
uniform float uNight,uGrove,uRush,uSaga;
uniform vec3 uRays,uTone;
`+sunGLSL+`
float lum(vec3 c){return dot(c,vec3(.27,.6,.13));}
`+moodGLSL+`
float far(vec2 p){float a=texture2D(uMap,p).a;return a*a*40.;}
void main(){
 float bright=step(.5,uSaga)*step(uSaga,1.5),crisp=step(1.5,uSaga);
 vec2 px=gl_FragCoord.xy,E=1./uCell;float S=max(2.,floor(E.y/205.+.5));
 // Which block does this point belong to? The broad one, unless something nearer reaches into it.
 vec2 size=vec2(S),mid=(floor(px/size)+.5)*size*uCell,h=size*uCell*.42;float z=min(far(mid),min(min(far(mid+h),far(mid-h)),min(far(mid+vec2(h.x,-h.y)),far(mid+vec2(-h.x,h.y)))));
 float level=2.;
 // Clear distance: whatever is not sky is painted out point by point, people far off too.
 if(crisp>.5&&min(z,far(vUv))<39.85){level=0.;size=vec2(1.);mid=vUv;z=far(mid);}
 else if(z<15.){level=1.;size=vec2(max(1.,floor(S*.5+.25)));mid=(floor(px/size)+.5)*size*uCell;z=far(mid);if(z<5.2){level=0.;size=vec2(1.);mid=vUv;z=far(mid);}}
 else if(z>39.85){size=vec2(S*2.,S);mid=(floor(px/size)+.5)*size*uCell;z=far(mid);}
 // The calmest corner of its surroundings, as in the pixel looks: patches laid by a hand.
 vec2 o=level<.5?uCell*1.15:size*uCell*.5;vec3 n[9];for(int j=0;j<3;j++)for(int i=0;i<3;i++)n[j*3+i]=texture2D(uMap,mid+o*vec2(float(i-1),float(j-1))).rgb;
 vec3 color=vec3(0.),wide=vec3(0.);float W=0.;
 for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec3 a=n[j*3+i],b=n[j*3+i+1],c=n[j*3+i+3],d=n[j*3+i+4],m=(a+b+c+d)*.25;float y=lum(m),v=abs(lum(a)-y)+abs(lum(b)-y)+abs(lum(c)-y)+abs(lum(d)-y),w=1./(v*v+.0006);color+=m*w;W+=w;wide+=m*.25;}
 color/=W;color=mix(color,n[4],level<.5?.42:.25);color=max(color+(color-wide)*(level<.5?.5:.7),0.);
 vec3 glow=texture2D(uSky,mid).rgb;color+=glow*vec3(.34,.29,.2)*(1.-color*.8);
 if(uRays.z>.002)color+=texture2D(uGrain,mid).rgb*mix(vec3(1.15,1.,.7),vec3(.45,.66,1.),uNight)*(1.-color*.6);
 if(uDeep.z>.5)color=inWater(color,mid,z);
 if(uNuke.x+uNuke.z+uNuke.w>.001)color=sunfall(color,mid,z);
 float y=max(0.,lum(color)),sky=step(39.85,z)*(1.-step(.5,uDeep.z));
 // The sky: brightness alone chooses the tone. Where the light stands behind the clouds they burn cream.
 float s=smoothstep(.3,.97,y);vec3 high=s<.34?mix(vec3(.2,.27,.285),vec3(.33,.45,.44),s/.34):s<.62?mix(vec3(.33,.45,.44),vec3(.62,.66,.53),(s-.34)/.28):mix(vec3(.62,.66,.53),vec3(1.,.965,.84),(s-.62)/.38);
 vec3 open=mix(vec3(y),color,1.16)*mix(1.06,1.,uNight);
 high=mix(high,mix(high,color,.35),smoothstep(.12,.4,color.r-color.b)*.8);high=mix(high,high*vec3(.32,.42,.62)+color*.35,uNight);high=mix(high,open,bright);
 // The land: greens sing, shade falls to blue-black, far hills take the colour of the air.
 vec3 low=mix(vec3(y),color,1.26);float leaf=clamp((color.g-max(color.r*.94,color.b))*5.,0.,1.);low=mix(low,low*vec3(.8,1.16,.5),leaf*.8);
 low*=mix(vec3(.62,.8,.86),vec3(1.07,1.02,.88),smoothstep(.08,.5,y));low=mix(low,vec3(.27,.4,.4)*mix(1.,.45,uNight),smoothstep(26.,40.,z)*.2*(1.-crisp));
 color=mix(low,high,sky);color=mood(color,mid,z,glow*.3);color*=uTone;
 vec2 p=vUv-.5;color*=1.-.3*smoothstep(.12,.55,dot(p,p));
 // Few steps of brightness far away, many near by, and a firm contrast.
 y=max(0.,lum(color));vec3 hue=color-y;float t=sqrt(y);t=clamp(t+.17*(t-.52)*(1.-.5*uNight),0.,1.);float heavy=1.-bright*sky;t=mix(sqrt(y),t,heavy);t*=mix(1.,smoothstep(-.12,.3,t),.6*(1.-uNight*.6)*heavy);
 float steps=bright*sky>.5?26.:level<.5?34.:level<1.5?20.:15.;t=floor(t*steps+.5)/steps;float Y=t*t;
 vec2 g=floor(vec2(hue.r,hue.b)*(level<.5?60.:26.)*1.08+.5)/(level<.5?60.:26.);vec3 f=vec3(Y+g.x,0.,Y+g.y);f.g=(Y-.27*f.r-.13*f.b)/.6;
 gl_FragColor=vec4(clamp(f,0.,1.),1.);
}
`
const copyFS='precision mediump float;varying vec2 vUv;uniform sampler2D uMap;void main(){gl_FragColor=vec4(texture2D(uMap,vUv).rgb,1.);}'
const skyVS=`
attribute vec2 aPos;uniform mat3 uFrame;uniform vec2 uField;
varying vec3 vRay;
void main(){gl_Position=vec4(aPos,1.,1.);vRay=uFrame*vec3(aPos*uField,-1.);}
`
const skyFS=`
precision highp float;
uniform sampler2D uSky,uGrain,uGloom,uRange;uniform float uNight,uCave,uTime,uGrove,uHaven,uLoft;uniform vec4 uAir;uniform vec3 uMist,uSun,uEye;
varying vec3 vRay;
// The sky is made of layers. Two sheets of painted cloud drift at their own
// speeds and slowly change shape; a third, of storm, closes over them when it
// rains. The painted range stands behind it all, fixed to the world: it is so
// far away that nothing the traveller does can move it.
vec3 sheet(sampler2D map,vec2 p){return texture2D(map,vec2(fract(p.x),clamp(p.y,.004,.996))).rgb;}
vec3 living(sampler2D map,vec2 p,vec2 bend,float pace){
 // Two copies are pushed along the same bend in turn, one fading in as the
 // other has gone too far, so that the shapes roll on without end.
 float a=fract(uTime*pace),b=fract(uTime*pace+.5);
 return mix(sheet(map,p+bend*(a-.5)),sheet(map,p+bend*(b-.5)),abs(1.-2.*a));
}
void main(){
 vec3 d=normalize(vRay);
 float angle=atan(d.x,-d.z),lat=asin(clamp(d.y,-1.,1.)),high=.965-lat*.86;
 vec2 round0=vec2(angle*.31830989,high),flat0=normalize(d.xz+vec2(1e-5)),sunward=vec2(dot(flat0,normalize(uSun.xz+vec2(1e-5))),0.);
 vec4 n=texture2D(uGrain,vec2(angle*.4774648+uTime*.0006,high*1.7));
 vec2 bend=(vec2(n.a,texture2D(uGrain,vec2(angle*.4774648+.37,high*1.7-uTime*.0008)).a)-.5)*vec2(.05,.07)*smoothstep(1.,.55,high);
 float calm=smoothstep(.02,.24,high);
 vec3 col=living(uSky,round0+vec2(uTime*.0013,0.),bend,.031);
 vec3 near=living(uSky,vec2(angle*.15915494+.31+uTime*.0021,high*.86+.02),bend*1.4,.043);
 float veil=smoothstep(.5,.74,near.r-.22*near.b)*smoothstep(.82,.4,high)*.72;
 col=mix(col,near,veil);
 float cloud=smoothstep(.4,.75,col.r);
 col=mix(col,vec3(.075,.24,.37),(1.-calm)*(1.-.45*cloud));
 // The side of the sun is warm, the other cool. High noon is blue and white.
 col*=mix(vec3(.74,.84,1.04),vec3(1.1,1.02,.93),.5+.5*sunward.x);
 float noon=smoothstep(.45,.66,uSun.y)*(1.-uNight);
 vec3 plain=mix(mix(vec3(.62,.78,.9),vec3(.2,.44,.72),smoothstep(.0,.8,lat)),vec3(.93,.95,.97)*(.62+.42*dot(col,vec3(.5,.4,.1))),cloud);
 col=mix(col,plain,.52*noon);
 float m0=dot(d,uSun),clear0=(1.-uNight)*(1.-smoothstep(.25,.8,uAir.x));
 col+=(vec3(1.,.66,.3)*pow(max(0.,m0),9.)*.2+vec3(1.,.8,.5)*pow(max(0.,m0),90.)*.42)*clear0;
 col=mix(col,vec3(1.5,1.36,1.02),smoothstep(.99915,.9995,m0)*clear0*(1.-.45*veil));
 float l=dot(col,vec3(.26,.55,.19));
 float a=max(0.,dot(d,uSun));
 col=mix(col,vec3(.31,.49,.76)*l*.66+vec3(.014,.026,.061),uNight);
 if(uNight>.01&&d.y>-.02){
   float clear=1.-smoothstep(.36,.7,l);
   vec3 g=d*104.,cell=floor(g);
   float h=fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*43758.5453);
   float star=step(.977,h)*(1.-smoothstep(.09,.47,length(fract(g)-.5)));
   star*=.62+.38*sin(uTime*(1.1+2.*fract(h*913.))+h*4391.);
   col+=mix(vec3(.72,.86,1.),vec3(1.,.86,.66),fract(h*377.))*star*1.75*clear*uNight*smoothstep(.0,.14,d.y);
   // The Milky Way: a tilted band of faint dust with a dark rift.
   float off=dot(d,vec3(.55,.36,-.754)),band=exp(-off*off*21.);
   float dust=texture2D(uGrain,vec2(d.x-d.z,d.y+off)*.71).a,fineDust=texture2D(uGrain,vec2(d.z+d.y,d.x)*2.3).a;
   float rift=smoothstep(.0,.075,abs(off+.05*(dust-.5)));
   col+=mix(vec3(.2,.27,.47),vec3(.5,.42,.4),dust)*band*(.25+.75*smoothstep(.3,.7,dust*.6+fineDust*.4))*(.45+.55*rift)*.42*clear*uNight*smoothstep(.02,.3,d.y);
   // Now and then a star falls.
   float when=uTime/13.,shot=floor(when),run=fract(when)*13.;
   if(run<.9){
    float ha=fract(sin(shot*91.7)*4375.5),hb=fract(sin(shot*37.1)*9137.3);
    vec3 from=normalize(vec3(sin(ha*6.283),.55+.5*hb,cos(ha*6.283))),way=normalize(cross(from,vec3(hb-.5,1.,ha-.5)))*.55-vec3(0.,.22,0.);
    vec3 tip=from+way*run,rel=d-tip;float along=clamp(-dot(rel,normalize(way)),0.,.16);
    float line=length(rel+normalize(way)*along);
    col+=vec3(.8,.92,1.)*(1.-smoothstep(.0,.0035,line))*(1.-along/.16)*sin(run*3.49)*1.5*clear*uNight;
   }
   // Aurora curtains use the shared periodic noise, so they join behind the camera.
   float turn=angle*.15915494;
   float wave=texture2D(uGrain,vec2(turn*2.+uTime*.0011,.31+uTime*.0004)).a;
   float base=.19+.42*wave,strand=texture2D(uGrain,vec2(turn*17.+wave*.6,uTime*.0021)).a;
   float curtain=smoothstep(base-.025,base+.035,d.y)*exp(-max(0.,d.y-base)*5.2);
   vec3 ribbon=mix(vec3(.07,.62,.43),vec3(.36,.2,.68),smoothstep(base,base+.29,d.y));
   col+=ribbon*curtain*(.35+.65*strand)*smoothstep(.2,.8,strand)*smoothstep(.29,.5,wave)*1.12*uNight*(.4+.6*clear);
   float m=dot(d,uSun),disc=smoothstep(.99902,.99925,m);
   float sea=texture2D(uGrain,d.xy*2.9+.17).a;
   col=mix(col,vec3(.93,.95,.89)*(.71+.42*smoothstep(.38,.59,sea)),disc*uNight);
   col+=vec3(.34,.47,.66)*(.45*pow(max(.0,m),420.)+.17*pow(max(.0,m),34.))*(1.-disc)*uNight;
 }
 if(uAir.x>.01){
  // Storm: a low, heavy roof that travels fast and closes from its darkest parts.
  vec3 roof=living(uGloom,round0+vec2(uTime*.0046,0.),bend*1.7,.06),scud=living(uGloom,vec2(angle*.15915494+uTime*.0085,high*.8+.1),bend*2.4,.08);
  roof=mix(roof,scud*.92,smoothstep(.3,.55,scud.g)*.5);
  roof=mix(vec3(.13,.17,.2),roof,.35+.65*calm)*mix(1.15,.95,smoothstep(.55,1.,uAir.x));
  roof+=vec3(.5,.42,.28)*pow(max(0.,m0),14.)*(1.-smoothstep(.6,.95,uAir.x))*(1.-uNight);
  roof=mix(roof,roof*vec3(.2,.27,.4),uNight)+uAir.z*vec3(.5,.56,.72)*(.35+roof*1.6);
  float dark=1.-dot(roof,vec3(.33)),shut=smoothstep(0.,.55,uAir.x*1.75-.85*(1.-dark)-.35*n.a);
  col=mix(col,roof,shut);
 }
 // The range. Towards the sea in the east it sinks below the water's haze.
 float east=smoothstep(.25,.93,flat0.x),reach=.335,foot=.055+.02*uLoft+.13*east,rise=(lat+foot)/reach;
 if(rise>0.&&rise<1.){
  vec4 rock=texture2D(uRange,vec2(fract(angle*.31830989+.19),1.-rise));
  vec3 stone=rock.rgb*mix(vec3(.66,.76,.98),vec3(1.06,1.,.93),.5+.5*sunward.x);
  stone=mix(stone,vec3(dot(stone,vec3(.3,.5,.2)))*vec3(.92,1.,1.1),.3*noon);
  float g=dot(stone,vec3(.3,.55,.15));
  stone=mix(stone,vec3(.17,.26,.47)*(.12+.95*g),uNight);
  stone=mix(stone,vec3(.05,.07,.085)+vec3(g)*vec3(.27,.32,.36)*mix(1.,.4,uNight)+.06*uAir.z,.9*uAir.x);
  vec3 haze=mix(uMist,col,.25+.45*uAir.x)*(1.-.22*uAir.x);
  stone=mix(stone,haze,clamp(.16+.5*pow(1.-rise,2.4)+.16*uAir.x+.42*uAir.w+.3*east,0.,1.));
  col=mix(col,stone,rock.a*smoothstep(0.,.05,rise));
 }
 col=mix(col,uMist,1.-smoothstep(-.11,.03+.33*uAir.w,d.y));
 if(uGrove>.001){
   float beam=pow(max(0.,dot(d,uSun)),5.);
   vec3 warm=mix(vec3(1.27,.67,.475),vec3(1.38,.913,.822),beam);
   vec3 cloud=mix(warm,vec3(1.0,.866,.785),smoothstep(.16,.829,d.y));
   cloud=mix(cloud,vec3(.115,.24,.337),uNight);
   col=mix(col,cloud,uGrove);
 }
 if(uHaven>.5&&d.y<.133){
   // The drifting sea below the settlement is anchored in world space.
   // Sample successively lower layers along the eye ray. The field is
   // shared with stone and leaf textures, so this takes no new samplers.
   float slope=max(.041,-d.y);
   float sun=max(0.,dot(d,uSun));
   vec2 wind=vec2(uTime*.0031,.372);
   vec3 sea=mix(vec3(.54,.558,.739),vec3(.122,.165,.321),uNight);
   for(int i=0;i<7;i++){
     float j=float(i);
     float dist=clamp((uEye.y+7.-1.347*j)/slope,1.,147.);
     vec2 uv=(uEye.xz+d.xz*dist)*.018-wind;
     float cloud=texture2D(uGrain,uv).a;
     float foam=texture2D(uGrain,uv*3.7-.523*wind).a;
     float noise=.819*cloud+.181*foam;
     float cover=smoothstep(-.07,.083,noise+.231-.134*j);
     float shade=clamp(-.04+.118*j+1.34*(foam-.45)+1.02*(cloud-.46),0.,1.);
     vec3 layer=mix(vec3(.352,.349,.577),vec3(.957,.771,.674),shade);
     layer=mix(layer,vec3(.097,.141,.261)+vec3(.151,.217,.263)*shade,uNight);
     sea=mix(sea,layer,cover*.913);
   }
   sea+=vec3(.176,.094,.021)*sun*sun*sun*(1.-uNight);
   col=mix(col,sea,.93*(1.-smoothstep(-.316,.021,d.y)));
 }
 col=mix(col,uMist,uCave);
 gl_FragColor=vec4(col,1.);
}
`
// Which features a mesh needs: 0 plain, 1 leaves and wind, 2 everything.
const floraKinds=new Set([4,5,12,18,19,20,22,25,40,41]),plainKinds=new Set([0,1,2,3,3.25,6,7,11])
export function meshLevel(mesh){
 let level=0
 for(let i=9;i<mesh.v.length;i+=12){
  const k=mesh.v[i]
  if(k>=100)return 3
  if(plainKinds.has(k))continue
  if(!floraKinds.has(k))return 2
  level=1
 }
 return level
}
// Sixteen pictures from one sheet, each with its own mip levels, so that they
// can repeat without bleeding into each other.
function layered(g,sheet){
 const S=512,c=document.createElement('canvas'),q=c.getContext('2d',{willReadFrequently:true}),t=g.createTexture();c.width=c.height=S
 g.bindTexture(g.TEXTURE_2D_ARRAY,t);g.texImage3D(g.TEXTURE_2D_ARRAY,0,g.RGBA8,S,S,16,0,g.RGBA,g.UNSIGNED_BYTE,null);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true)
 for(let i=0;i<16;i++){q.drawImage(sheet,-(i%4)*S,-floor(i/4)*S);g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,i,S,S,1,g.RGBA,g.UNSIGNED_BYTE,c)}
 g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MAG_FILTER,g.LINEAR);g.generateMipmap(g.TEXTURE_2D_ARRAY)
 const e=g.getExtension('EXT_texture_filter_anisotropic');if(e)g.texParameterf(g.TEXTURE_2D_ARRAY,e.TEXTURE_MAX_ANISOTROPY_EXT,4);return t
}
function packMatrix(arr,index,m){
 let e=m.elements
 for(let r=0;r<3;r++){
  arr[index++]=e[r];arr[index++]=e[4+r];arr[index++]=e[8+r];arr[index++]=e[12+r]
 }
}
// Shaders with real materials need layers of textures, which only the newer kind
// of WebGL has. Their source is rewritten for it, word by word.
const modern=(s,vertex)=>'#version 300 es\n'+(vertex?'':'out highp vec4 ink4;\n')+s.replace(/\battribute\b/g,'in').replace(/\bvarying\b/g,vertex?'out':'in').replace(/\btexture2D\(/g,'texture(').replace(/\bgl_FragColor\b/g,'ink4')
// All programs are handed to the driver at once, which works on them side by
// side while the world is being built. Only the first picture waits for them.
const unready=[],made=[]
const settlePrograms=()=>{for(const f of unready.splice(0))f()}
export function program(gl,vs,fs,prefix=''){
 function compile(type,source){
  let s=gl.createShader(type)
  gl.shaderSource(s,prefix.includes('TEX')?modern(prefix+source,type===gl.VERTEX_SHADER):prefix+source);gl.compileShader(s)
  return s
 }
 let p=gl.createProgram(),a=compile(gl.VERTEX_SHADER,vs),b=compile(gl.FRAGMENT_SHADER,fs)
 gl.attachShader(p,a);gl.attachShader(p,b)
 ;['aPos','aN','aCol','aInfo','aRow0','aRow1','aRow2'].forEach((n,i)=>gl.bindAttribLocation(p,i,n))
 gl.linkProgram(p)
  const q={program:p,rich:prefix.includes('TEX')||prefix.includes('FLORA')||prefix.includes('SKIN')||prefix.includes('BATCH')||prefix.includes('CUT')||prefix.includes('DEPTH')};made.push(q)
 unready.push(()=>{
 if(gl.isContextLost())return
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error([a,b].map(s=>gl.getShaderInfoLog(s)).join(' ')+gl.getProgramInfoLog(p))
 gl.deleteShader(a);gl.deleteShader(b)
 for(let s of ['Wear','VP','Time','Hall','Rot','Mend','Heat','Pool','PoolAt','Focus','Room','Embers','Lamp','Grove','Step','Gust','Shock','Shock2','Ring','Ring2','Front','Low','Tarn','Mood','Deep','EyeAt','Nuke','Dust','Spin','Lens','Brush','Needles','Greens','Lush','Alpine','Light','Model','Bones','Eye','Sun','Night','Fog','Fire','Tint','Map','Grain','Mist','Pixel','Sky','Field','Frame','Cave','Haven','Rays','Ink','Air','Tone','FarMap','FarLight','FarSize','Turn','People','Rush','Cell','Past','Skins','Relief','Vale','Sky2','Stand','Cut','Nook','Side','Loft','Gloom','Range','Brim','Dusk','Wind','Swing','Clear','Saga','Deep0','Lit','LitVP','Base','Reach','Warm','Cool'])q[s]=gl.getUniformLocation(p,'u'+s)
 })
 return q
}
// A tile of pointed leaf shapes for the irregular 3D crown surfaces.
// The same pattern is sampled on the underside, through gaps in closer leaves.
function canopyPattern(){
 const n=512,c=document.createElement('canvas')
 c.width=c.height=n
 const q=c.getContext('2d'),r=rng(5557)
 function leaf(px,py,a,size,bright){
  q.save();q.translate(px,py);q.rotate(a)
  q.fillStyle='rgb('+bright+','+Math.floor(bright*.96)+','+Math.floor(bright*.854)+')'
  q.beginPath();q.moveTo(0,0)
  q.bezierCurveTo(size*.19,-size*.392,size*.695,-size*.41,size,0)
  q.bezierCurveTo(size*.682,size*.298,size*.372,size*.462,0,0)
  q.fill();q.restore()
 }
 for(let k=0;k<74;k++){
  const x=r()*n,y=r()*n,a=r()*TAU,L=34+r()*86
  let count=5+floor(r()*8)
  const shapes=[]
  for(let j=0;j<count;j++){
    const t=j/count,side=j%2?1:-1
    const theta=a+side*(.42+r()*1.11)
    const u=x+t*L*cos(a)+sin(t*4.47)*13*sin(a),v=y+t*L*sin(a)-sin(t*4.47)*13*cos(a)
    shapes.push([u,v,theta,14+32*r(),floor(82+159*r())])
  }
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   let cx=x+i*n,cy=y+j*n
   if(cx< -160||cy< -160||cx>n+160||cy>n+160)continue
   q.beginPath();q.moveTo(cx,cy)
   for(let [u,v] of shapes)q.lineTo(u+i*n,v+j*n)
   q.strokeStyle='#474343';q.lineWidth=1.79;q.stroke()
   for(let [u,v,a,l,b] of shapes)leaf(u+i*n,v+j*n,a,l,b)
  }
 }
 return c
}
// A sprig of needles, generated once for all firs. The alpha channel
// breaks up the edge, brightness varies along the wood and new shoots.
function needlePattern(){
 const n=512,canvas=document.createElement('canvas')
 canvas.width=canvas.height=n
 const q=canvas.getContext('2d'),r=rng(67539)
 const stem=(x,y,x1,y1,width,lum)=>{
   q.lineCap='round';q.lineWidth=width
   let g=clamp(round(lum),0,255)
   q.strokeStyle='rgb('+g+','+g+','+g+')'
   q.beginPath();q.moveTo(x,y);q.lineTo(x1,y1);q.stroke()
 }
 for(let i=0;i<24;i++){
   const y=i*19.87
   stem(256+4*sin(i*.79),y,256+4*sin((i+1)*.79),y+19.87,11-i*.314,83+i*4)
 }
 for(let side of [-1,1])for(let j=0;j<22;j++){
   const t=j/22
   const x=254+4*sin(j*.79),y=8+438*t+13*r()
   const span=side*(.776+.241*r())*(177+31*sin(t*5.3))*(1-.72*t*t)
   const rise=(68+r()*82)*(1-.75*t)
   const a=cos(t*13)*7
   const light=96+68*r()+40*t
   let u=x,v=y
   for(let k=1;k<=17;k++){
     const f=k/17,c=x+span*f,z=y+rise*f+a*sin(PI*f)
     stem(u,v,c,z,7-4*f,light*.82)
     const sprout=(.69+r()*.51)*(1-.62*f)*(.95-.2*t)
     for(let s of [-1,1]){
       const x1=c+side*(17+17*r()-s*9)*sprout,y1=z+(22+s*(21+r()*34))*sprout
       stem(c,z,x1,y1,3.4+(1-f)*2.49,light+r()*47)
       for(let i=0;i<5;i++){
         const l=i/5,rx=lerp(c,x1,l),ry=lerp(z,y1,l)
         const vx=side*(12+r()*31)*sprout,vy=(6+s*22*r())*sprout
         stem(rx,ry,rx+vx,ry+vy,1.64+2.52*r(),light+71*r())
       }
     }
     u=c;v=z
   }
 }
 return canvas
}
function grain(){
 let rand=rng(811),n=256,d=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let i=(y*n+x)*4
  d[i]=rand()*100+74;d[i+1]=rand()*70+92;d[i+2]=rand()*255;d[i+3]=255
 }
 for(let [channel,count,w,h] of [[1,600,24,13],[0,5700,7,4],[2,4200,2,2]]){
  for(let j=0;j<count;j++){
   let x=rand()*n|0,y=rand()*n|0,t=floor255(rand()),size=rand()
   for(let r=0;r<h*size;r++)for(let c=0;c<w*size;c++){
    let i=(((y+r)&255)*n+((x+c+(r*.65|0))&255))*4+channel
    d[i]=d[i]*.29+t*.71
   }
  }
 }
 // Periodic layered noise for weather, canopy highlights and stone grain.
 for(let k=0;k<6;k++){
   let f=4<<k,mask=f-1,grid=new Float32Array(f*f)
   for(let i=0;i<grid.length;i++)grid[i]=rand()
   let weight=[.47,.24,.15,.081,.04,.019][k]
   for(let y=0;y<n;y++){
    const sy=y*f/n,fy=floor(sy),u=smooth(0,1,sy-fy),a=fy*f,b=((fy+1)&mask)*f
    for(let x=0;x<n;x++){
     let sx=x*f/n,j=floor(sx),l=(j+1)&mask,t=smooth(0,1,sx-j)
     let value=lerp(lerp(grid[a+j],grid[a+l],t),lerp(grid[b+j],grid[b+l],t),u)
     let idx=(y*n+x)*4+3
     d[idx]=(k?d[idx]:0)+value*255*weight
    }
   }
 }
 return d
}
function floor255(x){return x*254|0}

const I=new Matrix4()
export const presets={
  fine:{height:884,pixels:1470000,map:1536,reach:46,detail:1.26},
  balanced:{height:654,pixels:800000,map:1024,reach:38,detail:1},
  light:{height:456,pixels:374000,map:640,reach:31,detail:.78},
  low:{height:330,pixels:196000,map:0,reach:27,detail:.57},
  // One picture only, for the painter: large, with leaves and shadows far out.
  studio:{height:1200,pixels:4e6,map:2048,reach:54,detail:1.5}
}
// Frustum tests and the submitted geometry are independent of the GPU.
export class SceneFrame{
 constructor(){
  this.cam=new PerspectiveCamera(63,1,.06,1050)
  this.lightCam=new OrthographicCamera(-24,24,24,-24,.1,115)
  this.vp=new Matrix4();this.lightVP=new Matrix4();this.view=new Frustum();this.shadowView=new Frustum()
  this.farCam=new OrthographicCamera(-58,58,58,-58,.1,240);this.farVP=new Matrix4();this.nextVP=new Matrix4();this.farView=new Frustum()
  this.farAt=null;this.air={storm:0,wet:0,flash:0,fog:0,rain:0};this.tone=[1,1,1]
  this.sun=v(.292,.416,-.82).normalize()
  this.fire=v(5,1,6)
  this.mist=[.58,.62,.67]
  this.bones=new Float32Array(96*4)
  this.strips=[];this.swarms=[];this.stands=[];this.puffs=[];this.loft=0;this.roll=0;this.rush=0;this.list=[];this.pool=[];this.vapors=[];this.inHand=[];this.inView=0;this.tris=0;this.calls=0;this.frame=0;this.scale=1
 }
 begin(eye,target,fov,time,night=0,zone=0,fire=null){
  this.frame++;this.list.length=0;this.vapors.length=this.inHand.length=0;this.inView=this.calls=this.tris=0;this.time=time;this.night=night;this.zone=zone
  this.fire.copy(fire||v(0,-200,0))
  this.mist=zone==1?[.095,.108,.17]:zone==2?[lerp(.735,.17,night),lerp(.655,.23,night),lerp(.7,.4,night)]:[lerp(.565,.245,night),lerp(.607,.33,night),lerp(.69,.46,night)]
  // The golden air of Mothlight Wood hangs between its trunks. Whoever flies up through the crowns leaves it below.
  this.grove=zone===0?underCanopy(eye.x,eye.z)*(1-smooth(6.5,13,eye.y-(this.groundAt?.(eye.x,eye.z)??0))):0
  this.alpine=zone===0?smooth(47,78,eye.z)*(1-smooth(109,152,eye.z))*(1-smooth(60,96,eye.x)):0
  this.sun.copy(this.sunWay||DEFAULT_SUN)
  // Near the shore the haze takes the colour of the sea.
  this.shoreline=zone===0?smooth(88,128,eye.x):0
  if(this.shoreline>0){const sea=[lerp(.735,.2,night),lerp(.66,.28,night),lerp(.655,.42,night)];for(let j=0;j<3;j++)this.mist[j]=lerp(this.mist[j],sea[j],this.shoreline*.85)}
  if(this.grove>0){
   this.sun.lerp(v(.285,.219,-.937),this.grove).normalize()
  }
  if(this.alpine>0){
    let alt=[.483,.593,.71]
    for(let j=0;j<3;j++)this.mist[j]=lerp(this.mist[j],alt[j],this.alpine*(1-night))
  }
  const air=this.air
  if(zone!==1&&air.storm+air.fog>.01){
    const grey=[lerp(.3,.1,night),lerp(.36,.15,night),lerp(.39,.21,night)],pale=[lerp(.66,.2,night),lerp(.71,.26,night),lerp(.72,.34,night)]
    for(let j=0;j<3;j++)this.mist[j]=lerp(lerp(this.mist[j],grey[j],air.storm*.8),pale[j],air.fog*.6)
  }
  if(unready.length)settlePrograms()
  const c=this.cam;if(this.sitter)fov=2*Math.atan(Math.tan(fov*PI/360)*this.sitter.share)*180/PI;c.position.copy(eye);c.fov=fov;c.updateProjectionMatrix();c.lookAt(target);if(this.roll)c.rotateZ(this.roll);c.updateMatrixWorld();this.strips.length=this.swarms.length=this.stands.length=this.puffs.length=0
  this.vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);this.view.setFromProjectionMatrix(this.vp)
  // The wide map stays still in the world. Redraw it after a few steps, or when
  // the light has turned, with every tree and building around the player.
  // It is drawn on a second sheet and used from the next picture on. Read in the
  // picture that draws it, some phones still see it empty: all in shade for a moment.
  this.sweep=false
  if(this.fresh){const f=this.farMap;this.farMap=this.farNext;this.farNext=f;this.farVP.copy(this.nextVP);this.fresh=false}
  if(this.map&&zone!==1){
   const f=this.farAt,moved=f?hypot(f.x-eye.x,f.z-eye.z):99,turned=f?f.sun.distanceTo(this.sun):1
   if(moved>9||f.zone!==zone||this.frame-f.frame>14&&turned>.02||this.frame-f.frame>40&&f.stale||this.frame-f.frame>900){
    this.sweep=true
    this.atOnce=!f||f.zone!==zone||moved>40
    this.farAt={x:eye.x,z:eye.z,zone,sun:this.sun.clone(),frame:this.frame,stale:false}
    const q=this.farCam,mid=v(eye.x,eye.y,eye.z)
    q.position.copy(add(mid,scale(this.sun,120)));q.lookAt(mid);q.updateMatrixWorld();q.updateProjectionMatrix()
    this.nextVP.multiplyMatrices(q.projectionMatrix,q.matrixWorldInverse);this.farView.setFromProjectionMatrix(this.nextVP)
   }
  }
  // On slow devices the shadow map is refreshed every second frame. The light
  // matrix is kept with it, so shadows stay attached to the ground.
  this.casting=!!this.map&&!((this.lazy||this.ink)&&this.shadowReady&&this.frame%2)
  if(this.casting){
   let lc=this.lightCam,reach=this.p.reach,center=this.pin?this.pin.clone():add(eye,sub(target,eye).normalize().multiplyScalar(reach*.21));if(!this.pin)center.y=eye.y
   lc.left=lc.bottom=-reach*.5;lc.right=lc.top=reach*.5
   lc.position.copy(add(center,scale(this.sun,60)));lc.lookAt(center);lc.updateProjectionMatrix();lc.updateMatrixWorld()
   this.lightVP.multiplyMatrices(lc.projectionMatrix,lc.matrixWorldInverse)
   let e=this.lightVP.elements
   for(let i of [12,13])e[i]=round(e[i]*this.map*.5)*2/this.map
   this.shadowView.setFromProjectionMatrix(this.lightVP)
  }
 }
 // Screen position of the sun or moon, with a strength that fades out before
 // it leaves the picture. Rooms and caves have no visible sky.
 sunRays(){
  if(this.zone===1||this.enclosed)return [0,0,0]
  const c=this.cam,e=c.matrixWorld.elements,s=this.sun
  const ahead=-(s.x*e[8]+s.y*e[9]+s.z*e[10])
  if(ahead<.08)return [0,0,0]
  const q=add(c.position,scale(s,100)).applyMatrix4(this.vp)
  const edge=max(abs(q.x),abs(q.y))
  return [q.x*.5+.5,q.y*.5+.5,(1-smooth(.92,1.85,edge))*smooth(.08,.4,ahead)*lerp(1.02,.62,this.night)*(1+.5*this.air.storm*(1-this.air.storm)*2-.35*this.air.fog)*(1-.72*this.grove)]
 }
 visible(p,r,planes=this.view.planes){
  for(let i=0;i<6;i++)if(planes[i].distanceToPoint(p)<-r)return false
  return true
 }
 // A cloud: place, radius, turn, picture 0 to 7, heat, wear 0 to 1, opacity, kind.
 puff(x,y,z,R,rot,tile,heat,wear,alpha,kind){const c=this.cam.position,d=hypot(x-c.x,y-c.y,z-c.z);if(d<250&&alpha>.004&&this.visible(v(x,y,z),R))this.puffs.push([d-(kind===9?R:0),x,y,z,R,rot,tile,heat,wear,alpha*(kind===9?1:smooth(.3,1.6,d-R*.3)),kind])}
 // A band through points {x,y,z,w half width,a opacity}. kind 0 is the violet
 // wake of the broom, 1 a streak of air, 2 foam lying flat on water.
 ribbon(points,kind){this.strips.push({points,kind})}
 // Thousands of flakes at once (flakes.js).
 swarm(q){if(this.visible(q.p,7*q.size))this.swarms.push(q)}
 // The near water has no mesh of its own, only the picture of its cells.
 flood(field){this.vapors.push({field,far:1e9})}
 // Model can be a single rigid transform, or up to 28 rigid bone transforms.
 draw(mesh,model=I,p=null,r=5,fog=1,shadow=true,tint=1,overlay=false,rot=0){
  if(!mesh||!mesh.i.length)return
  if(mesh.steel&&this.gl&&!this.steel)mesh=mesh.plain
  // Weapons have a painted twin (arms.js). It is drawn like a body with a single bone.
  if(mesh.fine&&!rot&&!Array.isArray(model)){mesh=mesh.fine;model=[model]}
  if(mesh.cards){if(!p||this.visible(p,r))this.stands.push({mesh,d:p?hypot(p.x-this.cam.position.x,p.z-this.cam.position.z):0});return}
  let visible=overlay||!p||this.visible(p,r)
  if(mesh.vapor){if(visible)(overlay?this.inHand:this.vapors).push({mesh,model,tint,far:mesh.soft&&p?p.distanceToSquared(this.cam.position):1e9});return}
  let cast=this.casting&&!overlay&&shadow&&(!p||this.visible(p,r,this.shadowView.planes))
  const wide=this.sweep&&!overlay&&shadow&&!Array.isArray(model)&&(!p||this.visible(p,r,this.farView.planes))
  if(!visible&&!cast&&!wide)return
  let id=this.list.length,entry=this.pool[id]??={}
  entry.m=mesh;entry.caster=shadow&&typeof shadow==='object'?shadow:shadow&&mesh.shade||mesh;entry.model=model;entry.posed=Array.isArray(model)
  entry.near=p?hypot(p.x-this.cam.position.x,p.z-this.cam.position.z)+(r>=15?14:0):90
  entry.wide=wide;entry.show=visible;entry.cast=cast;entry.fog=fog;entry.tint=tint;entry.overlay=overlay;entry.rot=rot
  this.list.push(entry)
 }
}
export class Renderer extends SceneFrame{
 constructor(canvas){
  super()
  this.canvas=canvas
  const opts={antialias:false,alpha:false,depth:true,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'}
  let gl=canvas.getContext('webgl2',opts)||canvas.getContext('webgl',opts)
  if(!gl)throw Error('WebGL is unavailable. Open the saved game in a browser with hardware acceleration enabled.')
  this.gl=gl
  this.big=(typeof WebGL2RenderingContext!='undefined'&&gl instanceof WebGL2RenderingContext)||!!gl.getExtension('OES_element_index_uint')
  this.images=[skyImage,gloomImage,rangeImage].map(src=>{const i=new Image();i.src=src;return i})
  // Very old devices have no room for the bones inside elbows and knees.
  this.few=gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)<170;useHalves(!this.few)
  this.quality='balanced'
  this.people=new Image();this.people.src=peopleImage;this.wear=new Image();this.wear.src=wearImage;this.ore=steelImages.map(src=>{const i=new Image();i.src=src;return i})
  this.sheets=[skinsImage,reliefImage].map(src=>{const i=new Image();i.src=src;return i})
  this.shaders();this.early=true
  this.decoded=Promise.all([...this.images.map(i=>i.decode()),this.people.decode(),this.wear.decode(),...this.ore.map(i=>i.decode()),...this.sheets.map(i=>i.decode())])
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.lost=true})
  canvas.addEventListener('webglcontextrestored',()=>{this.setup();this.lost=false})
 }
 // The game itself calls setup() later, when the world stands: until then the
 // driver has time for the programs.
 get ready(){return this.set??=this.decoded.then(()=>this.setup())}
 shaders(){
  let g=this.gl;unready.length=0;made.length=0
  // Three levels of the same shader. Plain stone, soil and cloth skip the wind,
  // leaf cut-outs and effects. Without discard they also keep early depth tests.
  const features=['','#define FLORA\n','#define FLORA\n#define FX\n'],full=features[2]+(g.texImage3D?'#define TEX\n':'');features.push(full)
  this.solids=features.map(q=>program(g,vertex,frag,q));this.base=this.solids[2]
  const bones=this.few?'#define FEW\n':'';this.actor=program(g,vertex,frag,bones+'#define SKIN\n'+features[2])
  this.fires=program(g,flameVS,flameFS)
  this.bands=program(g,bandVS,bandFS);this.smoke=program(g,puffVS,puffFS);this.flakes=null;this.puffBuffer=g.createBuffer();this.relief=null;this.trees=program(g,cardVS,cardFS);this.album=null;this.bandBuffer=g.createBuffer()
  this.cascade=program(g,cascadeVS,cascadeFS);this.cascadeBuffer=null
  this.shadows=program(g,vertex,depth,'#define DEPTH\n'+features[2])
  this.posed=program(g,vertex,depth,bones+'#define SKIN\n#define DEPTH\n'+features[2])
  this.mistMarch=g.texImage3D?program(g,screenVS,marchFS,'#define TEX\n'):null;this.mistLay=g.texImage3D?program(g,screenVS,layFS,'#define TEX\n'):null;this.mists=null
  this.hull=program(g,vertex,hullFS,'#define HULL\n'+features[0]);this.hulls=[]
  this.sky=program(g,skyVS,skyFS);this.steel=g.texImage3D?program(g,steelVS,steelFS):null
  this.post=null;this.glow=null;this.beams=null;this.clock=null
  this.waters=program(g,waterVS,waterFS);this.waterPaint=null;this.spots=program(g,dropVS,spotFS);this.film=program(g,screenVS,wetFS);this.pond=null;this.spotBuffer=g.createBuffer()
  this.lights=program(g,screenVS,glowFS);this.beamProgram=program(g,screenVS,beamFS)
  this.finish=program(g,screenVS,finishFS);this.pixels=program(g,screenVS,pixelFS);this.sagas=program(g,screenVS,sagaFS);this.woven=program(g,screenVS,pixelFS,'#define RETRO\n');this.copy=program(g,screenVS,copyFS)
  this.instanced=false
  let ext=g.drawElementsInstanced?null:g.getExtension('ANGLE_instanced_arrays')
  if(ext||g.drawElementsInstanced){
    this.instances=ext?ext.drawElementsInstancedANGLE.bind(ext):g.drawElementsInstanced.bind(g)
    this.divisor=ext?ext.vertexAttribDivisorANGLE.bind(ext):g.vertexAttribDivisor.bind(g)
    this.groupSolids=features.map(q=>program(g,vertex,frag,'#define BATCH\n'+q))
    this.groupShadow=program(g,vertex,depth,'#define BATCH\n#define DEPTH\n'+features[2])
    this.instanceData=new Float32Array(12*1024)
    this.rowStores=[0,1,2].map(()=>({buffer:g.createBuffer(),size:0}))
        this.instanced=true
  }
 }
 setup(){
  let g=this.gl
  this.cache=new Map();this.arena=null;this.pool2=null;this.cutters=null
  if(!this.early)this.shaders();this.early=false
  this.skyBuffer=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.skyBuffer)
  g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW)
  this.skyMaps=this.images.map(image=>{
   const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image)
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);return t})
  this.peopleMap=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.peopleMap)
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,this.people)
  for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
  if(g.drawElementsInstanced){g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)}else g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
  this.wearMap=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.wearMap);{let i=this.wear;const most=g.getParameter(g.MAX_TEXTURE_SIZE);if(most<i.width){const c=document.createElement('canvas');c.width=c.height=2048;c.getContext('2d').drawImage(i,0,0,2048,2048);i=c}g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,i);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);const e=g.getExtension('EXT_texture_filter_anisotropic');if(e)g.texParameterf(g.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,4)}
  this.oreMaps=this.steel?this.ore.map(i=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,i);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);const x=g.getExtension('EXT_texture_filter_anisotropic');if(x)g.texParameteri(g.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,4);return t}):null
  this.layers=g.texImage3D?this.sheets.map(sheet=>layered(g,sheet)):null
  this.brush=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.brush)
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,canopyPattern())
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
  g.generateMipmap(g.TEXTURE_2D)
  this.needles=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.needles)
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,needlePattern())
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
  for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
  g.generateMipmap(g.TEXTURE_2D)
  // Leaves, boughs and blades of the lush way. The small pictures are made by hand, see greens.js.
  this.greens=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.greens);
  {const sheet=greenSheet(g.texImage3D?2048:1024);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,sheet);greenLevels(sheet).forEach((l,i)=>g.texImage2D(g.TEXTURE_2D,i+1,g.RGBA,l.n,l.n,0,g.RGBA,g.UNSIGNED_BYTE,l.data));g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);if(g.texImage3D)g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAX_LOD,6);for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)}
  this.grain=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.grain)
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,256,256,0,g.RGBA,g.UNSIGNED_BYTE,grain())
  g.generateMipmap(g.TEXTURE_2D)
  this.fb=null
  // The wide map keeps one size, whatever the quality setting.
  // Two of them: one is read while the other is drawn.
  const wide=()=>{const size=1024,color=g.createTexture(),fb=g.createFramebuffer(),depth=g.createRenderbuffer()
   g.bindTexture(g.TEXTURE_2D,color);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,size,size,0,g.RGBA,g.UNSIGNED_BYTE,null)
   for(let k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.NEAREST)
   for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
   g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,color,0)
   g.bindRenderbuffer(g.RENDERBUFFER,depth);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,size,size)
   g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,depth)
   g.bindFramebuffer(g.FRAMEBUFFER,null);return {size,color,fb}}
  this.farMap=wide();this.farNext=wide();this.farAt=null;this.fresh=false
  this.configure(this.quality)
 }
 configure(name){
  const g=this.gl,base=presets[name]
  // Fewer pixels hide fine leaves and shadow edges, so spend less on both.
  const p=this.ink?{...base,detail:min(base.detail,.86),map:min(base.map,768),reach:min(base.reach,33)}:base
  this.p=p;this.quality=name;this.scale=1
  if(this.fb){g.deleteTexture(this.lightMap);g.deleteFramebuffer(this.fb);g.deleteRenderbuffer(this.rb)}
  let size=p.map||1
  this.map=p.map;this.shadowReady=false
  this.fb=g.createFramebuffer()
  this.lightMap=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.lightMap)
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,size,size,0,g.RGBA,g.UNSIGNED_BYTE,null)
  for(let k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.NEAREST)
  for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
  g.bindFramebuffer(g.FRAMEBUFFER,this.fb)
  g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.lightMap,0)
  this.rb=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,this.rb)
  g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,size,size)
  g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,this.rb)
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!=g.FRAMEBUFFER_COMPLETE)this.map=0
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,null)
  this.resize()
 }
 // The view sits for its portrait: drawn once more, W x H points large, only the
 // part inside the frame (share = height of the frame in the picture). Returns the
 // picture and how far everything in it is. The screen never shows any of this.
 sitting(W,H,share,draw){
  const g=this.gl,was=[this.quality,this.scale,this.ink,this.saga,this.mood],most=g.getParameter(g.MAX_TEXTURE_SIZE);let out=null
  this.sitter={W,H,share};this.saga=false;this.mood=0;this.ink=false
  try{
   this.configure('studio');if(this.map>most)this.map=most;draw();draw()
   const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(this.canvas,0,0,W,H);out={picture:c,far:null,night:this.night}
   // Once more without a sky: where nothing stands, the distance stays 0.
   this.skyless=true;draw();this.skyless=false;const t=this.post;if(t){const a=new Uint8Array(t.width*t.height*4);g.bindFramebuffer(g.FRAMEBUFFER,t.fb);g.readPixels(0,0,t.width,t.height,g.RGBA,g.UNSIGNED_BYTE,a);g.bindFramebuffer(g.FRAMEBUFFER,null);out.far={data:a,W:t.width,H:t.height,night:this.night}}
  }finally{this.sitter=null;this.skyless=false;this.ink=was[2];this.saga=was[3];this.mood=was[4];this.configure(was[0]);if(was[1]!==1){this.scale=was[1];this.resize()}}
  return out
 }
 resize(){
  let p=this.p,aspect=innerWidth/innerHeight;const c=this.canvas,css=c.style
  if(this.sitter){c.width=this.sitter.W;c.height=this.sitter.H;this.cam.aspect=c.width/c.height;this.cam.updateProjectionMatrix();this.setPost();return}
  if(this.ink){
   // Every art pixel covers the same whole number of screen pixels.
   const ratio=devicePixelRatio||1,W=innerWidth*ratio,H=innerHeight*ratio,lines=H/(aspect<1?600:345),low=max(1,floor(lines)),block=lines/low>(low+1)/lines?low+1:low
   c.width=max(32,Math.ceil(W/block-.01));c.height=max(32,Math.ceil(H/block-.01));aspect=c.width/c.height
   css.imageRendering='pixelated';css.width=c.width*block/ratio+'px';css.height=c.height*block/ratio+'px'
  }else{
   const h=min(p.height*(aspect<1?1.36:1),Math.sqrt(p.pixels/aspect),innerHeight*devicePixelRatio)*this.scale
   c.width=max(32,round(h*aspect));c.height=max(32,round(h));css.imageRendering=css.width=css.height=''
  }
  this.cam.aspect=aspect;this.cam.updateProjectionMatrix()
  this.setPost()
 }
 setPost(){
  const g=this.gl,fine=this.ink?this.retro?{low:1}[this.quality]||1.5:{low:1,light:1.25,balanced:1.6,studio:1.3}[this.quality]||2:1,width=round(this.canvas.width*fine),height=round(this.canvas.height*fine)
  const enabled=this.ink||this.saga||this.mood>0||this.quality==='fine'||this.quality==='balanced'||this.quality==='studio'
  if(enabled&&this.post&&this.post.width===width&&this.post.height===height&&!!this.pages===!!this.ink)return
  const remove=t=>{if(t){g.deleteTexture(t.color);g.deleteFramebuffer(t.fb);if(t.depth)t.deep?g.deleteTexture(t.depth):g.deleteRenderbuffer(t.depth)}}
  remove(this.post);remove(this.glow);remove(this.beams);this.pages?.forEach(remove);this.post=this.glow=this.beams=this.pages=null
  if(!enabled)return
  const texture=(width,height,withDepth)=>{
   const fb=g.createFramebuffer(),color=g.createTexture()
   g.bindFramebuffer(g.FRAMEBUFFER,fb);g.bindTexture(g.TEXTURE_2D,color)
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,width,height,0,g.RGBA,g.UNSIGNED_BYTE,null)
   for(let k of [g.TEXTURE_MAG_FILTER,g.TEXTURE_MIN_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR)
   for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
   g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,color,0)
   let depth=null,deep=false
   // Where it can be, depth is a picture that the fog may read (mist.js).
   if(withDepth&&g.texImage3D){
     depth=g.createTexture();g.bindTexture(g.TEXTURE_2D,depth);g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,width,height,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null)
     for(let k of [g.TEXTURE_MAG_FILTER,g.TEXTURE_MIN_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.NEAREST);for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
     g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,depth,0);deep=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;if(!deep){g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,null,0);g.deleteTexture(depth);depth=null}
   }
   if(withDepth&&!deep){
     depth=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,depth)
     // From 6 cm to a kilometre: with 16 bits, walls a metre apart fight at 60 m.
     g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24||g.DEPTH_COMPONENT16,width,height)
     g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,depth)
   }
   const t={width,height,color,fb,depth,deep}
   if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){remove(t);return null}
   return t
  }
  this.post=texture(width,height,true)
  this.glow=texture(max(1,round(width/7)),max(1,round(height/7)),false)
  this.beams=texture(max(1,round(width/7)),max(1,round(height/7)),false)
  if(this.ink){this.pages=[0,1].map(()=>texture(this.canvas.width,this.canvas.height,false));if(this.pages.includes(null)){this.pages.forEach(remove);this.pages=null}}
  if(!this.post||!this.glow||!this.beams){remove(this.post);remove(this.glow);remove(this.beams);this.post=this.glow=this.beams=null}
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,null)
 }
 compose(){
   const g=this.gl,t=this.post,b=this.glow
   g.disable(g.DEPTH_TEST)
   for(let j=1;j<4;j++)g.disableVertexAttribArray(j)
   g.bindBuffer(g.ARRAY_BUFFER,this.skyBuffer)
   g.vertexAttribPointer(0,2,g.FLOAT,false,0,0)
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t.color)
   g.bindFramebuffer(g.FRAMEBUFFER,b.fb);g.viewport(0,0,b.width,b.height)
   let q=this.lights;g.useProgram(q.program)
   g.uniform1i(q.Map,0);g.uniform2f(q.Field,1/b.width,1/b.height)
   g.drawArrays(g.TRIANGLES,0,3)
  const rays=this.sunRays()
  if(rays[2]>.002){
    g.bindFramebuffer(g.FRAMEBUFFER,this.beams.fb);g.bindTexture(g.TEXTURE_2D,b.color)
    q=this.beamProgram;g.useProgram(q.program)
    g.uniform1i(q.Map,0);g.uniform2f(q.Field,1/b.width,1/b.height);g.uniform3f(q.Rays,...rays)
    g.drawArrays(g.TRIANGLES,0,3);g.bindTexture(g.TEXTURE_2D,t.color);this.calls++
  }
  // The pixel style remembers its last picture, so it is drawn beside the screen.
  const book=this.ink&&this.pages?.[this.frame%2],prior=book&&this.pages[1-this.frame%2]
  g.bindFramebuffer(g.FRAMEBUFFER,book?book.fb:null);g.viewport(0,0,this.canvas.width,this.canvas.height)
  if(prior){g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,prior.color)}
  g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,this.beams.color)
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,b.color)
   q=this.ink?this.retro?this.woven:this.pixels:this.saga?this.sagas:this.finish;g.useProgram(q.program);if(q.Mood)g.uniform1f(q.Mood,this.mood||0);if(q.Saga)g.uniform1f(q.Saga,this.sagaKind||0)
   g.uniform1i(q.Map,0);g.uniform1i(q.Sky,1);g.uniform1i(q.Grain,2);g.uniform1f(q.Night,this.night)
   g.uniform1f(q.Alpine,this.alpine);g.uniform1f(q.Tint,min(t.width,t.height)*.0137)
   g.uniform1f(q.Focus,this.focusDistance||0);g.uniform1f(q.Grove,this.grove)
  if(q.Deep){const s=this.deep?.();g.uniform4f(q.Deep,...(s?.deep||[0,0,0,0]));if(s){g.uniform3f(q.EyeAt,...s.at);g.uniformMatrix3fv(q.Spin,false,s.spin);g.uniform3f(q.Lens,s.lens[0],s.lens[1],0)}}
  if(q.Nuke){const s=this.nuke?.();g.uniform4f(q.Nuke,...(s?.k||[0,0,0,0]));const d=s?.dust;if(d&&q.Dust){g.uniform4f(q.Dust,...d.at);g.uniformMatrix3fv(q.Spin,false,d.spin);g.uniform3f(q.Lens,d.lens[0],d.lens[1],d.time)}}
  if(q.Front)g.uniform4f(q.Front,...(this.pressed?.()||[0,0,0,0]))
  g.uniform1f(q.Rush,this.rush||0);g.uniform2f(q.Cell,1/this.canvas.width,1/this.canvas.height);g.uniform3f(q.Tone,...this.tone);g.uniform3f(q.Rays,...rays)
   g.uniform2f(q.Field,1/t.width,1/t.height)
   if(book)g.uniform1i(q.Past,3)
   g.drawArrays(g.TRIANGLES,0,3)
   g.activeTexture(g.TEXTURE0);this.calls+=2
   if(book){g.bindFramebuffer(g.FRAMEBUFFER,null);g.useProgram(this.copy.program);g.uniform1i(this.copy.Map,0);g.bindTexture(g.TEXTURE_2D,book.color);g.drawArrays(g.TRIANGLES,0,3);this.calls++}
 }
 discard(mesh,idle){
  if(!idle)this.arena?.drop(mesh)
  let b=this.cache?.get(mesh)
  if(b){let g=this.gl;g.deleteBuffer(b.v);g.deleteBuffer(b.i);if(b.r)g.deleteBuffer(b.r);for(const k of ['one','rows'])if(b[k])g.deleteVertexArray(b[k]);this.cache.delete(mesh)}
 }
 bind(mesh){
  let g=this.gl,b=this.cache.get(mesh)
  if(!b){
   mesh.pack()
   let big=mesh.i instanceof Uint32Array
   if(big&&!this.big)throw Error('This device cannot display a large terrain batch.')
   b={v:g.createBuffer(),i:g.createBuffer(),type:big?g.UNSIGNED_INT:g.UNSIGNED_SHORT}
   this.cache.set(mesh,b)
   g.bindBuffer(g.ARRAY_BUFFER,b.v);g.bufferData(g.ARRAY_BUFFER,mesh.v,mesh.live?g.DYNAMIC_DRAW:g.STATIC_DRAW)
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,b.i);g.bufferData(g.ELEMENT_ARRAY_BUFFER,mesh.i,g.STATIC_DRAW)
  }else{g.bindBuffer(g.ARRAY_BUFFER,b.v);if(mesh.live&&b.stamp!==mesh.stamp)g.bufferSubData(g.ARRAY_BUFFER,0,mesh.v);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,b.i)}
  b.stamp=mesh.stamp;b.used=this.frame
  for(let j=0;j<4;j++)g.vertexAttribPointer(j,3,g.FLOAT,false,48,12*j)
  return b.type
 }
 // The same with the layout of its data remembered by the graphics chip: one call
 // from the script instead of six for every thing that is drawn (WebGL 2).
 lay(mesh,many=false){
  const g=this.gl;if(!g.createVertexArray||this.plainly){return this.bind(mesh)}
  let b=this.cache.get(mesh);if(!b||mesh.live&&b.stamp!==mesh.stamp){g.bindVertexArray(null);this.bind(mesh);b=this.cache.get(mesh)}
  b.used=this.frame;const k=many?'rows':'one';this.laid=true
  // A heap (rubble.js) carries a matrix with every corner.
  if(mesh.rows&&!b.rows){b.r=g.createBuffer();b.rows=g.createVertexArray();g.bindVertexArray(b.rows);g.bindBuffer(g.ARRAY_BUFFER,b.v);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,b.i);for(let j=0;j<4;j++){g.enableVertexAttribArray(j);g.vertexAttribPointer(j,3,g.FLOAT,false,48,12*j)}g.bindBuffer(g.ARRAY_BUFFER,b.r);g.bufferData(g.ARRAY_BUFFER,mesh.rows,g.STATIC_DRAW);for(let j=0;j<3;j++){g.enableVertexAttribArray(4+j);g.vertexAttribPointer(4+j,4,g.FLOAT,false,48,16*j)}}
  if(b[k])g.bindVertexArray(b[k])
  else{b[k]=g.createVertexArray();g.bindVertexArray(b[k]);g.bindBuffer(g.ARRAY_BUFFER,b.v);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,b.i);for(let j=0;j<4;j++){g.enableVertexAttribArray(j);g.vertexAttribPointer(j,3,g.FLOAT,false,48,12*j)}if(many)for(let j=4;j<7;j++){g.enableVertexAttribArray(j);this.divisor(j,1)}}
  return b.type
 }
 // Everything else sets its attributes itself, on the common layout.
 lift(){if(this.laid){this.gl.bindVertexArray(null);this.laid=false}}
 // Everything seen through: water and glass first, then fire and smoke from the
 // back forwards. Flames switch to their own program.
 // Waters are painted over a copy of the scene, so they come before all else.
 paintWaters(){
  const l=this.vapors,wet=e=>e.field||(e.mesh.fresh??=e.mesh.v[9]===34);if(!l.some(wet))return
  const g=this.gl,q=this.waters,W=this.waterPaint??=new WaterPaint(g);g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.depthMask(false)
  W.ready(this,q);for(const e of l)if(wet(e))W.draw(this,q,e);W.done(this);g.disable(g.BLEND);g.depthMask(true);this.vapors=l.filter(e=>!wet(e))
 }
 thin(list,overlay){
  if(!list.length)return
  const g=this.gl;g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.depthMask(false)
  list.sort((a,b)=>b.far-a.far);let q=null
  for(const {mesh,model,tint} of list){
   const want=mesh.flame?this.fires:this.base
   if(q!==want){q=want;this.upload(q,false,true);g.uniform1f(q.Fog,1);if(this.pool2At)g.uniform3f(q.PoolAt,...this.pool2At)}
   const type=this.bind(mesh);g.uniform1f(q.Tint,tint);g.uniformMatrix4fv(q.Model,false,model.elements);g.drawElements(g.TRIANGLES,mesh.i.length,type,0);this.calls++;this.tris+=mesh.i.length/3
  }
  g.disable(g.BLEND);g.depthMask(true)
 }
 // Takes the portraits of all trees, once, by plain daylight.
 photograph(){
  const g=this.gl,size=this.big?1536:1024,cell=size/GRID,color=g.createTexture(),fb=g.createFramebuffer(),depth=g.createRenderbuffer(),view=g.getParameter(g.VIEWPORT),keep=[this.cam,this.vp,this.sun,this.night,this.mist,this.air,this.alpine,this.loft,this.heat,this.room,this.gust]
  g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,color);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,size,size,0,g.RGBA,g.UNSIGNED_BYTE,null)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
  g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,color,0);g.bindRenderbuffer(g.RENDERBUFFER,depth);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,size,size);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,depth)
  // Alpha holds distance, so an empty card is the one place with alpha 1.
  g.viewport(0,0,size,size);g.clearColor(.2,.25,.17,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.bindTexture(g.TEXTURE_2D,null)
  const stood=this.stand;Object.assign(this,{stand:0,night:0,mist:[.6,.62,.6],air:{storm:0,wet:0,flash:0,fog:0},alpine:0,loft:0,heat:1,room:null,gust:null})
  for(const q of this.sitters()){
   const c=this.cam=new PerspectiveCamera(q.fov,1,12,60);c.position.copy(q.eye);c.lookAt(q.mid);c.updateProjectionMatrix();c.updateMatrixWorld();this.vp=new Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
   // The light comes over the shoulder, high up, whichever way the picture faces.
   this.sun=v(q.eye.x,0,q.eye.z).normalize().multiplyScalar(.42).add(v(q.eye.z*.012,.86,-q.eye.x*.012)).normalize()
   g.viewport(q.cell%GRID*cell+2,floor(q.cell/GRID)*cell+2,cell-4,cell-4);this.upload(this.base,false,true)
   g.uniform1f(this.base.Fog,.061);g.uniform1f(this.base.Tint,1);g.uniformMatrix4fv(this.base.Model,false,I.elements);const type=this.bind(q.mesh);g.drawElements(g.TRIANGLES,q.mesh.i.length,type,0)
  }
  ;[this.cam,this.vp,this.sun,this.night,this.mist,this.air,this.alpine,this.loft,this.heat,this.room,this.gust]=keep;this.stand=stood
  g.bindFramebuffer(g.FRAMEBUFFER,this.post?.fb??null);g.deleteFramebuffer(fb);g.deleteRenderbuffer(depth);g.viewport(...view)
  g.bindTexture(g.TEXTURE_2D,color);if(g.drawElementsInstanced){g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)}
  g.activeTexture(g.TEXTURE0);this.album=color
 }
 renderTrees(){
  const l=this.stands;if(!l.length||!this.album)return
  const g=this.gl,q=this.trees;this.upload(q,false,false);g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,this.album);g.activeTexture(g.TEXTURE0);g.uniform1i(q.Map,7)
  // Nearest first, so that trees behind trees cost next to nothing.
  l.sort((a,b)=>a.d-b.d);for(const {mesh:m} of l){const type=this.bind(m);g.drawElements(g.TRIANGLES,m.i.length,type,0);this.calls++;this.tris+=m.i.length/3}
 }
 renderPuffs(){
  const l=this.puffs;if(!l.length)return
  const g=this.gl,q=this.smoke,e=this.cam.matrixWorld.elements,n=l.length*72;l.sort((a,b)=>b[0]-a[0])
  g.activeTexture(g.TEXTURE7)
  if(!this.relief){this.relief=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.relief);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1024,512,0,g.RGBA,g.UNSIGNED_BYTE,lumps());for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.generateMipmap(g.TEXTURE_2D)}
  else g.bindTexture(g.TEXTURE_2D,this.relief)
  g.activeTexture(g.TEXTURE0)
  const D=this.puffData&&this.puffData.length>=n?this.puffData:this.puffData=new Float32Array(n*2),c=this.cam.position;let o=0
  for(const [,x,y,z,R,rot,tile,heat,wear,alpha,kind] of l){
   // Each cloud is brought forward by a part of its depth, as the ball it is.
   const dx=c.x-x,dy=c.y-y,dz=c.z-z,d=max(.01,hypot(dx,dy,dz)),pull=min(kind===9?R*.55:R*.6,d*.5)/d,k=1-pull,C=cos(rot),S=sin(rot),X=x+dx*pull,Y=y+dy*pull,Z=z+dz*pull,q=R*k
   for(const [u,w] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){const a=(u*C-w*S)*q,b=(u*S+w*C)*q;D[o++]=X+e[0]*a+e[4]*b;D[o++]=Y+e[1]*a+e[5]*b;D[o++]=Z+e[2]*a+e[6]*b;D[o++]=u;D[o++]=w;D[o++]=tile;D[o++]=heat;D[o++]=wear;D[o++]=alpha;D[o++]=C;D[o++]=S;D[o++]=kind}
  }
  g.useProgram(q.program);g.bindBuffer(g.ARRAY_BUFFER,this.puffBuffer);g.bufferData(g.ARRAY_BUFFER,D.subarray(0,o),g.DYNAMIC_DRAW);for(let j=0;j<4;j++)g.vertexAttribPointer(j,3,g.FLOAT,false,48,j*12)
  g.uniformMatrix4fv(q.VP,false,this.vp.elements);g.uniformMatrix3fv(q.Frame,false,[e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10]]);g.uniform1i(q.Map,7);g.uniform1f(q.Night,this.night);g.uniform3fv(q.Mist,this.mist);g.uniform3f(q.Eye,c.x,c.y,c.z);g.uniform3f(q.Sun,this.sun.x,this.sun.y,this.sun.z)
  g.enable(g.BLEND);g.blendFuncSeparate(g.ONE,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.depthMask(false);g.drawArrays(g.TRIANGLES,0,o/12);g.disable(g.BLEND);g.depthMask(true);this.calls++;this.tris+=o/36
 }
 // All drops become one skin of water. They are summed in a picture of their own,
 // behind the same depth as the world, and laid over the scene bent and shining.
 pondOf(){
  const g=this.gl,t=this.post
  if(!this.pond||this.pond.t!==t){
   const o=this.pond;if(o){for(const k of [o.sum,o.copy])if(k)g.deleteTexture(k);if(o.fb)g.deleteFramebuffer(o.fb)}
   const W=t?.width||this.canvas.width,Q=t?.height||this.canvas.height,make=(f,type,inner)=>{const x=g.createTexture();g.bindTexture(g.TEXTURE_2D,x);g.texImage2D(g.TEXTURE_2D,0,inner,W,Q,0,g.RGBA,type,null);for(const k of [g.TEXTURE_MAG_FILTER,g.TEXTURE_MIN_FILTER])g.texParameteri(g.TEXTURE_2D,k,f);for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);return x}
   const q=this.pond={t,W,Q};g.activeTexture(g.TEXTURE7)
   if(t){
    q.copy=make(g.LINEAR,g.UNSIGNED_BYTE,g.RGBA);const fine=g.RGBA16F&&(g.getExtension('EXT_color_buffer_float')||g.getExtension('EXT_color_buffer_half_float'));q.fb=g.createFramebuffer()
    for(const half of fine?[true,false]:[false]){q.sum=half?make(g.LINEAR,g.HALF_FLOAT,g.RGBA16F):make(g.LINEAR,g.UNSIGNED_BYTE,g.RGBA);q.gain=half?1:4;g.bindFramebuffer(g.FRAMEBUFFER,q.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,q.sum,0);t.deep?g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,t.depth,0):g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,t.depth);if(g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE){q.ok=true;break}g.deleteTexture(q.sum);q.sum=null}
    g.bindFramebuffer(g.FRAMEBUFFER,t.fb)
   }
  }
  return this.pond
 }
 renderDrops(){const w=this.wet,b=this.gore;this.wet=this.gore=null;if(w)this.renderFluid(w);if(b)this.renderFluid(b)}
 renderFluid(w){
  const red=w.red?1:0
  const g=this.gl,t=this.post,c=this.cam,e=c.matrixWorld.elements,p=c.position,n=w.n
  this.pondOf()
  const q=this.pond,gain=q.ok?q.gain:1;if(!q.ok){if(!red)this.plainDrops(w);return}
  const D=this.spotData&&this.spotData.length>=n*36?this.spotData:this.spotData=new Float32Array(2048*36),M=this.vp.elements;let o=0,x0=1,x1=-1,y0=1,y1=-1
  for(let i=0;i<n;i++){
   const x=w.x[i],y=w.y[i],z=w.z[i],W=M[3]*x+M[7]*y+M[11]*z+M[15];if(W<.12||W>60)continue
   const X=(M[0]*x+M[4]*y+M[8]*z+M[12])/W,Y=(M[1]*x+M[5]*y+M[9]*z+M[13])/W;if(abs(X)>1.3||abs(Y)>1.3)continue
   // A fast drop is drawn out along its way.
   const a=w.u[i]*e[0]+w.w[i]*e[1]+w.q[i]*e[2],b=w.u[i]*e[4]+w.w[i]*e[5]+w.q[i]*e[6],s=hypot(a,b),k=min(1.5,s*.11),dx=s>.05?a/s:1,dy=s>.05?b/s:0,R=Math.cbrt(w.V[i])*(red?2.7:w.kind[i]===3?1.15:1.42),L=R*(1+k),S=R/Math.sqrt(1+k*.8),thick=.47*Math.cbrt(w.V[i])
   const ax=(e[0]*dx+e[4]*dy)*L,ay=(e[1]*dx+e[5]*dy)*L,az=(e[2]*dx+e[6]*dy)*L,bx=(e[4]*dx-e[0]*dy)*S,by=(e[5]*dx-e[1]*dy)*S,bz=(e[6]*dx-e[2]*dy)*S,m=2.2*L/W;x0=min(x0,X-m);x1=max(x1,X+m);y0=min(y0,Y-m*1.8);y1=max(y1,Y+m*1.8)
   for(let j=0;j<6;j++){const f=j===1||j===2||j===4?1:-1,h=j===2||j===4||j===5?1:-1;D[o++]=x+ax*f+bx*h;D[o++]=y+ay*f+by*h;D[o++]=z+az*f+bz*h;D[o++]=f;D[o++]=h;D[o++]=thick}
  }
  // Pools lie on the ground as wide flat spots. They melt into one another and into the drops.
  if(red&&w.pools)for(const s of w.pools){if(o>2040*36)break;const {x,y,z,r,gx,gz,k}=s,W=M[3]*x+M[7]*y+M[11]*z+M[15];if(W<.15||W>26)continue
   const X=(M[0]*x+M[4]*y+M[8]*z+M[12])/W,Y=(M[1]*x+M[5]*y+M[9]*z+M[13])/W;if(abs(X)>1.6||abs(Y)>1.6)continue;const m=2.6*r/W;x0=min(x0,X-m);x1=max(x1,X+m);y0=min(y0,Y-m*1.8);y1=max(y1,Y+m*1.8)
   for(let j=0;j<6;j++){const f=j===1||j===2||j===4?1:-1,h=j===2||j===4||j===5?1:-1;D[o++]=x+r*f;D[o++]=y+(gx*f+gz*h)*r;D[o++]=z+r*h;D[o++]=f;D[o++]=h;D[o++]=k}}
  if(!o)return
  const X0=clamp(floor((x0*.5+.5)*q.W)-3,0,q.W-1),X1=clamp(Math.ceil((x1*.5+.5)*q.W)+3,1,q.W),Y0=clamp(floor((y0*.5+.5)*q.Q)-3,0,q.Q-1),Y1=clamp(Math.ceil((y1*.5+.5)*q.Q)+3,1,q.Q);if(X1<=X0||Y1<=Y0)return
  g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,q.copy);g.copyTexSubImage2D(g.TEXTURE_2D,0,X0,Y0,X0,Y0,X1-X0,Y1-Y0)
  g.enable(g.SCISSOR_TEST);g.scissor(X0,Y0,X1-X0,Y1-Y0);g.bindTexture(g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,q.fb);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT)
  let s=this.spots;g.useProgram(s.program);g.bindBuffer(g.ARRAY_BUFFER,this.spotBuffer);g.bufferData(g.ARRAY_BUFFER,D.subarray(0,o),g.DYNAMIC_DRAW);for(let j=0;j<2;j++)g.vertexAttribPointer(j,3,g.FLOAT,false,24,j*12);g.disableVertexAttribArray(2);g.disableVertexAttribArray(3)
  g.uniformMatrix4fv(s.VP,false,M);g.uniform1f(s.Tint,1/gain);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.depthMask(false);g.drawArrays(g.TRIANGLES,0,o/6)
  g.bindFramebuffer(g.FRAMEBUFFER,t.fb);g.disable(g.DEPTH_TEST);g.disableVertexAttribArray(1);s=this.film;g.useProgram(s.program);g.bindBuffer(g.ARRAY_BUFFER,this.skyBuffer);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0)
  g.bindTexture(g.TEXTURE_2D,q.sum);g.activeTexture(g.TEXTURE6);g.bindTexture(g.TEXTURE_2D,q.copy);g.uniform1i(s.Map,7);g.uniform1i(s.Sky,6);g.uniform2f(s.Field,1/q.W,1/q.Q);g.uniform1f(s.Tint,gain);g.uniformMatrix3fv(s.Frame,false,[e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10]]);g.uniform3f(s.Sun,this.sun.x,this.sun.y,this.sun.z);g.uniform3fv(s.Mist,this.mist);g.uniform1f(s.Night,this.night);g.uniform4f(s.Air,this.air.storm,2*Math.tan(c.fov*PI/360)/q.Q,red,0)
  g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.drawArrays(g.TRIANGLES,0,3);g.disable(g.BLEND);g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.SCISSOR_TEST);for(let j=1;j<4;j++)g.enableVertexAttribArray(j)
  if(this.pool2)g.bindTexture(g.TEXTURE_2D,this.pool2);g.activeTexture(g.TEXTURE0);this.calls+=2;this.tris+=o/18
 }
 // On the lightest setting there is no second picture: drops are small bright beads.
 plainDrops(w){for(let i=0;i<w.n;i+=w.n>300?2:1){const s=Math.cbrt(w.V[i]),p={x:w.x[i],y:w.y[i],z:w.z[i]};const k=min(.12,.012*hypot(w.u[i],w.w[i],w.q[i]));this.strips.push({kind:1,points:[{...p,w:s*.42,a:.5},{x:p.x-w.u[i]*.02-k*.01,y:p.y-w.w[i]*.02-s*.5,z:p.z-w.q[i]*.02,w:s*.3,a:.32}]})}}
 // Bands turn their broad side to the eye, so they are rebuilt every frame.
 renderBands(){
  const l=this.strips;if(!l.length)return
  const g=this.gl,q=this.bands,c=this.cam.position;let n=0;for(const s of l)n+=(s.points.length-1)*6
  const D=this.bandData&&this.bandData.length>=n*8?this.bandData:this.bandData=new Float32Array(n*16);let o=0
  const row=[];for(const {points,kind} of l){
   const flat=kind===2||kind===3
   let run=0;row.length=0
   for(let i=0;i<points.length;i++){
    const p=points[i],a=points[max(0,i-1)],b=points[min(points.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
    let ex=flat?0:c.x-p.x,ey=flat?1:c.y-p.y,ez=flat?0:c.z-p.z,sx=dy*ez-dz*ey,sy=dz*ex-dx*ez,sz=dx*ey-dy*ex,k=p.w/max(1e-5,hypot(sx,sy,sz))
    if(i){const q=points[i-1];run+=hypot(p.x-q.x,p.y-q.y,p.z-q.z)}
    row.push([p,sx*k,sy*k,sz*k,run])
   }
   const put=([p,x,y,z,s],e)=>{D[o++]=p.x+x*e;D[o++]=p.y+y*e;D[o++]=p.z+z*e;D[o++]=e;D[o++]=s;D[o++]=p.a;D[o++]=kind;D[o++]=p.w}
   for(let i=1;i<row.length;i++){const a=row[i-1],b=row[i];put(a,-1);put(a,1);put(b,-1);put(b,-1);put(a,1);put(b,1)}
  }
  g.useProgram(q.program);g.bindBuffer(g.ARRAY_BUFFER,this.bandBuffer);g.bufferData(g.ARRAY_BUFFER,D.subarray(0,o),g.DYNAMIC_DRAW)
  for(let j=0;j<3;j++)g.vertexAttribPointer(j,j===2?2:3,g.FLOAT,false,32,j*12);g.disableVertexAttribArray(3)
  g.uniformMatrix4fv(q.VP,false,this.vp.elements);g.uniform1f(q.Time,this.time);g.uniform1f(q.Night,this.night);g.uniform1i(q.Grain,1);g.uniform3fv(q.Mist,this.mist);g.uniform3f(q.Eye,c.x,c.y,c.z)
  g.enable(g.BLEND);g.blendFuncSeparate(g.ONE,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.depthMask(false)
  g.drawArrays(g.TRIANGLES,0,o/8);this.calls++;this.tris+=o/24
  g.disable(g.BLEND);g.depthMask(true);g.enableVertexAttribArray(3)
 }
 // The two falls of the Lion Beck lie in one buffer that never changes.
 renderFalls(){
  const c=this.cam.position;if(!this.falling||hypot(c.x-26,c.z+61)>230||!this.visible(v(26,18,-61),19))return
  const g=this.gl,q=this.cascade
  if(!this.cascadeBuffer){const D=cascadeData(this.falling);this.cascadeBuffer=g.createBuffer();this.cascadeCount=D.length/12;g.bindBuffer(g.ARRAY_BUFFER,this.cascadeBuffer);g.bufferData(g.ARRAY_BUFFER,D,g.STATIC_DRAW)}
  g.useProgram(q.program);g.bindBuffer(g.ARRAY_BUFFER,this.cascadeBuffer);for(let j=0;j<4;j++)g.vertexAttribPointer(j,3,g.FLOAT,false,48,j*12)
  g.uniformMatrix4fv(q.VP,false,this.vp.elements);g.uniform1f(q.Time,this.time%2000);g.uniform1f(q.Night,this.night);g.uniform3fv(q.Mist,this.mist);g.uniform3f(q.Eye,c.x,c.y,c.z)
  g.enable(g.BLEND);g.blendFuncSeparate(g.ONE,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.depthMask(false);g.drawArrays(g.TRIANGLES,0,this.cascadeCount);g.disable(g.BLEND);g.depthMask(true);this.calls++;this.tris+=this.cascadeCount/3
 }
 upload(q,depth,overlay){
  let g=this.gl
  g.useProgram(q.program)
  g.uniformMatrix4fv(q.VP,false,(depth===2?this.nextVP:depth?this.lightVP:this.vp).elements)
  g.uniform1f(q.Vale,this.zone===0?1:0);g.uniform1f(q.Sky2,this.loft||0);g.uniform1f(q.Stand,this.stand||0);if(q.Cut&&this.cut){g.uniform4fv(q.Cut,this.cut.at);g.uniform4fv(q.Nook,this.cut.nook);g.uniform4fv(q.Side,this.cut.side)}
  g.uniform1f(q.Loft,this.loft||0);g.uniform1f(q.Time,this.time);g.uniform1f(q.Heat,this.heat||1);g.uniform1f(q.Alpine,this.alpine)
  g.uniform1f(q.Grove,overlay?0:this.grove);if(q.Wind)g.uniform4f(q.Wind,...(this.wind||[.9,.4,.3,0]));if(q.Swing){g.uniform1f(q.Swing,0);q.swing=0}if(q.Clear)g.uniform1f(q.Clear,overlay?0:this.clearAir||0)
  if(q.Tarn)g.uniform4fv(q.Tarn,!overlay&&this.tarn||[0,0,0,0])
  if(q.Low){const l=!overlay&&this.lows||{};g.uniform4f(q.Low,l.lake||0,l.river||0,l.beck||0,l.pond||0)}
  g.uniform3f(q.Step,this.walker?.x??0,0,this.walker?.z??0)
  const wave=this.gust
  if(wave&&this.time-wave.born<=(wave.length+.4)/12.23)g.uniform4f(q.Gust,wave.x,wave.z,wave.yaw,(this.time-wave.born)*12.23)
  else g.uniform4f(q.Gust,0,0,0,-1)
  if(q.Ring)for(let i=0;i<2;i++){const s=this.rings?.[i];g.uniform4f(i?q.Ring2:q.Ring,s?s.x:0,s?s.z:0,s?this.time-s.born:0,s?s.size:0)}
  for(let i=0;i<2;i++){const s=this.shocks?.[i],at=i?q.Shock2:q.Shock;if(at)g.uniform4f(at,s?s.x:0,s?s.z:0,s?this.time-s.born:0,s?s.W:0)}
  if(!depth){
   let c=this.cam.position
   g.uniform3f(q.Eye,c.x,c.y,c.z);g.uniform3f(q.Sun,this.sun.x,this.sun.y,this.sun.z)
   g.uniform3f(q.Fire,this.fire.x,this.fire.y,this.fire.z)
   const room=this.room
   if(room){
    g.uniform4f(q.Room,room.mid.x,room.mid.z,room.hx,room.hz)
    const near=room.light||room;g.uniform1f(q.Hall,near.lampK||1);g.uniform3f(q.Lamp,near.lamp.x,near.lamp.y,near.lamp.z)
    g.uniform4f(q.Embers,(room.light||room).fire.x,(room.light||room).fire.y,(room.light||room).fire.z,room.light?.calm?-1:room.type==='hall'?1:0)
   }else g.uniform4f(q.Room,0,0,0,0)
   g.uniform3fv(q.Mist,this.mist);g.uniform1f(q.Night,this.night);g.uniform1f(q.Dusk,max(this.dusk||0,this.night))
   g.uniform1f(q.Pixel,this.map&&!overlay?1/this.map:0)
   g.uniformMatrix4fv(q.Light,false,this.lightVP.elements)
   g.uniform1i(q.Map,0);g.uniform1i(q.Grain,1);g.uniform1i(q.Brush,2);g.uniform1i(q.Needles,3);if(q.Greens)g.uniform1i(q.Greens,13);if(q.Lush)g.uniform1f(q.Lush,green.grass&&this.zone===0?1:0);g.uniform1i(q.FarMap,4);g.uniform1i(q.People,5);if(q.Wear){g.uniform1i(q.Wear,10);}g.uniform1i(q.Pool,6);if(q.Skins){g.uniform1i(q.Skins,8);g.uniform1i(q.Relief,9)}
   const pool=this.pool2;if(pool&&this.pool2At&&!overlay)g.uniform3f(q.PoolAt,...this.pool2At);else g.uniform3f(q.PoolAt,0,0,0)
   const far=this.map&&this.farAt&&this.zone!==1&&!overlay
   g.uniform1f(q.FarSize,far?1/this.farMap.size:0);if(far)g.uniformMatrix4fv(q.FarLight,false,this.farVP.elements)
   g.uniform4f(q.Air,this.air.storm,this.air.wet,this.air.flash,this.zone===1?0:this.air.fog-.17*this.shoreline*(1-this.air.fog))
  }
 }
 // Bind a program, sending its shared uniforms once per pass.
 use(q,depth,overlay){
  if(q.pass===this.pass){if(this.live!==q)this.gl.useProgram(q.program)}
  else{this.upload(q,depth,overlay);q.pass=this.pass;q.fog=q.tint=-1}
  this.live=q
 }
 // A driver finishes a shader only when it is first used, and the picture stands still for it.
 // On the start screen each of them draws one triangle without any size. Yields how many there are.
 *warm(){
  const g=this.gl;for(const b of this.instanced?[false,true]:[false])for(const l of [0,1,2,3]){this.cutter(b,l);yield 40}
  const tex=g.createTexture(),fbo=g.createFramebuffer(),zero=g.createBuffer();g.bindFramebuffer(g.FRAMEBUFFER,null)
  for(const q of [...made]){
   if(g.isContextLost())return;this.lift();g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,tex);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,4,4,0,g.RGBA,g.UNSIGNED_BYTE,null);g.bindFramebuffer(g.FRAMEBUFFER,fbo);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0);g.bindTexture(g.TEXTURE_2D,null);g.activeTexture(g.TEXTURE0)
   try{if(q.rich)this.upload(q,0,false);else g.useProgram(q.program)}catch{g.useProgram(q.program)}
   g.bindBuffer(g.ARRAY_BUFFER,zero);g.bufferData(g.ARRAY_BUFFER,new Float32Array(48),g.STATIC_DRAW);for(let j=0;j<4;j++){g.enableVertexAttribArray(j);g.vertexAttribPointer(j,3,g.FLOAT,false,0,0)}
   g.viewport(0,0,4,4);g.drawArrays(g.TRIANGLES,0,3);g.bindFramebuffer(g.FRAMEBUFFER,null);while(g.getError()&&!g.isContextLost());yield made.length+8
  }
  g.deleteFramebuffer(fbo);g.deleteTexture(tex);g.deleteBuffer(zero);this.pass=(this.pass||0)+1;this.live=null
 }
 // The same shaders, able to leave out what hides the traveller. They are
 // built when they are first needed, so other views never pay for them.
 cutter(batch,level){
  const all=this.cutters??={},key=level+(batch?'b':'');if(!all[key]){all[key]=program(this.gl,vertex,frag,(batch?'#define BATCH\n':'')+'#define CUT\n'+['','#define FLORA\n','#define FLORA\n#define FX\n','#define FLORA\n#define FX\n'+(this.gl.texImage3D?'#define TEX\n':'')][level]);settlePrograms()}return all[key]
 }
 // Reuse tree, tool and particle buffers with one transform per visible copy.
 // Groups are drawn from the nearest outwards, so hidden surfaces cost little.
 renderStatic(depth){
  const g=this.gl,groups=this.groups??=new Map(),pool=this.groupPool??=[],order=this.order??=[]
  groups.clear();order.length=0;this.pass=(this.pass||0)+1;this.live=null
  let used=0,floats=0
  const bucketFor=(o,mesh)=>{
   const b=pool[used]??={items:[]};used++
   b.items.length=0;b.mesh=mesh;b.fog=o.fog;b.tint=o.tint;b.near=o.near;order.push(b)
   return b
  }
  for(let i=0;i<this.list.length;i++){
   const o=this.list[i]
   if(o.posed||o.overlay||!(depth===2?o.wide:depth?o.cast:o.show)||!depth&&o.m.steel)continue
   const mesh=depth?o.caster:o.m
   let b=this.instanced?groups.get(mesh):null
   if(!b||!depth&&(b.fog!==o.fog||b.tint!==o.tint)){
    const first=!b;b=bucketFor(o,mesh)
    if(first)groups.set(mesh,b)
   }
   b.items.push(o);if(o.near<b.near)b.near=o.near
   floats+=12
  }
  if(!order.length)return
  if(!depth)order.sort((a,b)=>a.near-b.near)
  if(this.instanced){
   if(floats>this.instanceData.length)this.instanceData=new Float32Array(floats*2)
   const array=this.instanceData
   let off=0
   for(const b of order){
    if(b.items.length<2)continue
    if(!depth&&b.items.length>2)b.items.sort((a,b)=>a.near-b.near)
    b.offset=off*4
    for(const o of b.items){packMatrix(array,off,o.model);off+=12}
   }
   if(off){
    // Each pass owns a buffer of a stable size. Some older drivers draw stale
    // transforms when one buffer is resized between passes in a frame.
    const store=this.rowStores[depth]
    g.bindBuffer(g.ARRAY_BUFFER,store.buffer)
    if(store.size<off){store.size=max(6144,off*2);g.bufferData(g.ARRAY_BUFFER,store.size*4,g.DYNAMIC_DRAW)}
    g.bufferSubData(g.ARRAY_BUFFER,0,array.subarray(0,off))
   }
  }
  let rows=false
  // Pieces that stand still and look alike to the shader go out together, see arena.js.
  const arena=!depth&&!this.plainly&&!this.apart&&g.createVertexArray?this.arena??=new Arena(g):null,together=this.together??=new Map();together.clear()
  if(arena)for(const b of order){
   b.sheaf=null;const o=b.items[0],mesh=b.mesh;if(b.items.length>1||o.model!==I||!(mesh.lies??=Arena.fits(mesh)))continue
   const s=arena.place(mesh,this.frame),level=mesh.level??=meshLevel(mesh);this.laid=true;let l=together.get(s.page);if(!l)together.set(s.page,l=[]);let q=l.find(q=>q.level===level&&q.fog===b.fog&&q.tint===b.tint)
   if(!q)l.push(q={level,fog:b.fog,tint:b.tint,list:[],done:false});q.list.push(s);b.sheaf=q
  }
  for(const b of order){
   const {mesh,items,fog,tint,offset}=b,sheaf=arena&&b.sheaf
   if(sheaf){
    this.tris+=mesh.i.length/3;this.inView++;if(sheaf.done)continue;sheaf.done=true
    const q=this.cut?this.cutter(false,sheaf.level):this.solids[sheaf.level];this.use(q,depth,false)
    if(q.fog!==fog)g.uniform1f(q.Fog,q.fog=fog);if(q.tint!==tint)g.uniform1f(q.Tint,q.tint=tint)
    g.uniformMatrix4fv(q.Model,false,I.elements);this.laid=true;this.calls+=arena.draw(sheaf.list);continue
   }
   const n=items.length,heap=!!mesh.rows,batch=n>1||heap,level=mesh.level??=meshLevel(mesh)
   const q=depth?(batch?this.groupShadow:this.shadows):this.cut?this.cutter(batch,level):(batch?this.groupSolids:this.solids)[level]
   this.use(q,depth,false);const swing=mesh.sway||0;if(q.Swing&&q.swing!==swing)g.uniform1f(q.Swing,q.swing=swing)
   if(!depth){
    if(q.fog!==fog)g.uniform1f(q.Fog,q.fog=fog)
    if(q.tint!==tint)g.uniform1f(q.Tint,q.tint=tint)
    this.tris+=n*mesh.i.length/3;this.inView+=n
   }
   const laid=!!g.createVertexArray&&!this.plainly,type=laid?this.lay(mesh,batch):this.bind(mesh)
   if(heap){g.drawElements(g.TRIANGLES,mesh.i.length,type,0)}
   else if(batch){
    if(!rows&&!laid){for(let k=4;k<7;k++){g.enableVertexAttribArray(k);this.divisor(k,1)}rows=true}
    g.bindBuffer(g.ARRAY_BUFFER,this.rowStores[depth].buffer)
    for(let j=0;j<3;j++)g.vertexAttribPointer(4+j,4,g.FLOAT,false,48,offset+16*j)
    this.instances(g.TRIANGLES,mesh.i.length,type,0,n)
   }else{
    if(rows&&!laid){for(let k=4;k<7;k++){this.divisor(k,0);g.disableVertexAttribArray(k)}rows=false}
    g.uniformMatrix4fv(q.Model,false,items[0].model.elements)
    g.drawElements(g.TRIANGLES,mesh.i.length,type,0)
   }
   this.calls++
  }
  this.lift();if(rows)for(let k=4;k<7;k++){this.divisor(k,0);g.disableVertexAttribArray(k)}
 }
 renderSet(depth,posed,overlay=false){
  if(!posed&&!overlay)return this.renderStatic(depth)
  const q=depth?this.posed:posed?this.actor:this.base,g=this.gl
  let prior=null,type=0,lastFog=-1,lastTint=-1,lastRot=-1,started=false
  for(let i=0;i<this.list.length;i++){
   let o=this.list[i]
   if(o.posed!==posed||o.overlay!==overlay||!(depth?o.cast:o.show)||!depth&&o.m.steel)continue
   if(!started){this.upload(q,depth,overlay);started=true}
   const mesh=depth?o.caster:o.m
   if(prior!==mesh){type=this.lay(mesh);prior=mesh}
   if(posed){
    for(let j=0,n=min(o.model.length,this.few?28:32);j<n;j++)packMatrix(this.bones,j*12,o.model[j]||I)
    g.uniform4fv(q.Bones,this.few?this.bones.subarray(0,336):this.bones)
   }else g.uniformMatrix4fv(q.Model,false,o.model.elements)
   if(!depth){
    if(o.fog!==lastFog)g.uniform1f(q.Fog,lastFog=o.fog)
    if(o.tint!==lastTint)g.uniform1f(q.Tint,lastTint=o.tint)
    if(posed&&o.rot!==lastRot){lastRot=o.rot;const A=Array.isArray(o.rot)?o.rot:null;g.uniform1f(q.Rot,A?A[0]:o.rot);g.uniform4f(q.Mend,A?A[1]:0,A?A[2]:0,A?A[3]:0,A?A[4]:0)}
    this.tris+=o.m.i.length/3;this.inView++
   }
   g.drawElements(g.TRIANGLES,mesh.i.length,type,0);this.calls++
  }
  this.lift()
 }
 // Polished steel: what it shows is mostly what stands around it (steelwork.js).
 renderSteel(overlay){
  if(!this.list.some(o=>o.m.steel&&o.show&&o.overlay===overlay))return
  const g=this.gl,q=this.steel,p=q.program,u=q.own??=Object.fromEntries(['VP','Model','Eye','Sun','Mist','Fire','Night','Shade','Tint','Fog','Heat','In','Time','Colour','Relief'].map(k=>[k,g.getUniformLocation(p,'u'+k)])),c=this.cam.position,inside=!!(this.enclosed||this.room&&Math.abs(c.x-this.room.mid.x)<this.room.hx&&Math.abs(c.z-this.room.mid.z)<this.room.hz)
  g.useProgram(p);this.oreMaps.forEach((t,i)=>{g.activeTexture(g.TEXTURE11+i);g.bindTexture(g.TEXTURE_2D,t)});g.activeTexture(g.TEXTURE0);g.uniform1i(u.Colour,11);g.uniform1i(u.Relief,12)
  g.uniformMatrix4fv(u.VP,false,this.vp.elements);g.uniform3f(u.Eye,c.x,c.y,c.z);g.uniform3f(u.Sun,this.sun.x,this.sun.y,this.sun.z);g.uniform3fv(u.Mist,this.mist);g.uniform3f(u.Fire,this.fire.x,this.fire.y,this.fire.z);g.uniform1f(u.Night,this.night)
  g.uniform1f(u.Shade,inside||this.zone===1?.85:clamp(.5*(this.grove||0)+.6*(this.air.storm||0)));g.uniform1f(u.Heat,this.heat||1);g.uniform1f(u.Time,this.time%1000);g.uniform1f(u.In,inside||this.zone===1?1:0)
  for(const o of this.list){if(!o.m.steel||!o.show||o.overlay!==overlay)continue;const type=this.lay(o.m);g.uniformMatrix4fv(u.Model,false,(o.posed?o.model[0]:o.model).elements);g.uniform1f(u.Tint,overlay?1:o.tint>1?1+(o.tint-1)*.3:o.tint);g.uniform1f(u.Fog,overlay?0:o.fog);g.drawElements(g.TRIANGLES,o.m.i.length,type,0);this.calls++;this.tris+=o.m.i.length/3}
  this.lift();this.pass=(this.pass||0)+1;this.live=null
 }
 // A light rim round one object: a slightly larger copy, then the object again.
 outline(mesh,model,fog,tint,c){(this.hulls??=[]).push({mesh,model,fog,tint,c})}
 renderHulls(){
  const g=this.gl,l=this.hulls;if(!l.length)return
  g.depthMask(false);this.upload(this.hull,0,true)
  for(const {mesh,model,c} of l){const type=this.bind(mesh);g.uniform1f(this.hull.Tint,-.09);g.uniform3f(this.hull.Step,c.x,c.y,c.z);g.uniformMatrix4fv(this.hull.Model,false,model.elements);g.drawElements(g.TRIANGLES,mesh.i.length,type,0);this.calls++}
  g.depthMask(true)
  for(const {mesh,model,fog,tint} of l){const f=mesh.fine,q=f?this.actor:this.solids[mesh.level??=meshLevel(mesh)],type=this.bind(f||mesh);this.upload(q,0,false);g.uniform1f(q.Fog,fog);g.uniform1f(q.Tint,tint*1.12);if(f){packMatrix(this.bones,0,model);g.uniform4fv(q.Bones,this.bones.subarray(0,12));g.uniform1f(q.Rot,0);g.uniform4f(q.Mend,0,0,0,0)}else g.uniformMatrix4fv(q.Model,false,model.elements);g.drawElements(g.TRIANGLES,(f||mesh).i.length,type,0);this.calls++}
  l.length=0
 }
 // How long the graphics chip works on a picture, where the browser tells.
 timed(){
  const g=this.gl,c=this.clock??={e:g.createQuery&&g.getExtension('EXT_disjoint_timer_query_webgl2')||null,q:null,busy:false};if(!c.e)return false
  if(c.busy){if(!g.getQueryParameter(c.q,g.QUERY_RESULT_AVAILABLE))return false;if(!g.getParameter(c.e.GPU_DISJOINT_EXT)){const ms=g.getQueryParameter(c.q,g.QUERY_RESULT)/1e6;if(ms>0&&ms<1000)this.chip=this.chip==null?ms:this.chip+(ms-this.chip)*.25}g.deleteQuery(c.q);c.busy=false}
  if(this.frame%8)return false;c.q=g.createQuery();g.beginQuery(c.e.TIME_ELAPSED_EXT,c.q);c.busy=true;return true
 }
 end(){
  if(this.lost)return
  let g=this.gl
  const timing=this.watched&&this.timed()
  const foggy=this.zone===0&&!this.enclosed&&!!this.post?.deep&&!!this.mistMarch&&!this.skyless;this.clearAir=foggy?1:0
  g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.disable(g.BLEND);g.disable(g.CULL_FACE)
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,null)
  for(let j=0;j<4;j++)g.enableVertexAttribArray(j)
  if(this.casting){
   this.shadowReady=true
   g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.viewport(0,0,this.map,this.map)
   g.clearColor(1,1,1,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
   this.renderSet(1,false);this.renderSet(1,true)
   g.bindFramebuffer(g.FRAMEBUFFER,null)
  }
  if(this.sweep){
   // No map may hang on a texture unit while it is drawn.
   const to=this.farNext;g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,null);g.activeTexture(g.TEXTURE0)
   g.bindFramebuffer(g.FRAMEBUFFER,to.fb);g.viewport(0,0,to.size,to.size)
   g.clearColor(1,1,1,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
   this.renderSet(2,false)
   g.bindFramebuffer(g.FRAMEBUFFER,null);this.fresh=true
   // After a jump there is no older map that would do.
   if(this.atOnce){this.farNext=this.farMap;this.farMap=to;this.farVP.copy(this.nextVP);this.fresh=false}
  }
  g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,this.farMap.color)
  g.bindFramebuffer(g.FRAMEBUFFER,this.post?.fb??null)
  g.viewport(0,0,this.post?.width??this.canvas.width,this.post?.height??this.canvas.height);g.clearColor(...this.mist,this.skyless?0:1)
  g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
  // The ripple field travels to the card as a small picture.
  const waves=this.waves;this.pool2At=null
  if(waves&&waves.data){
   g.activeTexture(g.TEXTURE6)
   if(!this.pool2){this.pool2=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.pool2);for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR);this.poolRev=-1}
   else g.bindTexture(g.TEXTURE_2D,this.pool2)
   if(this.poolRev!==waves.rev){this.poolRev=waves.rev;g.texImage2D(g.TEXTURE_2D,0,g.RGBA,64,64,0,g.RGBA,g.UNSIGNED_BYTE,waves.pixels())}
   if(waves.live>0)this.pool2At=[waves.x*.26,waves.z*.26,waves.size]
  }
  if(this.layers)this.layers.forEach((t,i)=>{g.activeTexture(g.TEXTURE8+i);g.bindTexture(g.TEXTURE_2D_ARRAY,t)})
  g.activeTexture(g.TEXTURE10);g.bindTexture(g.TEXTURE_2D,this.wearMap)
  g.activeTexture(g.TEXTURE5);g.bindTexture(g.TEXTURE_2D,this.peopleMap)
  g.activeTexture(g.TEXTURE13);g.bindTexture(g.TEXTURE_2D,this.greens)
  g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,this.needles)
  g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,this.brush)
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.grain)
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.lightMap)
  // Other leaves: the portraits of the far trees are taken anew.
  if(this.album&&this.albumOf!==green.leaves){g.deleteTexture(this.album);this.album=null}this.albumOf=green.leaves
  if(this.stands.length&&!this.album&&this.sitters)this.photograph()
  this.renderSet(0,true);this.renderSet(0,false);this.renderSteel(false);this.renderTrees()
  this.renderHulls()
  for(let j=1;j<4;j++)g.disableVertexAttribArray(j)
  let q=this.sky,c=this.cam,e=c.matrixWorld.elements
  g.useProgram(q.program)
  g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,this.skyMaps[2]);g.activeTexture(g.TEXTURE6);g.bindTexture(g.TEXTURE_2D,this.skyMaps[1]);g.uniform1i(q.Gloom,6);g.uniform1i(q.Range,7);g.uniform1f(q.Loft,this.loft||0)
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.skyMaps[0])
  g.bindBuffer(g.ARRAY_BUFFER,this.skyBuffer);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0)
  g.uniformMatrix3fv(q.Frame,false,[e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10]])
  let field=Math.tan(c.fov*PI/360)
  g.uniform2f(q.Field,field*c.aspect,field);g.uniform1i(q.Sky,0)
  g.uniform3fv(q.Mist,this.mist);g.uniform3f(q.Sun,this.sun.x,this.sun.y,this.sun.z)
  g.uniform1i(q.Grain,1);g.uniform1f(q.Alpine,this.alpine);g.uniform1f(q.Time,this.time)
  g.uniform1f(q.Grove,this.grove)
  g.uniform3f(q.Eye,c.position.x,c.position.y,c.position.z);g.uniform1f(q.Haven,this.zone===2?1:0);
  g.uniform4f(q.Air,this.air.storm,this.air.wet,this.air.flash,this.air.fog-.1*this.shoreline*(1-this.air.fog))
  g.uniform1f(q.Night,this.night);g.uniform1f(q.Cave,this.zone==1?1:0)
  if(!this.skyless)g.drawArrays(g.TRIANGLES,0,3)
  if(foggy&&!(this.deep?.()?.deep?.[2]>.5))(this.mists??=new Mist(g)).draw(this)
  g.bindTexture(g.TEXTURE_2D,this.lightMap);if(this.pool2){g.activeTexture(g.TEXTURE6);g.bindTexture(g.TEXTURE_2D,this.pool2);g.activeTexture(g.TEXTURE0)}
  for(let j=1;j<4;j++)g.enableVertexAttribArray(j)
  this.paintWaters();this.thin(this.vapors,false);this.renderDrops();this.renderPuffs();this.renderBands();if(this.swarms.length)(this.flakes??=new Flakes(this.gl)).draw(this,this.swarms);this.renderFalls()
  g.clear(g.DEPTH_BUFFER_BIT)
  this.renderSet(0,false,true);this.renderSet(0,true,true);this.renderSteel(true)
  this.thin(this.inHand,true)
  if(this.post)this.compose()
  if(timing)g.endQuery(this.clock.e.TIME_ELAPSED_EXT)
  if(this.frame%90===46)this.arena?.sweep(this.frame,this.hoard?2400:180)
  if(this.frame%90==1)for(let [mesh,info] of this.cache)if(this.frame-info.used>(this.hoard?2400:180))this.discard(mesh,true)
 }
}
