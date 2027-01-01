// Does fire change smoothly from one frame to the next while a tree catches?
// Compares consecutive frames late in a long game, where clock faults show most.
import {launch,pageFor} from './look.mjs'
const b=await launch()
try{
 const p=await pageFor(b,{width:480,height:270});await p.waitForFunction('window.inspectFrame||window.errorMessage')
 const out=await p.evaluate(()=>{
  window.inspectFrame('act_treeopen_0.02');const {w,r,draw}=lab,g=r.gl,W=g.drawingBufferWidth,H=g.drawingBufferHeight
  const f=[...w.treeFires.values()][0],shift=1800;w.s.time+=shift;f.born+=shift;f.next+=shift;f.life=24;w.fires.clear()
  const x=W*.25|0,y=H*.2|0,n=W*.5|0,m=H*.7|0,read=()=>{draw();const a=new Uint8Array(n*m*4);g.readPixels(x,y,n,m,g.RGBA,g.UNSIGNED_BYTE,a);return a}
  const rows=[];w.p.hp=1e9
  for(const at of [.4,.9,1.5,2.2,4,7,11,17]){
   let guard=0;while(w.s.time-f.born<at&&guard++<1500){w.halt=0;w.step(1/60);w.fires.clear();w.puffs.length=0}
   let prev=read(),sum=0;const N=7;for(let k=0;k<N;k++){w.halt=0;w.step(1/60);w.fires.clear();w.puffs.length=0;const a=read();let d=0,c=0;for(let i=0;i<a.length;i+=4){const hot=Math.max(a[i]-a[i+2],prev[i]-prev[i+2])>90;if(hot){d+=Math.abs(a[i]-prev[i])+Math.abs(a[i+1]-prev[i+1]);c++}}sum+=c>30?d/c/2:0;prev=a}
   rows.push([at,+(sum/N).toFixed(1)])}
  return {rows,err:g.getError()}
 })
 console.log('seconds after catching → mean change per hot pixel per frame');for(const [t,d] of out.rows)console.log(String(t).padStart(5),d);console.log('gl',out.err)
}finally{await b.close()}
