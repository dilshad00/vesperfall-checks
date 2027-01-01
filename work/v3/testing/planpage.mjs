// The Building chapter on a phone: open it, choose a blueprint, lay it out with the real buttons, fill it.
import {strict as assert} from 'node:assert'
import {launch} from './look.mjs'
import {pathToFileURL} from 'node:url'
const b=await launch(),c=await b.newContext({viewport:{width:900,height:405},hasTouch:true,isMobile:true,deviceScaleFactor:1.6}),p=await c.newPage();p.setDefaultTimeout(120000);p.on('pageerror',e=>{console.error('PAGE ERROR',e.stack.slice(0,900));process.exitCode=1})
await p.goto(pathToFileURL('dist/test.html').href,{timeout:90000});await p.waitForFunction(()=>window.game&&!document.getElementById('home').hidden);await p.locator('#enter').dispatchEvent('click');await p.waitForFunction(()=>window.game.mode==='play')
const say=(f,a)=>p.evaluate(f,a),shot=async(n,t=700)=>{await p.waitForTimeout(t);await p.screenshot({path:'shots/'+n+'.png'})},go=async id=>{await p.locator('.ribbons button[data-id='+id+']').dispatchEvent('click');await p.waitForTimeout(1300)}
await say(()=>{const w=window.game.w;w.p.mount=false;w.s.safe=true;w.s.clock=10;w.s.weather={kind:'clear',until:1e9,count:0};w.s.provisions={stick:8,rope:14,billet:12,hide:4,stone:30};w.warp(33,66,3.1);w.p.view=0})
await p.locator('#journal').dispatchEvent('click');await p.waitForTimeout(900);await go('build');await shot('plan_page1');await p.locator('.plans button',{hasText:'Oak bed'}).dispatchEvent('click');await shot('plan_page2',1400)
await say(()=>window.game.pages.book.go('plan0'));await shot('plan_page3',1400);await say(()=>window.game.pages.book.go('plan8'));await shot('plan_page4',1400)
await p.locator('.ink-button').last().dispatchEvent('click');await p.waitForTimeout(500);let r=await say(()=>({panel:window.game.panel,layout:window.game.w.layout}));assert.equal(r.panel,null);assert.ok(r.layout,'nothing in the hand')
await say(()=>window.game.close(false));await say(()=>{const g=window.game;g.w.layout=null;g.open('book',{go:'plan10'})});await p.waitForTimeout(1200);await p.locator('.ink-button').last().dispatchEvent('click');await p.waitForTimeout(700);await shot('plan_lay');
const steps=async n=>{const at=await say(()=>window.game.w.number);await p.waitForFunction(k=>window.game.w.number>=k,at+n,{timeout:60000}).catch(()=>{})}
await say(()=>window.game.w.warp(57,34,3.1));await steps(6);for(let i=0;i<12&&!await say(()=>window.game.w.layoutAt?.ok);i++){await say(()=>{const w=window.game.w;w.warp(w.p.x+3,w.p.z+1,3.1)});await steps(4)}
console.log('layout',JSON.stringify(await say(()=>{const w=window.game.w;return {plan:w.layout?.plan||w.layout,ok:w.layoutAt?.ok,why:w.layoutAt?.why,panel:window.game.panel,x:w.p.x,z:w.p.z,steps:w.number}})))
await say(()=>window.game.w.use());r=await say(()=>window.game.w.s.sites?.map(s=>s.plan));assert.equal(r?.length,1,'sites '+JSON.stringify(r));await p.waitForTimeout(500);await shot('plan_laid');await say(()=>{const w=window.game.w,s=w.s.sites[0];w.focus={type:'plan',obj:s};window.game.w.hook.interact?.({type:'plan',obj:s})});await shot('plan_panel')
console.log('PASS planpage: book, page, layout,',r[0]);await b.close();process.exit(process.exitCode||0)
