// Where in the source a crash happened: node testing/decode.mjs "<build>" "<stack>"   (or: node testing/decode.mjs log.json)
import fs from 'node:fs'
import {SourceMap} from 'node:module'
const one=(build,stack)=>{const f='maps/'+build.replace(/[^\w.-]/g,'_')+'.json';if(!fs.existsSync(f))return console.log('no map for',build);const q=JSON.parse(fs.readFileSync(f)),m=new SourceMap(q.map)
 for(const l of stack.split('\n')){const g=l.match(/:(\d+):(\d+)\)?\s*$/);if(!g){console.log(l);continue}const L=+g[1]-1-q.line,C=+g[2]-1-(L?0:q.column),e=L>=0&&m.findEntry(L,C);console.log(e?.originalSource?'  '+e.originalSource.replace(/^(\.\.\/)+/,'')+':'+(e.originalLine+1)+':'+(e.originalColumn+1)+(e.name?'  '+e.name:''):l)}}
const [a,b]=process.argv.slice(2);if(b!=null)one(a,b);else for(const row of [].concat(JSON.parse(fs.readFileSync(a)))){const e=row.data||row;console.log('\n'+e.kind,e.count+'x',e.message,'·',e.build,e.who||'',e.doing||'');one(e.build,e.stack)}
