// Where does the time go at a gallop and in the air? One short run of each.
import {launch,pageFor} from './look.mjs'
import {build} from 'esbuild'
const b=await launch()
try{
 const p=await pageFor(b,{width:640,height:360,file:process.env.FILE||'dist/test.html'});await p.waitForFunction(()=>window.inspectFrame||window.errorMessage)
 const cdp=await p.context().newCDPSession(p);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:400})
 for(const fly of [0,1]){
  await p.evaluate(fly=>{game.testFreeze=true;game.option('audio',false);game.option('quality','light');if(game.mode!=='play')game.play();game.panel=null;game.r.lazy=false;const w=game.w;w.s.safe=true;w.p.mount=!fly;w.warp(fly?.01:0,88,Math.PI,.02);if(fly){w.p.view=1;w.broom();for(let i=0;i<70;i++)game.advance({})}for(let i=0;i<4;i++)game.render()},fly)
  await cdp.send('Profiler.start')
  const s=await p.evaluate(fly=>{const cpu=[],st=[];for(let i=0;i<110;i++){const a=performance.now();for(let k=0;k<(fly?2:4);k++)game.advance({z:1,run:true});const t=performance.now();game.render();st.push(t-a);cpu.push(performance.now()-t)}const q=(a,f)=>a.slice().sort((x,y)=>x-y)[a.length*f|0].toFixed(1);return 'steps '+q(st,.5)+'/'+q(st,.97)+' render '+q(cpu,.5)+'/'+q(cpu,.97)},fly)
  const {profile}=await cdp.send('Profiler.stop'),by=new Map(),n=new Map(profile.nodes.map(x=>[x.id,x])),par=new Map();for(const x of profile.nodes)for(const c of x.children||[])par.set(c,x.id)
  const total=new Map();profile.samples.forEach((id,i)=>{const dt=profile.timeDeltas[i]/1000,seen=new Set();for(let k=id;k;k=par.get(k)){const f=n.get(k).callFrame,name=f.functionName+':'+f.lineNumber+':'+f.columnNumber;if(!seen.has(name)){seen.add(name);total.set(name,(total.get(name)||0)+dt)}}})
  console.log(fly?'FLY':'RIDE',s);console.log([...total].filter(x=>!/^\(|^:/.test(x[0])).sort((a,b)=>b[1]-a[1]).slice(0,34).map(([k,v])=>k.split(':')[0]+' '+(v/110).toFixed(1)).join(', '))
 }
}finally{await b.close()}
