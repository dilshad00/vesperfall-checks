// Ride at full speed and look for stutter as new blocks of land are built.
import {launch,pageFor} from './look.mjs'
const b=await launch()
try{
 const p=await pageFor(b,{width:960,height:540})
 await p.waitForFunction(()=>window.inspectFrame||window.errorMessage)
 for(const [style,q] of [['painted','balanced'],['painted','light'],['pixel','balanced']])console.log(style,q,await p.evaluate(([style,q])=>{
  game.testFreeze=true;game.option('audio',false);game.option('quality',q);game.option('style',style);if(game.mode!=='play')game.play();game.panel=null;game.r.lazy=false
  const w=game.w,g=game.r.gl,px=new Uint8Array(4),cpu=[],all=[];w.s.safe=true;w.p.mount=true;w.warp(0,88,Math.PI,.02)
  for(let i=0;i<190;i++){for(let k=0;k<4;k++)game.advance({z:1,run:true});const t=performance.now();game.render();const c=performance.now()-t;if(i>4)cpu.push(c);if(i%6===0&&i>4){g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);all.push(performance.now()-t)}}
  const s=a=>a.slice().sort((x,y)=>x-y),C=s(cpu),A=s(all)
  return 'cpu median '+C[C.length>>1].toFixed(1)+' ms, 98% '+C[C.length*.98|0].toFixed(1)+', worst '+C.at(-1).toFixed(1)+' | frame median '+A[A.length>>1].toFixed(0)+' ms | '+game.r.calls+' draws '+Math.round(game.r.tris/1000)+'k tris, z '+w.p.z.toFixed(0)
 },[style,q]))
}finally{await b.close()}
