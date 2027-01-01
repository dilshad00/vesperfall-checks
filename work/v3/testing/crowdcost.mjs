// What a street full of people costs to draw: node testing/crowdcost.mjs <page>... (compares releases)
import {launch,pageFor} from './look.mjs'
const b=await launch(),files=process.argv.slice(2)
try{for(const file of files){
 const p=await pageFor(b,{width:900,height:420,file});await p.waitForFunction(()=>window.game||window.errorMessage,null,{timeout:60000});await new Promise(f=>setTimeout(f,2500))
 console.log(file.split('/').pop(),await p.evaluate(async empty=>{globalThis.NOBODY=empty;
  game.option('audio',false);game.option('quality','low');if(game.mode!=='play')game.play();game.panel=null;const w=game.w,r=game.r||game.renderer,g=r.gl;w.s.safe=true;w.p.mount=false;w.warp(0,20,Math.PI,.02);w.s.clock=11;document.hasFocus=()=>true
  const px=new Uint8Array(4),T=[],C=[],f=game.render;game.advance=function(){(globalThis.NOBODY?w.folk=[]:w.folk).slice(0,12).forEach((a,i)=>{a.x=(i%4-1.5)*1.3;a.z=16-Math.floor(i/4)*2;a.y=w.land.floor(a.x,a.z);a.hp=100});w.s.time+=1/60}
  game.render=function(...q){const t=performance.now();f.apply(this,q);C.push(performance.now()-t);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);T.push(performance.now()-t)}
  await new Promise(f=>setTimeout(f,13000));const l=T.slice(-60).sort((a,b)=>a-b);const c=C.slice(-60).sort((a,b)=>a-b);return 'processor '+c[c.length>>1].toFixed(1)+' ms | '+l.length+' pictures, middle '+l[l.length>>1]?.toFixed(1)+' ms, 90% '+l[l.length*.9|0]?.toFixed(1)+' ms, '+r.calls+' draws, '+(r.tris|0)+' triangles'
 },!!process.env.EMPTY));await p.close()
}}finally{await b.close()}
