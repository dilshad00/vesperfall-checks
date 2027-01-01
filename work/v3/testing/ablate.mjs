// Cost of each category: draw the same frame without it and compare medians.
import {launch,pageFor} from './look.mjs'
const b=await launch()
try{
 const p=await pageFor(b,{width:1280,height:720})
 await p.waitForFunction(()=>window.inspectFrame||window.errorMessage)
 for(const [name,x,z,mount,yaw] of [['pass',0,91,true,Math.PI],['village',.7,11.8,false,Math.PI],['wood',-74,4,false,Math.PI/2]])console.log(name,await p.evaluate(([x,z,mount,yaw])=>{
  game.testFreeze=true;game.option('audio',false);game.option('quality','balanced');game.option('style','painted')
  if(game.mode!=='play')game.play()
  game.panel=null
  const w=game.w,r=game.r,g=r.gl,px=new Uint8Array(4);r.lazy=false
  w.p.mount=mount;w.s.safe=true;w.warp(x,z,yaw,.03);game.advance({})
  let skip=null
  const draw=Object.getPrototypeOf(r).draw
  r.draw=function(mesh,model,p,rad,fog,...rest){
   if(skip){const c=rest[2]?'hands':Array.isArray(model)?'actors':fog===1.17?'trees':fog===.73||fog===.44?'houses':fog===.95?'ground':fog===1?'grass':'other'
    if(c===skip)return}
   return draw.call(this,mesh,model,p,rad,fog,...rest)}
  const time=(n=7)=>{const a=[];for(let i=0;i<n+2;i++){const t=performance.now();game.render();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);if(i>1)a.push(performance.now()-t)}return a.sort((a,b)=>a-b)[n>>1]}
  const all=time(9),out=['all '+all.toFixed(0)]
  for(skip of ['trees','grass','houses','ground','actors','hands','other'])out.push(skip+' '+(all-time()).toFixed(1))
  skip=null
  const m=r.map;r.map=0;out.push('shadow '+(all-time()).toFixed(1));r.map=m
  const post=r.post;r.post=null;out.push('post '+(all-time()).toFixed(1));r.post=post
  const [cw,ch]=[r.canvas.width,r.canvas.height]
  r.canvas.width=32;r.canvas.height=18;r.setPost();out.push('| vertices only '+time().toFixed(1))
  r.canvas.width=cw;r.canvas.height=ch;r.setPost();delete r.draw
  return out.join('  ')
 },[x,z,mount,yaw]))
}finally{await b.close()}
