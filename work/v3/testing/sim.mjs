import {build} from 'esbuild'
import {parse} from 'node:path'
const entry=process.argv[2]||'testing/regression.js'
const file='dist/test-'+parse(entry).name+'.mjs'
await build({entryPoints:[entry],platform:'node',bundle:true,loader:{'.png':'empty','.webp':'empty','.bin':'binary','.woff2':'empty'},outfile:file,format:'esm'})
await import('../'+file)
