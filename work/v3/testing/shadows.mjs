// Walk forward in small steps and save each frame, to look for shadows that
// pop, crawl or end at a visible edge.
import {launch,pageFor} from './look.mjs'
import fs from 'node:fs'
const b=await launch()
try{
 const p=await pageFor(b,{width:960,height:540});await p.waitForFunction(()=>window.inspectFrame||window.errorMessage)
 for(const [name,x,z,yaw] of [['road',0,40,Math.PI],['pass',0,88,Math.PI]])for(let i=0;i<4;i++){
  const data=await p.evaluate(([x,z,yaw,i])=>{
   game.testFreeze=true;game.option('audio',false);game.option('quality','balanced');game.option('style','painted')
   if(game.mode!=='play')game.play();game.panel=null
   const w=game.w;w.p.mount=false;w.s.safe=true;game.r.lazy=false
   if(!i)w.warp(x,z,yaw,.12)
   else for(let k=0;k<36;k++)game.advance({z:1})
   game.render();return document.querySelector('canvas').toDataURL('image/jpeg',.94).split(',')[1]
  },[x,z,yaw,i])
  fs.writeFileSync('shots/walk-'+name+i+'.jpg',Buffer.from(data,'base64'))
 }
}finally{await b.close()}
