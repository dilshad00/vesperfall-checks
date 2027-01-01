import os from 'node:os'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
export async function launch(){
 const args=[...(process.env.ANGLE?['--use-angle='+process.env.ANGLE,'--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader','--use-angle=swiftshader']),'--disable-background-timer-throttling','--no-first-run']
 const channel=process.env.BROWSER||'chrome'
 const browser=await chromium.launch({channel,headless:true,args,timeout:115000})
 await lowerCapturePriority(browser)
 return browser
}
export async function lowerCapturePriority(browser){
 // Some Windows Chrome versions raise their software renderer above the
 // launching process. Keep long offline captures out of the way of the desktop.
 if(process.env.BACKGROUND_RENDER==='1'){
   const session=await browser.newBrowserCDPSession()
   try{
     const {processInfo}=await session.send('SystemInfo.getProcessInfo')
     for(let p of processInfo)if(p.type.toLowerCase()==='gpu'&&Number.isSafeInteger(p.id)&&p.id>0){
       os.setPriority(p.id,os.constants.priority.PRIORITY_BELOW_NORMAL)
     }
   }catch{console.log('Using default software renderer priority')}
   finally{await session.detach()}
 }
}
export async function pageFor(b,{width=960,height=540,phone=false,file=process.env.PAGE||'dist/test.html'}={}){
 let p=await b.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,deviceScaleFactor:1})
 p.setDefaultTimeout(150000)
 p.on('console',m=>{if(m.type()!='debug'&&!m.text().includes('GPU stall'))console.log(m.type(),m.text().slice(0,1400))})
 p.on('pageerror',e=>console.error('PAGE ERROR:',e.stack.slice(0,1200)))
 await lowerCapturePriority(b)
 await p.goto(pathToFileURL(file).href,{timeout:150000})
 await lowerCapturePriority(b)
 return p
}
// Old DirectX drivers crash a page now and then while it loads. That is the
// machine, not the game: start a new browser and go on with the same scene.
export async function shots(names,crashes=0){
 fs.mkdirSync('shots',{recursive:true})
 const left=[...names];let b=await launch()
 try{
  let p=await pageFor(b,{width:+(process.env.W||960),height:+(process.env.H||540)})
  await p.waitForFunction('window.inspectFrame||window.errorMessage')
  await lowerCapturePriority(b)
  let err=await p.evaluate(()=>window.errorMessage)
  if(err)throw Error(err)
  while(left.length){
   const name=left[0]
   const [stats,data]=await p.evaluate(n=>[window.inspectFrame(n),(document.getElementById('chart')||document.querySelector('canvas')).toDataURL('image/jpeg',.958).split(',')[1]],name)
   if(stats[4])throw Error('WebGL '+stats[4]+' in '+name)
   const bytes=Buffer.from(data,'base64')
   if(bytes.length<3900)throw Error('Blank frame '+name)
   fs.writeFileSync('shots/'+name+'.jpg',bytes);console.log(name,stats);left.shift()
  }
 }catch(e){
  if(!/crashed|closed/.test(e.message)||crashes>=5)throw e
  console.log('driver crash, restarting at',left[0]);await b.close().catch(()=>{});b=null;return shots(left,crashes+1)
 }finally{await b?.close()}
}
if(process.argv[1].endsWith('look.mjs'))await shots(process.argv.slice(2))
