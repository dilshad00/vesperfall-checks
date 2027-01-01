// Where the time of a game step goes: node testing/sim.mjs testing/steptime.js <walk|flood|broom> [seconds]
import {Session} from 'node:inspector'
import {World} from '../world'
import {setHour} from '../days'
import {v,PI,sin,cos} from '../core'
const [,,,what='walk',sec='12']=process.argv,w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,10);w.forgiving=true
const calm=()=>{w.halt=0;w.p.hp=100;if(what!=='flood'){w.s.weather={kind:'clear',until:1e9,count:0}}}
w.warp(0,14,PI,.1);for(let k=0;k<120;k++){calm();w.step(1/60)}
if(what==='flood'){w.s.weather={kind:'storm',until:1e9,count:0};w.air.rain=1;w.air.storm=1;w.flood.soak=1;w.flood.rise=1.3;for(let k=0;k<240;k++){calm();w.flood.rise=Math.max(w.flood.rise,1.3);w.step(1/60)}}
if(what==='broom'){w.p.mana=100;w.flyBroom?.();w.p.broom??={born:w.s.time,lean:.6,turn:0,eyes:0}}
const s=new Session();s.connect();const post=(m,p)=>new Promise((y,n)=>s.post(m,p,(e,r)=>e?n(e):y(r)))
await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:400});await post('Profiler.start')
const T=[];for(let k=0;k<+sec*60;k++){calm();if(what==='broom'){const a=k/60*.5;w.p.x=60*sin(a);w.p.z=10-60*cos(a);w.p.y=w.land.floor(w.p.x,w.p.z)+14;w.p.eye?.set(w.p.x,w.p.y+1.6,w.p.z)}const t=performance.now();w.step(1/60,what==='walk'?{z:Math.sin(k/200),x:.3}:{});T.push(performance.now()-t)}
const {profile}=await post('Profiler.stop'),own=new Map(),all=new Map(),by=new Map(profile.nodes.map(n=>[n.id,n])),dt=profile.timeDeltas,name=n=>n.callFrame.functionName||'(no name '+n.callFrame.lineNumber+')',up=new Map();for(const n of profile.nodes)for(const c of n.children||[])up.set(c,n.id)
profile.samples.forEach((id,i)=>{const n=by.get(id);own.set(name(n),(own.get(name(n))||0)+dt[i]);const seen=new Set();for(let q=id;q!=null;q=up.get(q)){const k=name(by.get(q));if(!seen.has(k)){seen.add(k);all.set(k,(all.get(k)||0)+dt[i])}}})
T.sort((a,b)=>a-b);const N=T.length,list=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,t])=>k+' '+(t/1000/N).toFixed(2)).join(' · ')
console.log('PASS',what,'mean',(T.reduce((a,b)=>a+b)/N).toFixed(2),'ms, median',T[N>>1].toFixed(2),', worst twentieth',T[N*.95|0].toFixed(2),', most',T[N-1].toFixed(1));console.log(' own:',list(own,16));console.log(' with all they call:',list(all,34));void v
process.exit(0)
