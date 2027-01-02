import {ui,max,min,round} from './core'
// Recording the game without its buttons. A page cannot be told that the phone records the screen,
// so the game has a recorder of its own: it films only the picture of the world. Everything one
// presses lies in front of that picture and stays there for the player, but never gets into the film.
const kinds=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']
export const canRecord=()=>typeof MediaRecorder!=='undefined'&&!!HTMLCanvasElement.prototype.captureStream
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
export class Recorder{
 constructor(g){this.g=g;this.on=false;this.film=null;this.time=0;this.parts=[];this.button=ui('rec');if(this.button){this.button.hidden=!canRecord();this.button.addEventListener('click',()=>this.toggle())}}
 toggle(){return this.on?this.stop():this.start()}
 start(){
  const g=this.g;if(this.on||!canRecord())return false
  try{
   // The short side has 720 points, or 1080 when the picture itself is that fine.
   const q=g.r.canvas,fine=min(q.width,q.height)>760&&!g.r.ink,short=fine?1080:720,a=innerWidth/innerHeight,even=x=>round(x/2)*2,c=this.canvas=document.createElement('canvas');c.width=even(a>1?short*a:short);c.height=even(a>1?short:short/a)
   const most=1920;if(max(c.width,c.height)>most){const k=most/max(c.width,c.height);c.width=even(c.width*k);c.height=even(c.height*k)}
   this.pen=c.getContext('2d',{alpha:false});this.copy()
   const stream=this.stream=c.captureStream(g.opts.limit===30?30:60);g.sound.start();const voice=g.sound.tap?.();if(voice)for(const t of voice.getAudioTracks())stream.addTrack(t)
   const type=kinds.find(k=>MediaRecorder.isTypeSupported(k))||'';this.parts=[];this.bytes=0
   const m=this.m=new MediaRecorder(stream,{...(type?{mimeType:type}:{}),videoBitsPerSecond:fine?18e6:11e6,audioBitsPerSecond:160e3})
   m.ondataavailable=e=>{if(e.data?.size){this.parts.push(e.data);this.bytes+=e.data.size}};m.onstop=()=>this.ready();m.onerror=()=>this.stop();m.start(1000)
   this.on=true;this.time=0;this.last=performance.now();document.body.classList.add('filming');this.show();g.w?.say?.('Recording. The film shows no buttons.',2.4);return true
  }catch(e){console.error(e);this.on=false;g.w?.say?.('This browser cannot record the game.',3);return false}
 }
 // Right after a picture has been drawn, while the graphics chip still has it.
 copy(){const c=this.canvas,q=this.g.r.canvas,p=this.pen;p.imageSmoothingEnabled=!this.g.r.ink;p.imageSmoothingQuality='high';p.drawImage(q,0,0,c.width,c.height)}
 frame(){
  if(!this.on)return;const now=performance.now(),g=this.g,still=!!g.panel||g.mode!=='play'||document.hidden
  // Menus and pauses are left out of the film.
  if(still){if(this.m.state==='recording')this.m.pause();this.last=now;return}
  if(this.m.state==='paused')this.m.resume()
  this.time+=min(1000,now-this.last)/1000;this.last=now;this.copy();this.show()
  // About an hour at the most; a phone has to hold the film until it is saved.
  if(this.bytes>2.5e9)this.stop()
 }
 show(){const b=this.button;if(!b)return;b.classList.toggle('on',this.on);const t=this.on?clock(this.time):'';if(b.lastChild.textContent!==t)b.lastChild.textContent=t;b.setAttribute('aria-label',this.on?'Stop recording':'Record without buttons')}
 stop(){if(!this.on)return;this.on=false;document.body.classList.remove('filming');this.show();try{if(this.m.state!=='inactive')this.m.stop()}catch{}for(const t of this.stream.getVideoTracks())t.stop();this.g.sound.untap?.()}
 ready(){
  const type=(this.m.mimeType||'video/webm').split(';')[0],blob=new Blob(this.parts,{type}),d=new Date(),two=n=>String(n).padStart(2,'0');this.parts=[];if(this.film)URL.revokeObjectURL(this.film.url)
  this.film={blob,type,url:URL.createObjectURL(blob),time:this.time,name:'Vesperfall-'+d.getFullYear()+two(d.getMonth()+1)+two(d.getDate())+'-'+two(d.getHours())+two(d.getMinutes())+(type.includes('mp4')?'.mp4':'.webm')};this.canvas=this.pen=null
  if(this.g.mode==='play')this.g.open('film');else this.waiting=true
 }
 // Inside claude.ai a page asks to save; everywhere else the browser simply does.
 async save(){
  const f=this.film;if(!f)return 'Nothing to save'
  try{const d=window.claude?.use&&await Promise.race([window.claude.use('downloads'),new Promise(r=>setTimeout(r,2500,null))]);if(d){await d.save({filename:f.name,data:f.blob});return 'Saved'}}catch(e){return 'Not saved'}
  const a=document.createElement('a');a.href=f.url;a.download=f.name;document.body.appendChild(a);a.click();a.remove();return 'Saved to your downloads'
 }
 get shareable(){const f=this.film;try{return !!f&&!!navigator.canShare?.({files:[new File([f.blob],f.name,{type:f.type})]})}catch{return false}}
 async share(){const f=this.film;try{await navigator.share({files:[new File([f.blob],f.name,{type:f.type})],title:'Vesperfall'});return 'Shared'}catch{return 'Not shared'}}
}
export function filmPage(pages){
 const g=pages.g,f=g.recorder.film,root=pages.root;pages.header('Your film',f?clock(f.time)+' · '+max(.1,f.blob.size/1048576).toFixed(1)+' MB':'');if(!f){pages.text('Nothing has been recorded yet.');return}
 const v=document.createElement('video');v.className='film';v.src=f.url;v.controls=true;v.playsInline=true;v.preload='metadata';root.appendChild(v)
 const row=document.createElement('div');row.className='row';root.appendChild(row);const add=(name,fn,c='')=>{const b=document.createElement('button');b.textContent=name;b.className=c;b.onclick=async()=>{const t=b.textContent;b.disabled=true;b.textContent=await fn()||t;b.disabled=false};row.appendChild(b);return b}
 add('Save the film',()=>g.recorder.save(),'gold');if(g.recorder.shareable)add('Share',()=>g.recorder.share());add('Back to the game',()=>g.close())
 pages.small('Only the world was filmed: no buttons, no menus. The film is kept until you record the next one or close the game.')
}
