// The slowest single steps and what they were busy with: node testing/sim.mjs testing/lagsteps.js [seconds]
import * as inspector from 'node:inspector'
import {World} from '../world'
import {setHour} from '../days'
import {PI} from '../core'
const sec=+(process.argv[3]||30),w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,11);w.forgiving=true;w.warp(0,14,PI,.1)
const calm=()=>{w.halt=0;w.p.hp=100;w.s.weather={kind:'clear',until:1e9,count:0}}
for(let k=0;k<1500;k++){calm();w.step(1/60)}
const s=new inspector.Session();s.connect();const post=(m,p)=>new Promise((y,n)=>s.post(m,p,(e,r)=>e?n(e):y(r)))
await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:250});await post('Profiler.start')
const T=[];for(let k=0;k<sec*60;k++){calm();const a=process.hrtime.bigint();w.step(1/60);const b=process.hrtime.bigint();T.push([Number(a)/1e3,Number(b)/1e3])}
const {profile:P}=await post('Profiler.stop'),by=new Map(P.nodes.map(n=>[n.id,n])),up=new Map;for(const n of P.nodes)for(const c of n.children||[])up.set(c,n.id)
const D=T.map(([a,b])=>(b-a)/1e3),order=D.map((d,i)=>i).sort((i,j)=>D[j]-D[i]),slow=new Set(order.slice(0,T.length*.1|0));let t=P.startTime,i=0;const S=new Map,Q=new Map;let ns=0,nq=0
P.samples.forEach((id,k)=>{t+=P.timeDeltas[k];while(i<T.length-1&&t>T[i][1])i++;if(t<T[i][0])return;const m=slow.has(i)?(ns+=P.timeDeltas[k],S):(nq+=P.timeDeltas[k],Q),seen=new Set;for(let q=id;q!=null;q=up.get(q)){const c=by.get(q).callFrame,n=c.functionName+':'+c.lineNumber;if(!seen.has(n)){seen.add(n);m.set(n,(m.get(n)||0)+P.timeDeltas[k])}}})
const show=(m,n,c)=>[...m].sort((a,b)=>b[1]-a[1]).slice(3,45).map(([k,v])=>k+' '+(v/1e3/c).toFixed(2)).join(' · ')
const O=[...D].sort((a,b)=>a-b);console.log('PASS steps mean',(D.reduce((a,b)=>a+b)/D.length).toFixed(2),'median',O[O.length>>1].toFixed(2),'95 %',O[O.length*.95|0].toFixed(2),'most',O.at(-1).toFixed(1))
console.log('SLOW tenth:',show(S,ns,slow.size));console.log('OTHER:',show(Q,nq,T.length-slow.size));process.exit(0)
