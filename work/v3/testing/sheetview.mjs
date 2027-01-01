// Shows the painted sheet of greens.js as a picture: shots/greens.png
import {build} from 'esbuild'
import fs from 'node:fs'
import {launch} from './look.mjs'
const js=(await build({stdin:{contents:"import {greenSheet,greenLevels} from './greens';window.c=greenSheet(1024);const t=performance.now();window.l=greenLevels(c);window.ms=performance.now()-t",resolveDir:process.cwd()},bundle:true,write:false,format:'iife'})).outputFiles[0].text
const b=await launch(),p=await b.newPage();p.on('pageerror',e=>console.log(e.stack));await p.setContent('<body></body>');await p.addScriptTag({content:js})
const d=await p.evaluate(()=>{const o=document.createElement('canvas');o.width=o.height=1024;const q=o.getContext('2d');q.fillStyle='#35506a';q.fillRect(0,0,1024,1024);q.drawImage(c,0,0);return [ms,l.length,o.toDataURL('image/png').split(',')[1]]})
fs.writeFileSync('shots/greens.png',Buffer.from(d[2],'base64'));console.log(d[0],d[1]);await b.close()
