// The Vale left to itself, everything on: node testing/sim.mjs testing/valelife.js <start hour> <minutes> [save file]
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {World} from '../world'
import {gameHours} from '../decay'
import {casesOf} from '../law'
import {census} from '../growth'
import {PI} from '../core'
const h=+(process.argv[3]||9),min=+(process.argv[4]||3),file=process.argv[5];let w=new World(file?JSON.parse(fs.readFileSync(file,'utf8')):undefined);w.p.mount=false;w.s.safe=true;w.s.clock=h;w.warp(...(h%3===0?[0,14]:h%3===1?[-60,30]:[2,-90]),PI,0)
// A few more rogues than usual, and a short wait between crimes.
for(const a of w.s.actors)if(['jonas','dob','colm','hollis','garth'].includes(a.id))a.nature=-.8
const seen=new Set();let said=0,err=0;const old=console.error;console.error=(...q)=>{err++;old(...q)}
for(let k=0;k<min*3600;k++){w.s.crimeAt=Math.min(w.s.crimeAt??1e9,gameHours(w.s)+1.5);w.halt=0;w.step(1/60)
 for(const c of casesOf(w.s))seen.add(c.kind+' '+c.phase);if(k%600===0)for(const a of w.folk){assert.ok([a.x,a.z,a.y,a.yaw].every(Number.isFinite),a.id+' is nowhere: '+a.task);if(a.law)assert.ok(casesOf(w.s).some(c=>c.id===a.law.id),a.id+' has a part in nothing');said++}
 if(k%5400===5399){const s=w.snapshot();w=new World(JSON.parse(s));w.s.safe=true}}
assert.equal(err,0);assert.ok(!w.faults?.size,[...(w.faults||[])].join());console.log('PASS vale from',h,'h,',min,'min',file?'(old save)':'','|',JSON.stringify(census(w.s).towns),'|',[...seen].join(', '))
