// Milliseconds for whole pictures at 1280 x 720, best of many. Two builds can be
// measured in turn: node testing/gpucost.mjs scene,scene dist/test.html other.html
import {launch,pageFor} from './look.mjs'
const [scenes,...files]=process.argv.slice(2),out={}
for(const file of files.length?files:['dist/test.html']){const b=await launch();try{
 const p=await pageFor(b,{width:1280,height:720,file});await p.waitForFunction(()=>window.inspectFrame)
 for(const s of scenes.split(',')){const [t,cpu]=await p.evaluate(s=>{const c=document.querySelector('canvas'),g=c.getContext('webgl2')||c.getContext('webgl'),px=new Uint8Array(4);inspectFrame(s);const A=[],B=[];for(let i=0;i<30;i++){const a=performance.now();lab.draw();B.push(performance.now()-a);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);A.push(performance.now()-a)}A.sort((a,b)=>a-b);B.sort((a,b)=>a-b);return [A[8],B[8]]},s);console.log(file.slice(-40),s,'whole',t.toFixed(1),'ms, script',cpu.toFixed(1),'ms')}
}finally{await b.close()}}
