// What a full explosion costs at its thickest, on two settings.
import {launch,pageFor} from './look.mjs'
const b=await launch()
try{
 const p=await pageFor(b,{width:960,height:432});await p.waitForFunction(()=>window.inspectFrame||window.errorMessage)
 for(const q of ['light','balanced'])console.log(q,await p.evaluate(q=>{
  game.testFreeze=true;game.option('audio',false);game.option('quality',q);if(game.mode!=='play')game.play();game.panel=null;const w=game.w,g=game.r.gl,px=new Uint8Array(4),once=()=>{const a=performance.now();game.render();const c=performance.now()-a;g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return [performance.now()-a,c]}
  w.s.safe=true;w.s.magic=true;w.p.mount=false;w.p.mana=100;w.warp(33,67.5,Math.PI,-.02);w.equip(9);for(let i=0;i<20;i++)game.advance({});for(let i=0;i<8;i++)once();const med=a=>a.sort((x,y)=>x-y)[a.length>>1]
  const calm=med(Array.from({length:9},()=>once()[0]));w.hit();let n=0;while(!(w.blasts||[]).length&&n++<200){w.halt=0;w.step(1/60)}
  const out=[];for(const t of [.15,.5,1,2]){while(w.s.time-w.blasts[0].born<t){w.halt=0;w.step(1/60)}const a=Array.from({length:5},()=>once());out.push(t+' s: +'+Math.round(med(a.map(x=>x[0]))-calm)+' ms ('+w.clouds.length+' clouds, '+game.r.puffs.length+' drawn, cpu '+med(a.map(x=>x[1])).toFixed(0)+')')}
  w.clouds=[];w.blasts=[];return 'calm '+calm.toFixed(0)+' ms | '+out.join(' | ')},q))
}finally{await b.close()}
