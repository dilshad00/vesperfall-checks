// Which call upsets WebGL 2: node testing/glerr.mjs <scene> (after build --test testing/watch.js testing/lab.html)
import {launch,pageFor} from './look.mjs'
const b=await launch(),p=await pageFor(b,{width:480,height:320});await p.waitForFunction(()=>window.inspectFrame)
console.log(await p.evaluate(s=>{const g=document.querySelector('canvas').getContext('webgl2');if(!g)return 'no webgl2';const l=[];for(const k in WebGL2RenderingContext.prototype){let f;try{f=g[k]}catch{continue}if(typeof f!=='function'||k==='getError')continue;g[k]=function(...a){const o=f.apply(g,a),e=g.getError();if(e&&l.length<3)l.push(e+' '+k+' '+a.map(x=>typeof x==='number'?x:typeof x).join(',')+'\n'+new Error().stack.split('\n').slice(2,6).join('\n'));return o}}inspectFrame(s);return l.join('\n')||'clean'},process.argv[2]))
await b.close()
