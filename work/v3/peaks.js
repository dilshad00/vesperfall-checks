import {v,noise,sin,cos,abs,smooth,max,min,hypot,TAU,PI,lerp,blend,tint,hash,clamp} from './core'
import {Mesh,MAT as M} from './mesh'
import {baseH} from './terrain'
import {shore,SEA} from './layout'
// The mountains stand round the country, outside everything that can be reached.
// They grow out of its last fields as one solid range, open to the sea in the
// east, and are always drawn: nothing here depends on where the eye is.
const ridge=(x,z)=>{let s=0,a=1,f=.0125,w=1;for(let i=0;i<6;i++){const n=1-abs(2*noise(x*f+31.7*i,z*f-17.3*i)-1);s+=a*n*n*w;w=clamp(n*1.4);a*=.52;f*=2.07}return s/1.6}
const RINGS=[176,185,194,203,212,221,230,239,248,257,267,277,288,300,314,330,350]
export const rangeAt=(a,r)=>{
 const x=sin(a)*r,z=cos(a)*r,inland=smooth(26,-34,x-shore(z)),rise=smooth(178,262,r),north=smooth(60,-150,z)
 const top=lerp(30,56,north)*(.32+.95*ridge(x,z)),y=baseH(clamp(x,-200,200),clamp(z,-200,200),0)
 return lerp(SEA-.4,lerp(max(-2,y)-.8,top,rise*(1-.45*smooth(300,350,r))),inland)
}
let range
function make(){
 const m=new Mesh(),N=288,rows=[]
 for(const [k,r0] of RINGS.entries()){
  const row=[]
  for(let i=0;i<=N;i++){
   const w=i%N,a=w/N*TAU+(k%2?.5/N*TAU:0),r=r0+(k&&k<RINGS.length-1?6*(hash(w,k)-.5):0),h=rangeAt(a,r),e=1.5
   const hx=(rangeAt(a+e/r,r)-rangeAt(a-e/r,r))/(2*e),hr=(rangeAt(a,r+e)-rangeAt(a,r-e))/(2*e),n=v(-hx*cos(a)-hr*sin(a),1,hx*sin(a)-hr*cos(a)).normalize()
   const steep=1-n.y,g=noise(w*.31,k*.9),wood=blend(0x2c4a3c,0x54693a,g),rock=tint(blend(0x4b5066,0x857f88,g*.6+.4*hash(w,k+9)),.82+.3*noise(h*.34+3*g,w*.07)),snow=smooth(44,66,h+16*(g-.5))*smooth(.58,.34,steep)
   let c=blend(wood,rock,clamp(smooth(20,40,h+14*(g-.5))+smooth(.3,.55,steep)));c=blend(c,0xe9edf4,snow);const open=smooth(20,-24,sin(a)*r-shore(cos(a)*r));c=blend(0x5b8794,c,open)
   row.push(m.vertex(v(sin(a)*r,h,cos(a)*r),n,tint(c,.84+.3*hash(w+3,k)),M.ground,1))
   if(k&&i){const p=rows[k-1];m.i.push(p[i-1],p[i],row[i-1],p[i],row[i],row[i-1])}
  }
  rows.push(row)
 }
 return m.pack()
}
export function drawPeaks(r){r.draw(range??=make(),undefined,null,400,.17,false)}
