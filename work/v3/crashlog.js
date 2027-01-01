import {round} from './core'
// The crash log. Every fault is written down with what was going on, kept in the
// browser, and, where the game runs as its own page on claude.ai, sent to that
// page's private database, where it can be read and repaired without a report by
// hand. Nothing personal goes in: only the game, the place and the device.
const KEY='vesperfall-crashes',ALIVE='vesperfall-alive',LOADING='vesperfall-loading',MOST=30
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,x)=>{try{localStorage.setItem(k,JSON.stringify(x))}catch{}}
export const BUILD=typeof __BUILD__==='string'?__BUILD__:'test'
let game=null,list=null,store=null,sending=false
const seen=new Map(),memory=()=>list??=read(KEY,[])
export const crashes=()=>memory().slice().reverse()
export const connected=()=>!!store
const near=()=>{
 const g=game,w=g?.w,o={mode:g?.mode,quality:g?.r?.quality,style:g?.opts?.style,fps:round(g?.fps||0),lost:!!g?.r?.lost}
 if(w){const p=w.p,s=w.s;Object.assign(o,{x:round(p.x),y:round(p.y),z:round(p.z),zone:s.zone,day:s.day||0,clock:+(s.clock??0).toFixed(1),playTime:round(s.time),weather:s.weather?.kind,hp:round(p.hp),tool:p.tool,view:p.view,broom:!!p.broom,horse:!!p.mount,people:w.folk?.length,beasts:w.beasts?.length,cheats:Object.keys(s.cheats||{}).filter(k=>s.cheats[k]).join(' '),raised:s.raised?.length||0,graves:s.graves?.length||0,last:(w.events||[]).slice(-24).map(e=>e.type+(e.id!=null?':'+String(e.id).slice(0,40):''))})}
 return o
}
// kind: crash (the game stopped), fault (one moment or one person was skipped), page, graphics, vanished
export function report(kind,error,more={}){
 try{
  const message=String(error?.message||error).slice(0,300),stack=String(error?.stack||'').split('\n').slice(0,14).map(l=>l.replace(/(blob:|content:|file:|https?:)[^\s)]*?(:\d+:\d+)/g,'page$2').slice(0,220)).join('\n'),mark=kind+message+(stack.split('\n')[1]||''),old=seen.get(mark)
  // The same fault again only counts up.
  if(old){old.count++;if(old.count===10||old.count%200===0){old.sent=false;keep();send()}return old}
  const e={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),kind,message,stack,build:BUILD,at:new Date().toISOString(),count:1,...near(),...more,device:navigator.userAgent.slice(0,200),screen:innerWidth+'x'+innerHeight+'@'+devicePixelRatio,memory:navigator.deviceMemory||null,gpu:game?.r?.gpu||null,sent:false}
  seen.set(mark,e);memory().push(e);if(list.length>MOST)list.splice(0,list.length-MOST);keep();send();return e
 }catch(x){console.error(x)}
}
const keep=()=>put(KEY,memory())
async function send(){
 if(!store||sending)return
 sending=true
 try{for(const e of memory())if(!e.sent){const {sent,...row}=e;await store.doc('crashes/'+e.id).set(row);e.sent=true;keep()}}catch(x){console.warn('crash log not sent',x?.message)}
 sending=false
}
export const asText=(l=crashes().slice(0,6))=>'Vesperfall crash report\n'+l.map(({sent,...e})=>JSON.stringify(e,null,1)).join('\n\n')
export async function copyText(text){
 try{await navigator.clipboard.writeText(text);return true}catch{}
 const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();return ok
}
export function clear(){list=[];seen.clear();keep()}
// One small row for each time the game is played: which build, which device, how
// smoothly it ran and where it was slowest. Rewritten once a minute while playing.
const session={id:'run-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),places:{}}
export function pace(fps,place,ms={}){const q=session.places[place]??={n:0,sum:0,low:999};for(const k of ['steps','draw','chip'])if(ms[k]!=null)q[k]=+(q[k]==null?ms[k]:q[k]+(ms[k]-q[k])*.3).toFixed(1);q.n++;q.sum+=fps;q.low=Math.min(q.low,round(fps))}
async function run(){
 if(!store||game.mode!=='play'&&session.sent)return
 const o=near(),places=Object.fromEntries(Object.entries(session.places).slice(0,40).map(([k,q])=>[k,{mean:round(q.sum/q.n),low:q.low,samples:q.n,steps:q.steps??null,draw:q.draw??null,chip:q.chip??null}]))
 try{await store.doc('crashes/'+session.id).set({kind:'run',build:BUILD,at:new Date().toISOString(),mode:o.mode,quality:o.quality,style:o.style,day:o.day??null,places,faults:[...seen.values()].reduce((n,e)=>n+e.count,0),device:navigator.userAgent.slice(0,200),screen:innerWidth+'x'+innerHeight+'@'+devicePixelRatio,memory:navigator.deviceMemory||null,gpu:game.r?.gpu||null});session.sent=true}catch(x){console.warn('run not stored',x?.message)}
}
export function watch(g){
 game=g;memory()
 // Still marked as running from last time: the page was killed without a word,
 // which on a phone mostly means too little memory or a crashed graphics chip.
 const was=read(ALIVE,null);if(was&&was.build===BUILD)report('vanished','The page was closed without warning while playing',{...was,now:undefined})
 const beat=()=>g.mode==='play'&&!document.hidden?put(ALIVE,{...near(),build:BUILD,seenAt:new Date().toISOString()}):put(ALIVE,null)
 // The same while it loads: a phone that runs out of memory there leaves no other trace.
 const early=read(LOADING,null);if(early&&early.build===BUILD)report('vanished','The page was closed without warning while loading',{...early,build:BUILD})
 const load=()=>put(LOADING,g.mode==='loading'&&!document.hidden?{build:BUILD,seenAt:new Date().toISOString(),after:Math.round(performance.now()/1000)}:null);load();const loads=setInterval(()=>{load();if(g.mode!=='loading')clearInterval(loads)},1000);addEventListener('pagehide',()=>put(LOADING,null));document.addEventListener('visibilitychange',load)
 put(ALIVE,null);setInterval(beat,4000);addEventListener('pagehide',()=>put(ALIVE,null));document.addEventListener('visibilitychange',()=>{if(document.hidden)put(ALIVE,null)})
 addEventListener('error',e=>{if(e.error||e.message)report('page',e.error||e.message)});addEventListener('unhandledrejection',e=>report('page',e.reason||'A promise failed'))
 g.r?.canvas?.addEventListener('webglcontextlost',()=>report('graphics','The graphics chip dropped the picture'))
 try{const G=g.r.gl,i=G.getExtension('WEBGL_debug_renderer_info');g.r.gpu=String(G.getParameter(i?i.UNMASKED_RENDERER_WEBGL:G.RENDERER)).slice(0,120)}catch{}
 window.claude?.use?.('db').then(db=>{if(!db)return;store=db;send();run();setInterval(run,60000)}).catch(()=>{})
}
