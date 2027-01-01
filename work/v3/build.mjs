import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
const flags=process.argv.slice(2)
let test=flags.includes('--test')
const entry=flags.find(x=>x.endsWith('.js'))||'game.js'
const html=flags.find(x=>x.endsWith('.html'))||'shell.html'
const stamp=fs.readFileSync('VERSION','utf8').trim()+' '+new Date().toISOString().slice(0,16)
// The core that moves wreckage gets a small script of its own (millwork.js), kept in the game as text.
const mill=(await build({entryPoints:['millwork.js'],bundle:true,write:false,minify:true,target:'es2020',format:'iife',treeShaking:true,loader:{'.png':'empty','.webp':'empty','.bin':'empty','.woff2':'empty'}})).outputFiles[0].text
console.log('Mill',Math.round(mill.length/1024),'KiB')
const bundle=await build({outdir:'dist',sourcemap:'external',entryPoints:[entry],bundle:true,write:false,target:'es2020',define:{__MILL__:JSON.stringify(mill),__TEST__:test?'true':'false',__BUILD__:JSON.stringify(stamp)},loader:{'.png':'dataurl','.webp':'dataurl','.bin':'binary','.woff2':'dataurl'},minify:!process.env.PLAIN,keepNames:false,legalComments:'none'})
let s=bundle.outputFiles.find(f=>f.path.endsWith('.js')).text
let page=fs.readFileSync(html,'utf8').replace('/*APP*/',()=>s.replaceAll('</script','<\\/script'))
if(page.includes('/*STYLE*/'))page=page.replace('/*STYLE*/',()=>fs.readFileSync('style.css','utf8'))
fs.mkdirSync('dist',{recursive:true})
const name=test?'test':'index'
fs.writeFileSync('dist/'+name+'.html',page)
console.log('Built',name,'·',Math.round(Buffer.byteLength(page)/1024),'KiB')
if(!test){
 // The map leads from a line of the finished page back to the source: testing/decode.mjs
 const at=page.indexOf(s.slice(0,200).replaceAll('</script','<\\/script')),head=page.slice(0,at),line=head.split('\n').length-1,column=head.length-head.lastIndexOf('\n')-1
 fs.mkdirSync('maps',{recursive:true});fs.writeFileSync('maps/'+stamp.replace(/[^\w.-]/g,'_')+'.json',JSON.stringify({stamp,line,column,map:JSON.parse(bundle.outputFiles.find(f=>f.path.endsWith('.map')).text)}))
 fs.mkdirSync('../../outputs',{recursive:true})
 fs.copyFileSync('dist/index.html','../../outputs/Vesperfall-III.html')
}
