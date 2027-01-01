// Where a frame goes, at the owner's settings: lagcause.mjs <farm|village|wood|pass|walk> [lush|classic]. Measures only.
// GitHub has no graphics chip: pixels are worked out by the processor. Shares and comparisons count, not milliseconds.
import {execSync} from 'node:child_process'
import {launch} from './look.mjs'
import {pathToFileURL} from 'node:url'
const [where='farm',way='lush']=process.argv.slice(2);execSync('node build.mjs --test',{stdio:'ignore',env:{...process.env,PLAIN:'1'}})
const b=await launch(),c=await b.newContext({viewport:{width:906,height:406},deviceScaleFactor:2}),p=await c.newPage();p.setDefaultTimeout(400000);p.on('pageerror',e=>console.log('ERR',e.message))
await p.goto(pathToFileURL('dist/test.html').href);await p.waitForFunction(()=>window.game&&!document.getElementById('home').hidden);const say=(f,a)=>p.evaluate(f,a)
const at={farm:[70,14,0],village:[.7,11.8,180],wood:[-74,4,90],pass:[0,91,180],walk:[70,30,150]}[where]
await say(([way,at])=>{game.testFreeze=true;game.option('audio',false);game.option('quality','fine');game.option('style','painted');game.option('grass',way);game.option('leaves',way);if(game.mode!=='play')game.play();game.panel=null;const w=game.w;w.s.safe=true;w.p.mount=false;w.p.view=1;w.s.clock=12;w.warp(at[0],at[1],at[2]*Math.PI/180,.03);for(let i=0;i<30;i++)game.advance({})},[way,at])
const cdp=await c.newCDPSession(p);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:250})
// ---- the script: tiny canvas, so that drawing pixels does not disturb
await say(()=>{const r=game.r;r.sitter={W:64,H:32,share:1};r.resize();for(let i=0;i<8;i++){game.advance({});game.render()}})
await cdp.send('Profiler.start')
const T=await say(walk=>{const S=[],D=[];for(let i=0;i<(walk?420:140);i++){const t=performance.now();game.advance(walk?{z:1,run:true}:{});const u=performance.now();game.render();S.push(u-t);D.push(performance.now()-u)}const q=(a,f)=>+a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,a.length*f|0)].toFixed(1);return {steps:[q(S,.5),q(S,.98),q(S,1)],drawing:[q(D,.5),q(D,.98),q(D,1)],draws:game.r.calls,tris:Math.round(game.r.tris),z:game.w.p.z.toFixed(0)}},where==='walk')
const {profile}=await cdp.send('Profiler.stop')
console.log(where,way,'script ms [middle, 98%, worst]',JSON.stringify(T))
const by=new Map(profile.nodes.map(n=>[n.id,n])),up=new Map();for(const n of profile.nodes)for(const k of n.children||[])up.set(k,n.id)
const nm=n=>(n.callFrame.functionName||'?')+':'+n.callFrame.lineNumber,own=new Map(),all=new Map();let sum=0
profile.samples.forEach((id,i)=>{const d=profile.timeDeltas[i];sum+=d;let n=by.get(id);own.set(nm(n),(own.get(nm(n))||0)+d);const seen=new Set();for(let k=id;k!=null;k=up.get(k)){const x=nm(by.get(k));if(!seen.has(x)){seen.add(x);all.set(x,(all.get(x)||0)+d)}}})
const top=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,d])=>k.replace(/:\d+$/,'')+' '+(d/sum*100).toFixed(1)+'%').join(', ');console.log('ITSELF ',top(own,24));console.log('WITH ALL IT CALLS ',top(all,50))
if(where!=='walk'){
 // ---- the pixels, at the true size
 const P=await say(()=>{const r=game.r,g=r.gl,px=new Uint8Array(4);r.sitter=null;r.lazy=false;const once=()=>{const t=performance.now();game.render();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return performance.now()-t},time=(n=3)=>{once();const a=[];for(let i=0;i<n;i++)a.push(once());return Math.round(a.sort((x,y)=>x-y)[n>>1])}
  const out={};for(const q of ['fine','balanced','light','low']){game.option('quality',q);out[q]=[time(),r.canvas.width+'x'+r.canvas.height,'inside '+(r.post?r.post.width+'x'+r.post.height:'same')]}
  game.option('quality','fine');let skip=null;const draw=Object.getPrototypeOf(r).draw;r.draw=function(mesh,model,p,rad,fog,...rest){if(skip){const k=rest[2]?'hands':Array.isArray(model)?'people':fog===1.17?'trees near':fog===1.18||mesh.cards?'trees far':fog===.73||fog===.44?'houses':fog===.95||fog===.96?'ground':fog===1.01?'grass far':fog===1?'grass near, bushes, things':'other';if(k===skip)return}return draw.call(this,mesh,model,p,rad,fog,...rest)}
  const whole=time();out.whole=whole;for(skip of ['trees near','trees far','grass near, bushes, things','grass far','houses','ground','people','other'])out['without '+skip]=time()-whole;skip=null
  const map=r.map;r.map=0;out['without shadows']=time()-whole;r.map=map;return out})
 for(const [k,x] of Object.entries(P))console.log('  '+k.padEnd(38),JSON.stringify(x))
}
await b.close()
