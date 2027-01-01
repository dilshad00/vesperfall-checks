// Save, load the page again, Continue: resume.mjs <lush|classic> [phone]. Says how long it takes until the place is named and what each picture costs.
import {execSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {launch} from './look.mjs'
const [way='lush']=process.argv.slice(2);execSync('node build.mjs --test',{stdio:'inherit'})
const b=await launch(),p=await b.newPage({viewport:{width:888,height:400},isMobile:true,hasTouch:true});p.setDefaultTimeout(150000)
p.on('pageerror',e=>console.log('PAGE ERROR',e.message));const url=pathToFileURL('dist/test.html').href,T=Date.now(),say=(...x)=>console.log(((Date.now()-T)/1000).toFixed(0)+' s',...x)
await p.goto(url);await p.waitForFunction(()=>window.game&&!document.getElementById('home').hidden);say('title')
await p.evaluate(w=>{game.option('grass',w);game.option('leaves',w)},way)
await p.locator('#enter').dispatchEvent('click');await p.waitForFunction(()=>game.mode==='play'&&document.getElementById('home').hidden);say('first play',await p.textContent('#place'))
await p.evaluate(()=>{const w=game.w;w.p.mount=false;w.warp(.7,11.8,3.14);for(let i=0;i<20;i++)w.step(1/60);game.save?.()});await p.waitForTimeout(2500);await p.reload()
await p.waitForFunction(()=>window.game&&!document.getElementById('home').hidden);say('title again',await p.textContent('#enterLabel'));await p.locator('#enter').dispatchEvent('click');const t0=Date.now();let ok=false
for(let i=0;i<30&&!ok;i++){await p.waitForTimeout(3000);const s=await p.evaluate(()=>({place:document.querySelector('#place').textContent,mode:game.mode,frame:game.r.frame,tris:game.r.tris,ahead:document.getElementById('aheadWord')?.textContent,home:document.getElementById('home').hidden,time:game.w.s.time.toFixed(2),x:game.w.p.x.toFixed(1),z:game.w.p.z.toFixed(1)}));if(i<4||i%4===0)say(JSON.stringify(s));ok=s.place==='Bellwick'}
fs.mkdirSync('shots',{recursive:true});await p.screenshot({path:'shots/resume_'+way+'.jpg',type:'jpeg',quality:85}).catch(()=>{})
await p.evaluate(()=>{game.testFreeze=true});const ms=await p.evaluate(()=>{const o=[];for(let i=0;i<4;i++){const t=performance.now();tick(0);game.r.gl.finish();o.push(Math.round(performance.now()-t))}return o});say('one picture costs',ms.join(' '),'ms');say(ok?'PASS':'FAIL',way,'after',((Date.now()-t0)/1000).toFixed(0),'s');await b.close();process.exit(ok?0:1)
