import {min,max,clamp,hypot} from './core'
// A map one can hold close to the eye: two fingers or the wheel to come nearer,
// one finger to move it, a double tap for a jump. Names keep their size (--z in
// style.css). Without anything to move, a stroke of the finger turns the page.
export function lens(frame,sheet,{most=5,swipe,tap,change}={}){
 let z=1,x=0,y=0,moved=0,wide=0,last=0,lastAt=null,glide=null,from=null;const on=new Map(),room=()=>[frame.clientWidth,frame.clientHeight,sheet.offsetWidth,sheet.offsetHeight]
 const set=(X,Y,Z=z)=>{const [w,h,W,H]=room();z=clamp(Z,1,most);x=W*z<=w?(w-W*z)/2:clamp(X,w-W*z,0);y=H*z<=h?(h-H*z)/2:clamp(Y,h-H*z,0);sheet.style.transform=`translate(${x}px,${y}px) scale(${z})`;sheet.style.setProperty('--z',z);frame.classList.toggle('close',z>1.55);frame.classList.toggle('closest',z>3.4);change?.(z)}
 const zoom=(Z,cx,cy)=>{Z=clamp(Z,1,most);const k=Z/z;set(cx-(cx-x)*k,cy-(cy-y)*k,Z)},loose=()=>{const [w,h,W,H]=room();return W*z>w+2||H*z>h+2}
 // Softly to a place on the sheet (0 to 1), into the middle of the frame.
 const go=(u,v,Z=z,quick=false)=>{cancelAnimationFrame(glide);const [w,h,W,H]=room(),X=w/2-u*W*Z,Y=h/2-v*H*Z;if(quick||matchMedia('(prefers-reduced-motion: reduce)').matches)return set(X,Y,Z);const a=[x,y,z],t0=performance.now(),step=now=>{const t=clamp((now-t0)/320),k=t*t*(3-2*t),q=a[2]+(Z-a[2])*k;set(a[0]+(X-a[0])*k,a[1]+(Y-a[1])*k,q);if(t<1&&frame.isConnected)glide=requestAnimationFrame(step)};glide=requestAnimationFrame(step)}
 const spot=e=>{const r=frame.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]},pair=()=>{const [a,b]=[...on.values()];return [(a[0]+b[0])/2,(a[1]+b[1])/2,max(20,hypot(a[0]-b[0],a[1]-b[1]))]}
 frame.addEventListener('pointerdown',e=>{e.stopPropagation();cancelAnimationFrame(glide);on.set(e.pointerId,spot(e));if(on.size===1){moved=0;from=spot(e)}else if(on.size===2){moved=99;wide=pair()}})
 frame.addEventListener('pointermove',e=>{const a=on.get(e.pointerId);if(!a)return;const b=spot(e);on.set(e.pointerId,b)
  if(on.size===2){const q=pair();x+=q[0]-wide[0];y+=q[1]-wide[1];zoom(z*q[2]/wide[2],q[0],q[1]);wide=q;return}
  moved+=hypot(b[0]-a[0],b[1]-a[1]);if(moved>7){frame.setPointerCapture?.(e.pointerId);if(loose())set(x+b[0]-a[0],y+b[1]-a[1])}})
 const up=e=>{const b=on.get(e.pointerId);if(!b)return;on.delete(e.pointerId);if(on.size||e.type==='pointercancel'){if(on.size===1)from=null;return}
  if(moved>7){if(from&&!loose()&&Math.abs(b[0]-from[0])>46)swipe?.(b[0]<from[0]?1:-1);return}
  if(e.target.closest?.('button,.slip'))return
  // Two quick taps come nearer, a single one is a question to the map.
  const now=performance.now();if(now-last<320&&lastAt&&hypot(b[0]-lastAt[0],b[1]-lastAt[1])<30){last=0;clearTimeout(wait);const Z=z>most*.6?1:min(most,z*2.2),[,,W,H]=room();go((b[0]-x)/(W*z)+(frame.clientWidth/2-b[0])/(W*Z),(b[1]-y)/(H*z)+(frame.clientHeight/2-b[1])/(H*Z),Z);return}
  last=now;lastAt=b;const [,,W,H]=room(),u=(b[0]-x)/(W*z),v=(b[1]-y)/(H*z);clearTimeout(wait);wait=setTimeout(()=>{if(frame.isConnected&&u>0&&u<1&&v>0&&v<1)tap?.(u,v)},330)}
 let wait=0;frame.addEventListener('pointerup',up);frame.addEventListener('pointercancel',up)
 // A finger that has moved the map has not pressed a name.
 frame.addEventListener('click',e=>{if(moved>7){e.stopPropagation();e.preventDefault()}},true)
 frame.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();zoom(z*Math.exp(-e.deltaY*.0016),...spot(e))},{passive:false})
 return {set,go,by:k=>{const [,,W,H]=room();go((frame.clientWidth/2-x)/(W*z),(frame.clientHeight/2-y)/(H*z),clamp(z*k,1,most))},get zoom(){return z},get view(){return [x,y,z]},
  // Moves the sheet just so far that something on it is wholly in sight.
  glance(q){const a=q.getBoundingClientRect(),f=frame.getBoundingClientRect(),m=8;let dx=0,dy=0;if(a.left<f.left+m)dx=f.left+m-a.left;else if(a.right>f.right-m)dx=f.right-m-a.right;if(a.top<f.top+m)dy=f.top+m-a.top;else if(a.bottom>f.bottom-m)dy=f.bottom-m-a.bottom;if(dx||dy)set(x+dx,y+dy)}}
}
