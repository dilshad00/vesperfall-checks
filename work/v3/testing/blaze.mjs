// Frame cost while a grass fire, a room full of flying furniture and a quiet street are on screen.
import {launch,pageFor} from './look.mjs'
const b=await launch()
try{
 const p=await pageFor(b,{width:1280,height:720});await p.waitForFunction(()=>window.inspectFrame)
 for(const scene of process.argv[2]?process.argv.slice(2):['lane','act_burn_4','act_force_0.4'])console.log(scene,await p.evaluate(s=>{
  const g=document.querySelector('canvas').getContext('webgl2')||document.querySelector('canvas').getContext('webgl'),px=new Uint8Array(4);inspectFrame(s)
  const t=[],sim=[];for(let i=0;i<16;i++){const a=performance.now();lab.w.step(1/60);const m=performance.now();lab.draw();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);t.push(performance.now()-m);sim.push(m-a)}
  t.splice(0,4);t.sort((a,b)=>a-b);sim.sort((a,b)=>a-b);return 'draw median '+t[6].toFixed(0)+' ms, step median '+sim[8].toFixed(1)+' ms, worst step '+sim.at(-1).toFixed(1)+' ms, '+lab.r.tris+' triangles'
 },scene))
}finally{await b.close()}
