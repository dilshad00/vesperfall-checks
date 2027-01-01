// The same moment drawn piece by piece and together (arena.js): only single points may differ, where two surfaces lie at the same depth. Also after digging, felling, fire and a ruin.
// together.mjs look|cost   Needs dist/test.html from testing/watch.js (the check builds it).
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {launch,pageFor} from './look.mjs'
const [what='look']=process.argv.slice(2),b=await launch(),p=await pageFor(b,{width:900,height:404});p.setDefaultTimeout(300000)
await p.waitForFunction('window.inspectFrame||window.errorMessage')
const scenes=what==='look'?['view_70_14_0_12','view_0.7_11.8_180_10','view_-74_4_90_10','view_0_91_180_12','view_112_14_60_18','view_0_9_200_22','act_burn_4','felling_4','see_30_9_-30_2_16_-88_16_60','old-view_70_14_0_12','view_70_14_0_12_ink']:['view_70_14_0_12','view_0_91_180_12']
let bad=0
for(const n of scenes){
 const o=await p.evaluate(([n,cost])=>{window.inspectFrame(n);const {r}=lab,g=r.gl,read=()=>{lab.draw();const a=new Uint8Array(g.drawingBufferWidth*g.drawingBufferHeight*4);g.readPixels(0,0,g.drawingBufferWidth,g.drawingBufferHeight,g.RGBA,g.UNSIGNED_BYTE,a);return [a,r.calls,r.tris]}
  const differ=(a,b)=>{let n=0,m=0;for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));if(d){n++;m=Math.max(m,d)}}return [n,m]}
  r.lazy=false;r.apart=true;read();read();const A=read(),A2=read();r.apart=false;read();const B=read(),B2=read();r.apart=true;const A3=read();r.apart=false
  const out={same:differ(A[0],A2[0]),apart:differ(A[0],A3[0]),together:differ(A[0],B[0]),orders:[A[1],B[1]],tris:[A[2],B[2]],pages:r.arena?.pages.length,multi:!!r.arena?.multi,err:g.getError()}
  if(out.together[0]>5){const c=document.createElement('canvas');c.width=g.drawingBufferWidth;c.height=g.drawingBufferHeight;const x=c.getContext('2d'),im=x.createImageData(c.width,c.height);for(let i=0;i<A[0].length;i+=4){const row=c.height-1-(i/4/c.width|0),o=(row*c.width+i/4%c.width)*4,d=Math.abs(A[0][i]-B[0][i])+Math.abs(A[0][i+1]-B[0][i+1])+Math.abs(A[0][i+2]-B[0][i+2]);for(let e=0;e<3;e++)im.data[o+e]=A[0][i+e]*.45;if(d)im.data[o]=255;im.data[o+3]=255}x.putImageData(im,0,0);out.pic=c.toDataURL('image/png').split(',')[1]}
  if(cost){const time=()=>{const T=[];for(let k=0;k<50;k++){const t=performance.now();lab.draw();T.push(performance.now()-t)}return +T.sort((a,b)=>a-b)[12].toFixed(2)};const c=r.canvas,wd=c.width,h=c.height;r.sitter={W:32,H:16,share:1};r.resize();r.apart=true;time();out.apartMs=time();r.apart=false;time();out.togetherMs=time();r.sitter=null;r.resize()}
  return out},[n,what==='cost'])
 if(o.pic){fs.mkdirSync('shots',{recursive:true});fs.writeFileSync('shots/differ_'+n+'.png',Buffer.from(o.pic,'base64'));delete o.pic}
 console.log(n.padEnd(30),JSON.stringify(o));if(o.err||o.tris[0]!==o.tris[1]||o.together[0]>550||o.orders[1]>o.orders[0]*.8)bad++
}
console.log(bad?bad+' FAILED':'PASS together');await b.close();process.exit(bad?1:0)
