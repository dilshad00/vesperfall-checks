// The shortcuts in the cheat menu: node testing/sim.mjs testing/valecheats.js
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {valeDeeds} from '../valecheats'
import {casesOf} from '../law'
import {census} from '../growth'
import {PI} from '../core'
const w=new World();w.p.mount=false;w.s.safe=true;w.warp(0,14,PI,0);w.s.weather={kind:'clear',until:1e9,count:0};const go=t=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.step(1/60)}},deed=t=>valeDeeds.find(d=>d[0]===t)[1](w);go(1)
deed('Somebody commits a crime');assert.ok(w.folk.some(a=>a.plot));go(1);deed('A wedding today');assert.ok(w.s.wedding);go(2);deed('Found a new village');assert.equal(w.s.villages.length,1);const a=census(w.s).total;deed('A family arrives');go(1);assert.ok(census(w.s).total>a-1);const t=Date.now();deed('Let ten years pass');const ms=Date.now()-t;go(2);const c=census(w.s);assert.ok(c.houses>=2,'houses '+c.houses);for(const q of ['The next hearing begins','The next execution begins'])deed(q);void casesOf;console.log('PASS cheats: ten years in',ms,'ms,',JSON.stringify(c))
