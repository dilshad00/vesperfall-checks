// Compiles the water program alone, in seconds, before a whole build is tried.
import {launch} from './look.mjs'
import fs from 'node:fs'
const src=fs.readFileSync(new URL('../waterpaint.js',import.meta.url),'utf8'),waterVS=src.match(/waterVS=`([^`]*)`/)[1],waterFS=src.match(/waterFS=`([^`]*)`/)[1]
const b=await launch(),p=await b.newPage()
const out=await p.evaluate(([v,f])=>{const g=document.createElement('canvas').getContext('webgl2'),l=[],q=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const c=g.createShader(t);g.shaderSource(c,s);g.compileShader(c);l.push(g.getShaderInfoLog(c));g.attachShader(q,c)}g.linkProgram(q);l.push(g.getProgramInfoLog(q));return [g.getProgramParameter(q,g.LINK_STATUS),l.join('\n')]},[waterVS,waterFS])
await b.close();console.log(out[0]?'PASS water program':'FAIL '+out[1]);process.exit(out[0]?0:1)
