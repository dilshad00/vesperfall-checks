// A check of the finished page as a single tool on GitHub, with patience: pagetool.mjs <release|bookpage> . GitHub draws without a graphics
// chip, so the usual limits say more about its machine than about the game. Every wait may last seven minutes here.
import {execSync,spawnSync} from 'node:child_process'
import fs from 'node:fs'
const [name]=process.argv.slice(2);execSync('node build.mjs&&node build.mjs --test',{stdio:'inherit'})
const s=fs.readFileSync('testing/'+name+'.mjs','utf8').replace(/155000|180000|90000/g,'420000');fs.writeFileSync('testing/patient-'+name+'.mjs',s)
const t=Date.now(),r=spawnSync(process.execPath,['testing/patient-'+name+'.mjs'],{stdio:'inherit'});console.log(name,r.status?'FAILED':'PASS','after',Math.round((Date.now()-t)/1000),'s');process.exit(r.status||0)
