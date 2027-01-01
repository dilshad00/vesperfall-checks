// The crafting page on a phone: choose, make, watch, receive.
import {strict as assert} from 'node:assert'
import {launch} from './look.mjs'
import {pathToFileURL} from 'node:url'
const b=await launch(),c=await b.newContext({viewport:{width:900,height:405},hasTouch:true,isMobile:true,deviceScaleFactor:1.5}),p=await c.newPage(),bad=[];p.setDefaultTimeout(90000);p.on('pageerror',e=>bad.push(e.message))
await p.goto(pathToFileURL('dist/test.html').href,{timeout:90000});await p.waitForFunction(()=>window.game&&!document.getElementById('home').hidden);await p.locator('#enter').dispatchEvent('click');await p.waitForFunction(()=>!document.getElementById('hud').hidden);await p.waitForTimeout(500)
const say=f=>p.evaluate(f),shot=async(n,t)=>{await p.waitForTimeout(t);await p.screenshot({path:'shots/'+n+'.png'})}
await say(()=>{const w=window.game.w;w.p.mount=false;w.s.safe=true;w.s.clock=10;w.s.bowless=true;w.s.arrows=0;w.s.provisions={stick:5,rope:1,fibre:4,feather:2,billet:2,meat:1};w.warp(33,64,Math.PI)});await p.waitForTimeout(1200)
await say(()=>window.game.open('gear',{tab:'craft'}));await p.locator('.recipe',{hasText:'Hunting bow'}).tap();await shot('craft1',1500);await p.getByText('Make it').tap();await shot('craft2',900);await shot('craft3',2600);await p.waitForFunction(()=>window.game.w.s.bowless===false);await shot('craft4',500);await p.waitForTimeout(2200);await p.locator('.recipe',{hasText:'Rope'}).tap();await p.getByText('Make it').tap();await shot('craft5',1100);await p.waitForFunction(()=>window.game.w.s.provisions.rope>=1);await shot('craft6',2600)
assert.deepEqual(bad,[]);console.log('PASS crafting on the phone page');await b.close()
