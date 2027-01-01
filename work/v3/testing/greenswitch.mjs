// Grass and leaves are chosen with the real buttons in the settings, in every style, without an error. Needs dist/test.html from build.mjs --test.
import {strict as assert} from 'node:assert'
import {launch} from './look.mjs'
import {pathToFileURL} from 'node:url'
const b=await launch(),c=await b.newContext({viewport:{width:900,height:405},hasTouch:true,isMobile:true}),p=await c.newPage(),bad=[];p.setDefaultTimeout(90000);p.on('pageerror',e=>bad.push(e.message))
await p.goto(pathToFileURL('dist/test.html').href,{timeout:90000});await p.waitForFunction(()=>window.game&&!document.getElementById('home').hidden);const say=(f,a)=>p.evaluate(f,a)
await say(()=>{game.option('quality','light');game.play();const w=game.w;w.p.mount=false;w.s.safe=true;w.s.clock=10;w.warp(52,24,-2.6);game.testFreeze=true;game.open('settings')});await p.waitForTimeout(900)
await say(()=>[...document.querySelectorAll('#panel button')].find(q=>q.textContent==='Lush · new').scrollIntoView({block:'center'}));await p.screenshot({path:'shots/greenswitch.jpg',type:'jpeg',quality:90})
const cost=async()=>say(()=>{tick(0);tick(0);const t=performance.now();for(let i=0;i<4;i++)tick(0);return [game.r.tris,Math.round((performance.now()-t)/4),game.r.gl.getError()]})
const names=['Lush · new','Classic'];let seen=[]
for(const [g,l] of [[1,1],[0,1],[1,0],[0,0]]){for(const [i,k] of [[0,g],[1,l]])await say(([i,t])=>[...document.querySelectorAll('#panel button')].filter(q=>q.textContent===t)[i].click(),[i,names[k]])
 const o=await say(()=>[game.opts.grass,game.opts.leaves]);assert.deepEqual(o,[g?'classic':'lush',l?'classic':'lush']);const q=await cost();assert.equal(q[2],0);seen.push(q[0]);console.log(...o,...q)}
assert.ok(new Set(seen).size===4,'the picture does not change')
for(const style of ['pixel','retro','saga','painted']){const q=await say(s=>{game.option('style',s);tick(0);tick(0);return [s,game.r.tris,game.r.gl.getError()]},style);assert.equal(q[2],0);console.log(...q);if(style!=='painted'){await say(()=>game.close());await say(()=>tick(0));await p.screenshot({path:'shots/green_'+style+'.jpg',type:'jpeg',quality:90});await say(()=>game.open('settings'))}}
assert.ok(await say(()=>Object.values(localStorage).some(v=>/"grass":"lush"/.test(v)&&/"leaves":"lush"/.test(v))),'the choice is not kept')
assert.deepEqual(bad,[]);console.log('PASS greenswitch');await b.close()
