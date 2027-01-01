// Paints and draws from pictures that are already there: node testing/brush.mjs shots/lane.jpg ...
import {build} from 'esbuild'
import {launch} from './look.mjs'
import fs from 'node:fs'
await build({stdin:{contents:"import {brushwork} from './brushwork.js';window.brushwork=brushwork",resolveDir:process.cwd()},bundle:true,outfile:'dist/brush.js'})
const b=await launch(),p=await b.newPage();p.on('console',m=>console.log(m.text().slice(0,600)));await p.addScriptTag({path:'dist/brush.js'})
for(const f of process.argv.slice(2)){const n=f.split('/').pop().split('.')[0],r=await p.evaluate(async d=>{const i=new Image();i.src='data:image/jpeg;base64,'+d;await i.decode();const c=document.createElement('canvas');c.width=1120;c.height=700;const k=Math.min(i.width/16,i.height/10);c.getContext('2d').drawImage(i,(i.width-k*16)/2,(i.height-k*10)/2,k*16,k*10,0,0,1120,700);const t=performance.now(),o=await brushwork(c);if(!o)return null;return {ms:performance.now()-t,...Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v.toDataURL('image/jpeg',.92).split(',')[1]]))}},fs.readFileSync(f).toString('base64'));if(!r){console.log('FAIL',f);continue}console.log(n,Math.round(r.ms)+' ms');for(const k of ['paint','draw','wash'])fs.writeFileSync('shots/brush_'+n+'_'+k+'.jpg',Buffer.from(r[k],'base64'))}
await b.close()
