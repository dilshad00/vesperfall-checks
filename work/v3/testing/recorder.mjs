// The recorder: a film of the world without any button, while the buttons stay for the player.
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {launch} from './look.mjs'
import {pathToFileURL} from 'node:url'
const b=await launch(),c=await b.newContext({viewport:{width:720,height:330},hasTouch:true,isMobile:true}),p=await c.newPage(),bad=[];p.on('pageerror',e=>bad.push(e.message));p.setDefaultTimeout(80000)
await p.goto(pathToFileURL('dist/test.html').href,{timeout:90000});await p.waitForFunction(()=>window.game&&!document.getElementById('home').hidden)
await p.evaluate(()=>{game.option('quality','low');game.play();const w=game.w;w.p.mount=false;w.s.safe=true;w.warp(0,30,Math.PI)});assert.ok(await p.locator('#rec').isVisible(),'no button to record');await p.locator('#rec').tap();await p.waitForFunction(()=>game.recorder.on)
await p.waitForTimeout(6000);const on=await p.evaluate(()=>{const q=getComputedStyle(document.getElementById('hit'));return {on:game.recorder.on,state:game.recorder.m.state,hit:!document.getElementById('hud').hidden&&q.visibility!=='hidden'&&+q.opacity>.3,w:game.recorder.canvas.width,h:game.recorder.canvas.height,
 // The film holds exactly what the world's own picture shows at this moment, nothing that lies in front of it.
 same:(()=>{const r=game.recorder;game.render();const A=r.canvas,t=document.createElement('canvas');t.width=64;t.height=30;const g=t.getContext('2d',{willReadFrequently:true});g.drawImage(A,0,0,64,30);const a=g.getImageData(0,0,64,30).data;game.render();g.drawImage(game.r.canvas,0,0,64,30);const b=g.getImageData(0,0,64,30).data;let d=0,l=0;for(let i=0;i<a.length;i++){d+=Math.abs(a[i]-b[i]);l+=a[i]}return [d/a.length,l/a.length]})()}})
assert.ok(on.on&&on.state==='recording'&&on.hit,JSON.stringify(on));assert.ok(on.same[0]<12&&on.same[1]>20,'the film shows something else '+on.same);await p.screenshot({path:'shots/recorder.jpg',type:'jpeg',quality:90,timeout:60000})
await p.evaluate(()=>game.open('menu'));await p.waitForFunction(()=>game.recorder.m.state==='paused');await p.evaluate(()=>game.close());await p.waitForFunction(()=>game.recorder.m.state==='recording')
await p.locator('#rec').tap();await p.waitForFunction(()=>game.recorder.film);await p.waitForSelector('video.film');const f=await p.evaluate(async()=>{const q=game.recorder.film;return {size:q.blob.size,type:q.type,name:q.name,head:Array.from(new Uint8Array(await q.blob.slice(0,32).arrayBuffer()))}});assert.ok(f.size>20000,'the film is empty '+f.size)
await p.screenshot({path:'shots/recorder2.jpg',type:'jpeg',quality:90,timeout:60000});assert.deepEqual(bad,[]);console.log('PASS recorder',JSON.stringify({...on,...f,head:undefined}));void fs;await b.close()
