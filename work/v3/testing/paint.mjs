// Paintings as the book makes them: node testing/paint.mjs <scene...>  ->  shots/art_<scene>.jpg and the raw view beside it
import {build} from 'esbuild'
import {launch,pageFor} from './look.mjs'
import fs from 'node:fs'
await build({stdin:{contents:"import {brushwork} from './brushwork.js';window.brushwork=brushwork",resolveDir:process.cwd()},bundle:true,outfile:'dist/brush.js'})
fs.mkdirSync('shots',{recursive:true});const only=process.argv.includes('again'),list=process.argv.slice(2).filter(x=>x!=='again'),b=await launch()
try{
 const p=await pageFor(b,{width:900,height:405});await p.waitForFunction('window.inspectFrame||window.errorMessage');await p.addScriptTag({path:'dist/brush.js'})
 for(const n of list){const o=await p.evaluate(async n=>{inspectFrame(n);const {r,draw}=lab,t=performance.now(),s=r.sitting(1440,900,.94,draw),a=performance.now(),q=await brushwork(s.picture,1440,900,s.far);const e=performance.now();return {sit:a-t,brush:e-a,err:r.gl.getError(),raw:s.picture.toDataURL('image/jpeg',.95).split(',')[1],art:q&&q.paint.toDataURL('image/jpeg',.95).split(',')[1]}},n);fs.writeFileSync('shots/raw_'+n+'.jpg',Buffer.from(o.raw,'base64'));if(o.art)fs.writeFileSync('shots/art_'+n+'.jpg',Buffer.from(o.art,'base64'));if(!o.art||o.err)process.exitCode=1;console.log(n,'view',Math.round(o.sit)+' ms, brush',o.art?Math.round(o.brush)+' ms':'FAILED',o.err)}
}finally{await b.close()}
