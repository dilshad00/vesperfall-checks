// Two paintings one after the other, as in the book: does the graphics context live, how long does each take? painttwice.mjs <lush|classic>
import {execSync} from 'node:child_process'
import {launch} from './look.mjs'
import {pathToFileURL} from 'node:url'
const [way='lush']=process.argv.slice(2);execSync('node build.mjs --test',{stdio:'ignore'})
const b=await launch(),c=await b.newContext({viewport:{width:900,height:405},hasTouch:true,isMobile:true,deviceScaleFactor:1.6}),p=await c.newPage();p.setDefaultTimeout(300000);p.on('pageerror',e=>console.log('PAGE ERROR',e.message));p.on('console',m=>/lost|error|CONTEXT|WebGL/i.test(m.text())&&console.log('console',m.text().slice(0,200)))
await p.goto(pathToFileURL('dist/test.html').href);await p.waitForFunction(()=>window.game&&!document.getElementById('home').hidden);const say=(f,a)=>p.evaluate(f,a)
await say(w=>{game.option('grass',w);game.option('leaves',w);game.canvas?.addEventListener('webglcontextlost',()=>console.log('context lost'));document.querySelector('canvas').addEventListener('webglcontextlost',()=>console.log('context lost'));game.play();const q=game.w;q.p.mount=false;q.s.safe=true;q.s.clock=10;q.warp(0,30,Math.PI)},way);await p.waitForTimeout(3000)
let ok=true
for(let i=1;i<=3;i++){
 const t=Date.now();await say(()=>{game.pose()});await p.waitForTimeout(1500);await say(()=>document.querySelector('#paintIt').click())
 let s;for(let k=0;k<50;k++){await p.waitForTimeout(3000);s=await say(()=>({panel:game.panel,want:!!game.wantPicture,lost:!!game.r.lost,gone:game.r.gl.isContextLost(),frame:game.r.frame,art:game.pages.book.art.length,busy:!!game.pages.book.busy,err:game.r.gl.getError()}));if(s.art>=i&&!s.busy||s.gone)break}
 console.log(way,'painting',i,((Date.now()-t)/1000).toFixed(0)+' s',JSON.stringify(s));if(s.art<i){ok=false;break}await say(()=>game.close());await p.waitForTimeout(1500)
}
console.log(ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)
