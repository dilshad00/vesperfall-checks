// Real frame cost in the same view, painted against pixel art. GPU work is
// flushed with readPixels, so this includes drawing and not just submission.
import {launch,pageFor} from './look.mjs'
const b=await launch()
try{
 const p=await pageFor(b,{width:1280,height:720,file:process.env.FILE||'dist/test.html'})
 await p.waitForFunction(()=>window.inspectFrame||window.errorMessage)
 for(const style of (process.env.STYLES||'painted,pixel,retro').split(','))console.log(style,await p.evaluate(style=>{
  game.testFreeze=true;game.option('audio',false);game.option('quality','balanced');game.option('style',style)
  if(game.mode!=='play')game.play()
  const g=game.r.gl,px=new Uint8Array(4),times=[]
  for(let i=0;i<26;i++){const a=performance.now();game.panel=null;tick(1/60,{z:1});g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);times.push(performance.now()-a)}
  times.splice(0,6);times.sort((a,b)=>a-b)
  return game.r.canvas.width+'x'+game.r.canvas.height+' median '+times[10].toFixed(1)+' ms, slowest '+times.at(-1).toFixed(1)+' ms'
 },style))
}finally{await b.close()}
