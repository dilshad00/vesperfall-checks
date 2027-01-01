// Run the four long simulations side by side.
import {spawn} from 'node:child_process'
import {build} from 'esbuild'
await build({entryPoints:['testing/life.js'],platform:'node',bundle:true,loader:{'.png':'empty','.webp':'empty','.bin':'binary','.woff2':'empty'},outfile:'dist/test-life.mjs',format:'esm'})
const results=await Promise.all(['clock','night','news','folk'].map(p=>new Promise(r=>{const c=spawn(process.execPath,['dist/test-life.mjs','-',p]);let o='';c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);c.on('close',e=>{console.log(o.trim().slice(0,900));r(e)})})))
process.exit(results.some(Boolean)?1:0)
