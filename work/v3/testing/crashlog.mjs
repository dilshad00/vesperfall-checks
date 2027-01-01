// The finished game with a forced crash: it is written down, sent, shown, and leads back to the source.
import {strict as assert} from 'node:assert'
import {execFileSync} from 'node:child_process'
import {launch} from './look.mjs'
import {pathToFileURL} from 'node:url'
const b=await launch(),c=await b.newContext({viewport:{width:900,height:420},hasTouch:true,isMobile:true}),p=await c.newPage();p.setDefaultTimeout(100000)
await p.addInitScript(()=>{window.rows={};window.claude={use:async n=>n==='db'?{doc:k=>({set:async x=>{window.rows[k]=JSON.parse(JSON.stringify(x))}})}:null}
 for(const G of [window.WebGL2RenderingContext,window.WebGLRenderingContext])if(G){const old=G.prototype.drawElements;G.prototype.drawElements=function(...a){if(window.breakNow>0){window.breakNow--;throw Error('forced fault')}return old.apply(this,a)}}})
const url=pathToFileURL('dist/index.html').href+'#quick';await p.goto(url,{timeout:100000});await p.waitForFunction(()=>!document.getElementById('home').hidden);await p.locator('#enter').dispatchEvent('click');await p.waitForFunction(()=>!document.getElementById('hud').hidden);await p.waitForTimeout(1500)
await p.evaluate(()=>{window.breakNow=1});await p.waitForFunction(()=>Object.values(window.rows).some(e=>e.kind==='fault'))
let r=Object.values(await p.evaluate(()=>window.rows)).find(e=>e.kind==='fault');assert.equal(r.kind,'fault');assert.equal(r.message,'forced fault');assert.ok(await p.evaluate(()=>document.getElementById('error').hidden),'one fault must not end the game');console.log('PASS one fault: skipped, sent ·',r.build,r.mode,r.x,r.z,r.quality,r.gpu)
const t=execFileSync(process.execPath,['testing/decode.mjs',r.build,r.stack],{encoding:'utf8'});console.log(t.split('\n').slice(0,6).join('\n'));assert.match(t,/render\.js:\d+/)
await p.evaluate(()=>{window.breakNow=1e9});await p.waitForFunction(()=>!document.getElementById('error').hidden);assert.ok(await p.locator('#copyCrash').isVisible());const all=Object.values(await p.evaluate(()=>window.rows));assert.ok(all.some(e=>e.kind==='run'&&e.device&&e.build));assert.ok(all.some(e=>e.kind==='crash'));assert.ok(!JSON.stringify(all).includes('@gmail'));console.log('PASS the crash screen offers the report,',all.length,'rows sent')
await p.reload();await p.waitForFunction(()=>!document.getElementById('home').hidden);await p.locator('#options').dispatchEvent('click');await p.getByText(/Crash log/).first().dispatchEvent('click');await p.waitForTimeout(400);const s=await p.evaluate(()=>document.body.innerText);assert.match(s,/forced fault/);assert.match(s,/sent/);await p.screenshot({path:'shots/crashpage.png'});console.log('PASS the log page after a reload');await b.close()
