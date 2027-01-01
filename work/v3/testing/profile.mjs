// Where a frame goes: simulation, scene building, then GPU passes one at a time.
import {launch,pageFor} from './look.mjs'
const b=await launch()
try{
 const p=await pageFor(b,{width:1280,height:720})
 await p.waitForFunction(()=>window.inspectFrame||window.errorMessage)
 const places={pass:[0,91,true],village:[.7,11.8,false],wood:[-74,4,false]}
 for(const style of (process.argv[2]||'painted,light,pixel').split(','))for(const [name,[x,z,mount]] of Object.entries(places))console.log(style,name,await p.evaluate(([style,x,z,mount])=>{
  game.testFreeze=true;game.option('audio',false);game.option('quality',style==='light'?'light':'balanced');game.option('style',style==='pixel'?'pixel':'painted')
  if(game.mode!=='play')game.play()
  game.panel=null
  const w=game.w,r=game.r,g=r.gl,px=new Uint8Array(4),flush=()=>g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)
  r.lazy=false;w.p.mount=mount;w.s.safe=true;w.warp(x,z,x<-20?Math.PI/2:Math.PI,.03)
  const med=a=>a.sort((x,y)=>x-y)[a.length>>2].toFixed(1)
  const sim=[],cpu=[],gpu=[],noShadow=[],noPost=[]
  const end=Object.getPrototypeOf(r).end
  let build=0,t0=0
  r.end=function(){build=performance.now()-t0;end.call(this)}
  const frame=()=>{t0=performance.now();game.render();const c=performance.now()-t0;flush();return [c,performance.now()-t0]}
  for(let i=0;i<14;i++){
   let a=performance.now();game.advance({z:1});sim.push(performance.now()-a)
   const [c,all]=frame();if(i>3){cpu.push(c);gpu.push(all)}
  }
  const builds=[];for(let i=0;i<6;i++){frame();builds.push(build)}
  const map=r.map;r.map=0;for(let i=0;i<6;i++)noShadow.push(frame()[1]);r.map=map
  const post=r.post;r.post=null;for(let i=0;i<6;i++)noPost.push(frame()[1]);r.post=post
  delete r.end
  return 'sim '+med(sim)+' | build '+med(builds)+' cpu '+med(cpu)+' whole '+med(gpu)+' | no shadow '+med(noShadow)+' no post '+med(noPost)+' | tris '+Math.round(r.tris/1000)+'k calls '+r.calls+' '+r.canvas.width+'x'+r.canvas.height
 },[style,x,z,mount]))
}finally{await b.close()}
