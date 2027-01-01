// What the start costs: node testing/boot.mjs [page]. Self time by function, and the long stretches.
import {launch} from './look.mjs'
import {pathToFileURL} from 'node:url'
const b=await launch(),p=await b.newPage({viewport:{width:800,height:380}});p.setDefaultTimeout(110000);const c=await p.context().newCDPSession(p);await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:1000});await c.send('Profiler.start')
const t0=Date.now();await p.goto(pathToFileURL(process.argv[2]||'dist/test.html').href,{timeout:100000,waitUntil:'commit'});await p.waitForFunction(()=>!document.getElementById('home').hidden,null,{polling:50});console.log('title after',((Date.now()-t0)/1000).toFixed(1),'s')
const {profile}=await c.send('Profiler.stop'),self=new Map(),tot=new Map(),N=new Map(profile.nodes.map(n=>[n.id,n])),up=new Map();for(const n of profile.nodes)for(const k of n.children||[])up.set(k,n.id);const name=n=>n.callFrame.functionName+' '+n.callFrame.lineNumber+':'+n.callFrame.columnNumber;let last=profile.startTime
profile.samples.forEach((id,i)=>{const d=profile.timeDeltas[i]/1000;let n=N.get(id);self.set(name(n),(self.get(name(n))||0)+d);const seen=new Set();for(let k=id;k;k=up.get(k)){const m=name(N.get(k));if(!seen.has(m)){seen.add(m);tot.set(m,(tot.get(m)||0)+d)}}})
const top=(m,k)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,k).map(([n,t])=>t.toFixed(0).padStart(6)+' '+n).join('\n');console.log('self\n'+top(self,16)+'\ntotal\n'+top(tot,44));await b.close()
