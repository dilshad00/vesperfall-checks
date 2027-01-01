// Which layer costs what: draw the same view with one kind of thing left out.
import {launch,pageFor} from './look.mjs'
const b=await launch()
try{
 const p=await pageFor(b,{width:1280,height:720});await p.waitForFunction(()=>window.inspectFrame)
 for(const scene of (process.argv[2]||'lane,spot_farm_10').split(','))console.log(scene,await p.evaluate(s=>{
  const c=document.querySelector('canvas'),g=c.getContext('webgl2')||c.getContext('webgl'),px=new Uint8Array(4);inspectFrame(s);const {r,w}=lab,q0=lab.view
  const once=()=>{const a=performance.now();lab.draw();const m=performance.now();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return [performance.now()-a,m-a]},draw=r.draw
  for(let i=0;i<6;i++)once()
  const kinds={rigs:o=>Array.isArray(o.model),trees:o=>o.fog===1.17,far:o=>o.fog===1.18||o.fog===.96||o.fog===1.01,houses:o=>o.fog===.73,things:o=>o.fog===.9||o.fog===.44,ground:o=>o.fog===.95,plants:o=>o.fog===1&&!Array.isArray(o.model),shadows:null},out=[]
  // Alternate with and without, and keep the best of each, so that other
  // programs on the computer do not decide the result.
  for(const [k,f] of Object.entries(kinds)){const A=[],B=[];for(let i=0;i<7;i++){r.draw=draw;A.push(once()[0]);r.draw=function(mesh,model,p2,rr,fog=1,shadow=true,...x){if(k==='shadows')return draw.call(this,mesh,model,p2,rr,fog,false,...x);if(f({fog,model}))return;return draw.call(this,mesh,model,p2,rr,fog,shadow,...x)};B.push(once()[0])}const m=q=>Math.min(...q);if(!out.length)out.push('all '+m(A).toFixed(0)+' ms, '+r.calls+' draws, '+(r.tris/1000|0)+'k');out.push(k+' '+(m(A)-m(B)).toFixed(0))}
  r.draw=draw;return out.join(' · ')
 },scene))
}finally{await b.close()}
