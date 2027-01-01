// The map page on a phone: node testing/mapshot.mjs <name> <width> <height>
import {launch} from './look.mjs'
import {pathToFileURL} from 'node:url'
const [n='map',W=900,H=405]=process.argv.slice(2),b=await launch(),c=await b.newContext({viewport:{width:+W,height:+H},hasTouch:true,isMobile:true,deviceScaleFactor:1.6}),p=await c.newPage();await p.goto(pathToFileURL('dist/test.html').href,{timeout:90000});await p.waitForFunction(()=>window.game&&!document.getElementById('home').hidden,null,{timeout:80000});await p.evaluate(()=>{game.play();const w=game.w;w.p.mount=false;w.warp(0,30,Math.PI);game.open('book',{go:'map'})});await p.waitForTimeout(1800);await p.screenshot({path:'shots/'+n+'.jpg',type:'jpeg',quality:92,timeout:60000});await b.close()
