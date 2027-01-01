// People from parts, body types, children and painted clothes: node testing/sim.mjs testing/crowd.js [looks|life]
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {looks,buildBody} from '../body'
import {crowd,childOf,grownFrom,stranger,SMALL} from '../crowd'
import {SHAPES,widthAt} from '../shapes'
import {SHEETS} from '../wear'
import {ARMS,painted} from '../arms'
import {fit} from '../artist'
import {stepKin,isChild} from '../kin'
import {PI} from '../core'
const part=process.argv[3]||'',on=k=>!part||part===k
if(on('looks')){
 // Everybody can be built; every triangle lies on one sheet; nothing is off the picture.
 let n=0,most=0;const t0=Date.now()
 for(const role of Object.keys(looks)){
  if(role.includes('_'))continue
  const m=buildBody(role,1),V=m.v,I=m.i,sheet=i=>Math.floor(V[i*12+9]/100+.0005);n++;most=Math.max(most,I.length/3)
  for(let i=0;i<V.length;i++)if(!Number.isFinite(V[i]))assert.fail(role+' has a broken point')
  let clothed=0;for(let t=0;t<I.length;t+=3){const a=sheet(I[t]),b=sheet(I[t+1]),c=sheet(I[t+2]);assert.ok(a===b&&b===c,role+' mixes sheets '+[a,b,c]);assert.ok(a>=0&&a<=SHEETS.length,role+' sheet '+a);if(a)clothed++}
  assert.ok(clothed>I.length/3*.25,role+' wears nothing painted')
  for(let i=0;i<V.length/12;i++)if(sheet(i)){const o=i*12;assert.ok(Math.abs(V[o+6])<2.6&&V[o+7]>-.2&&V[o+7]<2.1,role+' lies off the sheet '+V[o+6].toFixed(2)+' '+V[o+7].toFixed(2))}
 }
 console.log('PASS looks:',n,'people, at most',most,'triangles on the street,',((Date.now()-t0)/n).toFixed(0),'ms each')
 // Bodies differ where they should, shoulders stay on the skeleton.
 for(const q of Object.values(SHAPES))assert.ok(Math.abs(widthAt(q,1)-1)<1e-6)
 const girth=shape=>{const f=fit({...looks.farmer,shape,seed:5});let w=0;for(let i=0;i<f.P.length;i+=3)if(Math.abs(f.P[i+1]-1.12)<.03&&[0,1,29].includes(f.zone[i/3]))w=Math.max(w,Math.abs(f.P[i]));return w}
 const g=['lean','usual','stout','heavy'].map(girth);assert.ok(g[0]<g[1]&&g[1]<g[2]&&g[2]<g[3],g.map(x=>x.toFixed(3)).join());console.log('PASS body types: waists',g.map(x=>(x*200).toFixed(0)+' cm').join(', '))
 const seen=new Set(Object.values(crowd).map(o=>[o.skin,o.hair,o.tunic,o.vest,o.style,o.shape].join()));assert.ok(seen.size>=Object.keys(crowd).length-1,'twins among the strangers')
 for(const k of Object.keys(ARMS)){const m=painted(k);assert.ok(m.i.length&&m.v.length);for(let o=0;o<m.v.length;o+=12)if(m.v[o+9]>=1300)assert.ok(m.v[o+6]>0&&m.v[o+6]<1&&m.v[o+7]>.888&&m.v[o+7]<1.0001,k+' off the picture '+m.v[o+6]+' '+m.v[o+7])}console.log('PASS arms lie on their pictures')
}
if(on('life')){
 for(const girl of [true,false])for(let u=0;u<1;u+=.2){const k=childOf(looks,'maud' in looks?'maud':'goodwife','farmer',girl,u);assert.equal(!!looks[k].female,girl);assert.ok(looks[k].young);const a=grownFrom(looks,k,u);assert.equal(!!looks[a].female,girl);assert.ok(!looks[a].young&&!looks[a].age)}
 assert.ok(looks[stranger(true,true,.5)].age&&looks[stranger(true,true,.5)].female&&!looks[stranger(false,false,.99)].female)
 const w=new World();w.p.mount=false;w.s.safe=true;w.warp(0,4,PI,.02);const pip=w.s.actors.find(a=>a.id==='pip');assert.equal(pip.role,'kidpip');assert.ok(looks[pip.role].young)
 w.s.day=(w.s.day||0)+4;stepKin(w);assert.ok(!isChild(w.s,pip));assert.equal(pip.role,SMALL.kidpip)
 const kid={id:'kid9',name:'Ada',role:'kid4',born:-999,grown:true,walks:true,hp:100,seed:3,parents:['wat','maud'],home:{x:0,z:0},memory:[],x:0,z:0,y:0,zone:0};w.s.actors.push(kid);stepKin(w);assert.ok(/^far\d\d$/.test(kid.role)&&looks[kid.role].female,kid.role)
 console.log('PASS life: children take after their parents and grow up with a new face')
}
