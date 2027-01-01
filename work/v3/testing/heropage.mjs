// Ascendant on a phone: its buttons are there, each does its work under a real finger, nothing overlaps, nothing
// breaks, and both views can be seen.   node testing/heropage.mjs [tall]
import {strict as assert} from 'node:assert'
import {launch,pageFor} from './look.mjs'
const tall=process.argv[2]==='tall',width=tall?412:892,height=tall?892:412,b=await launch()
try{
 const p=await pageFor(b,{width,height,phone:true}),bad=[];p.on('pageerror',e=>bad.push(e.message+' '+(e.stack||'').slice(0,300)));await p.waitForFunction(()=>window.inspectFrame||window.errorMessage);assert.equal(await p.evaluate(()=>window.errorMessage||null),null)
 await p.evaluate(()=>{game.testFreeze=true;game.option('audio',false);game.option('quality','light');game.play();const w=game.w;w.p.mount=false;w.s.magic=true;w.s.safe=true;w.s.cheats={...w.s.cheats,focus:true,spells:true};w.s.clock=11;w.warp(0,44,Math.PI,.02);tick(.1);game.input.setTouch(true);tick(.1)})
 const seen=id=>p.evaluate(id=>{const e=document.getElementById(id);return !!e.offsetParent&&!e.hidden},id),step=(s,i)=>p.evaluate(([s])=>{for(let k=0;k<Math.round(s*60);k++)game.w.step(1/60,game.input.state());tick(.02)},[s]),cdp=await p.context().newCDPSession(p)
 const at=async sel=>{const r=await p.locator(sel).boundingBox();assert.ok(r,sel+' is not on the screen');return {x:r.x+r.width/2,y:r.y+r.height/2,id:3}},down=async sel=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[await at(sel)]}),up=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}),shot=n=>p.screenshot({path:'shots/heropage'+(tall?'_tall':'')+'_'+n+'.jpg',quality:92,timeout:160000})
 assert.equal(await seen('beam'),false,'the beam button shows without the spell');await p.evaluate(()=>{game.w.equip(20);tick(.1)});for(const id of ['beam','blink'])assert.ok(await seen(id),id+' is missing');assert.ok(!await seen('ride')&&!await seen('broom'))
 // Somebody near: then, and only then, there is a button to pick him up.
 assert.equal(await seen('grab'),false);await p.evaluate(()=>{const w=game.w,a=w.s.actors.find(a=>a.id==='jonas');Object.assign(a,{x:w.p.x+1.2,z:w.p.z-1,y:w.p.y,zone:0,hp:100,seat:-1,actionLocked:false,abed:null,asleep:false,indoors:null});if(!w.folk.includes(a))w.folk.push(a);tick(.02)});assert.ok(await seen('grab'),'no button to carry')
 const boxes=await p.evaluate(()=>[...document.querySelectorAll('#pad button')].filter(e=>e.offsetParent&&!e.hidden).map(e=>{const r=e.getBoundingClientRect();return [e.id,r.left,r.top,r.width,r.height]}))
 for(const [id,x,y,w,h] of boxes){assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height,id+' leaves the screen');for(const [o,X,Y,W,H] of boxes)if(o>id){const d=Math.hypot(x+w/2-X-W/2,y+h/2-Y-H/2);assert.ok(d>(w+W)/2-2,id+' lies on '+o+' '+d.toFixed(0))}}
 await shot('ground');await down('#grab');await up();await step(.3);assert.ok(await p.evaluate(()=>!!game.w.p.broom?.carry),'nobody was picked up');await step(1);await shot('carry')
 await p.evaluate(()=>{const w=game.w;w.p.y=w.land.floor(w.p.x,w.p.z)+1;tick(.02)});await down('#grab');await up();await step(1.1);assert.ok(await p.evaluate(()=>!game.w.p.broom?.carry),'he was not set down');await p.evaluate(()=>{game.w.folk=game.w.folk.filter(a=>a.id!=='jonas')})
 // The beam for as long as the finger stays.
 await step(.6);await down('#beam');await step(.3);assert.equal(await p.evaluate(()=>game.w.p.deed?.act),'skycharge','the beam button does nothing');console.log('finger',await p.evaluate(()=>game.input.ray));await shot('charge');console.log('finger after the picture',await p.evaluate(()=>game.input.ray));if(await p.evaluate(()=>game.input.ray==null))await down('#beam');await step(.5);assert.ok(await p.evaluate(()=>!!game.w.beam?.b),'no beam');await shot('beam');await up();await step(1.6);assert.ok(await p.evaluate(()=>!game.w.beam),'the beam does not end')
 const was=await p.evaluate(()=>[game.w.p.x,game.w.p.y,game.w.p.z]);await down('#blink');await up();await step(.1);assert.ok(await p.evaluate(a=>Math.hypot(game.w.p.x-a[0],game.w.p.y-a[1],game.w.p.z-a[2])>2,was),'blink does not move him')
 if(!await p.evaluate(()=>!!game.w.p.broom)){await down('#jump');await step(.5);await up()}await step(.5)
 await p.evaluate(()=>{game.action('camera')});await step(1.2);assert.equal(await p.evaluate(()=>game.w.p.broom?.mode),2,'no first person');await shot('eyes');await p.evaluate(()=>{for(let k=0;k<90;k++)game.w.step(1/60,{z:1,run:true});tick(.02)});await shot('eyes_race');await down('#beam');await step(.95);await shot('eyes_beam');await up()
 assert.deepEqual(bad,[]);assert.equal(await p.evaluate(()=>inspectFrame()[2]),0);console.log('PASS the buttons of Ascendant',tall?'upright':'lying','·',boxes.map(b=>b[0]).join(' '))
}finally{await b.close()}
