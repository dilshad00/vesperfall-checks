// The map page on a phone, with a new village, new houses and a ruin on it: node testing/mapshot.mjs <name> <width> <height>
import {launch} from './look.mjs'
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
if(process.env.GITHUB_ACTIONS)execFileSync(process.execPath,['build.mjs','--test'],{stdio:'inherit'})
const [n='map',W=900,H=405]=process.argv.slice(2),b=await launch(),c=await b.newContext({viewport:{width:+W,height:+H},hasTouch:true,isMobile:true,deviceScaleFactor:2.5}),p=await c.newPage(),bad=[];p.on('pageerror',e=>bad.push(e.message));p.setDefaultTimeout(80000);await p.goto(pathToFileURL('dist/test.html').href,{timeout:90000});await p.waitForFunction(()=>window.game&&!document.getElementById('home').hidden,null,{timeout:80000})
const shot=k=>p.screenshot({path:'shots/'+n+k+'.jpg',type:'jpeg',quality:92,timeout:60000})
await p.evaluate(()=>{game.play();const w=game.w,s=w.s;w.p.mount=false;s.safe=true;w.warp(0,30,Math.PI);game.testFreeze=true;const t=[0,0,0,0,0,0,1,1,1,1,2,2,2];s.atlas={seen:t.flatMap((_,i)=>['0,'+i,'-1,'+i]),found:[]}
 s.villages=[{id:'v1',name:'Ashford',x:-34,z:196,at:0}];s.built=[];const put=(x,z,stage,v,i)=>s.built.push({id:'built'+i,x,z,angle:Math.PI/2*(i%4),type:['wood3','wood1','wood2'][i%3],title:'x',owner:'orr',stage,...(v?{village:v}:{})})
 ;[[-46,186,10],[-20,184,10],[-50,204,10],[-18,206,5],[-33,214,2]].forEach(([x,z,t],i)=>put(x,z,t,'v1',i));put(26,20,10,null,5);put(-20,34,10,null,6);s.ruins={...(s.ruins||{}),'0built1':{lost:[],fallen:1,at:0}};game.open('book',{go:'map'})});await p.waitForTimeout(6000);await shot('1')
const go=(x,z,k)=>p.evaluate(([x,z,k])=>{const b=game.pages.book,f=b.sheetOf;const [u,v]=f.spot(x,z);b.lens.go(u,v,b.near(k),true)},[x,z,k]);await p.evaluate(()=>game.pages.book.lens.go(.5,.5,1,true));await p.waitForTimeout(900);await shot('2');await go(-34,198,4.6);await p.waitForTimeout(1500);await shot('3');await go(4,0,4.4);await p.waitForTimeout(1500);await shot('4')
const q=await p.evaluate(()=>({swap:!!document.querySelector('.swap'),fine:[...document.querySelectorAll('.chart canvas')].map(c=>[c.width,c.height,c.hidden]),pins:[...document.querySelectorAll('.pin')].map(b=>b.textContent).join()}));assert.ok(!q.swap&&/Ashford/.test(q.pins)&&/Alderwick/.test(q.pins)&&/Bellwick/.test(q.pins));assert.ok(q.fine.some(c=>!c[2]&&c[0]>1200),'not drawn anew '+JSON.stringify(q.fine));assert.deepEqual(bad,[]);console.log('PASS map',JSON.stringify(q.fine));await b.close()
