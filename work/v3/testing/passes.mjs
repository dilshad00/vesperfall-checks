// What a frame is made of: alternate the normal frame with one lacking a pass,
// and keep the best of each, so other programs do not decide the result.
import {launch,pageFor} from './look.mjs'
const b=await launch()
try{
 const p=await pageFor(b,{width:1280,height:720});await p.waitForFunction(()=>window.inspectFrame||window.errorMessage)
 for(const [name,x,z] of [['pass',0,91],['village',.7,11.8],['frosthold',-60,-96]])console.log(name,await p.evaluate(([x,z])=>{
  game.testFreeze=true;game.option('audio',false);game.option('quality','balanced');game.option('style','painted');if(game.mode!=='play')game.play();game.panel=null
  const w=game.w,r=game.r,g=r.gl,px=new Uint8Array(4);r.lazy=false;w.p.mount=false;w.s.safe=true;w.warp(x,z,Math.PI,.03);for(let i=0;i<8;i++)game.advance({z:1})
  const once=()=>{const a=performance.now();game.render();const m=performance.now();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return [performance.now()-a,m-a]},best=a=>Math.min(...a)
  for(let i=0;i<5;i++)once();const draw=r.draw,s0=r.scale,out=[]
  const tests={'no shadows':[()=>{const m=r.map;r.map=0;return ()=>r.map=m}],'no post':[()=>{const m=r.post;r.post=null;return ()=>r.post=m}],'nothing drawn':[()=>{r.draw=()=>{};return ()=>delete r.draw}]}
  const A=[],script=[]
  for(const [k,[f]] of Object.entries(tests)){const a=[],q=[];for(let i=0;i<7;i++){const t=once();a.push(t[0]);A.push(t[0]);script.push(t[1]);const undo=f();q.push(once()[0]);undo()}out.push(k+' '+best(q).toFixed(0))}
  return 'all '+best(A).toFixed(0)+' (script '+best(script).toFixed(0)+') · '+out.join(' · ')+' · '+r.calls+' draws '+(r.tris/1000|0)+'k'
 },[x,z]))
}finally{await b.close()}
