// How restless is the pixel picture while the view turns slowly? Counts pixels
// that change and change straight back within three frames: pure flicker.
import {launch,pageFor} from './look.mjs'
const b=await launch()
try{for(const file of process.argv.slice(2)){
 const p=await pageFor(b,{width:960,height:540,file});await p.waitForFunction('window.inspectFrame||window.errorMessage')
 console.log(file,await p.evaluate(()=>{window.inspectFrame('square_ink');const {w,r,draw}=lab,g=r.gl,W=g.drawingBufferWidth,H=g.drawingBufferHeight,out=[]
  for(const [x,z,yaw] of [[0,11.6,Math.PI],[0,60,Math.PI]]){w.warp(x,z,yaw,.01);const read=()=>{draw();const a=new Uint8Array(W*H*4);g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,a);return a};let q=[],n=0,c=0
   for(let k=0;k<12;k++){w.p.yaw+=.0009;w.step(1/60);q.push(read());if(q.length>2){const [a,b,d]=q;for(let i=0;i<a.length;i+=4){const e=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]),f=Math.abs(a[i]-d[i])+Math.abs(a[i+1]-d[i+1])+Math.abs(a[i+2]-d[i+2]);if(e>45&&f<e*.35)n++;c++}q.shift()}}out.push((100*n/c).toFixed(2)+'%')}
  return W+'x'+H+' flicker: village '+out[0]+', forest '+out[1]}));await p.close()}
}finally{await b.close()}
