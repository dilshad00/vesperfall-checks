import {launch,pageFor} from './look.mjs'
import {strict as assert} from 'node:assert'
let b=await launch()
try{
 let p=await pageFor(b,{width:888,height:400,phone:true})
 await p.waitForFunction(()=>window.game||window.errorMessage)
 p.setDefaultTimeout(15000)
 await p.evaluate(()=>{
  game.testFreeze=true;game.option('audio',false);game.option('quality','low');game.play()
  game.travel(1.16,-11.35,1.71,.083,false,'College')
  game.render();game.dirty=false
  for(let kind of ['click','pointerdown','pointerup','pointercancel','gotpointercapture','lostpointercapture']){
   window.addEventListener(kind,e=>console.log(kind,e.target.id||e.target.tagName,game.panel,e.pointerId,e.clientX,e.clientY),true)
  }
 })
 await p.tap('#use')
 console.log('after',await p.evaluate(()=>game.debug()))
 await p.screenshot({path:'shots/tap.jpg'})
}finally{await b.close()}
