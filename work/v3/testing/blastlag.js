// What an explosion in the village costs, second by second, and where the time goes: node testing/sim.mjs testing/blastlag.js [sun|ball] [seconds]
import * as inspector from 'node:inspector'
import {World} from '../world'
import {setHour} from '../days'
import {v,PI} from '../core'
import {sunfall} from '../sunfall'
import {explode} from '../blast'
import {lend} from './second'
import {millHere} from '../millhand'
const what=process.argv[3]||'sun',sec=+(process.argv[4]||9),w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,11);w.forgiving=true;w.warp(4,30,PI,.1)
const calm=()=>{w.halt=0;w.p.hp=100;w.s.weather={kind:'clear',until:1e9,count:0}};for(let k=0;k<900;k++){calm();w.step(1/60)}
const second=lend(w),far=process.argv[5]==='one'?null:millHere(2);w.loose.hand.test=true;const base=[];for(let k=0;k<120;k++){calm();const t=performance.now();w.step(1/60);base.push(performance.now()-t)}
const s=new inspector.Session();s.connect();const post=(m,p)=>new Promise((y,n)=>s.post(m,p,(e,r)=>e?n(e):y(r)));await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:500});await post('Profiler.start')
const T0=performance.now(),t0=T0,hit=()=>{const x=2,z=2,y=w.land.floor(x,z)+.4;what==='sun'?sunfall(w,v(x,y,z),1):explode(w,v(x,y,z),1.3)};hit();console.log('the blow itself',(performance.now()-t0).toFixed(0),'ms')
const T=[];let worst=0,from=0;for(let k=0;k<sec*60;k++){calm();second();const m0=far?.ms||0,t=performance.now();w.step(1/60);T.push(performance.now()-t-((far?.ms||0)-m0));if(T[k]>worst){worst=T[k];from=t}far?.tick()}
const Z0=performance.now(),{profile:P}=await post('Profiler.stop'),by=new Map(P.nodes.map(n=>[n.id,n])),up=new Map;for(const n of P.nodes)for(const c of n.children||[])up.set(c,n.id);const own=new Map,all=new Map,peak=new Map,first=new Map,add=(m,k,v)=>m.set(k,(m.get(k)||0)+v);let clock=0;const lead=(P.endTime-P.startTime)/1e3-(Z0-T0);P.samples.forEach((id,i)=>{const dt=P.timeDeltas[i],N=q=>{const c=by.get(q).callFrame;return (c.functionName||'?')+':'+c.lineNumber};add(own,N(id),dt);const at=T0+(clock+=dt)/1e3-lead,mine=at>=from&&at<=from+worst+1,early=at<=T0+1200;const seen=new Set;for(let q=id;q!=null;q=up.get(q)){const n=N(q);if(!seen.has(n)){seen.add(n);add(all,n,dt);if(mine)add(peak,n,dt);if(early)add(first,n,dt)}}})
const show=(m,a,n)=>[...m].sort((p,q)=>q[1]-p[1]).slice(a,n).map(([k,v])=>k+' '+(v/1e3/T.length).toFixed(2)).join(' · ')
console.log('before',(base.reduce((a,b)=>a+b)/base.length).toFixed(1),'ms a step; after, second by second:',Array.from({length:sec},(_,i)=>{const q=T.slice(i*60,i*60+60);return (q.reduce((a,b)=>a+b)/60).toFixed(1)+' (most '+Math.max(...q).toFixed(0)+')'}).join('  '))
console.log(far?'wreckage on the second core, which works '+(far.ms/T.length).toFixed(2)+' ms a step':'all on one core');console.log('things',w.loose.bodies.length,'awake',w.loose.live?.length,'logs',w.timber.bodies.length,'awake',w.timber.bodies.filter(b=>!b.sleep).length,'fires',w.fires?.size,'dirt cells',w.land.dirt.active.length,'fallen',w.folk.filter(a=>a.fall&&!a.fall.rest).length)
console.log('the worst step '+worst.toFixed(0)+' ms, '+((from-T0)/1e3).toFixed(2)+' s after:',[...peak].sort((a,b)=>b[1]-a[1]).slice(2,26).map(([k,v])=>k+' '+(v/1e3).toFixed(0)).join(' · '),'\nthe first 1.2 s:',[...first].sort((a,b)=>b[1]-a[1]).slice(2,40).map(([k,v])=>k+' '+(v/1e3).toFixed(0)).join(' · '));console.log('PASS\nwith all they call:',show(all,3,60),'\nown:',show(own,0,34));process.exit(0)
