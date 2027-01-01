// The picture never changes its quality by itself, animals and pieces come from
// the second thread.
import {strict as assert} from 'node:assert'
import {launch,pageFor} from './look.mjs'
const b=await launch()
try{
 const p=await pageFor(b,{width:640,height:290}),hello=p.waitForEvent('worker',{timeout:40000});await p.waitForFunction(()=>window.inspectFrame||window.errorMessage);await hello;await new Promise(f=>setTimeout(f,9000))
 const out=await p.evaluate(async()=>{
  const wait=ms=>new Promise(f=>setTimeout(f,ms)),r=game.r,g=r.gl,q=()=>[r.quality,r.scale,r.canvas.width,r.canvas.height].join(' ');game.option('audio',false);if(game.mode!=='play')game.play();game.panel=null;const w=game.w;w.s.safe=true;w.p.mount=false;w.warp(4,8,Math.PI,.02);game.option('quality','auto');const a=q()
  // Far too slow for a while: the old game went down step by step here.
  for(let i=0;i<40;i++)game.adaptive(.2);const slow=q();await wait(9000);const later=q();
  game.open('settings');const menu=[...document.querySelectorAll('button')].map(b=>b.textContent).join('|')
  return {a,slow,later,opt:game.opts.quality,webgl2:g.constructor.name,err:g.getError(),steps:game.stepMs,draw:game.drawMs,chipMs:r.chip,faults:JSON.parse(localStorage.getItem('vesperfall-crashes')||'[]').map(e=>e.kind+' '+e.message+' '+(e.stack||'').slice(0,160)),menu:!/\bAuto\b/.test(menu)}
 })
 console.log(JSON.stringify(out));await p.screenshot({path:'shots/settings.jpg',type:'jpeg'})
 assert.equal(out.a,out.slow);assert.equal(out.a,out.later);assert.equal(out.opt,'balanced');assert.deepEqual(out.faults,[]);assert.ok(out.menu);assert.equal(out.err,0);console.log('PASS steady play')
}finally{await b.close()}
