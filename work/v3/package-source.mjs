import fs from 'node:fs'
import path from 'node:path'
import {crc32,deflateRawSync,inflateRawSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.chdir(path.dirname(fileURLToPath(import.meta.url)))
const entries=new Map()
const out='../../outputs/'
const target='Vesperfall-III-source.zip'
const copy=(input,name)=>entries.set(name,fs.readFileSync(input))
const json=(name,value)=>entries.set(name,Buffer.from(JSON.stringify(value,null,2)+'\n'))
const hash=path=>createHash('sha256').update(fs.readFileSync(path)).digest('hex')
const stamp=name=>new Date(fs.statSync(name).mtimeMs).toISOString()
const needed=['Vesperfall-III.html']
if(!fs.existsSync(out+needed[0]))throw Error('Build the standalone HTML first.')
const readme=fs.existsSync('README.md')?'':'../../'
copy(readme+'README.md','README.md')
copy(readme+'FieldGuide.md','FieldGuide.md')
for(const f of ['sky-gold.webp','sky-storm.webp','range.webp','skins.webp','relief.webp'])copy('../art/'+f,'work/art/'+f);copy('../art/people.bin','work/art/people.bin');copy('../art/moves.bin','work/art/moves.bin');copy('../art/animals.bin','work/art/animals.bin');copy('../art/ANIMALS-LICENSE.txt','work/art/ANIMALS-LICENSE.txt');copy('../art/MOVES-LICENSE.txt','work/art/MOVES-LICENSE.txt');copy('../art/sounds.bin','work/art/sounds.bin');copy('../art/SOUNDS-LICENSE.txt','work/art/SOUNDS-LICENSE.txt');copy('../art/props.bin','work/art/props.bin');copy('../art/PROPS-LICENSE.txt','work/art/PROPS-LICENSE.txt');copy('../art/people.webp','work/art/people.webp');copy('../art/PEOPLE-LICENSE.txt','work/art/PEOPLE-LICENSE.txt')
copy(fs.existsSync('../THREE-LICENSE.txt')?'../THREE-LICENSE.txt':'../../THREE-LICENSE.txt','THREE-LICENSE.txt')
for(let item of fs.readdirSync('.'))if(item.endsWith('.js')||['build.mjs','convert-people.mjs','convert-sky.py','convert-moves.mjs','shell.html','style.css','package-source.mjs'].includes(item))copy(item,'work/v3/'+item)
for(let item of fs.readdirSync('testing'))if(/\.(m?js|html)$/.test(item))copy('testing/'+item,'work/v3/testing/'+item)
copy(out+'Vesperfall-III.html','outputs/Vesperfall-III.html')
fs.copyFileSync(readme+'FieldGuide.md',out+'Vesperfall-III-guide.md')
const prefix='cd work/v3 && '
const originalLock=fs.existsSync('../package-lock.json')?'../package-lock.json':'../../package-lock.json'
const lock=JSON.parse(fs.readFileSync(originalLock))
const pkg={name:'vesperfall-timber-oath',version:'5.3.0',private:true,
 description:'A standalone WebGL fantasy game with first- and third-person views.',
 scripts:{build:prefix+'node build.mjs',test:prefix+'node testing/sim.mjs testing/regression.js',
 'test:motion':prefix+'node testing/sim.mjs testing/motion-audit.js',
 'test:logs':prefix+'node testing/sim.mjs testing/logs.js',
 'test:spade':prefix+'node testing/sim.mjs testing/spade.js',
 'test:cloth':prefix+'node testing/sim.mjs testing/cloth.js',
 'test:arts':prefix+'node testing/sim.mjs testing/arts.js',
 'test:combat':prefix+'node testing/sim.mjs testing/combat.js',
 'test:people':prefix+'node testing/sim.mjs testing/people.js',
 'test:life':prefix+'node testing/life.mjs',
 'test:port':prefix+'node testing/sim.mjs testing/port.js',
 'test:moves':prefix+'node testing/sim.mjs testing/moves.js',
 'test:floating':prefix+'node testing/sim.mjs testing/floating.js',
 'test:deep':prefix+'node testing/sim.mjs testing/deep.js',
 'test:sky':prefix+'node testing/sim.mjs testing/skywatch.js',
 'test:mount':prefix+'node testing/sim.mjs testing/mount.js',
 'test:budget':prefix+'node testing/sim.mjs testing/budget.js',
 'test:inn':prefix+'node testing/sim.mjs testing/supper.js',
 'test:touch':prefix+'node build.mjs --test && node testing/touch.mjs','test:release':prefix+'node testing/release.mjs',
 preview:prefix+'node build.mjs --test testing/reel.js testing/lab.html && node testing/preview.mjs --wood',
 'preview:vale':prefix+'node build.mjs --test testing/reel.js testing/lab.html && node testing/preview.mjs',
 source:prefix+'node build.mjs && node package-source.mjs'},
 dependencies:{three:lock.packages['node_modules/three'].version},
 devDependencies:{esbuild:lock.packages['node_modules/esbuild'].version,'playwright-core':lock.packages['node_modules/playwright-core'].version}
}
lock.name=pkg.name;lock.version=pkg.version
lock.packages['']={name:pkg.name,version:pkg.version,dependencies:pkg.dependencies,devDependencies:pkg.devDependencies}
for(let n of Object.keys(lock.packages)){
 if(!n)continue
 if(!/^node_modules\/(?:three$|esbuild$|@esbuild\/|playwright-core$)/.test(n)){delete lock.packages[n];continue}
 if(n!=='node_modules/three')lock.packages[n].dev=true
}
json('package.json',pkg)
json('package-lock.json',lock)
entries.set('.gitignore',Buffer.from(['node_modules/','work/v3/captures/','work/v3/shots/','work/v3/dist/','outputs/*.zip','outputs/*.mp4',''].join('\n')))

// A small portable, single-disk ZIP writer. File names and headers never contain a host path.
function zip(entries){
 const local=[],central=[]
 let offset=0
 for(const [name,raw] of entries){
  const filename=Buffer.from(name,'utf8'),data=deflateRawSync(raw,{level:9})
  const header=Buffer.alloc(30),directory=Buffer.alloc(46)
  header.writeUInt32LE(0x04034b50,0)
  header.writeUInt16LE(20,4)
  header.writeUInt16LE(0x800,6)
  header.writeUInt16LE(8,8)
  header.writeUInt16LE(33,12)
  header.writeUInt32LE(crc32(raw),14)
  header.writeUInt32LE(data.length,18)
  header.writeUInt32LE(raw.length,22)
  header.writeUInt16LE(filename.length,26)
  directory.writeUInt32LE(0x02014b50,0)
  directory.writeUInt16LE(20,4)
  header.copy(directory,6,4)
  directory.writeUInt32LE(offset,42)
  local.push(header,filename,data);central.push(directory,filename)
  offset+=header.length+filename.length+data.length
 }
 const end=Buffer.alloc(22),index=Buffer.concat(central)
 end.writeUInt32LE(0x06054b50,0)
 end.writeUInt16LE(entries.size,8)
 end.writeUInt16LE(entries.size,10)
 end.writeUInt32LE(index.length,12)
 end.writeUInt32LE(offset,16)
 const result=Buffer.concat([...local,index,end])
 let cursor=offset
 for(const [name,raw] of entries){
  assert.equal(result.readUInt32LE(cursor),0x02014b50)
  const at=result.readUInt32LE(cursor+42),size=result.readUInt32LE(cursor+20)
  const length=result.readUInt16LE(cursor+28),dataStart=at+30+length
  assert.equal(result.toString('utf8',cursor+46,cursor+46+length),name)
  assert.ok(inflateRawSync(result.subarray(dataStart,dataStart+size)).equals(raw))
  cursor+=46+length
 }
 assert.equal(cursor,result.length-22)
 return result
}
const files=[...entries.keys()]
assert.ok(files.includes('work/v3/game.js'))
assert.ok(files.includes('outputs/Vesperfall-III.html'))
assert.ok(files.includes('work/v3/testing/regression.js'))
assert.ok(['sky-gold','sky-storm','range','skins','relief'].every(f=>files.includes('work/art/'+f+'.webp')))
assert.ok(!files.some(n=>/\.p12|\.jks|keystore|\.apk|android\/|\.codex|node_modules|\.mp4|\/temp\//i.test(n)))
fs.writeFileSync(out+target,zip(entries))
console.log('Verified',target,files.length,'entries',fs.statSync(out+target).size,'bytes')
console.log('Packaged exact HTML',hash(out+needed[0]),stamp(out+needed[0]))
