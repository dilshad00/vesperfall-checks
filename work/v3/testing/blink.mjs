// Does anything go dark for a moment while one hovers or drifts? Pictures in a
// row; counts what is much darker in one than in the pictures before and after.
//   node testing/blink.mjs <flood|castle>[-nolazy][-nosweep] [pictures] [test page]
import {launch,pageFor} from './look.mjs'
import fs from 'node:fs'
const [what='flood',N='90',file='dist/test.html']=process.argv.slice(2),b=await launch()
try{
 const p=await pageFor(b,{width:+(process.env.W||640),height:+(process.env.H||360),file});await p.waitForFunction('window.inspectFrame||window.errorMessage');p.setDefaultTimeout(400000)
 const out=await p.evaluate(({what,N})=>{
  const flood=what.startsWith('flood'),off=k=>what.includes(k);window.inspectFrame(flood?'deluge_street_60':'castle_a');const {w,r}=lab,g=r.gl,W=g.drawingBufferWidth,H=g.drawingBufferHeight
  r.lazy=!off("nolazy");w.p.mount=false;w.p.hp=1e9;w.s.weather={kind:'clear',until:1e9,count:0};if(w.air)w.air.rain=w.air.storm=0;const F=w.flood;if(flood&&F){F.rush=null;F.rise=Math.max(F.rise,1.3);F.hurry=0}
  const at=flood?[2.5,7,-9,Math.PI*.97,.5]:[0,16,8,Math.PI,.05];w.p.view=1;w.p.broom=null;w.warp(at[0],at[2],at[3],at[4]);
  const pin=k=>{w.p.x=at[0]+(flood?0:.012*k);w.p.z=at[2];w.p.y=at[1];w.p.vx=w.p.vz=w.p.vy=0;w.p.eye.set(w.p.x,at[1]+1.6,at[2]);w.p.yaw=at[3];w.p.pitch=at[4];w.updateLook()}
  const read=()=>{const a=new Uint8Array(W*H*4);g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,a);const l=new Uint8Array(W*H);for(let i=0;i<l.length;i++)l[i]=(a[i*4]*3+a[i*4+1]*6+a[i*4+2])/10;return l}
  const rows=[],pics=[],note=[];let q=[];for(let k=0;k<50;k++){w.halt=0;w.step(1/60);pin(0)}
  for(let k=0;k<N;k++){w.halt=0;w.step(1/60);pin(k);const s0=r.farAt?.frame;if(off("nosweep")&&r.farAt)r.townStage=w.town.revision+"/"+w.wilds.revision,r.farAt.frame=r.frame;lab.film(undefined);const l=read();q.push(l);note.push({cast:r.casting,sweep:r.farAt?.frame!==s0,far:F?.far.tiles.size,whole:F?.whole,rev:w.town.revision+'/'+w.wilds.revision,mean:+(l.reduce((a,b)=>a+b,0)/l.length).toFixed(2)});pics.push(r.canvas.toDataURL('image/jpeg',.9))
   for(const d of [1,2]){const n=q.length-1;if(n<2*d)continue;const A=q[n-2*d],B=q[n-d],C=q[n];let c=0;for(let i=0;i<l.length;i++)if(Math.abs(A[i]-C[i])<14&&Math.min(A[i],C[i])-B[i]>18)c++;if(c>W*H*.0004)rows.push([k-d,d,+(100*c/W/H).toFixed(2)])}}
  let sum=0;for(let n=2;n<q.length;n++){let c=0;for(let i=0;i<q[n].length;i++)if(Math.abs(q[n-2][i]-q[n][i])<14&&Math.abs(q[n-1][i]-q[n][i])>18)c++;sum+=c}
  const top=rows.sort((a,b)=>b[2]-a[2])[0];return {shots:top?[top[0]-top[1],top[0],top[0]+top[1]].map(i=>pics[i]):[],size:W+'x'+H,gl2:!!g.texImage3D,depth:g.getParameter(g.DEPTH_BITS),mean:+(100*sum/(q.length-2)/W/H).toFixed(3),worst:rows.sort((a,b)=>b[2]-a[2]).slice(0,12).map(o=>[...o,JSON.stringify(note[o[0]])]),means:note.map(o=>o.mean).join(" "),sweeps:note.map((o,i)=>o.sweep?i:-1).filter(i=>i>=0).join(),err:g.getError()}
 },{what,N:+N})
 out.shots.forEach((d,i)=>d&&fs.writeFileSync('shots/blink_'+what+'_'+i+'.jpg',Buffer.from(d.split(',')[1],'base64')));delete out.shots
 console.log(what,JSON.stringify(out,null,0).replaceAll('],[','],\n ['))
}finally{await b.close()}
