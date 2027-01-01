// The owner's flight of 2026-12-29 in the real picture loop: node testing/lagprobe.mjs <dry|wet> <test page>
import {launch,pageFor} from './look.mjs'
const [mode='dry',file='dist/test.html']=process.argv.slice(2),b=await launch()
try{
 const p=await pageFor(b,{width:480,height:216,file}),hello=p.workers().length?0:p.waitForEvent('worker',{timeout:40000}).catch(()=>0);await p.waitForFunction(()=>window.inspectFrame||window.errorMessage);await hello;await new Promise(f=>setTimeout(f,11000))
 const out=await p.evaluate(async mode=>{
  game.option('audio',false);game.option('quality','low');if(game.mode!=='play')game.play();game.panel=null;const w=game.w;w.s.safe=true;w.p.mount=false;w.warp(0,88,Math.PI,.02);w.p.view=1;w.broom();w.s.weather={kind:'clear',until:1e9,count:0}
  if(mode==='wet'){w.step(1/60);const F=w.flood;F.soak=1;F.rise=1.2;F.far.film=.03;F.far.step(.01,0,0);F.ox=F.oz=1e9}
  const way=[[0,40],[2,8],[25,-10],[0,-24],[0,-50],[-25,-85],[0,-60],[2,-20],[0,8],[40,20],[2,8]];let leg=0
  game.input.state=()=>{const p=w.p,[x,z]=way[leg%way.length],d=Math.hypot(x-p.x,z-p.z);if(d<9)leg++;let t=Math.atan2(x-p.x,z-p.z)-p.yaw;t=Math.atan2(Math.sin(t),Math.cos(t));p.yaw+=Math.max(-.04,Math.min(.04,t));const h=p.y-w.land.floor(p.x,p.z);p.pitch=h<20?.4:h>32?-.2:0;return {z:1,run:true}}
  document.hasFocus=()=>true;const rows=[],f=game.render;let steps=0,sm=0;const a=game.advance;game.advance=function(i){const t=performance.now();a.call(this,i);sm+=performance.now()-t;steps++};game.render=function(){const t=performance.now();f.call(this);rows.push([sm,performance.now()-t,steps]);sm=0;steps=0}
  await new Promise(f=>setTimeout(f,20000));const q=(l,k)=>{l=l.slice().sort((x,y)=>x-y);return l[Math.min(l.length-1,l.length*k|0)].toFixed(0)},l=rows.slice(12),S=l.map(r=>r[0]/Math.max(1,r[2])),D=l.map(r=>r[1]),A=l.map(r=>r[0]+r[1])
  return l.length+' pictures in 20 s | one step '+q(S,.5)+' ms, 95% '+q(S,.95)+' | drawing '+q(D,.5)+', 95% '+q(D,.95)+', worst '+q(D,1)+' | whole '+q(A,.5)+', 95% '+q(A,.95)+', worst '+q(A,1)+' | over 100 ms: '+A.filter(x=>x>100).length+' | legs '+leg+' at '+w.p.x.toFixed(0)+','+w.p.z.toFixed(0)
 },mode);console.log(mode,file,out)
}finally{await b.close()}
