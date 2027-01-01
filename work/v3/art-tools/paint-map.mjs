// The joined picture of the Vale, painted with the game's own brush:
// node art-tools/paint-map.mjs <in.png> <out prefix> <width>
import {build} from 'esbuild'
import {launch} from '../testing/look.mjs'
import fs from 'node:fs'
const [src,out,width=2048]=process.argv.slice(2)
await build({stdin:{contents:"import {brushwork} from './brushwork.js';window.brushwork=brushwork",resolveDir:process.cwd()},bundle:true,outfile:'dist/brush.js'})
const b=await launch(),p=await b.newPage();p.on('console',m=>console.log(m.text().slice(0,400)));await p.addScriptTag({path:'dist/brush.js'})
// The brush paints 1120 x 700 points at a time. Pieces overlap and run into each other.
const N=1120,M=700,O=120
const r=await p.evaluate(async([d,W,N,M,O])=>{const i=new Image();i.src='data:image/png;base64,'+d;await i.decode();const c=document.createElement('canvas');c.width=W;c.height=Math.round(W*i.height/i.width);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,c.height)
 const nx=Math.ceil((W-O)/(N-O)),ny=Math.ceil((c.height-O)/(M-O)),out={};for(const k of ['paint','draw']){const q=out[k]=document.createElement('canvas');q.width=W;q.height=c.height}
 for(let b=0;b<ny;b++)for(let a=0;a<nx;a++){const x=Math.round(a*(W-N)/Math.max(1,nx-1)),y=Math.round(b*(c.height-M)/Math.max(1,ny-1)),t=document.createElement('canvas');t.width=N;t.height=M;t.getContext('2d').drawImage(c,-x,-y);const o=await brushwork(t);if(!o)return null
  for(const k in out){const q=document.createElement('canvas');q.width=N;q.height=M;const h=q.getContext('2d');h.drawImage(o[k],0,0);h.globalCompositeOperation='destination-in';for(const [on,x0,y0,x1,y1] of [[a,0,0,O,0],[b,0,0,0,O]])if(on){const e=h.createLinearGradient(x0,y0,x1,y1);e.addColorStop(.1,'rgba(0,0,0,0)');e.addColorStop(.9,'#000');h.fillStyle=e;h.fillRect(0,0,N,M)}out[k].getContext('2d').drawImage(q,x,y)}}
 console.log(nx*ny+' pieces');return Object.fromEntries(Object.entries(out).map(([k,v])=>[k,v.toDataURL('image/png').split(',')[1]]))},[fs.readFileSync(src).toString('base64'),+width,N,M,O])
if(!r)console.log('FAIL');else for(const k in r)fs.writeFileSync(out+'_'+k+'.png',Buffer.from(r[k],'base64'));await b.close()
