// The bag with everything in it, the magic page, and the groups of the wheel, as they look on a phone.
import {launch,pageFor} from './look.mjs'
import {strict as assert} from 'node:assert'
const b=await launch()
try{const p=await pageFor(b,{width:900,height:420,phone:true});await p.waitForFunction(()=>window.inspectFrame||window.errorMessage)
 await p.evaluate(()=>{game.testFreeze=true;game.option('audio',false);game.option('quality','light');game.play();const w=game.w;w.p.mount=false;w.s.magic=true;w.s.safe=true;w.warp(0,11.6,Math.PI,.02);tick(.1)})
 const shot=n=>p.screenshot({path:'shots/bag_'+n+'.jpg',quality:92,timeout:160000})
 await p.evaluate(()=>{game.open('cheats')});await p.waitForTimeout(300);const all=await p.evaluate(()=>{const e=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='All items');e?.click();return !!e});await shot('cheats');assert.ok(all,'the cheat is not on the page')
 await p.evaluate(()=>{game.close();game.open('gear',{tab:'bag'})});await p.waitForFunction(()=>{const e=[...document.querySelectorAll('.tiles .pic')];return e.length&&e.every(c=>getComputedStyle(c).opacity==='1')});await shot('all');const n=await p.evaluate(()=>document.querySelectorAll('.tiles .tile:not(.empty)').length);assert.ok(n>40,'only '+n+' things');assert.ok(await p.evaluate(()=>{const e=[...document.querySelectorAll('.tiles .pic')];return e.length&&e.every(c=>c.classList.contains('drawn'))}),'a picture is missing')
 await p.tap('.tile[aria-label="Stormbrand"]');await p.waitForTimeout(1200);await shot('sword');await p.evaluate(()=>[...document.querySelectorAll('.acts button')].find(e=>/Equip/.test(e.textContent)).click());assert.equal(await p.evaluate(()=>game.w.s.arms.sword),3);await p.evaluate(()=>game.open('gear',{tab:'spells'}));await p.waitForTimeout(900);await shot('magic')
 await p.evaluate(()=>{game.close();tick(.3);game.wheel.show(true)});await p.waitForTimeout(500);await shot('wheel');for(const k of [0,5]){await p.evaluate(k=>{game.wheel.unfold(k);tick(.05)},k);await p.waitForTimeout(500);await shot('group'+k)}
 const e=await p.evaluate(()=>game.inspect?.().err??0);assert.equal(e,0);console.log('PASS bag, magic, wheel;',n,'things')
}finally{await b.close()}
