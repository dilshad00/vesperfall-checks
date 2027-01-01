import {launch,pageFor} from './look.mjs'
import {pathToFileURL} from 'node:url'
let b=await launch()
try{
 const view={portrait:[400,890],landscape:[890,400],short:[740,328],small:[360,760],laptop:[1180,674],wide:[1440,810]}
 for(let name of process.argv.slice(2)){
  let [width,height]=view[name],phone=width<950
  let p=await pageFor(b,{width,height,phone})
  await p.waitForFunction(()=>window.inspectFrame||window.errorMessage)
  p.setDefaultTimeout(14500);let err=await p.evaluate(()=>window.errorMessage)
  if(err)throw Error(err)
  await p.evaluate(()=>{game.testFreeze=true;game.input.noLock=true})
  const shot=async n=>{
   let data=await p.evaluate(()=>{window.tick();return [game.debug(),document.querySelector('#panel').scrollHeight]})
   console.log(name,n,JSON.stringify(data[0]))
   await p.screenshot({path:'shots/'+name+'-'+n+'.jpg',quality:93,timeout:45000})
  }
  const click=async sel=>phone?p.tap(sel):p.click(sel)
  await shot('start')
  await click('#enter')
  await shot('game')
  if(name==='portrait'||name==='landscape'){
   await click('#menu');await shot('menu')
   await click('button:text-is("Travel")');await shot('travel')
   await click('button:text-is("Bellwick")');await p.evaluate(()=>tick(1));await shot('village')
  }
  await click('#menu');await click('#content button:text-is("Village life")')
  await p.evaluate(()=>tick(.65));await shot('watch')
  await click('#scenes button:text-is("Eating")');await p.evaluate(()=>tick(2.1));await shot('eat')
  await p.close()
 }
}finally{await b.close()}
