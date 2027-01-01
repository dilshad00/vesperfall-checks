// The bag, the shops and conversations in the finished game, on a phone.
import {strict as assert} from 'node:assert'
import {launch} from './look.mjs'
import {pathToFileURL} from 'node:url'
const tall=process.argv.includes('tall'),b=await launch(),c=await b.newContext({viewport:tall?{width:412,height:860}:{width:900,height:405},hasTouch:true,isMobile:true,deviceScaleFactor:tall?1.5:1.5}),p=await c.newPage(),bad=[],tag=tall?'-tall':'';p.setDefaultTimeout(90000);p.on('pageerror',e=>bad.push(e.message));p.on('console',m=>m.type()==='error'&&bad.push(m.text()))
await p.goto(pathToFileURL('dist/test.html').href,{timeout:90000});await p.waitForFunction(()=>window.game&&!document.getElementById('home').hidden);await p.locator('#enter').dispatchEvent('click');await p.waitForFunction(()=>!document.getElementById('hud').hidden);await p.waitForTimeout(500)
const say=f=>p.evaluate(f),shot=async(n,t=700)=>{await p.waitForTimeout(t);await p.screenshot({path:'shots/'+n+tag+'.png'})},open=(id,page)=>p.evaluate(([id,page])=>{const g=window.game,w=g.w,o=w.s.actors.find(a=>a.id===id);const q=w.p;w.warp(o.x+Math.sin(o.yaw)*1.7,o.z+Math.cos(o.yaw)*1.7,o.yaw+Math.PI);g.open(page,page==='shop'?{o}:{type:'npc',obj:o})},[id,page])
await say(()=>{const w=window.game.w;w.p.mount=false;w.s.safe=true;w.s.clock=10;w.s.purse=200;w.s.provisions={meat:3,hide:1,pie:2,apple:5,draught:1};w.p.logs=2;w.p.wrap=2;w.s.own=null;w.warp(-80,27,2.4)});await p.waitForTimeout(1500)
await say(()=>window.game.open('gear',{tab:'bag'}));await shot('bag1',1600)
await p.locator('.right .tile[title="Meat pie"]').tap();await shot('bag2',300)
const hp=await say(()=>{window.game.w.p.hp=30;return 30});await p.getByText('Eat',{exact:true}).tap();assert.equal(await say(()=>window.game.w.p.hp),75);assert.equal(await say(()=>window.game.w.s.provisions.pie),1)
await p.locator('.right .tile[title="Cape"]').tap();await shot('bag3',300);await p.locator('.right .tile[title="Axe"]').tap();await p.locator('.card button').first().tap();assert.equal(await say(()=>window.game.w.p.tool),1)
await p.locator('#panelTabs button').nth(2).tap();await shot('bag4',400)
await open('brannoc','shop');await shot('shop1',1500);await p.locator('.left .tile[title="Knight’s blade"]').tap();await shot('shop2',300);const price=await say(()=>+document.querySelector('.left .tile[title="Steel longsword"] .cost').dataset.n)
await p.locator('.left .tile[title="Steel longsword"]').tap();await p.locator('.card button').tap();assert.equal(await say(()=>window.game.w.s.purse),200-price);assert.equal(await say(()=>window.game.w.s.arms.sword),1);await shot('shop3',300)
await open('hollis','shop');await p.locator('.right .tile[title="Hide"]').tap();const before=await say(()=>window.game.w.s.purse);await p.locator('.card button').tap();assert.ok(await say(()=>window.game.w.s.purse)>before);assert.equal(await say(()=>window.game.w.s.provisions.hide),undefined);await shot('shop4',900)
for(const [i,id] of (process.argv.includes('watch')?['edric','tomas','mael','rin','merlec','una']:['jonas','brannoc','una','mael','rin']).entries()){await open(id,'interact');await shot('talk'+(i+1),i?1500:2600)}
await p.locator('.choices .leave').tap();assert.equal(await say(()=>window.game.panel),null);assert.equal(await say(()=>getComputedStyle(document.getElementById('hud')).opacity>.5||document.body.dataset.panel===''),true)
assert.deepEqual(bad,[]);console.log('PASS bag, shops and conversations'+tag);await b.close()
