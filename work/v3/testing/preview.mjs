import fs from 'node:fs'
fs.copyFileSync('dist/test.html',process.argv.includes('--wood')?'dist/wood.html':'dist/reel.html')
await import('./reel.mjs')
