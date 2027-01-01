// How evenly the start screen runs, and the first seconds of the game: node testing/startscreen.mjs [page]
import {launch} from './look.mjs'
import {pathToFileURL} from 'node:url'
const b=await launch(),p=await b.newPage({viewport:{width:800,height:380}});p.setDefaultTimeout(80000);p.on('pageerror',e=>console.log('PAGE ERROR',e.message));p.on('console',m=>m.type()==='error'&&console.log('ERR',m.text().slice(0,300)))
const t0=Date.now();await p.goto(pathToFileURL(process.argv[2]||'dist/index.html').href,{timeout:80000});await p.waitForFunction(()=>!document.getElementById('home').hidden);console.log('title after',((Date.now()-t0)/1000).toFixed(1),'s')
const watch=ms=>p.evaluate(ms=>new Promise(done=>{const l=[];let a=performance.now(),s=a;const f=n=>{l.push(n-a);a=n;n-s<ms?requestAnimationFrame(f):(l.sort((x,y)=>y-x),done('mean '+(l.reduce((x,y)=>x+y)/l.length|0)+' ms, worst '+l.slice(0,4).map(x=>x|0).join(' ')+', over 150 ms: '+l.filter(x=>x>150).length+' of '+l.length))};requestAnimationFrame(f)}),ms)
console.log('start screen  ',await watch(+(process.env.HOME_MS||9000)));const t1=Date.now();await p.locator('#enter').dispatchEvent('click');await p.waitForFunction(()=>!document.getElementById('hud').hidden);console.log('entered after ',Date.now()-t1,'ms');console.log('first seconds ',await watch(9000));await p.screenshot({path:'shots/first.png'});await b.close()
