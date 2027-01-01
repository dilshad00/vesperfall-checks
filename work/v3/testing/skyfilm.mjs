// Films the sky for a look at its movement: node testing/skyfilm.mjs <folder>
import {launch,pageFor} from './look.mjs'
import fs from 'node:fs'
const out=process.argv[2],from=+process.argv[3]||0,to=+process.argv[4]||360;fs.mkdirSync(out,{recursive:true})
const b=await launch()
try{
 const p=await pageFor(b,{width:+(process.env.W||768),height:+(process.env.H||432),file:'dist/skytest.html'});await p.waitForFunction('window.inspectFrame||window.errorMessage')
 await p.evaluate(()=>{window.inspectFrame('sky_0_40_40_180_10_up');const {w}=lab;w.folk=[];w.p.broom.mode=1})
 for(let k=0;k<to;k++){
  // 0-119 flying a wide turn, 120-239 the weather closes in, 240-359 evening to night
  const data=await p.evaluate(([k,show])=>{
   const {w,r,draw}=lab,n=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
   w.s.weather={kind:'clear',until:1e9,count:0}
   if(k===240){w.warp(0,30,Math.PI*1.35,-.1);w.p.view=1;w.broom();for(let i=0;i<70;i++){w.step(1/60,{up:true});}}
   const fly=k<120;for(let i=0;i<2;i++)w.step(1/60,{z:fly?.8:0,x:fly?.32:0,up:!fly&&k<130||k>240&&k<262})
   if(!fly){const g=w.land.floor(w.p.x,w.p.z);w.p.pitch+=(-.12-w.p.pitch)*.1}else w.p.pitch=-.02
   const s=k<240?n(128,205,k):0;Object.assign(w.air,{storm:s,rain:n(165,215,k)*(k<240?1:0),fog:.3*s,wet:s,flash:k===212||k===214?1:k===213?.3:0})
   // The clouds are shown faster than in the game in the second and third part.
   if(k>=120)w.s.time+=.35
   w.s.clock=k<240?10+k*.004:16.8+(k-240)*.045;w.s.night=w.s.clock>20.2;if(!show)return null
   const h=w.s.clock,night=h>12?n(19.1,21,h):0;const d=document.querySelector('canvas');window.nightNow=night;lab.film(night);return d.toDataURL('image/jpeg',.93).split(',')[1]},[k,k>=from])
  if(data)fs.writeFileSync(out+'/f'+String(k).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'))
 }
}finally{await b.close()}
