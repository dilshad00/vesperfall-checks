// What each part of the distance costs: the same frame, leaving one thing out.
import {launch,pageFor} from './look.mjs'
const b=await launch()
try{
 const p=await pageFor(b,{width:960,height:540});await p.waitForFunction(()=>window.inspectFrame||window.errorMessage)
 console.log(await p.evaluate(()=>{
  game.testFreeze=true;game.option('audio',false);game.option('quality','light');game.play();game.panel=null;const w=game.w,r=game.r,g=r.gl,px=new Uint8Array(4),draw=r.draw,trees=r.renderTrees;w.s.safe=true;w.p.mount=false;w.warp(0,40,Math.PI,.02);w.p.view=1;w.broom();for(let i=0;i<150;i++)game.advance({z:i>70?1:0,run:true})
  for(let i=0;i<30;i++)game.render();const once=()=>{const t=performance.now();game.render();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return performance.now()-t}
  const cases={all:()=>1,'no cards':m=>!m.cards,'no peaks':(m,p)=>p!==400,'no far land':(m,p)=>p!==38,'no cards, peaks, land':(m,p)=>!m.cards&&p!==400&&p!==38},T={}
  for(let k=0;k<7;k++)for(const [n,keep] of Object.entries(cases)){r.draw=function(m,a,b,rad,...z){if(m&&keep(m,rad))draw.call(this,m,a,b,rad,...z)};(T[n]??=[]).push(once())}
  r.draw=draw;return Object.entries(T).map(([n,a])=>n+': '+a.sort((x,y)=>x-y)[3].toFixed(0)+' ms').join('\n')}))
}finally{await b.close()}
