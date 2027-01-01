// The traveller's own map: it grows with every step, names come when a place is reached.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {sitesAround} from '../beyond'
import {frame,foundSites} from '../atlas'
import {trail} from '../layout'
const w=new World();w.p.mount=false;w.s.safe=true;for(let i=0;i<100;i++)w.step(1/60);assert.ok(!w.s.atlas?.seen?.length,'the Vale itself is on the old map')
const q=sitesAround(-200,1200,2400).filter(q=>q.kind==='hamlet'&&q.way==='south').sort((a,b)=>a.z-b.z)[0];for(let z=130;z<q.z;z+=60){w.warp(trail(z),z);w.folk=[];for(let i=0;i<46;i++)w.step(1/60)}
w.warp(q.x+2,q.z+q.R*.6);for(let i=0;i<60;i++)w.step(1/60);assert.ok(w.s.atlas.seen.length>3);assert.ok(foundSites(w.s).some(o=>o.id===q.id),'found');const back=new World(JSON.parse(w.snapshot()));assert.deepEqual(back.s.atlas,w.s.atlas)
const f=frame(w.s,w.p,2.2),[x,y]=f.at(q.x,q.z);assert.ok(x>.02&&x<.98&&y>.02&&y<.98,'off the page '+x+' '+y);console.log('PASS',w.s.atlas.seen.length,'stretches drawn,',foundSites(w.s).map(o=>o.name).join(', '))
