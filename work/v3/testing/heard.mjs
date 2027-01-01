import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
// First: every sound the sources ask for is in the list.
const {cues}=JSON.parse(fs.readFileSync('art-tools/sounds.json','utf8')),asked=new Set();for(const f of fs.readdirSync('.').filter(f=>f.endsWith('.js'))){const s=fs.readFileSync(f,'utf8');for(const m of s.matchAll(/\bfx\(((?:[^(),]|\([^()]*\))*)/g)){const a=m[1].replace(/[!=]==?'[a-z]+'/gi,'');for(const q of a.matchAll(/'([a-z]+)'/gi))asked.add(q[1])}for(const q of s.matchAll(/(?:call|cry):'([a-z]+)'/g))asked.add(q[1]);for(const m of s.matchAll(/const voice=\{([^}]*)\}/g))for(const q of m[1].matchAll(/'([a-z]+)'/g))asked.add(q[1])}
const lost=[...asked].filter(k=>!cues[k]);console.log(asked.size+' sounds asked for, missing: '+(lost.join(' ')||'none'))
await build({entryPoints:['testing/heard.js'],bundle:true,outfile:'dist/heard-page.js',target:'es2020',loader:{'.png':'dataurl','.webp':'dataurl','.bin':'binary','.woff2':'dataurl'},logLevel:'error'});fs.writeFileSync('dist/heard.html','<!doctype html><meta charset=utf-8><script src="heard-page.js"></script>')
const b=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required','--mute-audio']})
try{const p=await b.newPage();p.on('pageerror',e=>console.log('PAGE ERROR',e.message));await p.goto('file:///'+process.cwd().replaceAll('\\','/')+'/dist/heard.html');const r=await p.evaluate(()=>window.heard());console.log(JSON.stringify(r,null,1));if(lost.length||r.bad.length)process.exitCode=1;else console.log('PASS every sound is a recording, decodes and is heard')}finally{await b.close()}
