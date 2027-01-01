// The map in the hand: nearer, move, mark a spot, follow the mark, the other map, and a painting. node testing/mapzoom.mjs [tall]
import {strict as assert} from 'node:assert'
import {launch} from './look.mjs'
import {pathToFileURL} from 'node:url'
const tall=process.argv.includes('tall'),tag=tall?'-tall':'',b=await launch(),c=await b.newContext({viewport:tall?{width:412,height:860}:{width:900,height:405},hasTouch:true,isMobile:true,deviceScaleFactor:1.6}),p=await c.newPage(),bad=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>bad.push(e.message+' '+(e.stack||'').split('\n')[1]))
await p.goto(pathToFileURL('dist/test.html').href,{timeout:90000});await p.waitForFunction(()=>window.game&&!document.getElementById('home').hidden,null,{timeout:80000})
await p.evaluate(()=>{game.play();const w=game.w;w.p.mount=false;w.s.safe=true;w.s.clock=8;w.warp(0,30,Math.PI);game.open('book',{go:'map'})});await p.waitForTimeout(1300)
const shot=n=>p.screenshot({path:'shots/'+n+tag+'.jpg',type:'jpeg',quality:92,timeout:60000}),L=f=>p.evaluate(f),z=()=>L(()=>game.pages.book.lens.zoom);await shot('zoom1')
const seen=await L(()=>{const s=document.querySelector('.swap').getBoundingClientRect(),q=document.elementFromPoint(s.left+s.width/2,s.top+s.height/2);return q?.classList.contains('swap')});assert.ok(seen,'the way to the wide map is covered')
await p.locator('.map-tools button').first().tap();await p.waitForFunction(()=>game.pages.book.lens.zoom>1.5,null,{timeout:9000}).catch(()=>{});assert.ok(await z()>1.5);await p.locator('.map-tools button').last().tap();await p.waitForTimeout(500);await shot('zoom2')
// The arrow is in the middle now, and a point on the page leads back to the same land.
const off=await L(()=>{const m=document.querySelector('.me').getBoundingClientRect(),f=document.querySelector('.chart-frame').getBoundingClientRect();return [Math.abs(m.left+m.width/2-f.left-f.width/2),Math.abs(m.top+m.height/2-f.top-f.height/2)]});assert.ok(off[0]<30&&off[1]<60,'the arrow is not in the middle '+off)
const box=await p.locator('.chart-frame').boundingBox(),mid=[box.x+box.width/2,box.y+box.height/2],v0=await L(()=>game.pages.book.lens.view);await p.mouse.move(...mid);await p.mouse.down();await p.mouse.move(mid[0]-60,mid[1]-30,{steps:6});await p.mouse.up();const v1=await L(()=>game.pages.book.lens.view);assert.ok(v1[0]<v0[0]-40,'it does not move');assert.equal(await L(()=>game.panel),'book')
await p.mouse.wheel(0,-600);await p.waitForTimeout(100);assert.ok((await z())>v1[2],'the wheel does nothing')
// Mark a spot by a tap on the open land.
await L(()=>{game.pages.book.lens.go(.62,.72,3,true)});await p.waitForTimeout(100);await p.mouse.click(mid[0]+30,mid[1]+40);await p.waitForTimeout(600);await shot('zoom3');await p.getByText('Mark this spot').tap();await p.waitForTimeout(300);const f=await L(()=>game.w.s.flag);assert.ok(f&&Math.abs(f.x)<200);assert.equal(await p.locator('.flag').count(),1);await shot('zoom4')
await p.locator('.swap').tap();await p.waitForTimeout(900);await shot('zoom5');await p.locator('.swap').tap();await p.waitForTimeout(500);await p.locator('.pin:not(.near)',{hasText:'Bellwick'}).count()
await p.locator('#close').tap();await p.waitForFunction(()=>!document.getElementById('mark').hidden,null,{timeout:30000});await shot('zoom6');await L(()=>{const f=game.w.s.flag;game.w.p.x=f.x+1;game.w.p.z=f.z});await p.waitForFunction(()=>game.w.s.flag===null,null,{timeout:30000})
assert.deepEqual(bad,[]);console.log('PASS map in the hand'+tag,JSON.stringify(f));await b.close()
