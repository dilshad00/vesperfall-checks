// What one step of the world costs, part by part, by day and by night, without a profiler: node testing/sim.mjs testing/lagmap.js
import {World} from '../world'
import {setHour} from '../days'
import {PI} from '../core'
const run=(hour,f,x=0,z=14)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,hour);w.forgiving=true;w.warp(x,z,PI,.1);const calm=()=>{w.halt=0;w.p.hp=100;w.s.weather={kind:'clear',until:1e9,count:0};f?.(w)};for(let k=0;k<240;k++){calm();w.step(1/60)}const T=[];for(let k=0;k<600;k++){calm();const t=performance.now();w.step(1/60);T.push(performance.now()-t)}T.sort((a,b)=>a-b);return [T.reduce((a,b)=>a+b)/600,T[300],T[570],w]}
const show=(n,[m,md,w])=>console.log(n.padEnd(34),'mean',m.toFixed(2),'median',md.toFixed(2),'worst 5%',w.toFixed(2))
const full=run(11);show('day, Bellwick',full);show('night, Bellwick',run(23.5));show('day, nobody there',run(11,w=>{w.folk=[]}));show('day, no animals',run(11,w=>{w.beasts=[]}));show('day, neither',run(11,w=>{w.folk=[];w.beasts=[]}));show('day, loose things asleep',run(11,w=>{for(const b of w.loose.bodies)b.sleep=true}));show('day, Harrow Farm',run(11,null,57,34))
const w=full[3];console.log('people',w.folk.length,'awake things',w.loose.bodies.filter(b=>!b.sleep).length,'of',w.loose.bodies.length,'animals',w.beasts.length,'logs',w.timber.bodies.length)
