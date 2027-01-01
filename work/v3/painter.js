import {sin,cos,abs,min,max,floor,round,hypot,atan2,PI,TAU,hash,clamp,rng} from './core'
// A painter. Takes a picture of the world and paints it: first a pencil drawing,
// then broad strokes, then finer and finer ones that follow the forms, and at
// last a little ink. step() is called again and again while one watches.
export const SIZE=[720,450]
export function painter(source,seed=1){
 const [W,H]=SIZE,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d'),r=rng(seed*7919+13)
 const small=k=>{const a=document.createElement('canvas');a.width=max(2,round(W/k));a.height=max(2,round(H/k));const q=a.getContext('2d',{willReadFrequently:true});q.imageSmoothingQuality='high';q.drawImage(source,0,0,a.width,a.height);return {d:q.getImageData(0,0,a.width,a.height).data,w:a.width,h:a.height,k}}
 const layers=[14,7,4,2].map(small),fine=layers[3],lum=(L,x,y)=>{const i=(clamp(y|0,0,L.h-1)*L.w+clamp(x|0,0,L.w-1))*4;return L.d[i]*.3+L.d[i+1]*.59+L.d[i+2]*.11},grad=(L,x,y)=>[lum(L,x+1,y)-lum(L,x-1,y),lum(L,x,y+1)-lum(L,x,y-1)]
 c.fillStyle='#f1e4c6';c.fillRect(0,0,W,H);for(let i=0;i<900;i++){c.fillStyle=`rgba(120,90,50,${.03+.05*r()})`;c.fillRect(r()*W,r()*H,1+2*r(),1+r())}
 // The lines, found where light turns to dark.
 const ink=document.createElement('canvas');ink.width=fine.w;ink.height=fine.h;{const q=ink.getContext('2d'),o=q.createImageData(fine.w,fine.h);for(let y=0;y<fine.h;y++)for(let x=0;x<fine.w;x++){const [a,b]=grad(fine,x,y),e=clamp((hypot(a,b)-20)/80),i=(y*fine.w+x)*4;o.data[i]=58;o.data[i+1]=40;o.data[i+2]=28;o.data[i+3]=255*e*(.7+.3*hash(x,y))}q.putImageData(o,0,0)}
 const jobs=[];for(let i=0;i<260;i++){const u=i/260;jobs.push(['line',(u*1.15-.08+.12*(r()-.5))*W,r()*H,26+34*r()])}
 const brush=(L,width,gap,need)=>{const l=[];for(let y=0;y<H;y+=gap)for(let x=0;x<W;x+=gap){const X=x+(r()-.5)*gap*1.4,Y=y+(r()-.5)*gap*1.4;if(need){const [a,b]=grad(layers[2],X/4,Y/4);if(hypot(a,b)<need*(.6+.8*r()))continue}l.push(['stroke',X,Y,width*(.75+.5*r()),L])}for(let i=l.length-1;i>0;i--){const j=floor(r()*(i+1));[l[i],l[j]]=[l[j],l[i]]}jobs.push(...l)}
 brush(layers[0],25,17,0);brush(layers[1],14,11,0);brush(layers[2],7.5,7,9);brush(layers[3],3.8,4.6,26)
 const total=jobs.length;let at=0;c.lineCap=c.lineJoin='round'
 const stroke=([,x,y,w,L])=>{
  const k=L.k,i=(clamp(y/k|0,0,L.h-1)*L.w+clamp(x/k|0,0,L.w-1))*4,j=(r()-.5)*20,g=(L.d[i]+L.d[i+1]+L.d[i+2])/3,col=o=>round(clamp(g+(L.d[i+o]-g)*1.16+j+[5,1,-5][o],0,255));let a=null
  c.strokeStyle=`rgba(${col(0)},${col(1)},${col(2)},${w>12?.86:.92})`;c.lineWidth=w;c.beginPath();c.moveTo(x,y);const n=w>12?4:3,s=w*.85;for(let q=0;q<n;q++){const [gx,gy]=grad(L,x/k,y/k),m=hypot(gx,gy);let b=m>5?atan2(gx,-gy):(a??.35+sin(x*.01+seed)*.5);if(a!=null&&cos(b-a)<0)b+=PI;a=a==null?b:a+.6*atan2(sin(b-a),cos(b-a));x+=cos(a)*s;y+=sin(a)*s;c.lineTo(x,y)}c.stroke()
  // The bristles leave a lighter edge.
  if(w>6){c.strokeStyle=`rgba(255,246,220,.07)`;c.lineWidth=w*.25;c.stroke()}
 }
 function finish(){
  c.globalCompositeOperation='multiply';c.globalAlpha=.42;c.drawImage(ink,0,0,W,H);c.globalAlpha=1
  // Loose edges, where the brush ran out.
  c.globalCompositeOperation='destination-out';for(let i=0;i<420;i++){const s=i%4,u=r(),d=(r()**2)*15,x=s<2?u*W:s===2?d*.7:W-d*.7,y=s<2?(s?H-d*.7:d*.7):u*H,R=3+9*r()*(1-d/18);c.beginPath();c.ellipse(x,y,s<2?R*2.4:R*.7,s<2?R*.7:R*2.4,0,0,TAU);c.fill()}
  c.globalCompositeOperation='source-over'
 }
 return {canvas,get part(){return at/total},get stage(){return at<260?'pencil':'brush'},done:false,step(count=60){if(this.done)return true;for(let i=0;i<count&&at<total;i++){const j=jobs[at++];if(j[0]==='line'){c.save();c.beginPath();c.ellipse(j[1],j[2],j[3],j[3]*.6,.5,0,TAU);c.clip();c.globalAlpha=.7;c.drawImage(ink,0,0,W,H);c.restore()}else stroke(j)}if(at>=total){finish();this.done=true}return this.done}}
}
// The same show with the finished sheets of brushwork.js: pencil first, a loose wash,
// then strokes that carry the finished colours. view = {picture, far} from the renderer.
export const FINE=[1440,900]
export async function studio(view,seed=1){
 const source=view.picture||view
 const {brushwork}=await import('./brushwork'),S=await brushwork(source,...FINE,view.far).catch(()=>null);if(!S)return painter(source,seed)
 const [W,H]=FINE,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d'),r=rng(seed*7919+13),jobs=[],P={};for(const k in S)P[k]=c.createPattern(S[k],'no-repeat')
 c.fillStyle='#f3e8cd';c.fillRect(0,0,W,H);for(let i=0;i<1300;i++){c.fillStyle=`rgba(120,90,50,${.02+.04*r()})`;c.fillRect(r()*W,r()*H,1+2*r(),1+r())}
 const pass=(kind,width,gap,len,alpha,sweep)=>{const l=[];for(let y=-gap/2;y<H+gap;y+=gap)for(let x=-gap/2;x<W+gap;x+=gap)l.push([kind,x+(r()-.5)*gap,y+(r()-.5)*gap,width*(.7+.6*r()),len*(.7+.6*r()),alpha]);l.sort((a,b)=>(a[1]*.8+a[2]*.5)*sweep-(b[1]*.8+b[2]*.5)*sweep);for(let i=0;i<l.length;i++){const j=min(l.length-1,i+floor(r()*l.length*.22));[l[i],l[j]]=[l[j],l[i]]}jobs.push(...l)}
 pass('draw',26,49,140,.6,1);pass('wash',140,95,220,.9,1);pass('paint',82,51,140,.85,1);pass('paint',48,39,76,1,1)
 const pencils=jobs.findIndex(j=>j[0]==='wash'),total=jobs.length;let at=0;c.lineCap=c.lineJoin='round'
 const finish=()=>{
  c.globalAlpha=1;c.drawImage(S.paint,0,0)
  c.globalCompositeOperation='destination-out';for(let i=0;i<620;i++){const e=i%4,u=r(),d=(r()**2)*20,x=e<2?u*W:e===2?d*.7:W-d*.7,y=e<2?(e?H-d*.7:d*.7):u*H,R=4+12*r()*(1-d/24);c.beginPath();c.ellipse(x,y,e<2?R*2.4:R*.7,e<2?R*.7:R*2.4,0,0,TAU);c.fill()}c.globalCompositeOperation='source-over'
 }
 return {canvas,get part(){return at/total},get stage(){return at<pencils?'pencil':'brush'},done:false,step(n=60){if(this.done)return true;for(let i=0;i<n&&at<total;i++){const [k,x,y,w,l,a]=jobs[at++],t=(k==='draw'?-.72:.35+1.1*sin(x*.006+y*.009+seed))+.5*(r()-.5),b=(r()-.5)*.7;c.globalAlpha=a;c.strokeStyle=P[k];c.lineWidth=w;c.beginPath();c.moveTo(x-cos(t)*l/2,y-sin(t)*l/2);c.quadraticCurveTo(x-sin(t)*l*b*.4,y+cos(t)*l*b*.4,x+cos(t+b)*l/2,y+sin(t+b)*l/2);c.stroke()}if(at>=total){finish();this.done=true}return this.done}}
}
// ---- where the paintings are kept: a small store of their own beside the saved journey
const KEY='vesperfall:paintings';let db=null
const open=()=>db??=new Promise(ok=>{try{const q=indexedDB.open('vesperfall-book',1);q.onupgradeneeded=()=>q.result.createObjectStore('paintings',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null);setTimeout(()=>ok(null),2500)}catch{ok(null)}})
const store=async(mode,f)=>{const d=await open();if(!d)return null;return new Promise(ok=>{try{const t=d.transaction('paintings',mode),q=f(t.objectStore('paintings'));t.oncomplete=()=>ok(q?.result??true);t.onerror=t.onabort=()=>ok(null);setTimeout(()=>ok(null),5000)}catch{ok(null)}})}
const local=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return []}}
export async function allPaintings(){const l=await store('readonly',s=>s.getAll());return [...(Array.isArray(l)?l:[]),...local()].sort((a,b)=>a.at-b.at)}
export async function keepPainting(p){if(await store('readwrite',s=>s.put(p)))return true;try{const l=local();l.push(p);while(l.length>6)l.shift();localStorage.setItem(KEY,JSON.stringify(l));return true}catch{return false}}
export async function dropPainting(id){await store('readwrite',s=>s.delete(id));try{localStorage.setItem(KEY,JSON.stringify(local().filter(p=>p.id!==id)))}catch{}}
