// The start screen prepares everything: node testing/ready.mjs [page] . How long, what stands ready, and how even the first seconds are.
import {launch} from './look.mjs'
import {pathToFileURL} from 'node:url'
const b=await launch(),p=await b.newPage({viewport:{width:800,height:380}});p.setDefaultTimeout(230000);let bad=0;p.on('pageerror',e=>{bad++;console.log('PAGE ERROR',e.message)});p.on('console',m=>m.type()==='error'&&console.log('ERR',m.text().slice(0,300)))
const t0=Date.now(),s=()=>((Date.now()-t0)/1000).toFixed(1)+' s';await p.goto(pathToFileURL(process.argv[2]||'dist/index.html').href,{timeout:100000});await p.waitForFunction(()=>!document.getElementById('home').hidden);console.log('title after',s())
await p.waitForFunction(()=>!document.getElementById('ahead').hidden,null,{timeout:60000});console.log('bar:',await p.evaluate(()=>document.getElementById('aheadWord').textContent),s());await p.screenshot({path:'shots/ready_bar.png'})
// Whoever is in a hurry taps at once: the journey begins by itself as soon as it can.
await p.click('#enter');await p.waitForTimeout(300);console.log('tapped:',await p.evaluate(()=>document.getElementById('aheadWord').textContent),s())
await p.waitForFunction(()=>!document.getElementById('hud').hidden);console.log('playing after',s());const gaps=await p.evaluate(()=>new Promise(y=>{const l=[];let a=performance.now(),n=a+9000;const f=t=>{const q=performance.now();l.push(q-a);a=q;q<n?requestAnimationFrame(f):y(l)};requestAnimationFrame(f)}));gaps.sort((a,b)=>a-b);console.log('pictures',gaps.length,'median',gaps[gaps.length>>1].toFixed(0),'ms, longest',gaps.slice(-4).map(x=>x.toFixed(0)).join(' '))
await p.screenshot({path:'shots/ready_play.png'});if(bad)throw Error(bad+' errors');console.log('PASS ready');await b.close()
