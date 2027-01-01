import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,lowerCapturePriority} from './look.mjs'

const actual='../../outputs/Vesperfall-III.html'
const page=fs.readFileSync(actual)
fs.mkdirSync('shots',{recursive:true})
const b=await launch()
const checks=[
 {width:888,height:400,phone:true},
 {width:928,height:522,phone:false}
]
try{
 for(let t of checks){
   let p=await b.newPage({viewport:{width:t.width,height:t.height},isMobile:t.phone,hasTouch:t.phone,deviceScaleFactor:1})
   p.setDefaultTimeout(155000)
   const errors=[],external=[]
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
   const origin='https://vale.invalid/index.html'
   const url=t.phone?origin:pathToFileURL(actual).href
   await p.route('**/*',route=>{
     const request=route.request(),href=request.url()
     if(t.phone&&href===origin)return route.fulfill({status:200,body:page,contentType:'text/html; charset=utf-8'})
     if(href.startsWith('file:'))return route.continue()
     if(!href.endsWith('/favicon.ico'))external.push(href.slice(0,90))
     return route.abort()
   })
   if(!t.phone)await p.context().setOffline(true)
   const hands=selector=>t.phone?p.tap(selector):p.click(selector)
   const wait=selector=>p.locator(selector).waitFor({state:'visible'})
   await p.goto(url,{timeout:155000})
   await lowerCapturePriority(b)
   await wait('#enter')
   assert.equal(await p.evaluate(()=>typeof window.tick),'undefined')
   assert.equal(await p.locator('#error').isVisible(),false)
   const suffix=t.phone?'mobile':'desktop'
   await p.screenshot({path:'shots/release-'+suffix+'-start.jpg',quality:94})
   await hands('#homeAudio')
   await hands('#watch')
   await wait('#director')
   await hands('#scenes button:text-is("Hauling")')
   await p.waitForFunction(()=>document.querySelector('#subject').textContent.includes('Orr'))
   await hands('#hold')
   await p.screenshot({path:'shots/release-'+suffix+'-hauling.jpg',quality:94})
   if(t.phone){
    await hands('#join')
    await p.waitForFunction(()=>document.querySelector('#place').textContent==='Bellwick')
    await wait('#stick')
    assert.ok(await p.locator('#hit').isVisible()&&await p.locator('#use').isVisible())
    await hands('#menu')
    await hands('#content button:text-is("Save & return to title")')
    await wait('#home')
    await p.reload()
    await wait('#enter')
    assert.equal(await p.locator('#enterLabel').textContent(),'Continue')
    await hands('#enter')
    await p.waitForFunction(()=>document.querySelector('#place').textContent==='Bellwick').catch(async e=>{for(let i=0;i<3;i++){console.log(JSON.stringify(await p.evaluate(()=>({place:document.querySelector('#place').textContent,home:document.querySelector('#home').hidden,panel:document.body.dataset.panel,ahead:document.querySelector('#aheadWord')?.textContent,label:document.querySelector('#enterLabel').textContent,item:document.querySelector('#item')?.textContent,error:document.querySelector('#error')?.textContent.slice(0,200)}))));await p.waitForTimeout(4000)}await p.screenshot({path:'shots/release-stuck.jpg',quality:90}).catch(()=>{});throw e})
    await p.setViewportSize({width:400,height:888})
    await p.waitForFunction(()=>innerWidth<innerHeight&&document.querySelector('canvas').height>document.querySelector('canvas').width)
    await p.screenshot({path:'shots/release-portrait-village.jpg',quality:94})
    await hands('#tool')
    await hands('.right .tile[title="Axe"]');await hands('.acts .gold');await hands('#close')
    await p.waitForFunction(()=>document.querySelector('#item').textContent.includes('Axe'))
    await hands('#menu')
    await hands('#content button:text-is("Settings")')
    await hands('#content button:text-is("30 fps")')
    assert.equal(await p.locator('#content button.selected:has-text("30 fps")').count(),1)
   }else{
    await hands('#leave')
    await hands('#options')
    await hands('#content button:text-is("On-screen")')
    await hands('#close')
    await hands('#enter')
    await wait('#stick')
    const x=await p.locator('#stick').boundingBox()
    assert.ok(x&&x.width>40)
    await p.mouse.move(x.x+x.width*.5,x.y+x.height*.5)
    await p.mouse.down()
    await p.mouse.move(x.x+x.width*.5,x.y+x.height*.12)
    assert.match(await p.locator('#knob').evaluate(el=>el.style.transform),/translate/)
    await p.mouse.up()
    assert.equal(await p.locator('#knob').evaluate(el=>el.style.transform),'')
    await hands('#menu')
    await hands('#content button:text-is("Settings")')
    await hands('#content button:text-is("Mouse")')
    await hands('#close')
    await wait('#hud')
    await p.keyboard.press('r')
    await p.keyboard.press('2')
    await p.waitForFunction(()=>document.querySelector('#item').textContent.includes('Axe'))
    await p.keyboard.press('j')
    await wait('#panel')
    assert.ok((await p.locator('.book h2').first().textContent()).includes('Timber'))
   }
   assert.deepEqual(errors,[])
   assert.deepEqual(external,[])
   assert.equal(await p.locator('#error').isVisible(),false)
   console.log('PASS',suffix,'production page, offline, UI actions, no uncaught errors')
   await p.close()
 }
}finally{await b.close()}
