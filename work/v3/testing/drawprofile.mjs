// Which parts of the script draw the picture, in a real browser: node testing/drawprofile.mjs [x z yaw] [test page]
import {launch,pageFor} from './look.mjs'
const [x='0',z='12',yaw='180',file='dist/test.html']=process.argv.slice(2),b=await launch()
try{
 const p=await pageFor(b,{width:480,height:270,file});p.setDefaultTimeout(300000);await p.waitForFunction('window.inspectFrame||window.errorMessage')
 await p.evaluate(([x,z,yaw])=>{window.inspectFrame(`view_${x}_${z}_${yaw}_10_.03`);const {w,r}=lab;w.p.posing=false;w.p.view=1;r.configure('fine');r.lazy=true;for(let k=0;k<12;k++){w.halt=0;w.step(1/60);lab.film(undefined)}},[x,z,yaw])
 const c=await p.context().newCDPSession(p);await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:200});await c.send('Profiler.start')
 const T=await p.evaluate(()=>{const {w,r}=lab,T=[];for(let k=0;k<60;k++){w.halt=0;w.p.yaw+=.004;w.updateLook();w.step(1/60);const t=performance.now();lab.film(undefined);T.push(performance.now()-t)}T.sort((a,b)=>a-b);return {median:T[30],calls:r.calls,tris:r.tris,list:r.list.length}})
 const {profile}=await c.send('Profiler.stop'),by=new Map(profile.nodes.map(n=>[n.id,n])),up=new Map();for(const n of profile.nodes)for(const k of n.children||[])up.set(k,n.id)
 const name=n=>(n.callFrame.functionName||'?')+'@'+n.callFrame.columnNumber,own=new Map(),all=new Map();profile.samples.forEach((id,i)=>{const d=profile.timeDeltas[i];own.set(name(by.get(id)),(own.get(name(by.get(id)))||0)+d);const s=new Set();for(let q=id;q!=null;q=up.get(q)){const k=name(by.get(q));if(!s.has(k)){s.add(k);all.set(k,(all.get(k)||0)+d)}}})
 const show=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,t])=>k+' '+(t/60000).toFixed(2)).join('\n  ');console.log('PASS',JSON.stringify(T));console.log('own ms per picture:\n  '+show(own,26));console.log('with all they call:\n  '+show(all,40))
}finally{await b.close()}
