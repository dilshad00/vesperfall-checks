// The remembered layouts must not change a single point: draws scenes both ways and compares, and counts the calls.
//   node testing/samepicture.mjs [scene...]
import {launch,pageFor} from './look.mjs'
const names=process.argv.slice(2),b=await launch()
try{const p=await pageFor(b,{width:640,height:360});p.setDefaultTimeout(200000);await p.waitForFunction('window.inspectFrame||window.errorMessage');let bad=0
 for(const n of names.length?names:['view_0_12_180_10_.03']){const o=await p.evaluate(n=>{window.inspectFrame(n);const {r,draw}=lab,g=r.gl,W=g.drawingBufferWidth,H=g.drawingBufferHeight,P=Object.getPrototypeOf(g),names=Object.getOwnPropertyNames(P).filter(k=>{const d=Object.getOwnPropertyDescriptor(P,k);return typeof d.value==='function'&&k!=='readPixels'})
   const shot=plain=>{r.plainly=plain;r.farAt=null;draw();draw();let calls=0,script=0;for(const k of names)g[k]=function(...a){calls++;return P[k].apply(g,a)};draw();for(const k of names)delete g[k];const a=new Uint8Array(W*H*4);g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,a);const T=[];for(let k=0;k<12;k++){const t=performance.now();draw();T.push(performance.now()-t)}T.sort((a,b)=>a-b);return {a,calls,ms:T[5]}}
   const A=shot(true),B=shot(false),C=shot(true);let d=0,most=0;for(let i=0;i<A.a.length;i++){const e=Math.abs(A.a[i]-B.a[i]);if(e){d++;most=Math.max(most,e)}}r.plainly=false;return {size:W+'x'+H,before:A.calls,after:B.calls,draws:r.calls,ms:[A.ms.toFixed(1),B.ms.toFixed(1),C.ms.toFixed(1)].join(' / '),differ:d,most,err:g.getError(),gl2:!!g.createVertexArray}},n);console.log(o.differ||o.err||!o.gl2?'FAIL':'PASS',n,JSON.stringify(o));if(o.differ||o.err)bad++}
 if(bad)process.exitCode=1
}finally{await b.close()}
