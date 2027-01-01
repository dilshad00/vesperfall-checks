// Who is hurt during a rescue, and by what; and how each step on the way looks: node testing/sim.mjs testing/raftlog.js [seconds]
import {World} from '../world'
import {setHour} from '../days'
import {PI,hypot} from '../core'
const w=new World();w.p.mount=false;w.s.safe=true;setHour(w.s,10);w.warp(0,14,PI,.2);w.silent=false
const old=w.damage.bind(w);w.damage=(a,n,why,...r)=>{const e=new Error().stack.split('\n').slice(2,6).map(l=>l.trim().split(' ')[1]).join('<');if(a.hp>0&&n>0)console.log(w.s.time.toFixed(1),'HURT',a.id,'hp',Math.round(a.hp),'by',n.toFixed?.(0),why,a.flood?.job,e);return old(a,n,why,...r)}
for(let k=0;k<30;k++)w.step(1/30)
w.s.weather={kind:'storm',until:1e9,count:0};w.flood.soak=1;w.flood.rise=.28;w.flood.rush=1.9;const last=new Map(),jump=[]
for(let k=0;k<+(process.argv[3]||110)*30;k++){w.halt=0;w.beasts=[];w.p.hp=100;w.p.x=0;w.p.z=14;w.p.y=w.land.floor(0,14);w.p.vx=w.p.vz=0;const at=new Map(w.folk.map(a=>[a.id,[a.x,a.y,a.z]]));w.step(1/30);for(const a of w.folk)if(a.flood){const p=at.get(a.id),d=p?hypot(a.x-p[0],a.z-p[2]):0,h=p?Math.abs(a.y-p[1]):0;if(d>.3||h>.3)jump.push([w.s.time.toFixed(1),a.id,a.action,'moved',d.toFixed(2),h.toFixed(2),a.flood.job].join(' '));const t=a.flood.job+'/'+a.task;if(last.get(a.id)!==t&&/aboard|raft|roof/.test(t)){last.set(a.id,t);console.log(w.s.time.toFixed(1),a.id,t,a.action)}}}
console.log('PASS jumps',jump.length,'\n '+jump.slice(0,14).join('\n '),'\n saved',w.s.deluge.saved,'riders',w.s.deluge.raft?.riders)
