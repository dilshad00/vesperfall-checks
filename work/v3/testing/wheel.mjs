// The spell wheel by tap, by slide, in portrait, and beside a keyboard.
import {launch,pageFor} from './look.mjs'
import {strict as assert} from 'node:assert'
const b=await launch()
try{
 for(const [name,width,height,phone] of [['land',888,400,true],['port',400,860,true],['desk',1100,620,false]].filter(q=>!process.argv[2]||q[0]===process.argv[2])){
  const p=await pageFor(b,{width,height,phone});await p.waitForFunction(()=>window.inspectFrame||window.errorMessage)
  await p.evaluate(()=>{game.testFreeze=true;game.option('audio',false);game.option('quality','light');game.play();const w=game.w;w.p.mount=false;w.s.magic=true;w.s.safe=true;w.warp(0,11.6,Math.PI,.02);tick(.1)})
  const tool=()=>p.evaluate(()=>{tick(.05);return game.w.p.tool}),shot=n=>p.screenshot({path:'shots/wheel-'+name+'-'+n+'.jpg',quality:92,timeout:160000})
  await shot('shut')
  const inside=await p.evaluate(()=>{game.wheel.show(true);return [...document.querySelectorAll('.spell:not([hidden])')].map(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight})})
  await p.waitForTimeout(320);const fits=await p.evaluate(()=>[...document.querySelectorAll('.spell:not([hidden])')].every(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight}));await shot('open');assert.ok(fits,name+': the ring leaves the screen')
  const over=await p.evaluate(()=>{const l=[...document.querySelectorAll('.spell:not([hidden])')].map(e=>e.getBoundingClientRect());let n=0;for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j];if(Math.hypot(a.left+a.width/2-b.left-b.width/2,a.top-b.top)<(a.width+b.width)/2)n++}return n});assert.equal(over,0,'icons overlap')
  if(phone){
   await p.evaluate(()=>game.wheel.show(false));await p.waitForTimeout(260)
   await p.tap('#spells');await p.waitForTimeout(260);assert.ok(await p.evaluate(()=>game.wheel.open));await p.tap('[aria-label="Storm and frost"]');await p.waitForTimeout(400);await shot('group');await p.tap('[data-spell="7"]');assert.equal(await tool(),7);assert.ok(!await p.evaluate(()=>game.wheel.open),'closes after choosing')
   // One movement: press, slide to Fire, let go; then Ember.
   const ch=await p.context().newCDPSession(p),send=(type,touchPoints=[])=>ch.send('Input.dispatchTouchEvent',{type,touchPoints}),h=await p.evaluate(()=>{const b=document.querySelector('#spells').getBoundingClientRect(),e=document.querySelector('[aria-label="Fire"]').style;return [b.x+b.width/2,b.y+b.height/2,parseFloat(e.getPropertyValue('--x')),parseFloat(e.getPropertyValue('--y'))]})
   await send('touchStart',[{x:h[0],y:h[1]}]);for(const f of [.3,.7,1])await send('touchMove',[{x:h[0]+h[2]*f,y:h[1]+h[3]*f}]);await shot('slide');await send('touchEnd');await p.waitForTimeout(400);assert.ok(await p.evaluate(()=>document.body.classList.contains('raising')),'sliding opens the group');await p.tap('[data-spell="2"]');assert.equal(await tool(),2,'slide to choose');assert.ok(!await p.evaluate(()=>game.wheel.open))
   await p.tap('#hit');await p.evaluate(()=>tick(.45));assert.ok(await p.evaluate(()=>game.w.bolts.length>0),'and cast it')
   // Raise opens a second choice, and the choice is kept.
   await p.tap('#spells');await p.waitForTimeout(260);await p.tap('[aria-label="Life and death"]');await p.waitForTimeout(700);await shot('ways');await p.waitForTimeout(500);await shot('ways');assert.ok(await p.evaluate(()=>document.body.classList.contains('raising')));const ways=await p.evaluate(()=>[...document.querySelectorAll('.way')].filter(e=>!e.hidden).map(e=>{const b=e.getBoundingClientRect();return [b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight,b.x+b.width/2,b.y+b.height/2]}));assert.equal(ways.length,5);assert.ok(ways.every(q=>q[0]),'the five fit');await p.touchscreen.tap(ways[4][1],ways[4][2]);assert.equal(await tool(),11);assert.equal(await p.evaluate(()=>game.w.s.raise),2);assert.ok(!await p.evaluate(()=>game.wheel.open));await p.evaluate(()=>game.w.equip(2))
   // Matter has four sides, and shows only those.
   await p.tap('#spells');await p.waitForTimeout(260);await p.tap('[aria-label="Elements"]');await p.waitForTimeout(700);await shot('matter');const sides=await p.evaluate(()=>[...document.querySelectorAll('.way')].filter(e=>!e.hidden).map(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight}));assert.deepEqual(sides,[true,true,true,true]);await p.tap('.way[aria-label="Water"]');assert.ok(await p.evaluate(()=>game.w.s.matter===1&&!game.wheel.open));await p.evaluate(()=>{game.w.equip(2);tick(.1)})
   // A finger that stays down keeps the fire flowing, and charges the ball.
   const hit=await p.evaluate(()=>{const b=document.querySelector('#hit').getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}});await p.evaluate(()=>{tick(1);game.w.p.mana=100})
   await send('touchStart',[hit]);await p.evaluate(()=>tick(.7,game.input.state()));assert.ok(await p.evaluate(()=>game.w.cast?.on),'hold for the stream');await shot('stream');await send('touchEnd');await p.evaluate(()=>tick(.1));assert.ok(!await p.evaluate(()=>game.w.cast))
   await p.evaluate(()=>{game.w.equip(9);game.w.p.mana=100});await send('touchStart',[hit]);await p.evaluate(()=>tick(1.2,game.input.state()));assert.ok(await p.evaluate(()=>game.w.cast?.charge>.4),'hold to charge');await shot('ball');await send('touchEnd');await p.evaluate(()=>tick(.1));assert.ok(await p.evaluate(()=>game.w.bolts.some(b=>b.heavy&&b.charge>.4)));await p.evaluate(()=>tick(3))
   await p.tap('#spells');await p.waitForTimeout(260);await p.touchscreen.tap(width*.3,height*.3);assert.ok(!await p.evaluate(()=>game.wheel.open),'touching the world closes it')
  }else{await p.keyboard.press('8');assert.equal(await tool(),7);await p.keyboard.press('4');assert.equal(await tool(),3)}
  await p.evaluate(()=>{game.w.s.magic=false;game.w.equip(0);tick(.05)});assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.spell:not(.locked)')].map(e=>e.getAttribute('aria-label'))),['Weapons','Tools'])
  console.log('PASS',name);await p.context().close()
 }
}finally{await b.close()}
